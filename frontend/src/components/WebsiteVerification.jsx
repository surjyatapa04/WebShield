
import { useState } from 'react'
import {
  getVerificationInstructions,
  verifyWebsite,
} from '../services/websiteService'
import {
  Copy,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react'

function WebsiteVerification({ website, onVerified }) {
  const [instructions, setInstructions] = useState(null)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('')
  const [loading, setLoading] = useState(false)

  const loadInstructions = async () => {
    setMessage('')
    setLoading(true)

    try {
      const data = await getVerificationInstructions(website.id)
      setInstructions(data)
    } catch (err) {
      setMessageType('error')
      setMessage(
        err.response?.data?.detail ||
        'Could not load verification instructions.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleVerify = async () => {
    setMessage('')
    setLoading(true)

    try {
      const result = await verifyWebsite(website.id)
      setMessageType(result.success ? 'success' : 'error')
      setMessage(result.message)

      if (result.success) {
        setInstructions(null)
        onVerified()
      }
    } catch (err) {
      setMessageType('error')
      setMessage(
        err.response?.data?.detail ||
        'Verification request failed.'
      )
    } finally {
      setLoading(false)
    }
  }

  const copyValue = async (value) => {
    try {
      await navigator.clipboard.writeText(value)
      setMessageType('success')
      setMessage('Copied successfully!')
    } catch {
      setMessageType('error')
      setMessage('Could not copy. Please copy the value manually.')
    }
  }

  if (website.verification_status === 'verified') {
    return (
      <div className="verified-message">
        <ShieldCheck size={17} />
        <span>Website ownership verified</span>
      </div>
    )
  }

  return (
    <div className="verification-box">
      <div className="verification-intro">
        <ShieldAlert size={19} />
        <div>
          <strong>Ownership verification required</strong>
          <p>Verify your domain before starting a security scan.</p>
        </div>
      </div>

      <button
        className="verification-action"
        type="button"
        onClick={loadInstructions}
        disabled={loading}
      >
        <RefreshCw size={16} />
        {loading ? 'Loading...' : 'Show DNS instructions'}
      </button>

      {instructions && (
        <div className="dns-instructions">
          <div className="dns-instructions-title">
            <h4>DNS verification record</h4>
            <span>TXT RECORD</span>
          </div>

          <div className="dns-field">
            <label>Record type</label>
            <p>{instructions.record_type}</p>
          </div>

          <div className="dns-field">
            <label>Record name</label>
            <div className="dns-copy-row">
              <p>{instructions.record_name}</p>
              <button
                type="button"
                onClick={() => copyValue(instructions.record_name)}
                aria-label="Copy record name"
              >
                <Copy size={15} />
              </button>
            </div>
          </div>

          <div className="dns-field">
            <label>Record value</label>
            <div className="dns-copy-row">
              <p>{instructions.record_value}</p>
              <button
                type="button"
                onClick={() => copyValue(instructions.record_value)}
                aria-label="Copy record value"
              >
                <Copy size={15} />
              </button>
            </div>
          </div>

          <p className="dns-help">{instructions.instructions}</p>

          <button
            className="verify-domain-button"
            type="button"
            onClick={handleVerify}
            disabled={loading}
          >
            <CheckCircle2 size={17} />
            {loading ? 'Checking DNS...' : 'Verify ownership'}
          </button>
        </div>
      )}

      {message && (
        <p className={`verification-message ${messageType}`} role="status">
          {message}
        </p>
      )}
    </div>
  )
}

export default WebsiteVerification
