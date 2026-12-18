import { describe, expect, it, vi } from 'vitest'
import type { Payload } from 'payload'
import { reconcileReceipt } from './reconcile-receipt'
import { reconcileWatcherEvent } from './reconcile'

vi.mock('./reconcile', () => ({ reconcileWatcherEvent: vi.fn() }))

const event = {
  eventId: 'event-1', kind: 'video-metadata' as const,
  path: 'Raaz Ka Frame/episodes/demo/output/final.mp4',
  sizeBytes: 123, modifiedAt: '2026-12-18T00:00:00Z', sha256: 'a'.repeat(64),
}

function setup(previous = 'pending') {
  const find = vi.fn().mockResolvedValue({ docs: [{ id: 10, reconciliationStatus: previous }] })
  const update = vi.fn().mockResolvedValue({})
  const create = vi.fn().mockResolvedValue({})
  return { payload: { find, update, create } as unknown as Payload, create, update }
}

describe('watcher activity logs', () => {
  it('logs a new discovery once', async () => {
    const { payload, create } = setup()
    vi.mocked(reconcileWatcherEvent).mockResolvedValue('created')
    expect(await reconcileReceipt(payload, 'key', event)).toBe('created')
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'activity-logs',
      data: expect.objectContaining({ eventType: 'video_discovered', severity: 'info' }),
    }))
  })

  it('logs a changed render', async () => {
    const { payload, create } = setup()
    vi.mocked(reconcileWatcherEvent).mockResolvedValue('updated')
    await reconcileReceipt(payload, 'key', event)
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ eventType: 'video_updated' }),
    }))
  })

  it('does not log unchanged or ignored receipts', async () => {
    for (const outcome of ['unchanged', 'ignored'] as const) {
      const { payload, create } = setup()
      vi.mocked(reconcileWatcherEvent).mockResolvedValue(outcome)
      await reconcileReceipt(payload, 'key', event)
      expect(create).not.toHaveBeenCalled()
    }
  })

  it('does not duplicate activity for previously reconciled receipts', async () => {
    const { payload, create } = setup('created')
    vi.mocked(reconcileWatcherEvent).mockResolvedValue('unchanged')
    await reconcileReceipt(payload, 'key', event)
    expect(create).not.toHaveBeenCalled()
  })

  it('logs a reconciliation failure and preserves error behavior', async () => {
    const { payload, create, update } = setup()
    vi.mocked(reconcileWatcherEvent).mockRejectedValue(new Error('database unavailable'))
    await expect(reconcileReceipt(payload, 'key', event)).rejects.toThrow('database unavailable')
    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ reconciliationStatus: 'failed' }),
    }))
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ eventType: 'watcher_error', severity: 'error' }),
    }))
  })

  it('does not fail reconciliation when logging fails', async () => {
    const { payload, create } = setup()
    vi.mocked(reconcileWatcherEvent).mockResolvedValue('created')
    create.mockRejectedValue(new Error('activity unavailable'))
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      await expect(reconcileReceipt(payload, 'key', event)).resolves.toBe('created')
    } finally { spy.mockRestore() }
  })
})
