import type { DiscoveredVideo } from './discovery'

export type StabilityStatus = 'pending' | 'stable'
export type StabilityResult = { video: DiscoveredVideo; status: StabilityStatus }
type Observation = { sizeBytes: number; modifiedAt: string; unchangedSince: number; lastSeenAt: number }

/**
 * Stability is based on unchanged size + mtime across separate polls.
 * A single scan is never enough. This does not guarantee a video is valid
 * or approved; FFprobe validation and human approval come later.
 */
export class FileStabilityTracker {
  private readonly observations = new Map<string, Observation>()

  constructor(private readonly quietPeriodMs = 30_000) {
    if (!Number.isFinite(quietPeriodMs) || quietPeriodMs <= 0) {
      throw new Error('quietPeriodMs must be positive.')
    }
  }

  observe(videos: DiscoveredVideo[], now = Date.now()): StabilityResult[] {
    const seen = new Set<string>()
    const results: StabilityResult[] = []
    for (const video of videos) {
      const key = video.absolutePath
      if (seen.has(key)) continue
      seen.add(key)
      const prior = this.observations.get(key)
      const unchanged = prior?.sizeBytes === video.sizeBytes && prior?.modifiedAt === video.modifiedAt
      const unchangedSince = unchanged ? prior.unchangedSince : now
      const elapsed = now - unchangedSince
      const status: StabilityStatus =
        unchanged && now >= prior.lastSeenAt && elapsed >= this.quietPeriodMs ? 'stable' : 'pending'
      this.observations.set(key, {
        sizeBytes: video.sizeBytes,
        modifiedAt: video.modifiedAt,
        unchangedSince,
        lastSeenAt: now,
      })
      results.push({ video, status })
    }
    // A missing file must be observed from scratch if it reappears.
    for (const key of this.observations.keys()) {
      if (!seen.has(key)) this.observations.delete(key)
    }
    return results
  }
}
