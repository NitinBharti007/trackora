import Link from 'next/link'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'

export const dynamic = 'force-dynamic'

type CalendarProps = { searchParams: Promise<{ month?: string }> }

export default async function CalendarPage({ searchParams }: CalendarProps) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  const ownerEmail = process.env.TRACKORA_OWNER_EMAIL?.trim().toLowerCase()
  if (!ownerEmail || user?.email?.trim().toLowerCase() !== ownerEmail) {
    return <main className="mx-auto max-w-4xl px-6 py-24"><h1 className="text-3xl font-semibold">Private calendar</h1><p className="mt-3 text-slate-600">Owner sign-in is required.</p><Link href="/admin/login" className="mt-4 inline-block text-indigo-700 underline">Sign in</Link></main>
  }

  const { month } = await searchParams
  const currentMonth = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit' })
  const selected = month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : currentMonth
  const [year, monthNumber] = selected.split('-').map(Number)
  const first = new Date(Date.UTC(year, monthNumber - 1, 1))
  const days = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  const offset = first.getUTCDay()
  const prev = new Date(Date.UTC(year, monthNumber - 2, 1)).toISOString().slice(0, 7)
  const next = new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 7)

  // Include timezone buffer: dates are grouped in India Standard Time, not UTC.
  const start = new Date(Date.UTC(year, monthNumber - 1, 1) - 86400000).toISOString()
  const end = new Date(Date.UTC(year, monthNumber, 1) + 86400000).toISOString()
  const records = await payload.find({
    collection: 'publishing-records',
    where: { and: [
      { status: { in: ['scheduled', 'published'] } },
      { or: [
        { scheduledAt: { greater_than_equal: start, less_than: end } },
        { publishedAt: { greater_than_equal: start, less_than: end } },
      ] },
    ] },
    limit: 500, depth: 0, user, overrideAccess: false,
  })
  const byDay = new Map<number, typeof records.docs>()
  for (const record of records.docs) {
    const timestamp = record.status === 'published' ? record.publishedAt : record.scheduledAt
    if (!timestamp) continue
    const localDate = new Date(timestamp).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' })
    if (!localDate.startsWith(selected + '-')) continue
    const day = Number(localDate.slice(-2))
    byDay.set(day, [...(byDay.get(day) ?? []), record])
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-sm font-semibold tracking-widest text-indigo-700">TRACKORA</p><h1 className="mt-2 text-3xl font-bold">Content calendar</h1><p className="mt-2 text-sm text-slate-600">Scheduled and published posts · Asia/Kolkata</p></div>
        <div className="flex gap-4 text-sm"><Link href="/dashboard" className="text-indigo-700 underline">Dashboard</Link><Link href="/admin/collections/publishing-records" className="text-indigo-700 underline">Manage posts</Link></div>
      </div>
      <nav aria-label="Calendar month" className="mb-5 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
        <Link href={`/calendar?month=${prev}`} className="rounded-lg px-3 py-2 text-indigo-700 hover:bg-slate-100">Previous</Link>
        <h2 className="text-lg font-semibold">{first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h2>
        <Link href={`/calendar?month=${next}`} className="rounded-lg px-3 py-2 text-indigo-700 hover:bg-slate-100">Next</Link>
      </nav>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <div key={day} className="bg-slate-100 p-2 text-center text-xs font-semibold text-slate-600">{day}</div>)}
        {Array.from({ length: offset }, (_, index) => <div key={`blank-${index}`} className="min-h-28 bg-slate-50" />)}
        {Array.from({ length: days }, (_, index) => {
          const day = index + 1
          return <section key={day} aria-label={`Day ${day}`} className="min-h-28 min-w-0 bg-white p-2"><p className="mb-2 text-sm font-semibold">{day}</p><div className="space-y-1">{(byDay.get(day) ?? []).map((record) => <Link key={record.id} href={`/admin/collections/publishing-records/${record.id}`} className="block truncate rounded bg-indigo-50 px-1.5 py-1 text-xs text-indigo-900" title={`${record.platform}: ${record.title} (${record.status})`}><span className="font-semibold">{record.platform}</span> · {record.title}<span className="block text-[10px] text-slate-500">{record.status}</span></Link>)}</div></section>
        })}
      </div>
      {records.hasNextPage && <p className="mt-4 text-sm text-amber-700">More than 500 records found. Open admin for the complete list.</p>}
    </main>
  )
}
