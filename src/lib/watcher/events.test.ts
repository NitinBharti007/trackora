import { describe, expect, it } from 'vitest'
import { signWatcherRequest } from './auth'
import { authenticateWatcherEvent, eventKey } from './events'

const secret = 's'.repeat(40)
const deviceId = 'watcher-pc-01'
const event = {
  eventId: 'event_001', kind: 'video-metadata', path: 'videos/test.mp4',
  sizeBytes: 1024, modifiedAt: '2026-12-18T00:00:00.000Z', sha256: 'a'.repeat(64),
}
function signed(data: object, now = 1797552000000) {
  const body = JSON.stringify(data)
  const headers = new Headers({
    'x-watcher-device': deviceId,
    'x-watcher-timestamp': String(now),
    'x-watcher-nonce': '1234567890abcdef1234567890abcdef',
    'x-watcher-signature': signWatcherRequest(secret, deviceId, now, '1234567890abcdef1234567890abcdef', body),
  })
  return { headers, body, secret, now }
}

describe('authenticated watcher events', () => {
  it('accepts correctly signed metadata and derives device-scoped keys', () => {
    expect(authenticateWatcherEvent(signed(event))?.event.eventId).toBe(event.eventId)
    expect(eventKey(deviceId, event.eventId)).toHaveLength(64)
    expect(eventKey('another-device', event.eventId)).not.toBe(eventKey(deviceId, event.eventId))
  })
  it('rejects tampering and invalid metadata', () => {
    const valid = signed(event)
    expect(authenticateWatcherEvent({ ...valid, body: valid.body.replace('1024', '2048') })).toBeNull()
    expect(authenticateWatcherEvent(signed({ ...event, sha256: 'bad' }))).toBeNull()
    expect(authenticateWatcherEvent(signed({ ...event, path: 'bad\0path' }))).toBeNull()
    expect(authenticateWatcherEvent(signed({ ...event, modifiedAt: 'invalid' }))).toBeNull()
  })
})
