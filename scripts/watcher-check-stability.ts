import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { discoverVideos, type WatcherRoot } from '../src/lib/watcher/discovery'
import { FileStabilityTracker } from '../src/lib/watcher/stability'

const configPath = process.argv[2]
if (!configPath) {
  console.error('Usage: pnpm watcher:check-stability -- watcher.config.json')
  process.exitCode = 1
} else {
  try {
    const parsed: unknown = JSON.parse(await readFile(path.resolve(configPath), 'utf8'))
    if (!Array.isArray(parsed) || !parsed.every((item) =>
      item && typeof item === 'object' &&
      typeof item.channel === 'string' && typeof item.root === 'string'
    )) throw new Error('Config must be an array of { channel, root } objects.')
    const roots = parsed as WatcherRoot[]
    const tracker = new FileStabilityTracker(30_000)
    const first = await discoverVideos(roots)
    tracker.observe(first)
    console.log('First scan complete. Waiting 30 seconds before checking for unchanged files.')
    await new Promise<void>((resolve) => setTimeout(resolve, 30_000))
    const second = await discoverVideos(roots)
    const results = tracker.observe(second)
    console.log(JSON.stringify({
      stable: results.filter((item) => item.status === 'stable').length,
      pending: results.filter((item) => item.status === 'pending').length,
      videos: results.map(({ video, status }) => ({
        channel: video.channel,
        folderKey: video.folderKey,
        relativePath: video.relativePath,
        status,
      })),
    }, null, 2))
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  }
}
