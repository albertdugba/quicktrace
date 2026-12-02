import {
  BarChart3,
  Bell,
  ChevronsLeft,
  Inbox,
  KanbanSquare,
  LayoutDashboard,
  Moon,
  Search,
  Settings,
  Sun,
  Users,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useApp, useTheme } from '../lib/state'
import { CommandPalette } from './CommandPalette'
import { Avatar } from './ui'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/deals', label: 'Deals', icon: KanbanSquare },
  { to: '/inbox', label: 'Inbox', icon: Inbox, badge: true },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function Sidebar() {
  const { sidebarCollapsed, toggleSidebar, unreadMessages } = useApp()
  return (
    <aside className={`sidebar${sidebarCollapsed ? ' collapsed' : ''}`}>
      <div className="brand">
        <span className="logo">R</span>
        {!sidebarCollapsed && <span>Relay</span>}
      </div>
      <nav>
        {NAV.map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            title={label}
          >
            <Icon size={16} strokeWidth={1.8} />
            {!sidebarCollapsed && <span>{label}</span>}
            {!sidebarCollapsed && badge && unreadMessages > 0 && <span className="count">{unreadMessages}</span>}
          </NavLink>
        ))}
      </nav>
      <button className="nav-item collapse" onClick={toggleSidebar} aria-label="Collapse sidebar">
        <ChevronsLeft
          size={16}
          strokeWidth={1.8}
          style={{ transform: sidebarCollapsed ? 'rotate(180deg)' : undefined }}
        />
        {!sidebarCollapsed && <span>Collapse</span>}
      </button>
    </aside>
  )
}

function Notifications() {
  const { notifications, markAllNotificationsRead } = useApp()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const unread = notifications.filter((n) => !n.read).length

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  return (
    <div className="popover-anchor" ref={ref}>
      <button className="icon-btn" onClick={() => setOpen(!open)} aria-label={`Notifications (${unread} unread)`}>
        <Bell size={16} strokeWidth={1.8} />
        {unread > 0 && <span className="dot-badge" />}
      </button>
      {open && (
        <div className="popover">
          <header>
            <strong>Notifications</strong>
            <button className="link" onClick={markAllNotificationsRead}>
              Mark all read
            </button>
          </header>
          {notifications.map((n) => (
            <div key={n.id} className={`notification${n.read ? '' : ' unread'}`}>
              <strong>{n.title}</strong>
              <p>{n.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Topbar() {
  const { now, user, setPaletteOpen } = useApp()
  const { resolved, toggle } = useTheme()
  return (
    <header className="topbar">
      <button className="search-trigger" onClick={() => setPaletteOpen(true)}>
        <Search size={15} strokeWidth={1.8} />
        <span>Search contacts, deals, pages…</span>
        <kbd>⌘K</kbd>
      </button>
      <span className="spacer" />
      <span className="clock">
        {now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </span>
      <button
        className="icon-btn"
        onClick={toggle}
        aria-label={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {resolved === 'dark' ? <Sun size={16} strokeWidth={1.8} /> : <Moon size={16} strokeWidth={1.8} />}
      </button>
      <Notifications />
      <div className="me">
        <Avatar name={user.name} size={28} />
        <div>
          <strong>{user.name}</strong>
          <span>{user.role}</span>
        </div>
      </div>
    </header>
  )
}

export function Layout() {
  const { setPaletteOpen } = useApp()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen(true)
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [setPaletteOpen])

  return (
    <div className="shell">
      <Sidebar />
      <div className="main">
        <Topbar />
        <main className="content">
          <Outlet />
        </main>
      </div>
      <CommandPalette />
    </div>
  )
}
