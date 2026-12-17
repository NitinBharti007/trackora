import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { discoverVideos, type WatcherRoot, type DiscoveredVideo } from './discovery'
import { FileStabilityTracker } from './stability'
import { inspectVideo } from './metadata'
import { WatcherQueue } from './queue'
import { deliverWatcherQueue, type WatcherDeliveryPayload } from './delivery'

type Seen = Record<string, string>
export type WatcherCycleResult = { scanned: number; stable: number; queued: number; skipped: number; errors: number; delivered: number; failed: number; deferred: number }
export type AutomaticWatcherOptions = {
  roots: WatcherRoot[]
  statePath: string
  queuePath: string
  baseUrl: string
  deviceId: string
  secret: string
  quietPeriodMs?: number
  fetchImpl?: typeof fetch
  inspect?: typeof inspectVideo
  now?: () => number
}

/** One instance owns the queue and state files; never run two watchers for the same paths. */
export class AutomaticWatcher {
  private readonly tracker: FileStabilityTracker
  private readonly queue: WatcherQueue<WatcherDeliveryPayload>
  private readonly seen: Seen
  private readonly now: () => number
  private constructor(private readonly options: AutomaticWatcherOptions, queue: WatcherQueue<WatcherDeliveryPayload>, seen: Seen) {
    this.queue = queue
    this.seen = seen
    this.now = options.now ?? Date.now
    this.tracker = new FileStabilityTracker(options.quietPeriodMs ?? 30_000)
  }
  static async open(options: AutomaticWatcherOptions): Promise<AutomaticWatcher> {
    if (path.resolve(options.statePath) === path.resolve(options.queuePath)) throw new Error('Queue and state paths must differ.')
    const queue = await WatcherQueue.open<WatcherDeliveryPayload>(options.queuePath)
    let seen: Seen = Object.create(null) as Seen
    try {
      const parsed: unknown = JSON.parse(await readFile(options.statePath, 'utf8'))
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
          !Object.entries(parsed).every(([key, value]) => key.length < 4096 && typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)))
        throw new Error('Invalid watcher state file.')
      seen = Object.assign(Object.create(null) as Seen, parsed)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    return new AutomaticWatcher(options, queue, seen)
  }
  private async saveState(): Promise<void> {
    await mkdir(path.dirname(this.options.statePath), { recursive: true })
    const tmp = this.options.statePath + '.' + randomUUID() + '.tmp'
    await writeFile(tmp, JSON.stringify(this.seen, null, 2), { encoding: 'utf8', mode: 0o600 })
    await rename(tmp, this.options.statePath)
  }
  async cycle(): Promise<WatcherCycleResult> {
    const videos = await discoverVideos(this.options.roots)
    const stable = this.tracker.observe(videos, this.now()).filter((item) => item.status === 'stable')
    const result: WatcherCycleResult = { scanned: videos.length, stable: stable.length, queued: 0, skipped: 0, errors: 0, delivered: 0, failed: 0, deferred: 0 }
    for (const { video } of stable) {
      const identity = JSON.stringify([video.channel, video.relativePath])
      const revision = JSON.stringify([video.sizeBytes, video.modifiedAt])
      if (this.seen[identity] === revision) { result.skipped++; continue }
      try {
        const metadata = await (this.options.inspect ?? inspectVideo)(video)
        const id = createHash('sha256').update(JSON.stringify([identity, revision, metadata.sha256])).digest('hex')
        const payload: WatcherDeliveryPayload = {
          kind: 'video-metadata',
          // Relative path with channel prefix; never transmit absolute filesystem paths.
          path: video.channel + '/' + video.relativePath.replace(/\\/g, '/'),
          sizeBytes: metadata.sizeBytes,
          modifiedAt: video.modifiedAt,
          sha256: metadata.sha256,
        }
        if (payload.path.length > 2048) throw new Error('Watcher path exceeds API limit.')
        await this.queue.enqueue(payload, id)
        this.seen[identity] = revision
        await this.saveState()
        result.queued++
      } catch (error) {
        result.errors++
        console.error('Watcher inspection/queue failed:', video.channel, video.relativePath, (error as Error).message)
      }
    }
    const delivered = await deliverWatcherQueue({
      queue: this.queue, baseUrl: this.options.baseUrl, deviceId: this.options.deviceId,
      secret: this.options.secret, fetchImpl: this.options.fetchImpl, now: this.now,
    })
    result.delivered = delivered.delivered
    result.failed = delivered.failed
    result.deferred = delivered.deferred
    return result
  }
}
