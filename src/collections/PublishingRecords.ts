import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { isOwner } from '../lib/auth/is-owner'

/**
 * Manual publishing tracker: one record per episode and platform.
 * No automatic social publishing or MP4 uploads.
 * A unique (episode_id, platform) index must be added in the migration.
 */
export const PublishingRecords: CollectionConfig = {
  slug: 'publishing-records',
  labels: { singular: 'Publishing Record', plural: 'Publishing Records' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['episode', 'platform', 'status', 'scheduledAt', 'publishedAt', 'updatedAt'],
    description: 'Manually track each platform separately. Scheduling and publishing here do not post to social networks.',
  },
  access: {
    read: ({ req }) => isOwner(req),
    create: ({ req }) => isOwner(req),
    update: ({ req }) => isOwner(req),
    delete: ({ req }) => isOwner(req),
  },
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, operation, req }) => {
        // A publishing record must target a platform enabled on its episode's channel.
        // Validate on create or when either relationship/platform is changed.
        if (operation === 'create' || data.episode !== undefined || data.platform !== undefined) {
          const old = originalDoc as { episode?: number | string | { id: number | string }; platform?: string } | undefined
          const episodeValue = data.episode ?? old?.episode
          const episodeId = typeof episodeValue === 'object' ? episodeValue?.id : episodeValue
          const targetPlatform = data.platform ?? old?.platform
          if (episodeId && targetPlatform) {
            const episode = await req.payload.findByID({
              collection: 'episodes', id: episodeId, depth: 0, overrideAccess: true, req,
            })
            const channelValue = episode.channel
            const channelId = typeof channelValue === 'object' ? channelValue?.id : channelValue
            const channel = await req.payload.findByID({
              collection: 'channels', id: channelId, depth: 0, overrideAccess: true, req,
            })
            if (!channel.platforms?.includes(targetPlatform as 'youtube' | 'instagram' | 'facebook')) {
              throw new APIError('This platform is not enabled for the episode channel.', 400)
            }
          }
        }
        const previous = originalDoc as
          | { platform?: string; status?: string; tags?: string; description?: string }
          | undefined
        const platform = data.platform ?? previous?.platform
        const tags = data.tags ?? previous?.tags
        const description = data.description ?? previous?.description
        const status = data.status ?? previous?.status ?? 'pending'

        if (platform === 'youtube' && typeof tags === 'string' && tags.length > 500) {
          throw new APIError('YouTube tags must be 500 characters or fewer.', 400)
        }
        if (platform === 'facebook' && typeof description === 'string' && description.length > 400) {
          throw new APIError('Facebook caption must be 400 characters or fewer.', 400)
        }
        if (status === 'scheduled' && !(data.scheduledAt ?? (originalDoc as { scheduledAt?: string } | undefined)?.scheduledAt)) {
          throw new APIError('A scheduled date is required for scheduled status.', 400)
        }
        if (status === 'published') {
          const publishedAt = data.publishedAt ?? (originalDoc as { publishedAt?: string } | undefined)?.publishedAt
          if (!publishedAt) throw new APIError('A published date is required for published status.', 400)
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'episode', type: 'relationship', relationTo: 'episodes', required: true, index: true },
    {
      name: 'platform',
      type: 'select',
      required: true,
      options: [
        { label: 'YouTube', value: 'youtube' },
        { label: 'Instagram', value: 'instagram' },
        { label: 'Facebook', value: 'facebook' },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Unknown (historical)', value: 'unknown' },
        { label: 'Pending', value: 'pending' },
        { label: 'Planned', value: 'planned' },
        { label: 'Uploaded (not yet scheduled or published)', value: 'uploaded' },
        { label: 'Scheduled', value: 'scheduled' },
        { label: 'Published', value: 'published' },
        { label: 'Skipped', value: 'skipped' },
      ],
    },
    { name: 'title', type: 'text', required: true, maxLength: 200 },
    { name: 'description', type: 'textarea' },
    { name: 'hashtags', type: 'textarea' },
    { name: 'tags', type: 'textarea', admin: { description: 'YouTube tags: maximum 500 characters.' } },
    { name: 'pinnedComment', type: 'textarea' },
    { name: 'scheduledAt', type: 'date', admin: { description: 'Required when status is Scheduled. Enter the intended publish time.' } },
    { name: 'publishedAt', type: 'date', admin: { description: 'Required when status is Published. Use the actual publication time.' } },
    { name: 'publishedUrl', type: 'text', admin: { description: 'Paste the public platform URL after publishing manually.' } },
    { name: 'notes', type: 'textarea' },
  ],
}
