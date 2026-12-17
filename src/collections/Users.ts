import type { CollectionConfig } from 'payload'
import { isOwner } from '../lib/auth/is-owner'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Account User', plural: 'Account Users' },
  auth: true,
  admin: { useAsTitle: 'email' },
  access: {
    read: ({ req }) => isOwner(req),
    create: ({ req }) => isOwner(req),
    update: ({ req }) => isOwner(req),
    delete: ({ req }) => isOwner(req),
    admin: ({ req }) => isOwner(req),
  },
  fields: [],
}
