
import { useState } from 'react'
import { addWebsite } from '../services/websiteService'
import { Plus, Globe, CheckCircle2, AlertCircle } from 'lucide-react'

function AddWebsite({ onWebsiteAdded }) {
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    setError('')
    setSuccess('')
    setSubmitting(true)

    try {
      await addWebsite({ name, url })

      setSuccess('Website registered successfully!')
      setName('')
      setUrl('')

      if (onWebsiteAdded) {
        onWebsiteAdded()
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Could not register website.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="add-website-form">
      <form onSubmit={handleSubmit}>
        <label>
          Website name
          <div className="website-input-wrap">
            <Globe size={18} />
            <input
              type="text"
              placeholder="My Portfolio"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={100}
              required
            />
          </div>
        </label>

        <label>
          Website URL
          <div className="website-input-wrap">
            <Globe size={18} />
            <input
              type="url"
              placeholder="https://yourwebsite.com"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              required
            />
          </div>
        </label>

        <button
          className="add-website-button"
          type="submit"
          disabled={submitting}
        >
          <Plus size={18} />
          {submitting ? 'Registering...' : 'Add Website'}
        </button>
      </form>

      {error && (
        <div className="website-form-message error-message" role="alert">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {success && (
        <div className="website-form-message success-message" role="status">
          <CheckCircle2 size={17} />
          {success}
        </div>
      )}
    </div>
  )
}

export default AddWebsite
