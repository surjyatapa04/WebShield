
import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Globe,
  History,
  Bot,
  FileText,
  Settings,
  LogOut,
  Shield,
  ShieldCheck,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react'

import './AppLayout.css'

const navigation = [
  {
    section: 'WORKSPACE',
    items: [
      { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { label: 'Websites', path: '/home', icon: Globe },
      { label: 'Scan History', path: '/scan-history', icon: History },
    ],
  },
  {
    section: 'SECURITY',
    items: [
      { label: 'AI Assistant', path: '/assistant', icon: Bot },
      { label: 'Reports', path: '/reports', icon: FileText },
    ],
  },
  {
    section: 'PREFERENCES',
    items: [
      { label: 'Settings', path: '/settings', icon: Settings },
    ],
  },
]

function AppLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const currentPage =
    navigation
      .flatMap((group) => group.items)
      .find((item) => item.path === location.pathname)?.label || 'Dashboard'

  const handleLogout = () => {
    sessionStorage.removeItem('access_token')
    navigate('/login')
  }

  const closeSidebar = () => setSidebarOpen(false)

  return (
    <div className="app-shell">

      {/* Sidebar */}
      <aside className={`app-sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>

        <div className="sidebar-brand">
          <div className="brand-symbol">
            <Shield size={22} />
          </div>

          <span>
            Web<span className="brand-highlight">Shield</span>
          </span>

          <button className="mobile-close" onClick={closeSidebar}>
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

              <p className="nav-section-label">
                {group.section}
              </p>

              {group.items.map((item) => {
                const Icon = item.icon

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={closeSidebar}
                    className={({ isActive }) =>
                      `nav-item ${isActive ? 'nav-active' : ''}`
                    }
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                    <ChevronRight size={14} className="nav-arrow" />
                  </NavLink>
                )
              })}

            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">

          <div className="sidebar-security-note">
            <ShieldCheck size={22} />
            <div>
              <strong>Security Protected</strong>
              <span>Authorized scanning only</span>
            </div>
          </div>

          <div className="logout-control">
            <button onClick={handleLogout}>
              <LogOut size={14} />
              Logout
            </button>
          </div>

        </div>
      </aside>

      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          onClick={closeSidebar}
          aria-label="Close navigation"
        />
      )}

      {/* Main content */}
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
            <span>WebShield</span>
            <ChevronRight size={13} />
            <strong>{currentPage}</strong>
          </div>

          <div className="topbar-status">
            <span className="status-indicator" />
            SYSTEM ACTIVE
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
