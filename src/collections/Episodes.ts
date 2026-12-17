import type { CollectionConfig } from 'payload'
import { isOwner } from '../lib/auth/is-owner'

/**
 * One episode per channel and watcher folder key.
 * A unique compound database constraint will be added in the migration phase.
 */
export const Episodes: CollectionConfig = {
  slug: 'episodes',
  admin: {
    components: { graphics: { Icon: '/components/admin/icons/EpisodesIcon' } },
    useAsTitle: 'title',
    defaultColumns: ['title', 'channel', 'status', 'updatedAt'],
  },
  access: {
    read: ({ req }) => isOwner(req),
    create: ({ req }) => isOwner(req),
    update: ({ req }) => isOwner(req),
    delete: ({ req }) => isOwner(req),
  },
  hooks: {
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create') return doc
        // Only initialize platforms enabled for this channel.
        const channelId = typeof doc.channel === 'object' ? doc.channel?.id : doc.channel
        const channel = await req.payload.findByID({
          collection: 'channels',
          id: channelId,
          depth: 0,
          overrideAccess: true,
          req,
        })
        const platforms = channel.platforms ?? []
        for (const platform of platforms) {
          const existing = await req.payload.find({
            collection: 'publishing-records',
            where: { and: [
              { episode: { equals: doc.id } },
              { platform: { equals: platform } },
            ] },
            limit: 1,
            depth: 0,
            overrideAccess: true,
            req,
          })
          if (existing.totalDocs > 0) continue
          await req.payload.create({
            collection: 'publishing-records',
            data: {
              episode: doc.id,
              platform,
              status: doc.source === 'historical_import' ? 'unknown' : 'pending',
              title: doc.title,
            },
            overrideAccess: true,
            req,
          })
        }
        return doc
      },
    ],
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
