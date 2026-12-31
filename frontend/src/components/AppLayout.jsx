import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  LayoutDashboard,
  Globe,
  History,
  Bot,
  FileText,
  Settings,
  ShieldCheck,
  Menu,
  X,
  LogOut,
  ChevronRight,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import LogoutButton from './LogoutButton'
import './AppLayout.css'

const navigation = [
  {
    section: 'WORKSPACE',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, active: true },
      { label: 'Websites', path: '/home', icon: Globe, active: true },
      { label: 'Scan History', icon: History },
    ],
  },
  {
    section: 'SECURITY',
    items: [
      { label: 'AI Assistant', path: '/assistant', icon: Bot, active: true },
      { label: 'Reports', icon: FileText },
    ],
  },
  {
  section: 'PREFERENCES',
  items: [
    {
      label: 'Settings',
      path: '/settings',
      icon: Settings,
      active: true,
    },
  ],
},
]

function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user } = useAuth()

  const displayName = user?.full_name || 'WebShield User'
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`app-sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-symbol">
            <ShieldCheck size={23} />
          </div>
          <span>WEB<span className="brand-highlight">SHIELD</span></span>
          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-status">
          <span className="status-indicator" />
          SECURITY WORKSPACE
        </div>

        <nav className="sidebar-navigation">
          {navigation.map((group) => (
            <div className="nav-group" key={group.section}>
              <p className="nav-section-label">{group.section}</p>

              {group.items.map((item) => {
                const Icon = item.icon

                if (!item.active) {
                  return (
                    <div className="nav-item nav-disabled" key={item.label}>
                      <Icon size={18} />
                      <span>{item.label}</span>
                      <span className="coming-soon">SOON</span>
                    </div>
                  )
                }

                return (
                  <NavLink
                    key={item.label}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `nav-item ${isActive ? 'nav-active' : ''}`
                    }
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                    {item.path === '/dashboard' && (
                      <ChevronRight className="nav-arrow" size={15} />
                    )}
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-security-note">
            <ShieldCheck size={19} />
            <div>
              <strong>Protected Workspace</strong>
              <span>Authorized security testing</span>
            </div>
          </div>

          <div className="sidebar-user">
            <div className="user-avatar">{initials || 'W'}</div>
            <div className="user-details">
              <strong>{displayName}</strong>
              <span>{user?.email || 'Account'}</span>
            </div>
            <div className="logout-control">
              <LogoutButton />
            </div>
          </div>
        </div>
      </aside>

      <main className="app-main">
        <header className="app-topbar">
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={21} />
          </button>

          <div className="breadcrumb">
            <span>WEBShield</span>
            <ChevronRight size={14} />
            <strong>Security Workspace</strong>
          </div>

          <div className="topbar-status">
            <span className="status-indicator" />
            SYSTEM READY
          </div>
        </header>

        <div className="app-content">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

export default AppLayout