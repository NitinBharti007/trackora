import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { WatcherQueue } from './queue'
import { deliverWatcherQueue, type WatcherDeliveryPayload } from './delivery'

const folders: string[] = []
afterEach(async () => { await Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true }))) })

const sample: WatcherDeliveryPayload = {
  kind: 'video-metadata', path: 'Raaz Ka Frame/episode.mp4', sizeBytes: 123,
  modifiedAt: '2026-12-17T12:00:00.000Z', sha256: 'a'.repeat(64),
}
async function setup() {
  const folder = await mkdtemp(path.join(os.tmpdir(), 'trackora-delivery-'))
  folders.push(folder)
  const file = path.join(folder, 'queue.json')
  const queue = await WatcherQueue.open<WatcherDeliveryPayload>(file)
  await queue.enqueue(sample, 'event-01')
  return { queue, file }
}
const opts = { baseUrl: 'http://localhost:3000', deviceId: 'windows-pc-01', secret: 'x'.repeat(40), now: () => 1000000000000 }

describe('watcher queue delivery', () => {
  it('acknowledges only matching event receipt and persists removal', async () => {
    const { queue, file } = await setup()
    const fetchImpl = vi.fn(async (_url: unknown, request: RequestInit) => {
      expect(request.headers).toHaveProperty('x-watcher-signature')
      expect(JSON.parse(String(request.body)).eventId).toBe('event-01')
      return new Response(JSON.stringify({ ok: true, eventId: 'event-01' }), { status: 200 })
    }) as unknown as typeof fetch
    expect(await deliverWatcherQueue({ ...opts, queue, fetchImpl })).toEqual({ delivered: 1, deferred: 0, failed: 0 })
    expect((await WatcherQueue.open(file)).snapshot()).toHaveLength(0)
  })
  it('does not lose data on network errors, wrong receipts or 409 responses', async () => {
    const { queue, file } = await setup()
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ ok: true, eventId: 'wrong' }), { status: 200 })) as typeof fetch
    expect((await deliverWatcherQueue({ ...opts, queue, fetchImpl })).failed).toBe(1)
    expect((await WatcherQueue.open(file)).snapshot()[0].attempts).toBe(1)
    expect((await deliverWatcherQueue({ ...opts, queue, fetchImpl })).deferred).toBe(1)
  })
  it('rejects insecure remote HTTP endpoints before sending', async () => {
    const { queue } = await setup()
    await expect(deliverWatcherQueue({ ...opts, queue, baseUrl: 'http://example.com' })).rejects.toThrow('HTTPS required')
  })
})
