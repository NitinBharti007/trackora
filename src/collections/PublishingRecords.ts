import type { CollectionConfig } from 'payload'
import { isOwner } from '../lib/auth/is-owner'

/**
 * Manual publishing tracker: one record per episode and platform.
 * No automatic social publishing or MP4 uploads.
 * A unique (episode_id, platform) index must be added in the migration.
 */
export const PublishingRecords: CollectionConfig = {
  slug: 'publishing-records',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['episode', 'platform', 'status', 'scheduledAt', 'updatedAt'],
  },
  access: {
    read: ({ req }) => isOwner(req),
    create: ({ req }) => isOwner(req),
    update: ({ req }) => isOwner(req),
    delete: ({ req }) => isOwner(req),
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
    { name: 'scheduledAt', type: 'date' },
    { name: 'publishedAt', type: 'date' },
    { name: 'publishedUrl', type: 'text' },
    { name: 'notes', type: 'textarea' },
  ],
}
