
import { useEffect, useState } from 'react'
import {
  getWebsiteScanHistory,
  downloadScanReport,
} from '../services/scanService'

import {
  CheckCircle2,
  AlertTriangle,
  Clock3,
  Download,
  LoaderCircle,
} from 'lucide-react'

function ScanHistory({ websiteId }) {
  const [scans, setScans] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [downloadingId, setDownloadingId] = useState(null)
  const [downloadError, setDownloadError] = useState('')

  // Fetch scan history for the selected website
  useEffect(() => {
    let active = true

    const fetchScanHistory = async () => {
      try {
        setLoading(true)
        setError('')

        const data = await getWebsiteScanHistory(websiteId)

        if (active) {
          setScans(data)
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.detail ||
            'Could not load scan history.'
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    if (websiteId) {
      fetchScanHistory()
    }

    return () => {
      active = false
    }
  }, [websiteId])

  // Download PDF report for a completed scan
  const handleDownload = async (scanId) => {
    try {
      setDownloadingId(scanId)
      setDownloadError('')

      const pdfBlob = await downloadScanReport(scanId)

      const pdfUrl = window.URL.createObjectURL(
        new Blob([pdfBlob], {
          type: 'application/pdf',
        })
      )

      const link = document.createElement('a')
      link.href = pdfUrl
      link.download = `WebShield_Scan_Report_${scanId}.pdf`

      document.body.appendChild(link)
      link.click()
      link.remove()

      window.setTimeout(() => {
        window.URL.revokeObjectURL(pdfUrl)
      }, 1000)

    } catch (err) {
      console.error('PDF download failed:', err)

      setDownloadError(
        err.response?.data?.detail ||
        'Could not download the report. Please try again.'
      )
    } finally {
      setDownloadingId(null)
    }
  }

  if (loading) {
    return (
      <p className="history-muted">
        Loading scan history...
      </p>
    )
  }

  if (error) {
    return (
      <p className="history-error" role="alert">
        {error}
      </p>
    )
  }

  if (scans.length === 0) {
    return (
      <p className="history-muted">
        No previous scans are available.
      </p>
    )
  }

  return (
    <div className="scan-history-list">

      {scans.map((scan) => {
        const statusIcon =
          scan.status === 'completed'
            ? <CheckCircle2 size={16} />
            : scan.status === 'failed'
            ? <AlertTriangle size={16} />
            : <Clock3 size={16} />

        return (
          <div
            className="scan-history-item"
            key={scan.id}
          >
            <div className="history-scan-icon">
              {statusIcon}
            </div>

            <div className="history-scan-info">
              <strong>
                Scan #{scan.id}
              </strong>

              <span>
                {new Date(scan.created_at).toLocaleString()}
              </span>
            </div>

            <div className="history-scan-result">
              <span
                className={`history-status history-${scan.status}`}
              >
                {scan.status}
              </span>

              <strong>
                {scan.security_score ?? 'N/A'}
                {scan.security_score !== null &&
                  scan.security_score !== undefined &&
                  '/100'}
              </strong>
            </div>

            {scan.status === 'completed' && (
              <button
                type="button"
                className="history-download-button"
                onClick={() => handleDownload(scan.id)}
                disabled={downloadingId !== null}
                aria-label={`Download PDF report for scan ${scan.id}`}
              >
                {downloadingId === scan.id ? (
                  <>
                    <LoaderCircle
                      size={15}
                      className="history-download-spinner"
                    />
                    Preparing...
                  </>
                ) : (
                  <>
                    <Download size={15} />
                    Download PDF
                  </>
                )}
              </button>
            )}
          </div>
        )
      })}

      {downloadError && (
        <p className="history-error" role="alert">
          {downloadError}
        </p>
      )}

    </div>
  )
}

export default ScanHistory
