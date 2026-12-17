import type { Metadata } from 'next'
import '../globals.css'

export const metadata: Metadata = {
  title: 'Trackora',
  description: 'Plan. Track. Publish.',
}

export default function FrontendLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
