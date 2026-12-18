import Link from 'next/link'

const destinations = [
  { href: '/dashboard', title: 'Dashboard', description: 'See recent episodes, production progress and pending video reviews.' },
  { href: '/calendar', title: 'Content calendar', description: 'Plan and review scheduled or published posts by date.' },
  { href: '/admin/collections/episodes', title: 'Episodes', description: 'Update production stages and episode notes.' },
  { href: '/admin/collections/video-versions', title: 'Video reviews', description: 'Approve the final local video version after QA.' },
  { href: '/admin/collections/publishing-records', title: 'Publishing records', description: 'Track uploaded, scheduled and published posts per platform.' },
  { href: '/admin/collections/channels', title: 'Channels', description: 'Manage channels and their enabled platforms.' },
]

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-14">
      <header className="mb-10">
        <p className="text-sm font-semibold tracking-widest text-indigo-700">TRACKORA</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight">Plan. Track. Publish.</h1>
        <p className="mt-4 max-w-2xl text-slate-600">Your creator workspace. Track local video reviews, production progress and publishing without storing media.</p>
      </header>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Workspace navigation">
        {destinations.map((item) => (
          <Link key={item.href} href={item.href} className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-indigo-400 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-600">
            <h2 className="text-lg font-semibold text-slate-900">{item.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>
            <span className="mt-5 inline-block text-sm font-medium text-indigo-700">Open →</span>
          </Link>
        ))}
      </section>
      <p className="mt-8 text-xs text-slate-500">Private records require owner sign-in. All publishing actions remain manual.</p>
    </main>
  )
}
