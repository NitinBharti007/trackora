import type { CollectionConfig } from 'payload'
import { isOwner } from '../lib/auth/is-owner'

/**
 * Read-only audit/event records. Writes are reserved for trusted server code.
 * Never log credentials, raw video files or sensitive request payloads.
 */
export const ActivityLogs: CollectionConfig = {
  slug: 'activity-logs',
  labels: { singular: 'Activity Log', plural: 'Activity Logs' },
  admin: {
    useAsTitle: 'message',
    defaultColumns: ['eventType', 'severity', 'message', 'device', 'createdAt'],
    description: 'Read-only history of watcher events and operational errors.',
  },
  access: {
    read: ({ req }) => isOwner(req),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'eventType', type: 'select', required: true, index: true,
      options: [
        { label: 'Device Registered', value: 'device_registered' },
        { label: 'Device Revoked', value: 'device_revoked' },
        { label: 'Watcher Connected', value: 'watcher_connected' },
        { label: 'Watcher Disconnected', value: 'watcher_disconnected' },
        { label: 'Video Discovered', value: 'video_discovered' },
        { label: 'Video Updated', value: 'video_updated' },
        { label: 'Watcher Error', value: 'watcher_error' },
      ],
    },
    { name: 'severity', type: 'select', required: true, defaultValue: 'info',
      options: [
        { label: 'Info', value: 'info' },
        { label: 'Warning', value: 'warning' },
        { label: 'Error', value: 'error' },
      ],
    },
    { name: 'message', type: 'text', required: true, maxLength: 500 },
    { name: 'device', type: 'relationship', relationTo: 'watcher-devices', index: true },
    { name: 'episode', type: 'relationship', relationTo: 'episodes', index: true },
  ],
}
