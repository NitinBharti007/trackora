import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import { Users } from './collections/Users'

if (!process.env.PAYLOAD_SECRET) throw new Error('PAYLOAD_SECRET is required')
if (!process.env.DATABASE_URI) throw new Error('DATABASE_URI is required')

export default buildConfig({
  admin: { user: Users.slug },
  collections: [Users],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET,
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URI },
    push:
      process.env.PAYLOAD_ALLOW_SCHEMA_PUSH === 'true' &&
      new URL(process.env.DATABASE_URI).pathname === '/trackora_v4_clean',
  }),
  typescript: { outputFile: './src/payload-types.ts' },
})
