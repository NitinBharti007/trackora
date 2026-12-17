import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { discoverVideos } from './discovery'

const roots: string[] = []
afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

describe('read-only watcher discovery', () => {
  it('finds MP4 files only in episode output folders', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'trackora-watcher-'))
    roots.push(root)
    const output = path.join(root, 'episodes', 'ep-01', 'output')
    await mkdir(output, { recursive: true })
    await writeFile(path.join(output, 'final.MP4'), 'video')
    await writeFile(path.join(output, 'notes.txt'), 'notes')
    await writeFile(path.join(root, 'other.mp4'), 'ignored')
    const found = await discoverVideos([{ channel: 'Raaz Ka Frame', root }])
    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({ channel: 'Raaz Ka Frame', folderKey: 'ep-01', sizeBytes: 5 })
    expect(found[0].relativePath).toContain('final.MP4')
  })

  it('skips missing episodes and output directories', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'trackora-watcher-'))
    roots.push(root)
    await mkdir(path.join(root, 'episodes', 'ep-02'), { recursive: true })
    expect(await discoverVideos([{ channel: 'TumbleLens', root }])).toEqual([])
  })

  it('rejects relative roots', async () => {
    await expect(discoverVideos([{ channel: 'Test', root: './relative' }])).rejects.toThrow('absolute root')
  })
})
