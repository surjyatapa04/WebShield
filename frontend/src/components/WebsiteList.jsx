
import { useEffect, useState } from 'react'
import {
  Globe,
  ShieldCheck,
  ShieldAlert,
  ScanSearch,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react'

import { getWebsites } from '../services/websiteService'
import {
  createScan,
  getScanDetails,
} from '../services/scanService'

import WebsiteVerification from './WebsiteVerification'
import ScanHistory from './ScanHistory'

function WebsiteList({ refresh, onStatsChange }) {
  const [websites, setWebsites] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [scanByWebsite, setScanByWebsite] = useState({})
  const [startingScan, setStartingScan] = useState({})
  const [scanErrors, setScanErrors] = useState({})

  useEffect(() => {
    let active = true

    const fetchWebsites = async () => {
      setLoading(true)
      setError('')

      try {
        const data = await getWebsites()
        if (active) setWebsites(data)
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.detail ||
            'Could not load websites.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchWebsites()

    return () => {
      active = false
    }
  }, [refresh])
  // Existing website-fetching useEffect
useEffect(() => {
  // Keep your existing code here unchanged
}, [refresh])

// NEW website statistics useEffect
useEffect(() => {
  const verified = websites.filter(
    (website) => website.verification_status === 'verified'
  ).length

  onStatsChange?.({
    total: websites.length,
    verified,
    pending: websites.length - verified,
  })
  }, [websites, onStatsChange])
  const handleStartScan = async (websiteId) => {
    setStartingScan((previous) => ({
      ...previous,
      [websiteId]: true,
    }))

    setScanErrors((previous) => ({
      ...previous,
      [websiteId]: '',
    }))

    try {
      const scan = await createScan(websiteId)

      setScanByWebsite((previous) => ({
        ...previous,
        [websiteId]: scan,
      }))
    } catch (err) {
      setScanErrors((previous) => ({
        ...previous,
        [websiteId]:
          err.response?.data?.detail ||
          'Could not start the security scan.',
      }))
    } finally {
      setStartingScan((previous) => ({
        ...previous,
        [websiteId]: false,
      }))
    }
  }

  useEffect(() => {
    const activeScans = Object.values(scanByWebsite).filter(
      (scan) =>
        scan &&
        ['pending', 'running'].includes(scan.status)
    )

    if (activeScans.length === 0) return

    const interval = setInterval(async () => {
      await Promise.all(
        activeScans.map(async (scan) => {
          try {
            const latestScan = await getScanDetails(scan.id)

            setScanByWebsite((previous) => ({
              ...previous,
              [latestScan.website_id]: latestScan,
            }))
          } catch (err) {
            console.error('Could not refresh scan:', err)
          }
        })
      )
    }, 2000)

    return () => clearInterval(interval)
  }, [scanByWebsite])

  if (loading) {
    return (
      <div className="website-state">
        <RefreshCw className="website-loading-icon" size={26} />
        <p>Loading your websites...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="website-state website-error">
        <AlertTriangle size={28} />
        <p>{error}</p>
      </div>
    )
  }

  return (
    <div>
      <div className="websites-section-heading">
        <div>
          <h2>Registered assets</h2>
          <p>Your registered website inventory</p>
        </div>

        <span className="website-count">
          {websites.length} {websites.length === 1 ? 'WEBSITE' : 'WEBSITES'}
        </span>
      </div>

      {websites.length === 0 ? (
        <div className="website-empty">
          <Globe size={38} />
          <h3>No websites registered yet</h3>
          <p>Add your first website to begin the ownership verification process.</p>
        </div>
      ) : (
        <div className="website-card-list">
          {websites.map((website) => {
            const scan = scanByWebsite[website.id]
            const verified = website.verification_status === 'verified'
            const scanActive = scan &&
              ['pending', 'running'].includes(scan.status)

            return (
              <article className="website-card" key={website.id}>
                <div className="website-card-header">
                  <div className="website-identity">
                    <div className="website-card-icon">
                      <Globe size={23} />
                    </div>

                    <div>
                      <h3>{website.name}</h3>
                      <a
                        href={website.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {website.url}
                      </a>
                    </div>
                  </div>

                  <span className={`verification-badge ${verified ? 'verified' : 'pending'}`}>
                    {verified ? (
                      <><ShieldCheck size={14} /> VERIFIED</>
                    ) : (
                      <><ShieldAlert size={14} /> PENDING</>
                    )}
                  </span>
                </div>

                <div className="website-verification-area">
                  <WebsiteVerification
                    website={website}
                    onVerified={() => {
                      setWebsites((current) =>
                        current.map((item) =>
                          item.id === website.id
                            ? {
                                ...item,
                                verification_status: 'verified',
                              }
                            : item
                        )
                      )
                    }}
                  />
                </div>

                {verified && (
                  <>
                    <div className="website-scan-area">
                      <div>
                        <h4>Security assessment</h4>
                        <p>
                          {scan
                            ? `Scan #${scan.id} · ${scan.current_stage || scan.status}`
                            : 'Run a non-destructive security assessment.'}
                        </p>
                      </div>

                      <button
                        className="start-scan-button"
                        type="button"
                        onClick={() => handleStartScan(website.id)}
                        disabled={startingScan[website.id] || scanActive}
                      >
                        <ScanSearch size={17} />
                        {startingScan[website.id]
                          ? 'Starting...'
                          : scanActive
                          ? 'Scan Running'
                          : 'Start Scan'}
                      </button>
                    </div>

                    {scanErrors[website.id] && (
                      <div className="website-inline-error" role="alert">
                        <AlertTriangle size={16} />
                        {scanErrors[website.id]}
                      </div>
                    )}

                    {scan && (
                      <div className="scan-progress-panel">
                        <div className="scan-progress-heading">
                          <span>
                            <ActivityIcon />
                            Scan #{scan.id}
                          </span>
                          <strong className={`scan-status-${scan.status}`}>
                            {scan.status.toUpperCase()}
                          </strong>
                        </div>

                        <div className="scan-progress-track">
                          <div
                            className="scan-progress-fill"
                            style={{
                              width: `${Math.min(100, Math.max(0, Number(scan.progress) || 0))}%`,
                            }}
                          />
                        </div>

                        <div className="scan-progress-footer">
                          <span>{scan.current_stage || 'Processing'}</span>
                          <span>{scan.progress ?? 0}%</span>
                        </div>

                        {scan.status === 'completed' && (
                          <p className="scan-completed-message">
                            <CheckCircle2 size={15} />
                            Security assessment completed.
                          </p>
                        )}

                        {scan.status === 'failed' && (
                          <p className="scan-failed-message">
                            <AlertTriangle size={15} />
                            Scan failed. Check the backend logs.
                          </p>
                        )}
                      </div>
                    )}

                    <div className="website-history">
                      <div className="website-history-heading">
                        <Clock3 size={17} />
                        <h4>Scan history</h4>
                      </div>

                      <ScanHistory websiteId={website.id} />
                    </div>
                  </>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

function ActivityIcon() {
  return <ScanSearch size={16} />
}

export default WebsiteList
