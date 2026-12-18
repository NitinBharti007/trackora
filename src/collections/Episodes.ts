import type { CollectionConfig } from 'payload'
import { isOwner } from '../lib/auth/is-owner'
import { applyPublishingTemplateDefaults } from '../lib/publishing-template-defaults'

/**
 * One episode per channel and watcher folder key.
 * A unique compound database constraint will be added in the migration phase.
 */
export const Episodes: CollectionConfig = {
  slug: 'episodes',
  labels: { singular: 'Episode', plural: 'Episodes' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'channel', 'productionStage', 'status', 'updatedAt'],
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
          // Only use active templates for the exact channel and platform.
          // An ambiguous match must not silently pick an arbitrary template.
          const templates = await req.payload.find({
            collection: 'publishing-templates',
            where: {
              and: [
                { channel: { equals: channelId } },
                { platform: { equals: platform } },
                { isActive: { equals: true } },
              ],
            },
            limit: 2,
            depth: 0,
            overrideAccess: true,
            req,
          })
          if (templates.totalDocs > 1) {
            throw new Error('Multiple active publishing templates exist for this channel and platform.')
          }
          const template = templates.docs[0]
          const metadata = template
            ? applyPublishingTemplateDefaults(
                { title: doc.title },
                {
                  descriptionTemplate: template.descriptionTemplate,
                  hashtags: template.hashtags,
                  tags: template.tags,
                  pinnedComment: template.pinnedComment,
                },
              )
            : { title: doc.title }
          await req.payload.create({
            collection: 'publishing-records',
            data: {
              episode: doc.id,
              platform,
              status: doc.source === 'historical_import' ? 'unknown' : 'pending',
              ...metadata,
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
      type: 'tabs',
      tabs: [
        {
          label: 'Episode details',
          description: 'Episode information, production progress and notes.',
          fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'channel',
              type: 'relationship',
              relationTo: 'channels',
              required: true,
              index: true,
              admin: { width: '50%' },
            },
            {
              name: 'folderKey',
              type: 'text',
              required: true,
              maxLength: 200,
              index: true,
              admin: { width: '50%' },
              validate: (value: unknown) =>
                (typeof value === 'string' &&
                  value.length > 0 &&
                  !value.includes('/') &&
                  !value.includes('\\\\') &&
                  value !== '.' &&
                  value !== '..') ||
                'Use a single folder name without path separators.',
            },
          ],
        },
        {
          name: 'title',
          type: 'text',
          required: true,
          maxLength: 200,
        },
        {
          type: 'row',
          fields: [
            {
              name: 'status',
              type: 'select',
              required: true,
              defaultValue: 'detected',
              admin: { width: '33%' },
              options: [
                { label: 'Detected', value: 'detected' },
                { label: 'In review', value: 'in_review' },
                { label: 'Ready', value: 'ready' },
                { label: 'Archived', value: 'archived' },
              ],
            },
            {
              name: 'productionStage',
              type: 'select',
              required: true,
              defaultValue: 'idea',
              admin: { width: '34%', description: 'Latest completed production step.' },
              options: [
                { label: 'Idea', value: 'idea' },
                { label: 'Script', value: 'script' },
                { label: 'Voice', value: 'voice' },
                { label: 'Render', value: 'render' },
                { label: 'QA', value: 'qa' },
                { label: 'Complete', value: 'complete' },
              ],
            },
            {
              name: 'source',
              type: 'select',
              required: true,
              defaultValue: 'watcher',
              admin: { width: '33%' },
              options: [
                { label: 'Watcher', value: 'watcher' },
                { label: 'Historical import', value: 'historical_import' },
                { label: 'Manual', value: 'manual' },
              ],
            },
          ],
        },
        {
          name: 'firstDetectedAt',
          type: 'date',
          admin: { width: '50%' },
        },
        {
          name: 'notes',
          type: 'textarea',
          maxLength: 5000,
        },
          ],
        },
        {
          label: 'Publishing',
          description: 'Related platform publishing records and their independent statuses.',
          fields: [
            {
              name: 'publishingMetadataImport',
              type: 'ui',
              admin: {
                components: {
                  Field: './src/components/admin/EpisodeMetadataImport#EpisodeMetadataImport',
                },
              },
            },
            {
              name: 'publishingRecords',
              type: 'join',
              collection: 'publishing-records',
              on: 'episode',
              admin: {
                defaultColumns: ['platform', 'status', 'scheduledAt', 'publishedAt', 'updatedAt'],
              },
            },
          ],
        },
      ],
    },
  ],
}
