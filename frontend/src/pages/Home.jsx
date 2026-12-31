
import { useCallback, useState } from 'react'
import {
  Globe,
  ShieldCheck,
  Clock3,
  Plus,
  Activity,
} from 'lucide-react'

import AddWebsite from '../components/AddWebsite'
import WebsiteList from '../components/WebsiteList'
import './Home.css'

function Home() {
  const [refresh, setRefresh] = useState(0)

  const [stats, setStats] = useState({
    total: null,
    verified: null,
    pending: null,
  })

  const handleWebsiteAdded = () => {
    setRefresh((previous) => previous + 1)
  }

  const handleStatsChange = useCallback((nextStats) => {
    setStats(nextStats)
  }, [])

  const statCards = [
    {
      label: 'Total websites',
      value: stats.total ?? '—',
      icon: Globe,
      description: 'Registered assets',
      className: 'stat-cyan',
    },
    {
      label: 'Verified websites',
      value: stats.verified ?? '—',
      icon: ShieldCheck,
      description: 'Ownership confirmed',
      className: 'stat-green',
    },
    {
      label: 'Pending verification',
      value: stats.pending ?? '—',
      icon: Clock3,
      description: 'Awaiting confirmation',
      className: 'stat-amber',
    },
  ]

  return (
    <main className="websites-page">

      {/* Page introduction */}
      <section className="websites-hero">
        <div className="websites-hero-content">
          <div className="websites-eyebrow">
            <span className="websites-live-dot" />
            WEB APPLICATION SECURITY
          </div>

          <h1>My Websites</h1>

          <p>
            Your central workspace for managing website assets,
            verifying ownership and monitoring security assessments.
          </p>

          <div className="websites-hero-meta">
            <Activity size={15} />
            <span>ASSET SECURITY MANAGEMENT</span>
          </div>
        </div>

        <div className="websites-hero-visual">
          <div className="websites-globe-ring">
            <Globe size={62} strokeWidth={1} />
          </div>
          <span>WEB ASSETS</span>
        </div>
      </section>

      {/* Website overview */}
      <section className="website-overview">
        <div className="website-overview-heading">
          <div>
            <h2>Asset overview</h2>
            <p>A summary of your registered website inventory.</p>
          </div>
          <span className="overview-live-label">
            <span />
            LIVE DATA
          </span>
        </div>

        <div className="website-stats-grid">
          {statCards.map((item) => {
            const Icon = item.icon

            return (
              <article
                className={`website-stat-card ${item.className}`}
                key={item.label}
              >
                <div className="website-stat-top">
                  <div className="website-stat-icon">
                    <Icon size={20} />
                  </div>
                  <span>{item.label}</span>
                </div>

                <strong className="website-stat-value">
                  {item.value}
                </strong>

                <p>{item.description}</p>
              </article>
            )
          })}
        </div>
      </section>

      {/* Registered websites */}
      <section className="websites-list-section">
        <WebsiteList
          refresh={refresh}
          onStatsChange={handleStatsChange}
        />
      </section>

      {/* Register website */}
      <section className="websites-add-section">
        <div className="websites-section-heading">
          <div className="websites-add-heading-icon">
            <Plus size={19} />
          </div>

          <div>
            <h2>Register a new website</h2>
            <p>
              Add a website you own or have explicit permission to test.
              Ownership verification is required before scanning.
            </p>
          </div>
        </div>

        <AddWebsite onWebsiteAdded={handleWebsiteAdded} />
      </section>

    </main>
  )
}

export default Home
