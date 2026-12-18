import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { isOwner } from '../lib/auth/is-owner'

/**
 * Stores metadata for local video files. Never upload MP4 bytes to Payload.
 * Final approval is checked on writes and guarded by a database-level unique index.
 */
export const VideoVersions: CollectionConfig = {
  slug: 'video-versions',
  labels: { singular: 'Video Version', plural: 'Video Versions' },
  admin: {
    useAsTitle: 'fileName',
    defaultColumns: ['fileName', 'episode', 'approvalStatus', 'fileStatus', 'durationSeconds', 'updatedAt'],
    description: 'Review local video metadata and approve only the verified final version. No media is uploaded.',
  },
  access: {
    read: ({ req }) => isOwner(req),
    create: ({ req }) => isOwner(req),
    update: ({ req }) => isOwner(req),
    delete: ({ req }) => isOwner(req),
  },
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, req }) => {
        const previous = originalDoc as
          | { id?: number | string; fingerprint?: string; approvalStatus?: string; episode?: number | { id: number } }
          | undefined
        const oldEpisode = previous?.episode
        const episode = data.episode ?? (typeof oldEpisode === 'object' ? oldEpisode.id : oldEpisode)
        const fingerprintChanged =
          previous?.fingerprint !== undefined &&
          data.fingerprint !== undefined &&
          data.fingerprint !== previous.fingerprint

        // A changed approved file must be explicitly approved again.
        if (fingerprintChanged && previous?.approvalStatus === 'approved') {
          if (data.approvalStatus === 'approved') {
            throw new APIError('File changed: save it for reapproval before approving again.', 400)
          }
          data.approvalStatus = 'reapproval_required'
        }

        const status = data.approvalStatus ?? previous?.approvalStatus ?? 'candidate'
        if (status === 'approved') {
          const fileStatus = data.fileStatus ?? (originalDoc as { fileStatus?: string } | undefined)?.fileStatus ?? 'available'
          if (fileStatus !== 'available') throw new APIError('A missing file cannot be approved.', 400)
          if (!episode) throw new APIError('An episode is required for approval.', 400)
          const existing = await req.payload.find({
            collection: 'video-versions',
            where: {
              and: [
                { episode: { equals: episode } },
                { approvalStatus: { equals: 'approved' } },
                ...(previous?.id ? [{ id: { not_equals: previous.id } }] : []),
              ],
            },
            limit: 1,
            depth: 0,
            overrideAccess: true,
            req,
          })
          if (existing.totalDocs > 0) {
            throw new APIError('This episode already has an approved final version.', 409)
          }
        }
        return data
      },
    ],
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
    { name: 'localPath', type: 'text', required: true, admin: { description: 'Private local reference; never a public URL.', readOnly: true } },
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
      admin: { description: 'Set Approved final only after checking the local MP4, audio, subtitles and ending. Missing files cannot be approved.' },
      options: [
        { label: 'Candidate', value: 'candidate' },
        { label: 'Approved final', value: 'approved' },
        { label: 'Reapproval required', value: 'reapproval_required' },
      ],
    },
  ],
}
