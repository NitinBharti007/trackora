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
  const id = (receipt.docs[0] as unknown as { id: number | string }).id
  try {
    const outcome = await reconcileWatcherEvent(payload, event)
    await payload.update({
      collection: 'watcher-events' as never, id,
      data: { reconciliationStatus: outcome, reconciledAt: new Date().toISOString(), reconciliationError: '' } as never,
      overrideAccess: true,
    })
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
    throw error
  }
}
