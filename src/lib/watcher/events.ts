import { createHash } from 'node:crypto'
import { parseHeartbeatHeaders } from './heartbeat'
import { verifyWatcherRequest } from './auth'

export const WATCHER_EVENT_MAX_BODY_BYTES = 8192

export type WatcherEvent = {
  eventId: string
  kind: 'video-metadata'
  path: string
  sizeBytes: number
  modifiedAt: string
  sha256: string
}

export function eventKey(deviceId: string, eventId: string): string {
  return createHash('sha256').update(JSON.stringify([deviceId, eventId])).digest('hex')
}

export function authenticateWatcherEvent(input: {
  headers: Headers
  body: string
  secret: string
  now?: number
}): { deviceId: string; nonce: string; event: WatcherEvent } | null {
  const headers = parseHeartbeatHeaders(input.headers)
  if (!headers || !verifyWatcherRequest({ ...headers, body: input.body, secret: input.secret, now: input.now })) return null
  try {
    const data: unknown = JSON.parse(input.body)
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null
    const value = data as Record<string, unknown>
    if (Object.keys(value).sort().join(',') !== 'eventId,kind,modifiedAt,path,sha256,sizeBytes') return null
    if (typeof value.eventId !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(value.eventId) ||
      value.kind !== 'video-metadata' || typeof value.path !== 'string' ||
      value.path.length < 1 || value.path.length > 2048 ||
      value.path.includes('\\0') || typeof value.sizeBytes !== 'number' ||
      !Number.isSafeInteger(value.sizeBytes) || value.sizeBytes < 0 ||
      typeof value.modifiedAt !== 'string' || !/^\\d{4}-\\d{2}-\\d{2}T/.test(value.modifiedAt) ||
      !Number.isFinite(Date.parse(value.modifiedAt)) ||
      typeof value.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(value.sha256)) return null
    return { deviceId: headers.deviceId, nonce: headers.nonce, event: value as WatcherEvent }
  } catch { return null }
}
