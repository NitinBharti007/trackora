import { randomBytes } from 'node:crypto'
import { signWatcherRequest } from './auth'
import { WatcherQueue } from './queue'

export type WatcherDeliveryPayload = {
  kind: 'video-metadata'
  path: string
  sizeBytes: number
  modifiedAt: string
  sha256: string
}

export type DeliveryResult = { delivered: number; deferred: number; failed: number }

/**
 * Delivers one queue item at a time. Only a server acknowledgement for the
 * exact event ID permits removal from disk. Transport failures are retried.
 * The caller must ensure a single writer per queue file.
 */
export async function deliverWatcherQueue(input: {
  queue: WatcherQueue<WatcherDeliveryPayload>
  baseUrl: string
  deviceId: string
  secret: string
  fetchImpl?: typeof fetch
  now?: () => number
}): Promise<DeliveryResult> {
  const { queue, deviceId, secret, fetchImpl = fetch, now = Date.now } = input
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(deviceId) || secret.length < 32) throw new Error('Invalid watcher credentials.')
  const url = new URL('/api/watcher/events', input.baseUrl)
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))
    throw new Error('HTTPS required outside localhost.')

  const ready = queue.ready(now())
  const result: DeliveryResult = { delivered: 0, deferred: queue.snapshot().length - ready.length, failed: 0 }
  for (const item of ready) {
    const body = JSON.stringify({ eventId: item.id, ...item.payload })
    const timestamp = now()
    const nonce = randomBytes(24).toString('hex')
    const signature = signWatcherRequest(secret, deviceId, timestamp, nonce, body)
    try {
      const response = await fetchImpl(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-watcher-device': deviceId,
          'x-watcher-timestamp': String(timestamp),
          'x-watcher-nonce': nonce,
          'x-watcher-signature': signature,
        },
        body,
        signal: AbortSignal.timeout(15_000),
      })
      if (response.ok) {
        const receipt: unknown = await response.json()
        if (receipt && typeof receipt === 'object' && 'ok' in receipt && receipt.ok === true &&
            'eventId' in receipt && receipt.eventId === item.id) {
          await queue.acknowledge(item.id)
          result.delivered++
          continue
        }
      }
    } catch {
      // Includes network errors, timeouts, and malformed acknowledgements.
    }
    await queue.fail(item.id, now())
    result.failed++
  }
  return result
}
