import type { Payload } from 'payload'
import type { WatcherEvent } from './events'
import { reconcileWatcherEvent, type ReconcileOutcome } from './reconcile'

/** Persist the outcome on the immutable delivery receipt; event metadata stays untouched. */
export async function reconcileReceipt(payload: Payload, key: string, event: WatcherEvent): Promise<ReconcileOutcome> {
  const receipt = await payload.find({
    collection: 'watcher-events' as never, where: { key: { equals: key } },
    limit: 1, depth: 0, overrideAccess: true,
  })
  if (!receipt.docs[0]) throw new Error('Watcher receipt not found')
  const stored = receipt.docs[0] as unknown as { id: number | string; reconciliationStatus?: string; deviceId?: string }
  const id = stored.id
  const alreadyLogged = stored.reconciliationStatus === 'created' || stored.reconciliationStatus === 'updated' || stored.reconciliationStatus === 'failed'
  try {
    const outcome = await reconcileWatcherEvent(payload, event)
    await payload.update({
      collection: 'watcher-events' as never, id,
      data: { reconciliationStatus: outcome, reconciledAt: new Date().toISOString(), reconciliationError: '' } as never,
      overrideAccess: true,
    })
    // Emit only meaningful transitions, not every retry or unchanged scan.
    // Activity logging is best-effort: a logging outage must not reprocess a video.
    if (!alreadyLogged && (outcome === 'created' || outcome === 'updated')) {
      await writeActivity(payload, {
        eventType: outcome === 'created' ? 'video_discovered' : 'video_updated',
        severity: 'info',
        message: `${outcome === 'created' ? 'Video discovered' : 'New render detected'}: ${event.path.slice(0, 420)}`,
      })
    }
    return outcome
  } catch (error) {
    try {
      await payload.update({
        collection: 'watcher-events' as never, id,
        data: {
          reconciliationStatus: 'failed',
          reconciledAt: new Date().toISOString(),
          reconciliationError: error instanceof Error ? error.message.slice(0, 500) : 'Unknown reconciliation error',
        } as never,
        overrideAccess: true,
      })
    } catch (statusError) {
      console.error('[watcher] Could not persist reconciliation failure', statusError)
    }
    if (!alreadyLogged) {
      await writeActivity(payload, {
        eventType: 'watcher_error', severity: 'error',
        message: `Watcher reconciliation failed for ${event.path.slice(0, 300)}: ${error instanceof Error ? error.message.slice(0, 120) : 'Unknown error'}`,
      })
    }
    throw error
  }
}

/** Activity logs are operational history, never a prerequisite for reconciliation. */
async function writeActivity(payload: Payload, data: {
  eventType: 'video_discovered' | 'video_updated' | 'watcher_error'
  severity: 'info' | 'error'
  message: string
}): Promise<void> {
  try {
    await payload.create({ collection: 'activity-logs', data, overrideAccess: true })
  } catch (error) {
    console.error('[watcher] Activity log write failed', error)
  }
}
