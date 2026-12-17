import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { AutomaticWatcher } from '../src/lib/watcher/automatic'
import type { WatcherRoot } from '../src/lib/watcher/discovery'

const configPath = process.argv[2]
if (!configPath) {
  console.error('Usage: pnpm watcher:auto -- <absolute-path-to-watcher-config.json>')
  process.exit(1)
}
const deviceId = process.env.WATCHER_DEVICE_ID ?? ''
const secret = process.env.WATCHER_DEVICE_SECRET ?? ''
const baseUrl = process.env.WATCHER_SERVER_URL ?? 'http://localhost:3000'
const queuePath = process.env.WATCHER_QUEUE_PATH ?? path.resolve('.watcher-private/queue.json')
const statePath = process.env.WATCHER_STATE_PATH ?? path.resolve('.watcher-private/state.json')
const intervalMs = Number(process.env.WATCHER_POLL_INTERVAL_MS ?? 30_000)
if (!/^[a-zA-Z0-9_-]{8,100}$/.test(deviceId) || secret.length < 32 ||
    !Number.isInteger(intervalMs) || intervalMs < 30_000) {
  console.error('Set WATCHER_DEVICE_ID, WATCHER_DEVICE_SECRET (32+ characters), and poll interval >= 30000ms.')
  process.exit(1)
}
const parsed: unknown = JSON.parse((await readFile(path.resolve(configPath), 'utf8')).replace(/^\uFEFF/, ''))
if (!Array.isArray(parsed) || !parsed.every((item) =>
  item && typeof item === 'object' && typeof item.channel === 'string' &&
  typeof item.root === 'string' &&
  (item.layout === undefined || ['output', 'direct', 'numbered-videos'].includes(item.layout))
)) throw new Error('Watcher config must be an array of {channel, root, layout?}.')
const watcher = await AutomaticWatcher.open({
  roots: parsed as WatcherRoot[], statePath, queuePath, baseUrl, deviceId, secret,
})
console.log('Watcher started. Read-only MP4 scan; metadata-only delivery. Ctrl+C to stop.')
let stopping = false
process.on('SIGINT', () => { stopping = true })
process.on('SIGTERM', () => { stopping = true })
while (!stopping) {
  try {
    console.log(new Date().toISOString(), JSON.stringify(await watcher.cycle()))
  } catch (error) {
    console.error('Watcher cycle failed; local queue retained:', (error as Error).message)
  }
  if (!stopping) await new Promise<void>((resolve) => setTimeout(resolve, intervalMs))
}
