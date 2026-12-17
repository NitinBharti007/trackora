import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import { Users } from './collections/Users'
import { Channels } from './collections/Channels'
import { Episodes } from './collections/Episodes'
import { VideoVersions } from './collections/VideoVersions'
import { PublishingRecords } from './collections/PublishingRecords'
import { PublishingTemplates } from './collections/PublishingTemplates'

if (!process.env.PAYLOAD_SECRET) throw new Error('PAYLOAD_SECRET is required')
if (!process.env.DATABASE_URI) throw new Error('DATABASE_URI is required')

export default buildConfig({
  admin: {
    user: Users.slug,
    components: {
      beforeNavLinks: ['./src/components/admin/TrackoraNavLinks'],
    },
  },
  collections: [Users, Channels, Episodes, VideoVersions, PublishingRecords, PublishingTemplates],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET,
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URI },
    push: false,
  }),
  typescript: { outputFile: './src/payload-types.ts' },
})
