import { describe, expect, it } from 'vitest'
import { NonceGuard, signWatcherRequest, verifyWatcherRequest } from './auth'

describe('watcher HMAC authentication primitives', () => {
  const secret = 'local-test-secret'
  const signed = signWatcherRequest(secret, 'device-01', 1000, 'nonce-01', '{"ok":true}')
  it('verifies an unchanged request', () => {
    expect(verifyWatcherRequest({ secret, deviceId: 'device-01', timestamp: 1000, nonce: 'nonce-01', body: '{"ok":true}', signature: signed, now: 1000 })).toBe(true)
  })
  it('rejects tampering, wrong secrets and expired timestamps', () => {
    expect(verifyWatcherRequest({ secret, deviceId: 'device-01', timestamp: 1000, nonce: 'nonce-01', body: '{"ok":false}', signature: signed, now: 1000 })).toBe(false)
    expect(verifyWatcherRequest({ secret: 'wrong', deviceId: 'device-01', timestamp: 1000, nonce: 'nonce-01', body: '{"ok":true}', signature: signed, now: 1000 })).toBe(false)
    expect(verifyWatcherRequest({ secret, deviceId: 'device-01', timestamp: 1000, nonce: 'nonce-01', body: '{"ok":true}', signature: signed, now: 500_000 })).toBe(false)
  })
  it('blocks reused nonces in one process', () => {
    const guard = new NonceGuard()
    expect(guard.accept('device-01', 'nonce-01', 1000)).toBe(true)
    expect(guard.accept('device-01', 'nonce-01', 1001)).toBe(false)
  })
})
