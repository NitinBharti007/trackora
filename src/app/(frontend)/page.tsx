import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-2xl text-center">
        <p className="text-sm font-semibold tracking-[0.22em] text-indigo-700">TRACKORA</p>
        <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">Plan. Track. Publish.</h1>
        <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-600">
          One private workspace for your channels, episodes, local video reviews and publishing schedule.
          Manage everything from the Payload admin panel.
        </p>
        <Link href="/admin" className="mt-9 inline-flex rounded-lg bg-slate-900 px-6 py-3 font-medium text-white hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
          Open admin dashboard
        </Link>
        <p className="mt-6 text-xs text-slate-500">Manual publishing · No video uploads or media storage</p>
      </div>
    </main>
  )
}
