import type { CollectionConfig } from 'payload'
import { isOwner } from '../lib/auth/is-owner'

/** Immutable event receipts. Unique event key is device-scoped and survives restarts. */
export const WatcherEvents: CollectionConfig = {
  slug: 'watcher-events',
  labels: { singular: 'Watcher Receipt', plural: 'Watcher Receipts' },
  admin: { useAsTitle: 'path', defaultColumns: ['path', 'deviceId', 'createdAt'] },
  versions: false,
  access: {
    read: ({ req }) => isOwner(req),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'key', type: 'text', required: true, unique: true, index: true, maxLength: 64 },
    { name: 'deviceId', type: 'text', required: true, index: true, maxLength: 100 },
    { name: 'eventId', type: 'text', required: true, maxLength: 128 },
    { name: 'path', type: 'text', required: true, maxLength: 2048 },
    { name: 'sizeBytes', type: 'number', required: true, min: 0 },
    { name: 'modifiedAt', type: 'date', required: true },
    { name: 'sha256', type: 'text', required: true, maxLength: 64 },
  ],
}
