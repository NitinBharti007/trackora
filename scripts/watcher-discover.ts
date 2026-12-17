import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { discoverVideos, type WatcherRoot } from '../src/lib/watcher/discovery'

const configPath = process.argv[2]
if (!configPath) {
  console.error('Usage: pnpm watcher:discover -- <absolute-path-to-config.json>')
  process.exitCode = 1
} else {
  try {
    const parsed: unknown = JSON.parse(await readFile(path.resolve(configPath), 'utf8'))
    if (!Array.isArray(parsed) || !parsed.every((item) =>
      item && typeof item === 'object' &&
      typeof item.channel === 'string' && typeof item.root === 'string'
    )) throw new Error('Config must be an array of { channel, root } objects.')
    const videos = await discoverVideos(parsed as WatcherRoot[])
    console.log(JSON.stringify({ count: videos.length, videos }, null, 2))
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  }
}
