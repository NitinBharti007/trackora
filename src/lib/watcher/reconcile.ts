import path from 'node:path'
import type { Payload } from 'payload'
import type { WatcherEvent } from './events'

export type ReconcileOutcome = 'created' | 'updated' | 'unchanged' | 'ignored'

/**
 * Reconcile a persisted, authenticated watcher receipt with its episode.
 * Never infer a channel from a partial name, approve a render, or publish it.
 * Unknown channel/path events stay as receipts for manual investigation.
 */
export async function reconcileWatcherEvent(payload: Payload, event: WatcherEvent): Promise<ReconcileOutcome> {
  const parts = event.path.split('/')
  if (parts.length < 4 || parts.some((part) => !part || part === '.' || part === '..' || part.includes('\\'))) return 'ignored'
  const channelName = parts[0]
  // Watcher folder labels and existing CMS display names are not always identical.
  // Only this explicit alias is allowed; never fuzzy-match unrelated channels.
  const channelDisplayName = channelName === 'Wobble & Dot' ? 'Wobble and Dot' : channelName
  const channels = await payload.find({
    collection: 'channels', where: { name: { equals: channelDisplayName } },
    limit: 2, depth: 0, overrideAccess: true,
  })
  if (channels.totalDocs !== 1) {
    console.warn('[watcher] Episode reconciliation skipped: exact channel name not uniquely found:', channelName)
    return 'ignored'
  }
  const channel = channels.docs[0]
  if (channel.status !== 'active') {
    console.warn('[watcher] Episode reconciliation skipped: channel is not active:', channelName)
    return 'ignored'
  }

  let folderKey: string
  if (channelDisplayName === 'Raaz Ka Frame' || channelDisplayName === 'GathaDrishya') {
    if (parts[1] !== 'episodes' || parts.length !== 5 || parts[3] !== 'output') return 'ignored'
    folderKey = parts[2]
  } else if (channelDisplayName === 'TumbleLens') {
    if (parts[1] !== 'episodes' || parts.length !== 4) return 'ignored'
    folderKey = parts[2]
  } else if (channelDisplayName === 'Wobble and Dot') {
    if (parts[1] !== 'Videos' || parts.length !== 4 || !/^\d+$/.test(parts[2])) return 'ignored'
    folderKey = parts[2]
  }
  else return 'ignored'
  const fileName = parts.at(-1)!
  if (!/\.mp4$/i.test(fileName) || fileName.length > 255 || folderKey.length > 200 ||
      /(^|[_\-.])(preview|watermarked|sample|test)([_\-.]|$)/i.test(fileName)) return 'ignored'

  const found = await payload.find({
    collection: 'episodes',
    where: { and: [{ channel: { equals: channel.id } }, { folderKey: { equals: folderKey } }] },
    limit: 2, depth: 0, overrideAccess: true,
  })
  if (found.totalDocs > 1) throw new Error('Duplicate episode folder keys; manual reconciliation required.')
  let episode = found.docs[0]
  if (!episode) {
    episode = await payload.create({
      collection: 'episodes',
      data: {
        channel: channel.id, folderKey,
        title: folderKey.replace(/[_-]+/g, ' ').slice(0, 200),
        status: 'detected', source: 'watcher', productionStage: 'idea',
        firstDetectedAt: new Date().toISOString(),
      },
      overrideAccess: true,
    })
  }
  const fingerprint = event.sha256.toLowerCase()
  const existing = await payload.find({
    collection: 'video-versions',
    where: { and: [
      { episode: { equals: episode.id } },
      { localPath: { equals: event.path } },
      { fingerprint: { equals: fingerprint } },
    ] },
    limit: 1, depth: 0, overrideAccess: true,
  })
  if (existing.docs.length) return 'unchanged'

  // Never overwrite an approved version or change its fingerprint.
  // A changed render creates a separate candidate awaiting explicit review.
  await payload.create({
    collection: 'video-versions',
    data: {
      episode: episode.id,
      fileName: path.posix.basename(event.path),
      localPath: event.path,
      fingerprint,
      fileSizeBytes: event.sizeBytes,
      fileStatus: 'available',
      approvalStatus: 'candidate',
    },
    overrideAccess: true,
  })
  return found.docs.length ? 'updated' : 'created'
}
