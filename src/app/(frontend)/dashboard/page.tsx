import Link from 'next/link'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'

export const dynamic = 'force-dynamic'

function relatedId(value: unknown): number | string | undefined {
  if (typeof value === 'number' || typeof value === 'string') return value
  if (value && typeof value === 'object' && 'id' in value) {
    const id = value.id
    if (typeof id === 'number' || typeof id === 'string') return id
  }
  return undefined
}

function label(value: string | null | undefined) {
  return (value ?? 'unknown').replaceAll('_', ' ')
}

export default async function DashboardPage() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  const ownerEmail = process.env.TRACKORA_OWNER_EMAIL?.trim().toLowerCase()
  if (!ownerEmail || user?.email?.trim().toLowerCase() !== ownerEmail) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-24">
        <h1 className="text-3xl font-semibold">Trackora</h1>
        <p className="mt-3 text-slate-600">Sign in with your owner account to view your private dashboard.</p>
        <Link className="mt-6 inline-block text-indigo-700 underline" href="/admin/login">Open admin sign in</Link>
      </main>
    )
  }

  const [channels, episodes, versions, publishing] = await Promise.all([
    payload.find({ collection: 'channels', limit: 100, depth: 0, user, overrideAccess: false }),
    payload.find({ collection: 'episodes', limit: 100, sort: '-updatedAt', depth: 0, user, overrideAccess: false }),
    payload.find({ collection: 'video-versions', limit: 100, sort: '-updatedAt', depth: 0, user, overrideAccess: false }),
    payload.find({ collection: 'publishing-records', limit: 100, sort: 'scheduledAt', depth: 0, user, overrideAccess: false }),
  ])
  const channelNames = new Map(channels.docs.map((channel) => [String(channel.id), channel.name]))
  const episodeNames = new Map(episodes.docs.map((episode) => [String(episode.id), episode.title]))
  const review = versions.docs.filter((version) => version.approvalStatus !== 'approved')
  const scheduled = publishing.docs.filter((record) => record.status === 'scheduled' && record.scheduledAt)
  const published = publishing.docs.filter((record) => record.status === 'published').length

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <header className="mb-9 flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-sm font-semibold tracking-widest text-indigo-700">TRACKORA</p><h1 className="mt-2 text-3xl font-bold">Creator dashboard</h1><p className="mt-2 text-slate-600">Your production, review and publishing overview.</p></div>
        <div className="flex gap-3"><Link href="/calendar" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium">Calendar</Link><Link href="/admin" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white">Manage in admin</Link></div>
      </header>
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Overview">
        {[
          ['Channels', channels.totalDocs],
          ['Episodes', episodes.totalDocs],
          ['Needs review', review.length],
          ['Published records', published],
        ].map(([name, value]) => <div key={name} className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-600">{name}</p><p className="mt-2 text-3xl font-semibold">{value}</p></div>)}
      </section>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Recent episodes</h2><Link className="text-sm text-indigo-700 underline" href="/admin/collections/episodes">View all</Link></div>
          <div className="mt-4 divide-y divide-slate-100">
            {episodes.docs.slice(0, 12).map((episode) => <Link key={episode.id} href={`/admin/collections/episodes/${episode.id}`} className="block py-3 hover:text-indigo-700"><p className="font-medium">{episode.title}</p><p className="mt-1 text-xs text-slate-500">{channelNames.get(String(relatedId(episode.channel))) ?? 'Channel'} · {label((episode as typeof episode & { productionStage?: string }).productionStage)} · {label(episode.status)}</p></Link>)}
            {episodes.docs.length === 0 && <p className="py-4 text-sm text-slate-500">No episodes yet.</p>}
          </div>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Video review queue</h2><Link className="text-sm text-indigo-700 underline" href="/admin/collections/video-versions">Review all</Link></div>
          <div className="mt-4 divide-y divide-slate-100">
            {review.slice(0, 12).map((version) => <Link key={version.id} href={`/admin/collections/video-versions/${version.id}`} className="block py-3 hover:text-indigo-700"><p className="break-words font-medium">{version.fileName}</p><p className="mt-1 text-xs text-slate-500">{episodeNames.get(String(relatedId(version.episode))) ?? 'Episode'} · {label(version.approvalStatus)} · {label(version.fileStatus)}</p></Link>)}
            {review.length === 0 && <p className="py-4 text-sm text-slate-500">No pending video reviews.</p>}
          </div>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Publishing schedule</h2><Link className="text-sm text-indigo-700 underline" href="/admin/collections/publishing-records">Manage records</Link></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {scheduled.slice(0, 18).map((record) => <Link key={record.id} href={`/admin/collections/publishing-records/${record.id}`} className="rounded-lg border border-slate-200 p-4 hover:border-indigo-400"><p className="text-xs font-medium uppercase tracking-wide text-indigo-700">{record.platform}</p><p className="mt-1 font-medium">{record.title}</p><p className="mt-2 text-sm text-slate-600">{new Date(record.scheduledAt!).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })}</p></Link>)}
            {scheduled.length === 0 && <p className="text-sm text-slate-500">No scheduled posts yet.</p>}
          </div>
        </section>
      </div>
      {(episodes.hasNextPage || versions.hasNextPage || publishing.hasNextPage) && <p className="mt-5 text-sm text-slate-500">Showing recent records only. Open admin for the full list.</p>}
    </main>
  )
}
