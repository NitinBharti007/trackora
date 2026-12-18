import Link from 'next/link'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '../../payload.config'

const sections = [
  { title: 'Episodes', description: 'Production stage, status and notes', href: '/admin/collections/episodes' },
  { title: 'Video reviews', description: 'Inspect candidates and approve final renders', href: '/admin/collections/video-versions' },
  { title: 'Publishing', description: 'Uploaded, scheduled and published status', href: '/admin/collections/publishing-records' },
  { title: 'Channels', description: 'Manage channels and platform mapping', href: '/admin/collections/channels' },
  { title: 'Templates', description: 'Reusable platform publishing metadata', href: '/admin/collections/publishing-templates' },
  { title: 'Watcher devices', description: 'Review registered local watcher devices', href: '/admin/collections/watcher-devices' },
]

export default async function AdminDashboardShortcuts() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  const ownerEmail = process.env.TRACKORA_OWNER_EMAIL?.trim().toLowerCase()
  if (!ownerEmail || !user?.email || user.email.toLowerCase() !== ownerEmail) return null

  const [channels, episodes, pendingReviews, scheduled, published] = await Promise.all([
    payload.count({ collection: 'channels', user, overrideAccess: false }),
    payload.count({ collection: 'episodes', user, overrideAccess: false }),
    payload.count({ collection: 'video-versions', where: { approvalStatus: { in: ['candidate', 'reapproval_required'] } }, user, overrideAccess: false }),
    payload.count({ collection: 'publishing-records', where: { status: { equals: 'scheduled' } }, user, overrideAccess: false }),
    payload.count({ collection: 'publishing-records', where: { status: { equals: 'published' } }, user, overrideAccess: false }),
  ])

  const metrics = [
    { label: 'Channels', value: channels.totalDocs, href: '/admin/collections/channels' },
    { label: 'Episodes', value: episodes.totalDocs, href: '/admin/collections/episodes' },
    { label: 'Awaiting review', value: pendingReviews.totalDocs, href: '/admin/collections/video-versions?where[approvalStatus][in]=candidate,reapproval_required' },
    { label: 'Scheduled posts', value: scheduled.totalDocs, href: '/admin/collections/publishing-records' },
    { label: 'Published posts', value: published.totalDocs, href: '/admin/collections/publishing-records' },
  ]

  return (
    <section aria-label="Trackora creator workspace" style={{ marginBottom: 28 }}>
      <h2 style={{ fontSize: 22, fontWeight: 650, marginBottom: 6 }}>Creator workspace</h2>
      <p style={{ opacity: 0.72, marginBottom: 18 }}>Your production and publishing overview, directly inside Payload.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 22 }}>
        {metrics.map(({ label, value, href }) => (
          <Link key={label} href={href} style={{ display: 'block', border: '1px solid var(--theme-elevation-200)', borderRadius: 8, padding: 16, color: 'inherit', textDecoration: 'none', background: 'var(--theme-elevation-50)' }}>
            <span style={{ display: 'block', fontSize: 27, fontWeight: 700 }}>{value}</span>
            <span style={{ fontSize: 13, opacity: 0.75 }}>{label}</span>
          </Link>
        ))}
      </div>
      <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Manage workflow</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        {sections.map(({ title, description, href }) => (
          <Link key={href} href={href} style={{ display: 'block', border: '1px solid var(--theme-elevation-200)', borderRadius: 8, padding: 16, color: 'inherit', textDecoration: 'none', background: 'var(--theme-elevation-50)' }}>
            <strong style={{ display: 'block', marginBottom: 7 }}>{title} →</strong>
            <span style={{ fontSize: 13, opacity: 0.75, lineHeight: 1.5 }}>{description}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
