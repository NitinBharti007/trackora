import { describe, expect, it, vi } from 'vitest'
import { reconcileWatcherEvent } from './reconcile'
import type { Payload } from 'payload'

const event = {
  eventId: 'evt1', kind: 'video-metadata' as const,
  path: 'Raaz Ka Frame/episodes/episode_32/output/final.mp4',
  sizeBytes: 123, modifiedAt: '2026-12-18T00:00:00.000Z', sha256: 'a'.repeat(64),
}
function setup(hasEpisode = false, hasVersion = false, expectedChannel = 'Raaz Ka Frame') {
  const create = vi.fn(async ({ collection }: { collection: string }) => {
    if (collection === 'episodes') return { id: 11, folderKey: 'episode_32' }
    return { id: 22 }
  })
  const find = vi.fn(async ({ collection }: { collection: string }) => {
    if (collection === 'channels') return { totalDocs: 1, docs: [{ id: 7, name: expectedChannel, status: 'active' }] }
    if (collection === 'episodes') return { totalDocs: hasEpisode ? 1 : 0, docs: hasEpisode ? [{ id: 11 }] : [] }
    return { totalDocs: hasVersion ? 1 : 0, docs: hasVersion ? [{ id: 22 }] : [] }
  })
  return { payload: { find, create } as unknown as Payload, create, find }
}
describe('watcher episode reconciliation', () => {
  it('creates a detected episode and unapproved candidate for a known channel', async () => {
    const { payload, create } = setup()
    expect(await reconcileWatcherEvent(payload, event)).toBe('created')
    expect(create).toHaveBeenCalledTimes(2)
    expect(create.mock.calls[0]?.[0]).toMatchObject({ collection: 'episodes', data: { status: 'detected', source: 'watcher', productionStage: 'idea' } })
    expect(create.mock.calls[1]?.[0]).toMatchObject({ collection: 'video-versions', data: { approvalStatus: 'candidate', fileStatus: 'available' } })
  })
  it('does not duplicate an existing matching version', async () => {
    const { payload, create } = setup(true, true)
    expect(await reconcileWatcherEvent(payload, event)).toBe('unchanged')
    expect(create).not.toHaveBeenCalled()
  })
  it('ignores synthetic, invalid and traversal paths', async () => {
    const { payload, create } = setup()
    for (const p of ['integration-test/random.mp4', 'Raaz Ka Frame/episodes/../output/a.mp4', 'Raaz Ka Frame/episodes/one/output/preview.mp4']) {
      expect(await reconcileWatcherEvent(payload, { ...event, path: p })).toBe('ignored')
    }
    expect(create).not.toHaveBeenCalled()
  })
  it('creates a new candidate for a changed fingerprint without overwriting previous versions', async () => {
    const { payload, create } = setup(true, false)
    expect(await reconcileWatcherEvent(payload, event)).toBe('updated')
    expect(create).toHaveBeenCalledTimes(1)
    expect(create.mock.calls[0]?.[0]).toMatchObject({ collection: 'video-versions', data: { fingerprint: 'a'.repeat(64), approvalStatus: 'candidate' } })
  })
})

describe('channel-specific watcher layouts', () => {
  for (const [channel, eventPath] of [
    ['Raaz Ka Frame', 'Raaz Ka Frame/episodes/ep1/output/final.mp4'],
    ['GathaDrishya', 'GathaDrishya/episodes/ep2/output/final.mp4'],
    ['TumbleLens', 'TumbleLens/episodes/ep3/final.mp4'],
    ['Wobble and Dot', 'Wobble & Dot/Videos/4/final.mp4'],
  ]) {
    it('reconciles ' + channel, async () => {
      const { payload, create, find } = setup(false, false, channel)
      expect(await reconcileWatcherEvent(payload, { ...event, path: eventPath })).toBe('created')
      expect(create).toHaveBeenCalledTimes(2)
      expect(find.mock.calls[0]?.[0]).toMatchObject({ collection: 'channels', where: { name: { equals: channel } } })
    })
  }
  it('rejects mismatched channel layouts', async () => {
    const { payload, create } = setup(false, false, 'TumbleLens')
    expect(await reconcileWatcherEvent(payload, { ...event, path: 'TumbleLens/episodes/ep1/output/final.mp4' })).toBe('ignored')
    expect(create).not.toHaveBeenCalled()
  })
})
