import type { CollectionConfig } from 'payload'
import { isOwner } from '../lib/auth/is-owner'

/**
 * Owner-managed registry of local watcher installations.
 * Authentication credentials are intentionally not stored here.
 */
export const WatcherDevices: CollectionConfig = {
  slug: 'watcher-devices',
  labels: { singular: 'Watcher Device', plural: 'Watcher Devices' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'deviceId', 'status', 'lastSeenAt', 'updatedAt'],
    description: 'Computers registered for future local folder monitoring. Registration does not start a watcher.',
  },
  access: {
    read: ({ req }) => isOwner(req),
    create: ({ req }) => isOwner(req),
    update: ({ req }) => isOwner(req),
    delete: ({ req }) => isOwner(req),
  },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 100, label: 'Device Name' },
    {
      name: 'deviceId', type: 'text', required: true, unique: true, index: true,
      label: 'Device Identifier', maxLength: 100,
      admin: { description: 'Stable non-secret identifier. Do not enter a password or API token.' },
      validate: (value: unknown) =>
        (typeof value === 'string' && /^[a-zA-Z0-9_-]{8,100}$/.test(value)) ||
        'Use 8–100 letters, numbers, underscores or hyphens.',
    },
    { name: 'status', type: 'select', required: true, defaultValue: 'inactive',
      options: [
        { label: 'Inactive', value: 'inactive' },
        { label: 'Active', value: 'active' },
        { label: 'Revoked', value: 'revoked' },
      ],
      admin: { description: 'Owner-controlled registration state; not a live connectivity indicator.' },
    },
    { name: 'lastSeenAt', type: 'date', index: true, label: 'Last Seen',
      admin: { readOnly: true, description: 'Reserved for authenticated watcher heartbeats in Phase 2.' },
    },
    { name: 'notes', type: 'textarea', maxLength: 1000 },
  ],
}
