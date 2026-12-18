import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, mkdir, writeFile, rm, readFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { AutomaticWatcher } from './automatic'

const cleanup: string[] = []
afterEach(async () => { for (const dir of cleanup.splice(0)) await rm(dir, { recursive: true, force: true }) })

describe('automatic watcher', () => {
  it('queues only stable files, delivers once, and remembers revisions across restarts', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'trackora-auto-'))
    cleanup.push(root)
    const output = path.join(root, 'episodes', 'episode01', 'output')
    await mkdir(output, { recursive: true })
    await writeFile(path.join(output, 'final.mp4'), 'fake-video-test')
    let now = 1000
    const receipts: string[] = []
    const options = {
      roots: [{ channel: 'Raaz Ka Frame', root }],
      statePath: path.join(root, 'private', 'state.json'),
      queuePath: path.join(root, 'private', 'queue.json'),
      baseUrl: 'http://localhost:3000',
      deviceId: 'windows-pc-01',
      secret: 'x'.repeat(40),
      quietPeriodMs: 10,
      now: () => now,
      inspect: async () => ({
        durationSeconds: 50, width: 1080, height: 1920, frameRate: 30,
        videoCodec: 'h264', audioCodec: 'aac', sizeBytes: 15, sha256: 'a'.repeat(64),
      }),
      fetchImpl: async (_url: unknown, init?: RequestInit) => {
        const data = JSON.parse(String(init?.body)) as { eventId: string; path: string }
        expect(data.path).not.toContain(root)
        receipts.push(data.eventId)
        return Response.json({ ok: true, eventId: data.eventId })
      },
    }
    const watcher = await AutomaticWatcher.open(options)
    expect((await watcher.cycle()).queued).toBe(0)
    now += 11
    const result = await watcher.cycle()
    expect(result.queued).toBe(1)
    expect(result.delivered).toBe(1)
    expect(receipts).toHaveLength(1)
    expect((await watcher.cycle()).queued).toBe(0)
    const restarted = await AutomaticWatcher.open(options)
    expect((await restarted.cycle()).queued).toBe(0)
    now += 11
    expect((await restarted.cycle()).skipped).toBe(1)
    expect(receipts).toHaveLength(1)
    expect(JSON.parse(await readFile(options.queuePath, 'utf8'))).toEqual([])
  })
  it('loads UTF-8 BOM state without losing seen entries', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'trackora-bom-'))
    cleanup.push(root)
    const statePath = path.join(root, 'state.json')
    const queuePath = path.join(root, 'queue.json')
    const seenKey = JSON.stringify(['Wobble & Dot', 'Videos/11/final.mp4'])
    const seenRevision = JSON.stringify([123, '2026-12-18T00:00:00Z'])
    await writeFile(statePath, '\uFEFF' + JSON.stringify({ [seenKey]: seenRevision }), 'utf8')
    const watcher = await AutomaticWatcher.open({
      roots: [], statePath, queuePath, baseUrl: 'http://localhost:3000',
      deviceId: 'windows-pc-01', secret: 'x'.repeat(40),
    })
    expect((await watcher.cycle()).errors).toBe(0)
    const persisted = JSON.parse((await readFile(statePath, 'utf8')).replace(/^\uFEFF/, '')) as Record<string, string>
    expect(persisted[seenKey]).toBe(seenRevision)
  })
  it('retains failed deliveries and retries without duplicate queue entries', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'trackora-auto-'))
    cleanup.push(root)
    const output = path.join(root, 'episodes', 'one', 'output')
    await mkdir(output, { recursive: true })
    await writeFile(path.join(output, 'final.mp4'), 'fake')
    let now = 1000
    let online = false
    const options = {
      roots: [{ channel: 'TumbleLens', root }],
      statePath: path.join(root, 'state.json'),
      queuePath: path.join(root, 'queue.json'),
      baseUrl: 'http://localhost:3000',
      deviceId: 'windows-pc-01',
      secret: 'x'.repeat(40),
      quietPeriodMs: 10,
      now: () => now,
      inspect: async () => ({
        durationSeconds: 50, width: 1080, height: 1920, frameRate: 30,
        videoCodec: 'h264', audioCodec: 'aac', sizeBytes: 4, sha256: 'b'.repeat(64),
      }),
      fetchImpl: async (_url: unknown, init?: RequestInit) => {
        if (!online) throw new Error('offline')
        const data = JSON.parse(String(init?.body)) as { eventId: string }
        return Response.json({ ok: true, eventId: data.eventId })
      },
    }
    const watcher = await AutomaticWatcher.open(options)
    await watcher.cycle()
    now += 11
    expect((await watcher.cycle()).failed).toBe(1)
    expect(JSON.parse(await readFile(options.queuePath, 'utf8'))).toHaveLength(1)
    online = true
    now += 1001
    expect((await watcher.cycle()).delivered).toBe(1)
    expect(JSON.parse(await readFile(options.queuePath, 'utf8'))).toEqual([])
  })
})
