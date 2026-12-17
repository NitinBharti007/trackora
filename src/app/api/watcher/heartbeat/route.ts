import { getPayload } from 'payload'
import config from '@payload-config'
import { authenticateHeartbeat, HEARTBEAT_MAX_BODY_BYTES, replayKey } from '../../../../lib/watcher/heartbeat'

export const runtime = 'nodejs'

const unauthorized = () => Response.json({ error: 'Unauthorized' }, { status: 401 })

/**
 * Requires WATCHER_DEVICE_SECRETS as a JSON map of deviceId -> high entropy secret.
 * Secrets never enter Payload collections or client responses.
 */
export async function POST(request: Request): Promise<Response> {
  if (request.headers.get('content-length') && Number(request.headers.get('content-length')) > HEARTBEAT_MAX_BODY_BYTES)
    return Response.json({ error: 'Request too large' }, { status: 413 })
  let body: string
  try {
    body = await request.text()
    if (Buffer.byteLength(body, 'utf8') > HEARTBEAT_MAX_BODY_BYTES)
      return Response.json({ error: 'Request too large' }, { status: 413 })
  } catch { return Response.json({ error: 'Invalid request' }, { status: 400 }) }

  const deviceId = request.headers.get('x-watcher-device') ?? ''
  let secrets: Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(process.env.WATCHER_DEVICE_SECRETS ?? '{}')
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return unauthorized()
    secrets = parsed as Record<string, unknown>
  } catch { return unauthorized() }
  const secret = Object.hasOwn(secrets, deviceId) ? secrets[deviceId] : undefined
  if (typeof secret !== 'string' || secret.length < 32) return unauthorized()
  const verified = authenticateHeartbeat({ headers: request.headers, body, secret })
  if (!verified) return unauthorized()

  try {
    const payload = await getPayload({ config })
    const devices = await payload.find({
      collection: 'watcher-devices', where: { deviceId: { equals: verified.deviceId } },
      limit: 1, depth: 0, overrideAccess: true,
    })
    const device = devices.docs[0]
    if (!device || device.status !== 'active') return unauthorized()

    // A unique DB constraint makes this insert atomic across server instances.
    // Replay is rejected even when a heartbeat update failed after nonce insertion.
    const nonceKey = replayKey(verified.deviceId, verified.nonce)
    try {
      await payload.create({
        collection: 'watcher-nonces' as never,
        data: { key: nonceKey,
          expiresAt: new Date(Date.now() + 600_000).toISOString() } as never,
        overrideAccess: true,
      })
    } catch (error) {
      // Payload may surface a unique-key conflict as a field ValidationError.
      // Only classify it as replay if that exact nonce key is already persisted.
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : ''
      const validation = error && typeof error === 'object' && 'data' in error ? error.data : undefined
      const errors = validation && typeof validation === 'object' && 'errors' in validation ? validation.errors : undefined
      const keyValidation = Array.isArray(errors) && errors.some((item: unknown) =>
        item !== null && typeof item === 'object' && 'path' in item && item.path === 'key')
      if (code === '23505' || keyValidation) {
        try {
          const existing = await payload.find({
            collection: 'watcher-nonces' as never,
            where: { key: { equals: nonceKey } },
            limit: 1, depth: 0, overrideAccess: true,
          })
          if (existing.docs.length > 0) {
            return Response.json({ error: 'Replay rejected' }, { status: 409 })
          }
        } catch (lookupError) {
          console.error('[watcher/heartbeat] Nonce lookup failed:', lookupError)
        }
      }
      console.error('[watcher/heartbeat] Nonce insertion failed:', error)
      return Response.json({ error: 'Nonce storage unavailable' }, { status: 503 })
    }
    await payload.update({
      collection: 'watcher-devices', id: device.id,
      data: { lastSeenAt: new Date().toISOString() }, overrideAccess: true,
    })
    return Response.json({ ok: true, deviceId: verified.deviceId })
  } catch {
    return Response.json({ error: 'Watcher service unavailable' }, { status: 503 })
  }
}
