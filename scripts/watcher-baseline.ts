import { mkdir, open, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { discoverVideos, type WatcherRoot } from '../src/lib/watcher/discovery'

const configPath = process.argv[2]
if (!configPath) {
  console.error('Usage: pnpm watcher:baseline -- watcher.config.json')
  process.exit(1)
}
const statePath = path.resolve(process.env.WATCHER_STATE_PATH ?? '.watcher-private/state.json')
const queuePath = path.resolve(process.env.WATCHER_QUEUE_PATH ?? '.watcher-private/queue.json')
if (statePath === queuePath) throw new Error('State and queue paths must differ.')
const raw = (await readFile(path.resolve(configPath), 'utf8')).replace(/^\uFEFF/, '')
const parsed: unknown = JSON.parse(raw)
if (!Array.isArray(parsed) || parsed.length === 0 || !parsed.every((item) =>
  item && typeof item === 'object' && typeof item.channel === 'string' &&
  typeof item.root === 'string' &&
  (item.layout === undefined || ['output', 'direct', 'numbered-videos'].includes(item.layout))
)) throw new Error('Watcher config must be a nonempty array of {channel, root, layout?}.')
const roots = parsed as WatcherRoot[]
if (new Set(roots.map((root) => root.channel)).size !== roots.length)
  throw new Error('Duplicate channel names are not allowed.')
for (const root of roots) {
  const info = await stat(root.root)
  if (!info.isDirectory()) throw new Error('Not a directory: ' + root.root)
}
// Never overwrite existing state: it may contain already-delivered revisions.
try {
  await stat(statePath)
  throw new Error('State already exists: ' + statePath + '. Baseline refused; keep existing watcher state.')
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
}
const videos = await discoverVideos(roots)
const seen: Record<string, string> = Object.create(null) as Record<string, string>
for (const video of videos) {
  const identity = JSON.stringify([video.channel, video.relativePath])
  seen[identity] = JSON.stringify([video.sizeBytes, video.modifiedAt])
}
await mkdir(path.dirname(statePath), { recursive: true })
const handle = await open(statePath, 'wx', 0o600)
try {
  await handle.writeFile(JSON.stringify(seen, null, 2), 'utf8')
  await handle.sync()
} finally {
  await handle.close()
}
console.log('Baseline complete:', videos.length, 'existing MP4 revisions marked as seen across', roots.length, 'channels.')
console.log('State:', statePath)
console.log('No videos inspected, uploaded, or changed. No API events sent. Future revisions will be processed.')
