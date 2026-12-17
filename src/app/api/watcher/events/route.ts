import { getPayload } from 'payload'
import config from '@payload-config'
import { authenticateWatcherEvent, eventKey, WATCHER_EVENT_MAX_BODY_BYTES } from '../../../../lib/watcher/events'
import { replayKey } from '../../../../lib/watcher/heartbeat'
import { reconcileWatcherEvent } from '../../../../lib/watcher/reconcile'

export const runtime = 'nodejs'

const unauthorized = () => Response.json({ error: 'Unauthorized' }, { status: 401 })

export async function POST(request: Request): Promise<Response> {
  if (Number(request.headers.get('content-length') ?? 0) > WATCHER_EVENT_MAX_BODY_BYTES)
    return Response.json({ error: 'Request too large' }, { status: 413 })
  let body: string
  try {
    body = await request.text()
    if (Buffer.byteLength(body, 'utf8') > WATCHER_EVENT_MAX_BODY_BYTES)
      return Response.json({ error: 'Request too large' }, { status: 413 })
  } catch { return Response.json({ error: 'Invalid request' }, { status: 400 }) }

  const deviceId = request.headers.get('x-watcher-device') ?? ''
  let secrets: Record<string, unknown>
  try {
    const value: unknown = JSON.parse(process.env.WATCHER_DEVICE_SECRETS ?? '{}')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return unauthorized()
    secrets = value as Record<string, unknown>
  } catch { return unauthorized() }
  const secret = Object.hasOwn(secrets, deviceId) ? secrets[deviceId] : undefined
  if (typeof secret !== 'string' || secret.length < 32) return unauthorized()
  const verified = authenticateWatcherEvent({ headers: request.headers, body, secret })
  if (!verified) return unauthorized()

  try {
    const payload = await getPayload({ config })
    const devices = await payload.find({
      collection: 'watcher-devices', where: { deviceId: { equals: verified.deviceId } },
      limit: 1, depth: 0, overrideAccess: true,
    })
    if (!devices.docs[0] || devices.docs[0].status !== 'active') return unauthorized()

    // Replay nonces are unique across server instances. A new nonce is
    // required for every retry, even when the event ID stays the same.
    try {
      await payload.create({
        collection: 'watcher-nonces' as never,
        data: { key: replayKey(verified.deviceId, verified.nonce),
          expiresAt: new Date(Date.now() + 600_000).toISOString() } as never,
        overrideAccess: true,
      })
    } catch {
      return Response.json({ error: 'Nonce already used or unavailable' }, { status: 409 })
    }

    const key = eventKey(verified.deviceId, verified.event.eventId)
    const existing = await payload.find({
      collection: 'watcher-events' as never,
      where: { key: { equals: key } }, limit: 1, depth: 0, overrideAccess: true,
    })
    if (existing.docs.length) {
      let reconciliation: Awaited<ReturnType<typeof reconcileWatcherEvent>>
      try { reconciliation = await reconcileWatcherEvent(payload, verified.event) }
      catch { return Response.json({ error: 'Episode reconciliation unavailable' }, { status: 503 }) }
      return Response.json({ ok: true, eventId: verified.event.eventId, duplicate: true, reconciliation })
    }
    try {
      await payload.create({
        collection: 'watcher-events' as never,
        data: { key, deviceId: verified.deviceId, ...verified.event } as never,
        overrideAccess: true,
      })
    } catch {
      // A concurrent request may have inserted the same unique event key.
      // Only acknowledge if the record actually exists.
      const persisted = await payload.find({
        collection: 'watcher-events' as never,
        where: { key: { equals: key } }, limit: 1, depth: 0, overrideAccess: true,
      })
      if (!persisted.docs.length) return Response.json({ error: 'Storage unavailable' }, { status: 503 })
      let reconciliation: Awaited<ReturnType<typeof reconcileWatcherEvent>>
      try { reconciliation = await reconcileWatcherEvent(payload, verified.event) }
      catch { return Response.json({ error: 'Episode reconciliation unavailable' }, { status: 503 }) }
      return Response.json({ ok: true, eventId: verified.event.eventId, duplicate: true, reconciliation })
    }
    let reconciliation: Awaited<ReturnType<typeof reconcileWatcherEvent>>
      try { reconciliation = await reconcileWatcherEvent(payload, verified.event) }
    catch { return Response.json({ error: 'Episode reconciliation unavailable' }, { status: 503 }) }
    return Response.json({ ok: true, eventId: verified.event.eventId, duplicate: false, reconciliation })
  } catch {
    return Response.json({ error: 'Watcher service unavailable' }, { status: 503 })
  }
}
