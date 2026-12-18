import Link from 'next/link'

const sections = [
  { title: 'Episodes', description: 'Production stage, status and notes', href: '/admin/collections/episodes' },
  { title: 'Video reviews', description: 'Inspect candidates and approve final renders', href: '/admin/collections/video-versions' },
  { title: 'Publishing', description: 'Uploaded, scheduled and published status', href: '/admin/collections/publishing-records' },
  { title: 'Channels', description: 'Manage channels and platform mapping', href: '/admin/collections/channels' },
  { title: 'Templates', description: 'Reusable platform publishing metadata', href: '/admin/collections/publishing-templates' },
  { title: 'Watcher devices', description: 'Review registered local watcher devices', href: '/admin/collections/watcher-devices' },
]

export default function AdminDashboardShortcuts() {
  return (
    <section aria-label="Trackora workspace shortcuts" style={{ marginBottom: 28 }}>
      <h2 style={{ fontSize: 22, fontWeight: 650, marginBottom: 6 }}>Creator workspace</h2>
      <p style={{ opacity: 0.72, marginBottom: 18 }}>Manage your entire content workflow here in Payload admin.</p>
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
