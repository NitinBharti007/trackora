import type { CollectionConfig } from 'payload'
import { isOwner } from '../lib/auth/is-owner'

/** Database-backed replay keys: unique insert prevents concurrent replays. */
export const WatcherNonces: CollectionConfig = {
  slug: 'watcher-nonces',
  admin: { hidden: true },
  versions: false,
  access: {
    read: ({ req }) => isOwner(req),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'key', type: 'text', required: true, unique: true, index: true, maxLength: 64 },
    { name: 'expiresAt', type: 'date', required: true, index: true },
  ],
}
