import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { isOwner } from '../lib/auth/is-owner'

/**
 * Reusable defaults for manual publishing metadata.
 * Templates never overwrite manual edits to PublishingRecords.
 * Database uniqueness and template application are separate follow-up steps.
 */
export const PublishingTemplates: CollectionConfig = {
  slug: 'publishing-templates',
  admin: {
    components: { graphics: { Icon: '/components/admin/icons/PublishingTemplatesIcon' } },
    useAsTitle: 'name',
    defaultColumns: ['name', 'channel', 'platform', 'isActive', 'updatedAt'],
  },
  access: {
    read: ({ req }) => isOwner(req),
    create: ({ req }) => isOwner(req),
    update: ({ req }) => isOwner(req),
    delete: ({ req }) => isOwner(req),
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        const previous = originalDoc as
          | { platform?: string; tags?: string; descriptionTemplate?: string }
          | undefined
        const platform = data.platform ?? previous?.platform
        const tags = data.tags ?? previous?.tags
        const description = data.descriptionTemplate ?? previous?.descriptionTemplate

        if (platform === 'youtube' && typeof tags === 'string' && tags.length > 500) {
          throw new APIError('YouTube template tags must be 500 characters or fewer.', 400)
        }
        if (platform === 'facebook' && typeof description === 'string' && description.length > 400) {
          throw new APIError('Facebook template caption must be 400 characters or fewer.', 400)
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'channel', type: 'relationship', relationTo: 'channels', required: true, index: true },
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
    { name: 'name', type: 'text', required: true, maxLength: 120 },
    { name: 'isActive', type: 'checkbox', defaultValue: true },
    { name: 'descriptionTemplate', type: 'textarea' },
    { name: 'hashtags', type: 'textarea' },
    { name: 'tags', type: 'textarea', admin: { description: 'YouTube tags must not exceed 500 characters.' } },
    { name: 'pinnedComment', type: 'textarea' },
    { name: 'notes', type: 'textarea' },
  ],
}
