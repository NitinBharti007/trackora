import styles from './AdminDashboardShortcuts.module.css'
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

function recentCutoff() {
  return new Date(Date.now() - 7 * 86400000).toISOString()
}

export default async function AdminDashboardShortcuts() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  const ownerEmail = process.env.TRACKORA_OWNER_EMAIL?.trim().toLowerCase()
  if (!ownerEmail || !user?.email || user.email.toLowerCase() !== ownerEmail) return null

  const [channels, episodes, pendingReviews, scheduled, published, overdue, reviewQueue, overduePosts, upcomingPosts, publishingAgenda, stageCounts, platformCounts] = await Promise.all([
    payload.count({ collection: 'channels', user, overrideAccess: false }),
    payload.count({ collection: 'episodes', user, overrideAccess: false }),
    payload.count({ collection: 'video-versions', where: { approvalStatus: { in: ['candidate', 'reapproval_required'] } }, user, overrideAccess: false }),
    payload.count({ collection: 'publishing-records', where: { status: { equals: 'scheduled' } }, user, overrideAccess: false }),
    payload.count({ collection: 'publishing-records', where: { status: { equals: 'published' } }, user, overrideAccess: false }),
    payload.count({ collection: 'publishing-records', where: { and: [{ status: { equals: 'scheduled' } }, { scheduledAt: { less_than: new Date().toISOString() } }] }, user, overrideAccess: false }),
    payload.find({ collection: 'video-versions', where: { approvalStatus: { in: ['candidate', 'reapproval_required'] } }, sort: '-updatedAt', limit: 5, depth: 0, user, overrideAccess: false }),
    payload.find({ collection: 'publishing-records', where: { and: [{ status: { equals: 'scheduled' } }, { scheduledAt: { less_than: new Date().toISOString() } }] }, sort: '-scheduledAt', limit: 5, depth: 0, user, overrideAccess: false }),
    payload.find({ collection: 'publishing-records', where: { and: [{ status: { equals: 'scheduled' } }, { scheduledAt: { greater_than_equal: new Date().toISOString() } }] }, sort: 'scheduledAt', limit: 5, depth: 0, user, overrideAccess: false }),
    payload.find({ collection: 'publishing-records', where: { or: [{ and: [{ status: { equals: 'scheduled' } }, { scheduledAt: { greater_than_equal: recentCutoff() } }] }, { and: [{ status: { equals: 'published' } }, { publishedAt: { greater_than_equal: recentCutoff() } }] }] }, sort: '-updatedAt', limit: 100, depth: 0, user, overrideAccess: false }),
    Promise.all(['idea', 'script', 'voice', 'render', 'qa', 'complete'].map((stage) => payload.count({ collection: 'episodes', where: { productionStage: { equals: stage } }, user, overrideAccess: false }))),
    Promise.all(['youtube', 'instagram', 'facebook'].map((platform) => payload.count({ collection: 'publishing-records', where: { platform: { equals: platform } }, user, overrideAccess: false }))),
  ])

  const stageNames = ['Idea', 'Script', 'Voice', 'Render', 'QA', 'Complete']
  const platformNames = ['YouTube', 'Instagram', 'Facebook']
  const totalPlatformRecords = platformCounts.reduce((sum, count) => sum + count.totalDocs, 0)
  const metrics = [
    { label: 'Channels', value: channels.totalDocs, href: '/admin/collections/channels' },
    { label: 'Episodes', value: episodes.totalDocs, href: '/admin/collections/episodes' },
    { label: 'Awaiting review', value: pendingReviews.totalDocs, href: '/admin/collections/video-versions' },
    { label: 'Overdue posts', value: overdue.totalDocs, href: '/admin/collections/publishing-records' },
    { label: 'Scheduled posts', value: scheduled.totalDocs, href: '/admin/collections/publishing-records' },
    { label: 'Published posts', value: published.totalDocs, href: '/admin/collections/publishing-records' },
  ]

  return (
    <section className={styles.dashboard} aria-label="Trackora creator workspace" style={{ marginBottom: 28 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 6 }}><div><span style={{ display: 'block', fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase', opacity: 0.65, marginBottom: 6 }}>Trackora / Overview</span><h2 style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.5 }}>Creator workspace</h2></div><Link href="/admin/collections/episodes/create" style={{ display: 'inline-flex', padding: '10px 14px', borderRadius: 7, background: 'var(--theme-text)', color: 'var(--theme-bg)', textDecoration: 'none', fontWeight: 600, fontSize: 13 }}>+ New episode</Link></div>
      <p style={{ opacity: 0.72, marginBottom: 18 }}>Your production and publishing overview, directly inside Payload.</p>
      <div className={styles.metrics} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 22 }}>
        {metrics.map(({ label, value, href }) => (
          <Link className={styles.metricCard} key={label} href={href} style={{ display: 'block', border: '1px solid var(--theme-elevation-200)', borderRadius: 8, padding: 16, color: 'inherit', textDecoration: 'none', background: 'var(--theme-elevation-50)' }}>
            <span style={{ display: 'block', fontSize: 32, fontWeight: 700, letterSpacing: -1 }}>{value}</span>
            <span style={{ fontSize: 13, opacity: 0.75 }}>{label}</span>
          </Link>
        ))}
      </div>
      <div className={styles.analytics} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div className={styles.panel} style={{ border: '1px solid var(--theme-elevation-200)', borderRadius: 10, padding: 20, background: 'var(--theme-elevation-50)' }}>
          <h3 style={{ fontSize: 16, fontWeight: 650, marginBottom: 5 }}>Production pipeline</h3>
          <p style={{ fontSize: 12, opacity: 0.65, marginBottom: 18 }}>Episodes by current production stage</p>
          {stageNames.map((name, index) => {
            const count = stageCounts[index].totalDocs
            const percentage = episodes.totalDocs ? Math.round(count / episodes.totalDocs * 100) : 0
            return <div key={name} style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}><span>{name}</span><strong>{count} <span style={{ fontWeight: 400, opacity: 0.55 }}>({percentage}%)</span></strong></div>
              <div className={styles.track} style={{ height: 7, background: 'var(--theme-elevation-200)', borderRadius: 10, overflow: 'hidden' }}><div className={styles.fill} style={{ height: '100%', width: percentage + '%', background: 'var(--theme-text)', borderRadius: 10, opacity: index === 5 ? 0.9 : 0.55 }} /></div>
            </div>
          })}
        </div>
        <div className={styles.panel} style={{ border: '1px solid var(--theme-elevation-200)', borderRadius: 10, padding: 20, background: 'var(--theme-elevation-50)' }}>
          <h3 style={{ fontSize: 16, fontWeight: 650, marginBottom: 5 }}>Platform distribution</h3>
          <p style={{ fontSize: 12, opacity: 0.65, marginBottom: 18 }}>Publishing records by platform</p>
          {platformNames.map((name, index) => {
            const count = platformCounts[index].totalDocs
            const percentage = totalPlatformRecords ? Math.round(count / totalPlatformRecords * 100) : 0
            return <div key={name} style={{ marginBottom: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 7 }}><span>{name}</span><strong>{count} <span style={{ fontWeight: 400, opacity: 0.55 }}>({percentage}%)</span></strong></div>
              <div className={styles.track} style={{ height: 9, background: 'var(--theme-elevation-200)', borderRadius: 10, overflow: 'hidden' }}><div className={styles.fill} style={{ height: '100%', width: percentage + '%', background: 'var(--theme-text)', borderRadius: 10, opacity: 0.8 - index * 0.2 }} /></div>
            </div>
          })}
          <p style={{ fontSize: 12, opacity: 0.65, marginTop: 18 }}>Each record represents one episode on one platform.</p>
        </div>
      </div>
      <div className={styles.workQueues} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div className={styles.panel} style={{ border: '1px solid var(--theme-elevation-200)', borderRadius: 8, padding: 16 }}>
          <h3 style={{ fontSize: 16, fontWeight: 650, marginBottom: 12 }}>Awaiting video review</h3>
          {reviewQueue.docs.length === 0 ? <p>No pending reviews.</p> : reviewQueue.docs.map((video) => (
            <p key={video.id} style={{ marginBottom: 12 }}>
              <Link href={'/admin/collections/video-versions/' + video.id}>{video.fileName}</Link>
              <span style={{ display: 'block', fontSize: 12, opacity: 0.7 }}>{video.approvalStatus}</span>
            </p>
          ))}
        </div>
        <div className={styles.panel} style={{ border: '1px solid var(--theme-elevation-200)', borderRadius: 8, padding: 16 }}>
          <h3 style={{ fontSize: 16, fontWeight: 650, marginBottom: 12 }}>Overdue scheduled posts</h3>
          <p style={{ fontSize: 12, opacity: 0.7, marginBottom: 12 }}>Scheduled time has passed but the record is not marked published. Check the platform before updating its status.</p>
          {overduePosts.docs.length === 0 ? <p>No overdue posts.</p> : overduePosts.docs.map((post) => (
            <p key={post.id} style={{ marginBottom: 12 }}>
              <Link href={'/admin/collections/publishing-records/' + post.id}>{post.title}</Link>
              <span style={{ display: 'block', fontSize: 12, opacity: 0.7 }}>{post.platform} · {post.scheduledAt ? new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(post.scheduledAt)) + ' IST' : 'Date missing'}</span>
            </p>
          ))}
        </div>
        <div className={styles.panel} style={{ border: '1px solid var(--theme-elevation-200)', borderRadius: 8, padding: 16 }}>
          <h3 style={{ fontSize: 16, fontWeight: 650, marginBottom: 12 }}>Upcoming scheduled posts</h3>
          {upcomingPosts.docs.length === 0 ? <p>No upcoming scheduled posts.</p> : upcomingPosts.docs.map((post) => (
            <p key={post.id} style={{ marginBottom: 12 }}>
              <Link href={'/admin/collections/publishing-records/' + post.id}>{post.title}</Link>
              <span style={{ display: 'block', fontSize: 12, opacity: 0.7 }}>{post.platform} · {post.scheduledAt ? new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(post.scheduledAt)) : 'Date missing'} IST</span>
            </p>
          ))}
        </div>
      </div>
      <div className={styles.panel} style={{ border: '1px solid var(--theme-elevation-200)', borderRadius: 8, padding: 16, marginBottom: 24 }}>
        <h3 style={{ fontSize: 16, fontWeight: 650, marginBottom: 8 }}>Publishing agenda</h3>
        <p style={{ opacity: 0.7, marginBottom: 12 }}>Recent and upcoming scheduled or published posts. Dates shown in IST.</p>
        {publishingAgenda.docs.length === 0 ? <p>No publishing activity in this period.</p> : (
          <div style={{ display: 'grid', gap: 8 }}>
            {publishingAgenda.docs
              .filter((post) => post.status === 'scheduled' ? Boolean(post.scheduledAt) : Boolean(post.publishedAt))
              .sort((a, b) => new Date(a.status === 'scheduled' ? a.scheduledAt! : a.publishedAt!).getTime() - new Date(b.status === 'scheduled' ? b.scheduledAt! : b.publishedAt!).getTime())
              .slice(0, 30)
              .map((post) => {
                const date = post.status === 'scheduled' ? post.scheduledAt : post.publishedAt
                return (
                  <div key={post.id} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'baseline', padding: '8px 0', borderBottom: '1px solid var(--theme-elevation-150)' }}>
                    <span style={{ minWidth: 155, fontSize: 12, opacity: 0.7 }}>{new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date!))}</span>
                    <Link href={'/admin/collections/publishing-records/' + post.id} style={{ flex: 1, color: 'inherit' }}>{post.title}</Link>
                    <span style={{ fontSize: 12, opacity: 0.7 }}>{post.platform} · {post.status}</span>
                  </div>
                )
              })}
          </div>
        )}
      </div>
      <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Manage workflow</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        {sections.map(({ title, description, href }) => (
          <Link key={href} href={href} className={styles.shortcut} style={{ display: 'block', border: '1px solid var(--theme-elevation-200)', borderRadius: 8, padding: 16, color: 'inherit', textDecoration: 'none', background: 'var(--theme-elevation-50)' }}>
            <strong style={{ display: 'block', marginBottom: 7 }}>{title} →</strong>
            <span style={{ fontSize: 13, opacity: 0.75, lineHeight: 1.5 }}>{description}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
