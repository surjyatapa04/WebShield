
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Globe,
  History,
  Bot,
  FileText,
  Settings,
  LogOut,
  Shield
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

  const handleLogout = () => {
    sessionStorage.removeItem('access_token')
    navigate('/login')
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <Shield size={26} />
          <span>WebShield</span>
        </div>

        <nav className="sidebar-navigation">
          {navigation.map((group) => (
            <div className="nav-group" key={group.section}>
              <p className="nav-section-title">{group.section}</p>

              {group.items.map((item) => {
                const Icon = item.icon

                return (
                  <NavLink
                    key={item.label}
                    to={item.path}
                    className={({ isActive }) =>
                      `nav-item ${isActive ? 'active' : ''}`
                    }
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        <button className="logout-button" onClick={handleLogout}>
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  )
}

export default AppLayout
