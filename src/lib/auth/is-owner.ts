import type { PayloadRequest } from 'payload'

/** Deny by default until the administrator's email is configured. */
export function isOwner(req: Pick<PayloadRequest, 'user'>): boolean {
  const ownerEmail = process.env.TRACKORA_OWNER_EMAIL?.trim().toLowerCase()
  const userEmail = req.user?.email?.trim().toLowerCase()
  return Boolean(ownerEmail && userEmail && ownerEmail === userEmail)
}
