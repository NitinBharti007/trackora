import { createHash } from 'node:crypto'
import { verifyWatcherRequest } from './auth'

export const HEARTBEAT_PATH = '/api/watcher/heartbeat'
export const HEARTBEAT_MAX_BODY_BYTES = 4096

export function parseHeartbeatHeaders(headers: Headers): {
  deviceId: string; timestamp: number; nonce: string; signature: string
} | null {
  const deviceId = headers.get('x-watcher-device') ?? ''
  const timestampText = headers.get('x-watcher-timestamp') ?? ''
  const nonce = headers.get('x-watcher-nonce') ?? ''
  const signature = headers.get('x-watcher-signature') ?? ''
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(deviceId) ||
    !/^\d{13}$/.test(timestampText) ||
    !/^[a-zA-Z0-9_-]{16,128}$/.test(nonce) ||
    !/^[a-f0-9]{64}$/i.test(signature)) return null
  return { deviceId, timestamp: Number(timestampText), nonce, signature }
}

export function replayKey(deviceId: string, nonce: string): string {
  return createHash('sha256').update(JSON.stringify([deviceId, nonce])).digest('hex')
}

export function authenticateHeartbeat(input: {
  headers: Headers; body: string; secret: string; now?: number
}): { deviceId: string; nonce: string } | null {
  const parsed = parseHeartbeatHeaders(input.headers)
  if (!parsed || !verifyWatcherRequest({ ...parsed, body: input.body, secret: input.secret, now: input.now })) return null
  try {
    const payload: unknown = JSON.parse(input.body)
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
      Object.keys(payload).length !== 1 || (payload as Record<string, unknown>).kind !== 'heartbeat') return null
  } catch { return null }
  return { deviceId: parsed.deviceId, nonce: parsed.nonce }
}
