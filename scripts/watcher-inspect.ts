import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { discoverVideos, type WatcherRoot } from '../src/lib/watcher/discovery'
import { inspectVideo } from '../src/lib/watcher/metadata'

const configPath = process.argv[2]
if (!configPath) {
  console.error('Usage: pnpm watcher:inspect -- watcher.config.json')
  process.exitCode = 1
} else {
  try {
    const config: unknown = JSON.parse(await readFile(path.resolve(configPath), 'utf8'))
    if (!Array.isArray(config) || !config.every((item) =>
      item && typeof item === 'object' &&
      typeof item.channel === 'string' && typeof item.root === 'string'
    )) throw new Error('Invalid watcher config.')
    const videos = await discoverVideos(config as WatcherRoot[])
    const results: Array<Record<string, unknown>> = []
    const fingerprints = new Map<string, string>()
    for (const video of videos) {
      try {
        const metadata = await inspectVideo(video)
        const duplicateOf = fingerprints.get(metadata.sha256) ?? null
        if (!duplicateOf) fingerprints.set(metadata.sha256, video.absolutePath)
        results.push({ channel: video.channel, folderKey: video.folderKey,
          relativePath: video.relativePath, status: 'valid', ...metadata, duplicateOf })
      } catch (error) {
        results.push({ channel: video.channel, folderKey: video.folderKey,
          relativePath: video.relativePath, status: 'error', error: (error as Error).message })
      }
    }
    console.log(JSON.stringify({
      scanned: results.length,
      valid: results.filter((r) => r.status === 'valid').length,
      errors: results.filter((r) => r.status === 'error').length,
      duplicates: results.filter((r) => r.duplicateOf !== null && r.duplicateOf !== undefined).length,
      videos: results,
    }, null, 2))
    if (results.some((r) => r.status === 'error')) process.exitCode = 1
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  }
}
