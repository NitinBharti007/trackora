import type { CollectionConfig } from 'payload'
import { isOwner } from '../lib/auth/is-owner'

/**
 * Stores metadata for local video files. Never upload MP4 bytes to Payload.
 * Final approval rules and fingerprint changes will be enforced in a later step.
 */
export const VideoVersions: CollectionConfig = {
  slug: 'video-versions',
  admin: {
    useAsTitle: 'fileName',
    defaultColumns: ['fileName', 'episode', 'fileStatus', 'approvalStatus', 'updatedAt'],
  },
  access: {
    read: ({ req }) => isOwner(req),
    create: ({ req }) => isOwner(req),
    update: ({ req }) => isOwner(req),
    delete: ({ req }) => isOwner(req),
  },
  fields: [
    {
      name: 'episode',
      type: 'relationship',
      relationTo: 'episodes',
      required: true,
      index: true,
    },
    { name: 'fileName', type: 'text', required: true, maxLength: 255 },
    { name: 'localPath', type: 'text', required: true, admin: { description: 'Private local reference; never a public URL.' } },
    { name: 'fingerprint', type: 'text', required: true, index: true, maxLength: 256 },
    { name: 'fileSizeBytes', type: 'number', min: 0 },
    { name: 'durationSeconds', type: 'number', min: 0 },
    { name: 'width', type: 'number', min: 1 },
    { name: 'height', type: 'number', min: 1 },
    {
      name: 'fileStatus',
      type: 'select',
      required: true,
      defaultValue: 'available',
      options: [
        { label: 'Available', value: 'available' },
        { label: 'Missing', value: 'missing' },
      ],
    },
    {
      name: 'approvalStatus',
      type: 'select',
      required: true,
      defaultValue: 'candidate',
      options: [
        { label: 'Candidate', value: 'candidate' },
        { label: 'Approved final', value: 'approved' },
        { label: 'Reapproval required', value: 'reapproval_required' },
      ],
    },
  ],
}
