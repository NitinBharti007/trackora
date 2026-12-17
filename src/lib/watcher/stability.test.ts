import { describe, expect, it } from 'vitest'
import { FileStabilityTracker } from './stability'
import type { DiscoveredVideo } from './discovery'

const video: DiscoveredVideo = {
  channel: 'Raaz Ka Frame',
  folderKey: 'ep01',
  absolutePath: 'C:\\videos\\ep01.mp4',
  relativePath: 'ep01.mp4',
  sizeBytes: 100,
  modifiedAt: '2026-12-17T00:00:00.000Z',
}

describe('FileStabilityTracker', () => {
  it('requires two observations separated by a quiet period', () => {
    const tracker = new FileStabilityTracker(30_000)
    expect(tracker.observe([video], 0)[0].status).toBe('pending')
    expect(tracker.observe([video], 29_999)[0].status).toBe('pending')
    expect(tracker.observe([video], 30_000)[0].status).toBe('stable')
  })

  it('resets when size or modification time changes', () => {
    const tracker = new FileStabilityTracker(1_000)
    tracker.observe([video], 0)
    expect(tracker.observe([{ ...video, sizeBytes: 200 }], 1_000)[0].status).toBe('pending')
    expect(tracker.observe([{ ...video, sizeBytes: 200 }], 2_000)[0].status).toBe('stable')
    expect(tracker.observe([{ ...video, sizeBytes: 200, modifiedAt: 'new' }], 3_000)[0].status).toBe('pending')
  })

  it('resets missing files and prevents backwards-time stability', () => {
    const tracker = new FileStabilityTracker(1_000)
    tracker.observe([video], 1_000)
    expect(tracker.observe([video], 0)[0].status).toBe('pending')
    tracker.observe([], 2_000)
    expect(tracker.observe([video], 3_000)[0].status).toBe('pending')
  })

  it('rejects invalid quiet periods', () => {
    expect(() => new FileStabilityTracker(0)).toThrow()
  })
})
