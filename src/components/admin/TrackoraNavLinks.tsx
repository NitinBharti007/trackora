'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import ChannelsIcon from './icons/ChannelsIcon'
import EpisodesIcon from './icons/EpisodesIcon'
import VideoVersionsIcon from './icons/VideoVersionsIcon'
import PublishingRecordsIcon from './icons/PublishingRecordsIcon'
import PublishingTemplatesIcon from './icons/PublishingTemplatesIcon'
import './TrackoraNavLinks.css'

const links = [
  { href: '/admin/collections/channels', label: 'Channels', Icon: ChannelsIcon },
  { href: '/admin/collections/episodes', label: 'Episodes', Icon: EpisodesIcon },
  { href: '/admin/collections/video-versions', label: 'Video Versions', Icon: VideoVersionsIcon },
  { href: '/admin/collections/publishing-records', label: 'Publishing Records', Icon: PublishingRecordsIcon },
  { href: '/admin/collections/publishing-templates', label: 'Publishing Templates', Icon: PublishingTemplatesIcon },
] as const

export default function TrackoraNavLinks() {
  const pathname = usePathname()

  return (
    <nav aria-label="Trackora shortcuts" className="trackora-nav">
      <div className="trackora-nav__heading">Trackora</div>
      {links.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`)
        return (
          <Link
            key={href}
            href={href}
            className={`trackora-nav__link${active ? ' trackora-nav__link--active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <Icon />
            <span>{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
