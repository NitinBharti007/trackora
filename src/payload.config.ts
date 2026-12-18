import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import { Users } from './collections/Users'
import { Channels } from './collections/Channels'
import { Episodes } from './collections/Episodes'
import { VideoVersions } from './collections/VideoVersions'
import { PublishingRecords } from './collections/PublishingRecords'
import { PublishingTemplates } from './collections/PublishingTemplates'
import { WatcherDevices } from './collections/WatcherDevices'
import { ActivityLogs } from './collections/ActivityLogs'
import { WatcherNonces } from './collections/WatcherNonces'
import { WatcherEvents } from './collections/WatcherEvents'
import { migrations } from './migrations'

if (!process.env.PAYLOAD_SECRET) throw new Error('PAYLOAD_SECRET is required')
if (!process.env.DATABASE_URI) throw new Error('DATABASE_URI is required')

export default buildConfig({
  admin: {
    user: Users.slug,
    components: {
      beforeNavLinks: ['./src/components/admin/NativeNavIcons'],
      beforeDashboard: ['./src/components/admin/AdminDashboardShortcuts'],
    },
  },
  collections: [Channels, Episodes, VideoVersions, PublishingRecords, PublishingTemplates, WatcherDevices, ActivityLogs, WatcherNonces, WatcherEvents, Users],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET,
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URI },
    push: false,
    prodMigrations: migrations,
  }),
  typescript: { outputFile: './src/payload-types.ts' },
})
