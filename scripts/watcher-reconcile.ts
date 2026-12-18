import { getPayload } from 'payload'
import { existsSync, readFileSync } from 'node:fs'

function loadLocalEnv() {
  for (const name of ['.env', '.env.local']) {
    if (!existsSync(name)) continue
    for (const line of readFileSync(name, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
      if (!match || process.env[match[1]] !== undefined) continue
      const value = match[2].trim()
      process.env[match[1]] = value.replace(/^([\"'])(.*)\1$/, '$2')
    }
  }
}
import { reconcileReceipt } from '../src/lib/watcher/reconcile-receipt'
import type { WatcherEvent } from '../src/lib/watcher/events'

// Read-only by default. --apply explicitly creates missing episodes/candidates.
const apply = process.argv.includes('--apply')
loadLocalEnv()
const { default: config } = await import('../src/payload.config')
const payload = await getPayload({ config })
const channels = await payload.find({ collection: 'channels', limit: 100, depth: 0, overrideAccess: true })
console.log('Configured channels:', channels.docs.map((c) => ({ name: c.name, status: c.status })))
const counts = { receipts: 0, created: 0, updated: 0, unchanged: 0, ignored: 0, errors: 0 }
let page = 1
try {
  while (true) {
    const result = await payload.find({
      collection: 'watcher-events' as never,
      page, limit: 100, sort: 'createdAt', depth: 0, overrideAccess: true,
    })
    for (const doc of result.docs) {
      const item = doc as unknown as Record<string, unknown>
      counts.receipts++
      const event: WatcherEvent = {
        eventId: String(item.eventId), kind: 'video-metadata',
        path: String(item.path), sizeBytes: Number(item.sizeBytes),
        modifiedAt: String(item.modifiedAt), sha256: String(item.sha256),
      }
      if (!apply) {
        console.log('[DRY RUN]', event.path)
        continue
      }
      try {
        const outcome = await reconcileReceipt(payload, String(item.key), event)
        counts[outcome]++
        console.log('[' + outcome + ']', event.path)
      } catch (error) {
        counts.errors++
        console.error('[ERROR]', event.path, error)
      }
    }
    if (!result.hasNextPage) break
    page++
  }
  console.log('Summary:', counts)
  if (!apply) console.log('Dry run only. Use --apply to reconcile stored receipts after confirming channel names.')
  if (counts.errors) process.exitCode = 1
} finally {
  // CLI exits naturally after the final query.
}
