import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { retryDelayMs, WatcherQueue } from './queue'

const folders: string[] = []
afterEach(async () => { await Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true }))) })

describe('persistent watcher queue', () => {
  it('survives reopen, deduplicates IDs and acknowledges entries', async () => {
    const folder = await mkdtemp(path.join(os.tmpdir(), 'trackora-queue-'))
    folders.push(folder)
    const file = path.join(folder, 'queue.json')
    const queue = await WatcherQueue.open<{ video: string }>(file)
    await queue.enqueue({ video: 'episode01' }, 'event01')
    await queue.enqueue({ video: 'duplicate' }, 'event01')
    expect(queue.snapshot()).toHaveLength(1)
    const reopened = await WatcherQueue.open<{ video: string }>(file)
    expect(reopened.snapshot()[0].payload.video).toBe('episode01')
    await reopened.acknowledge('event01')
    expect((await WatcherQueue.open(file)).snapshot()).toHaveLength(0)
  })
  it('backs off failed deliveries', async () => {
    const folder = await mkdtemp(path.join(os.tmpdir(), 'trackora-queue-'))
    folders.push(folder)
    const queue = await WatcherQueue.open<string>(path.join(folder, 'queue.json'))
    await queue.enqueue('metadata', 'event02')
    await queue.fail('event02', 1000)
    expect(queue.ready(1000)).toHaveLength(0)
    expect(queue.ready(2000)).toHaveLength(1)
    expect(retryDelayMs(100)).toBe(300_000)
  })
})
