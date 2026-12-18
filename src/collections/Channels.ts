import type { CollectionConfig } from 'payload'
import { isOwner } from '../lib/auth/is-owner'

export const Channels: CollectionConfig = {
  slug: 'channels',
  labels: { singular: 'Channel', plural: 'Channels' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'status', 'updatedAt'],
  },
  access: {
    read: ({ req }) => isOwner(req),
    create: ({ req }) => isOwner(req),
    update: ({ req }) => isOwner(req),
    delete: ({ req }) => isOwner(req),
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Channel details',
          description: 'Manage this channel’s own settings and connected platforms.',
          fields: [
    
        {
          name: 'name',
          type: 'text',
          required: true,
          maxLength: 100,
        },
        {
          name: 'slug',
          type: 'text',
          required: true,
          unique: true,
          index: true,
          maxLength: 100,
          validate: (value: unknown) =>
            (typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) ||
            'Use lowercase letters, numbers and single hyphens only.',
        },
        {
          name: 'platforms',
          type: 'select',
          hasMany: true,
          required: true,
          options: [
            { label: 'YouTube', value: 'youtube' },
            { label: 'Instagram', value: 'instagram' },
            { label: 'Facebook', value: 'facebook' },
          ],
        },
        {
          name: 'description',
          type: 'textarea',
          maxLength: 1000,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'active',
          options: [
            { label: 'Active', value: 'active' },
            { label: 'Paused', value: 'paused' },
            { label: 'Archived', value: 'archived' },
          ],
        },
          ],
        },
        {
          label: 'Publishing templates',
          description: 'Reusable publishing defaults linked to this channel.',
          fields: [
            {
              name: 'publishingTemplates',
              type: 'join',
              collection: 'publishing-templates',
              on: 'channel',
              admin: {
                defaultColumns: ['name', 'platform', 'isActive', 'updatedAt'],
              },
            },
          ],
        },
        {
          label: 'Episodes',
          description: 'Related episodes linked to this channel. These records are managed separately.',
          fields: [
        {
          name: 'episodes',
          type: 'join',
          collection: 'episodes',
          on: 'channel',
          admin: {
            defaultColumns: ['title', 'productionStage', 'status', 'updatedAt'],
            description: 'Episodes belonging to this channel. Open an episode to manage its publishing status.',
          },
        },
          ],
        },
      ],
    },
  ],
}
