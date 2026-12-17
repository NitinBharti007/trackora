import { createHmac, timingSafeEqual } from 'node:crypto'

/** Sign a canonical request body with a device-specific secret, never the device ID. */
export function signWatcherRequest(secret: string, deviceId: string, timestamp: number, nonce: string, body: string): string {
  if (!secret || !deviceId || !nonce || !Number.isSafeInteger(timestamp)) throw new Error('Invalid watcher signing input.')
  return createHmac('sha256', secret).update(JSON.stringify([deviceId, timestamp, nonce, body])).digest('hex')
}

export function verifyWatcherRequest(input: {
  secret: string
  deviceId: string
  timestamp: number
  nonce: string
  body: string
  signature: string
  now?: number
  maxSkewMs?: number
}): boolean {
  const { secret, deviceId, timestamp, nonce, body, signature, now = Date.now(), maxSkewMs = 300_000 } = input
  if (!secret || !deviceId || !nonce || !Number.isSafeInteger(timestamp) ||
      !Number.isFinite(now) || !Number.isFinite(maxSkewMs) || maxSkewMs <= 0 ||
      Math.abs(now - timestamp) > maxSkewMs || !/^[a-f0-9]{64}$/i.test(signature)) return false
  const expected = Buffer.from(signWatcherRequest(secret, deviceId, timestamp, nonce, body), 'hex')
  const supplied = Buffer.from(signature, 'hex')
  return supplied.length === expected.length && timingSafeEqual(supplied, expected)
}

/**
 * A process-local replay guard for local testing. For production/multi-instance
 * servers replace with an atomic shared nonce store (e.g. PostgreSQL unique key).
 */
export class NonceGuard {
  private readonly seen = new Map<string, number>()
  constructor(private readonly ttlMs = 300_000) {}
  accept(deviceId: string, nonce: string, now = Date.now()): boolean {
    for (const [key, expiry] of this.seen) if (expiry <= now) this.seen.delete(key)
    const key = JSON.stringify([deviceId, nonce])
    if (!nonce || this.seen.has(key)) return false
    this.seen.set(key, now + this.ttlMs)
    return true
  }
}
