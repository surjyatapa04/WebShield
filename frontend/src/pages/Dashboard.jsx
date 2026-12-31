
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Globe,
  ScanSearch,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  ArrowUpRight,
  Activity,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react'

import { getDashboardStats } from '../services/dashboardService'
import './Dashboard.css'

function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true)
      setError('')

      try {
        const data = await getDashboardStats()
        setStats(data)
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          'Could not load dashboard statistics.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [refreshKey])

  const metrics = [
    {
      title: 'Registered Websites',
      value: stats?.total_websites ?? 0,
      icon: Globe,
      description: 'Websites in your workspace',
      color: 'cyan',
    },
    {
      title: 'Total Scans',
      value: stats?.total_scans ?? 0,
      icon: ScanSearch,
      description: 'Security assessments initiated',
      color: 'blue',
    },
    {
      title: 'Completed Scans',
      value: stats?.completed_scans ?? 0,
      icon: CheckCircle2,
      description: 'Successfully completed',
      color: 'green',
    },
    {
      title: 'Failed Scans',
      value: stats?.failed_scans ?? 0,
      icon: AlertTriangle,
      description: 'Scans requiring attention',
      color: 'orange',
    },
    {
      title: 'Security Findings',
      value: stats?.total_findings ?? 0,
      icon: ShieldAlert,
      description: 'Issues detected by WebShield',
      color: 'purple',
    },
  ]

  if (loading) {
    return (
      <div className="dashboard-state">
        <RefreshCw className="loading-icon" size={28} />
        <p>Loading your security overview...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="dashboard-state dashboard-error">
        <AlertTriangle size={30} />
        <h2>Unable to load dashboard</h2>
        <p>{error}</p>
        <button onClick={() => setRefreshKey((key) => key + 1)}>
          Try again
        </button>
      </div>
    )
  }

  return (
    <main className="dashboard">
      <section className="dashboard-welcome">
        <div>
          <div className="dashboard-eyebrow">
            <span className="live-indicator" />
            SECURITY OVERVIEW
          </div>

          <h1>Welcome to WebShield.</h1>

          <p>
            Monitor your websites, review security assessments
            and stay informed about your security posture.
          </p>
        </div>

        <div className="dashboard-shield">
          <ShieldCheck size={48} strokeWidth={1.3} />
          <span>SECURITY WORKSPACE</span>
        </div>
      </section>

      <section className="dashboard-section-heading">
        <div>
          <h2>Workspace overview</h2>
          <p>Your security assessment statistics</p>
        </div>

        <button
          className="dashboard-refresh"
          onClick={() => setRefreshKey((key) => key + 1)}
          title="Refresh statistics"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </section>

      <section className="dashboard-metrics">
        {metrics.map((metric) => {
          const Icon = metric.icon

          return (
            <article
              className={`metric-card metric-${metric.color}`}
              key={metric.title}
            >
              <div className="metric-top">
                <div className="metric-icon">
                  <Icon size={21} />
                </div>
                <Activity size={17} className="metric-decoration" />
              </div>

              <p className="metric-title">{metric.title}</p>

              <h3>{Number(metric.value).toLocaleString()}</h3>

              <p className="metric-description">
                {metric.description}
              </p>
            </article>
          )
        })}
      </section>

      <section className="dashboard-bottom">
        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Security workspace</h2>
              <p>Manage your authorised website assessments.</p>
            </div>
            <ShieldCheck size={23} />
          </div>

          <div className="workspace-action">
            <div className="workspace-action-icon">
              <Globe size={20} />
            </div>
            <div>
              <h3>Manage websites</h3>
              <p>Add websites, verify ownership and manage scans.</p>
            </div>
            <Link to="/home" aria-label="Manage websites">
              <ArrowUpRight size={20} />
            </Link>
          </div>

          <div className="workspace-action">
            <div className="workspace-action-icon">
              <ScanSearch size={20} />
            </div>
            <div>
              <h3>Security assessments</h3>
              <p>Access your website scan history and results.</p>
            </div>
            <Link to="/home" aria-label="View scan history">
              <ArrowUpRight size={20} />
            </Link>
          </div>
        </div>

        <div className="dashboard-panel dashboard-note">
          <div className="note-icon">
            <ShieldCheck size={25} />
          </div>

          <h2>Built for safer websites.</h2>

          <p>
            WebShield performs non-destructive security checks
            on websites whose ownership has been verified.
            Review findings and follow the recommended
            remediation steps to improve your security.
          </p>

          <span className="note-status">
            <span className="live-indicator" />
            WEB SHIELD WORKSPACE ACTIVE
          </span>
        </div>
      </section>
    </main>
  )
}

export default Dashboard
