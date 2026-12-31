
import { useEffect, useState } from 'react'
import {
  History,
  FileText,
  Download,
  CheckCircle2,
  AlertTriangle,
  Clock3,
  LoaderCircle,
  RefreshCw,
} from 'lucide-react'

import { getWebsites } from '../services/websiteService'
import {
  getWebsiteScanHistory,
  downloadScanReport,
} from '../services/scanService'

import './ScanRecords.css'

function ScanRecords({ mode = 'history' }) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(null)

  const fetchRecords = async () => {
    setLoading(true)
    setError('')

    try {
      const websites = await getWebsites()

      const results = await Promise.all(
        websites.map(async (website) => {
          const scans = await getWebsiteScanHistory(website.id)

          return scans.map((scan) => ({
            ...scan,
            website_name: website.name,
            website_url: website.url,
          }))
        })
      )

      const allScans = results
        .flat()
        .sort(
          (a, b) =>
            new Date(b.created_at) - new Date(a.created_at)
        )

      setRecords(allScans)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load scan records. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRecords()
  }, [])

  const handleDownload = async (scanId) => {
    try {
      setDownloading(scanId)

      const blob = await downloadScanReport(scanId)
      const url = window.URL.createObjectURL(
        new Blob([blob], { type: 'application/pdf' })
      )

      const link = document.createElement('a')
      link.href = url
      link.download = `WebShield_Report_${scanId}.pdf`

      document.body.appendChild(link)
      link.click()
      link.remove()

      window.setTimeout(() => {
        window.URL.revokeObjectURL(url)
      }, 1000)
    } catch (err) {
      alert(
        err.response?.data?.detail ||
        'Could not download the PDF report.'
      )
    } finally {
      setDownloading(null)
    }
  }

  const displayedRecords =
    mode === 'reports'
      ? records.filter((scan) => scan.status === 'completed')
      : records

  const Icon = mode === 'reports' ? FileText : History

  return (
    <main className="records-page">
      <section className="records-heading">
        <div>
          <span className="records-eyebrow">
            <span className="records-live-dot" />
            SECURITY MANAGEMENT
          </span>

          <h1>
            {mode === 'reports' ? 'Security Reports' : 'Scan History'}
          </h1>

          <p>
            {mode === 'reports'
              ? 'View and download reports generated from your completed security scans.'
              : 'Review previous security assessments across your registered websites.'}
          </p>
        </div>

        <button
          className="records-refresh"
          onClick={fetchRecords}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </section>

      <section className="records-summary">
        <div>
          <Icon size={21} />
          <span>
            {mode === 'reports' ? 'Available reports' : 'Total scans'}
          </span>
          <strong>{displayedRecords.length}</strong>
        </div>

        <div>
          <CheckCircle2 size={21} />
          <span>Completed scans</span>
          <strong>
            {records.filter((scan) => scan.status === 'completed').length}
          </strong>
        </div>

        <div>
          <AlertTriangle size={21} />
          <span>Failed scans</span>
          <strong>
            {records.filter((scan) => scan.status === 'failed').length}
          </strong>
        </div>
      </section>

      <section className="records-list-section">
        <div className="records-list-heading">
          <h2>
            {mode === 'reports' ? 'Generated reports' : 'Previous assessments'}
          </h2>
          <span>{displayedRecords.length} records</span>
        </div>

        {loading ? (
          <div className="records-empty">
            <LoaderCircle className="records-spinner" size={25} />
            Loading records...
          </div>
        ) : error ? (
          <div className="records-error">
            {error}
            <button onClick={fetchRecords}>Try again</button>
          </div>
        ) : displayedRecords.length === 0 ? (
          <div className="records-empty">
            <Icon size={34} />
            <strong>No records available</strong>
            <span>
              {mode === 'reports'
                ? 'Completed scans with generated reports will appear here.'
                : 'Your security scans will appear here after you run them.'}
            </span>
          </div>
        ) : (
          <div className="records-list">
            {displayedRecords.map((scan) => (
              <article className="record-card" key={scan.id}>
                <div className="record-icon">
                  {scan.status === 'completed' ? (
                    <CheckCircle2 size={20} />
                  ) : scan.status === 'failed' ? (
                    <AlertTriangle size={20} />
                  ) : (
                    <Clock3 size={20} />
                  )}
                </div>

                <div className="record-info">
                  <strong>Scan #{scan.id}</strong>
                  <span>{scan.website_name}</span>
                  <span className="record-url">{scan.website_url}</span>
                  <small>
                    {scan.created_at
                      ? new Date(scan.created_at).toLocaleString()
                      : 'Date unavailable'}
                  </small>
                </div>

                <div className="record-result">
                  <span className={`record-status ${scan.status}`}>
                    {scan.status}
                  </span>

                  <strong>
                    {scan.security_score ?? 'N/A'}
                    {scan.security_score != null ? '/100' : ''}
                  </strong>
                </div>

                {scan.status === 'completed' && (
                  <button
                    className="record-download"
                    onClick={() => handleDownload(scan.id)}
                    disabled={downloading !== null}
                  >
                    {downloading === scan.id ? (
                      <LoaderCircle size={16} className="records-spinner" />
                    ) : (
                      <Download size={16} />
                    )}
                    {downloading === scan.id ? 'Preparing...' : 'Download PDF'}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}

export default ScanRecords
