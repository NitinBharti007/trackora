import { randomBytes, randomUUID } from 'node:crypto'
import { signWatcherRequest } from '../src/lib/watcher/auth'
import { WatcherQueue } from '../src/lib/watcher/queue'
import { deliverWatcherQueue, type WatcherDeliveryPayload } from '../src/lib/watcher/delivery'
import { eventKey } from '../src/lib/watcher/events'

const [baseUrl, deviceId, queuePath] = process.argv.slice(2)
const secret = process.env.WATCHER_DEVICE_SECRET
if (!baseUrl || !deviceId || !queuePath || !secret || secret.length < 32) {
  console.error('Usage: WATCHER_DEVICE_SECRET=<secret> pnpm watcher:delivery-test -- http://localhost:3000 <device-id> <private-queue-path>')
  process.exit(1)
}
const url = new URL('/api/watcher/events', baseUrl)
if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) {
  throw new Error('HTTPS required outside localhost.')
}
const id = randomUUID()
const metadata: WatcherDeliveryPayload = {
  kind: 'video-metadata',
  path: 'integration-test/' + id + '.mp4',
  sizeBytes: 123,
  modifiedAt: new Date().toISOString(),
  sha256: 'a'.repeat(64),
}
const queue = await WatcherQueue.open<WatcherDeliveryPayload>(queuePath)
await queue.enqueue(metadata, id)
const result = await deliverWatcherQueue({ queue, baseUrl, deviceId, secret })
if (result.delivered !== 1 || queue.snapshot().some((item) => item.id === id))
  throw new Error('Delivery failed: queued event retained. Check server, credentials and migration.')
console.log('First delivery acknowledged:', id)
const body = JSON.stringify({ eventId: id, ...metadata })
const timestamp = Date.now()
const nonce = randomBytes(24).toString('hex')
const response = await fetch(url, {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    'x-watcher-device': deviceId,
    'x-watcher-timestamp': String(timestamp),
    'x-watcher-nonce': nonce,
    'x-watcher-signature': signWatcherRequest(secret, deviceId, timestamp, nonce, body),
  },
  body,
  signal: AbortSignal.timeout(15_000),
})
const receipt: unknown = await response.json()
if (!response.ok || !receipt || typeof receipt !== 'object' ||
    !('ok' in receipt) || receipt.ok !== true ||
    !('duplicate' in receipt) || receipt.duplicate !== true ||
    !('eventId' in receipt) || receipt.eventId !== id)
  throw new Error('Duplicate was not acknowledged correctly: HTTP ' + response.status)
console.log('Duplicate safely acknowledged; event key:', eventKey(deviceId, id))
console.log('PASS: persisted delivery, queue acknowledgment and idempotency.')
