import { describe, expect, it } from 'vitest'
import { signWatcherRequest } from './auth'
import { authenticateHeartbeat, replayKey } from './heartbeat'

describe('authenticated heartbeat', () => {
  const secret = 'test-secret-that-is-at-least-32-characters'
  const body = '{"kind":"heartbeat"}'
  const timestamp = 1_700_000_000_000
  const nonce = '0123456789abcdef0123456789abcdef'
  const headers = new Headers({
    'x-watcher-device': 'windows-pc-01',
    'x-watcher-timestamp': String(timestamp),
    'x-watcher-nonce': nonce,
    'x-watcher-signature': signWatcherRequest(secret, 'windows-pc-01', timestamp, nonce, body),
  })
  it('accepts signed heartbeat', () => {
    expect(authenticateHeartbeat({ headers, body, secret, now: timestamp })).toEqual({ deviceId: 'windows-pc-01', nonce })
  })
  it('rejects body tampering', () => {
    expect(authenticateHeartbeat({ headers, body: '{"kind":"video"}', secret, now: timestamp })).toBeNull()
  })
  it('rejects expired heartbeat', () => {
    expect(authenticateHeartbeat({ headers, body, secret, now: timestamp + 600_000 })).toBeNull()
  })
  it('creates deterministic device-scoped replay keys', () => {
    expect(replayKey('device-one', nonce)).toBe(replayKey('device-one', nonce))
    expect(replayKey('device-two', nonce)).not.toBe(replayKey('device-one', nonce))
  })
})
