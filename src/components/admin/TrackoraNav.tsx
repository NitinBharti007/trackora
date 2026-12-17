'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, LayoutDashboard, LogOut, UserRound } from 'lucide-react'
import ChannelsIcon from './icons/ChannelsIcon'
import EpisodesIcon from './icons/EpisodesIcon'
import VideoVersionsIcon from './icons/VideoVersionsIcon'
import PublishingRecordsIcon from './icons/PublishingRecordsIcon'
import PublishingTemplatesIcon from './icons/PublishingTemplatesIcon'
import './TrackoraNav.css'

const items = [
  { href: '/admin', label: 'Dashboard', Icon: LayoutDashboard },
  { href: '/admin/collections/channels', label: 'Channels', Icon: ChannelsIcon },
  { href: '/admin/collections/episodes', label: 'Episodes', Icon: EpisodesIcon },
  { href: '/admin/collections/video-versions', label: 'Video Versions', Icon: VideoVersionsIcon },
  { href: '/admin/collections/publishing-records', label: 'Publishing Records', Icon: PublishingRecordsIcon },
  { href: '/admin/collections/publishing-templates', label: 'Publishing Templates', Icon: PublishingTemplatesIcon },
] as const

export default function TrackoraNav() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)

  return (
    <nav className={`trackora-sidebar${collapsed ? ' trackora-sidebar--collapsed' : ''}`} aria-label="Main navigation">
      <div className="trackora-sidebar__brand">
        <Link href="/admin" className="trackora-sidebar__brand-link" title="Trackora dashboard" aria-label="Trackora dashboard">
          <span className="trackora-sidebar__mark">T</span>
          {!collapsed && <span className="trackora-sidebar__brand-name">Trackora</span>}
        </Link>
        <button
          type="button"
          className="trackora-sidebar__toggle"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((value) => !value)}
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      <div className="trackora-sidebar__section">
        {!collapsed && <div className="trackora-sidebar__section-label">Workspace</div>}
        {items.map(({ href, label, Icon }) => {
          const active = href === '/admin' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              className={`trackora-sidebar__item${active ? ' trackora-sidebar__item--active' : ''}`}
            >
              <Icon />
              {!collapsed && <span className="trackora-sidebar__item-text">{label}</span>}
            </Link>
          )
        })}
      </div>

      <div className="trackora-sidebar__footer">
        <Link href="/admin/account" className="trackora-sidebar__item" aria-label="My account" title={collapsed ? 'My account' : undefined}>
          <UserRound size={18} />
          {!collapsed && <span className="trackora-sidebar__item-text">My account</span>}
        </Link>
        <Link href="/admin/logout" className="trackora-sidebar__item" aria-label="Log out" title={collapsed ? 'Log out' : undefined}>
          <LogOut size={18} />
          {!collapsed && <span className="trackora-sidebar__item-text">Log out</span>}
        </Link>
      </div>
    </nav>
  )
}
