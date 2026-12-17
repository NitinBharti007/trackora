import type { CollectionConfig } from 'payload'
import { isOwner } from '../lib/auth/is-owner'

/**
 * One episode per channel and watcher folder key.
 * A unique compound database constraint will be added in the migration phase.
 */
export const Episodes: CollectionConfig = {
  slug: 'episodes',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'channel', 'status', 'updatedAt'],
  },
  access: {
    read: ({ req }) => isOwner(req),
    create: ({ req }) => isOwner(req),
    update: ({ req }) => isOwner(req),
    delete: ({ req }) => isOwner(req),
  },
  fields: [
    {
      name: 'channel',
      type: 'relationship',
      relationTo: 'channels',
      required: true,
      index: true,
    },
    {
      name: 'folderKey',
      type: 'text',
      required: true,
      maxLength: 200,
      index: true,
      validate: (value: unknown) =>
        (typeof value === 'string' &&
          value.length > 0 &&
          !value.includes('/') &&
          !value.includes('\\') &&
          value !== '.' &&
          value !== '..') ||
        'Use a single folder name without path separators.',
    },
    {
      name: 'title',
      type: 'text',
      required: true,
      maxLength: 200,
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'detected',
      options: [
        { label: 'Detected', value: 'detected' },
        { label: 'In review', value: 'in_review' },
        { label: 'Ready', value: 'ready' },
        { label: 'Archived', value: 'archived' },
      ],
    },
    {
      name: 'source',
      type: 'select',
      required: true,
      defaultValue: 'watcher',
      options: [
        { label: 'Watcher', value: 'watcher' },
        { label: 'Historical import', value: 'historical_import' },
        { label: 'Manual', value: 'manual' },
      ],
    },
    {
      name: 'firstDetectedAt',
      type: 'date',
    },
    {
      name: 'notes',
      type: 'textarea',
      maxLength: 5000,
    },
  ],
}
