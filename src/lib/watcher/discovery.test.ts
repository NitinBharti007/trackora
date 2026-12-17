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
    await writeFile(path.join(output, 'preview.mp4'), 'preview')
    await writeFile(path.join(output, 'notes.txt'), 'notes')
    await writeFile(path.join(root, 'other.mp4'), 'ignored')
    const found = await discoverVideos([{ channel: 'Raaz Ka Frame', root }])
    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({ channel: 'Raaz Ka Frame', folderKey: 'ep-01', sizeBytes: 5 })
  })

  it('supports TumbleLens direct episode layout and ignores previews', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'trackora-watcher-'))
    roots.push(root)
    const episode = path.join(root, 'episodes', 'episode_02')
    await mkdir(episode, { recursive: true })
    await writeFile(path.join(episode, 'Episode_02_Why.mp4'), 'final')
    await writeFile(path.join(episode, 'preview_episode_02.mp4'), 'preview')
    const found = await discoverVideos([{ channel: 'TumbleLens', root, layout: 'direct' }])
    expect(found.map((item) => item.relativePath)).toEqual([
      path.join('episodes', 'episode_02', 'Episode_02_Why.mp4'),
    ])
  })

  it('discovers manually saved videos in numbered Videos folders', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'trackora-watcher-'))
    roots.push(root)
    const folder = path.join(root, 'Videos', '10')
    await mkdir(folder, { recursive: true })
    await writeFile(path.join(folder, 'Wobble_and_Dot_Episode_10_The_Empty_Fridge.mp4'), 'video')
    const found = await discoverVideos([{ channel: 'Wobble & Dot', root, layout: 'numbered-videos' }])
    expect(found).toHaveLength(1)
    expect(found[0].folderKey).toBe('10')
  })

  it('skips missing episodes and output directories', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'trackora-watcher-'))
    roots.push(root)
    await mkdir(path.join(root, 'episodes', 'ep-02'), { recursive: true })
    expect(await discoverVideos([{ channel: 'TumbleLens', root }])).toEqual([])
  })

  it('rejects relative roots and invalid layouts', async () => {
    await expect(discoverVideos([{ channel: 'Test', root: './relative' }])).rejects.toThrow('absolute root')
    await expect(discoverVideos([{ channel: 'Test', root: path.resolve('.'), layout: 'bad' as 'direct' }])).rejects.toThrow('layout')
  })
})
