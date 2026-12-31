
import { useEffect, useState } from 'react'
import {
  UserRound,
  Mail,
  ShieldCheck,
  LockKeyhole,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import './Settings.css'

function Settings() {
  const { user, updateProfile, changePassword } = useAuth()

  const [profile, setProfile] = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
  })

  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  })

  const [profileLoading, setProfileLoading] = useState(false)
  const [passwordLoading, setPasswordLoading] = useState(false)

  const [profileMessage, setProfileMessage] = useState('')
  const [profileError, setProfileError] = useState('')
  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordError, setPasswordError] = useState('')

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  })

  useEffect(() => {
    setProfile({
      full_name: user?.full_name || '',
      email: user?.email || '',
    })
  }, [user])

  const handleProfileChange = (event) => {
    const { name, value } = event.target

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }))

    setProfileMessage('')
    setProfileError('')
  }

  const handlePasswordChange = (event) => {
    const { name, value } = event.target

    setPasswords((previous) => ({
      ...previous,
      [name]: value,
    }))

    setPasswordMessage('')
    setPasswordError('')
  }

  const handleProfileSubmit = async (event) => {
    event.preventDefault()

    setProfileLoading(true)
    setProfileMessage('')
    setProfileError('')

    try {
      await updateProfile({
        full_name: profile.full_name.trim(),
        email: profile.email.trim().toLowerCase(),
      })

      setProfileMessage('Your profile has been updated successfully.')
    } catch (error) {
      setProfileError(
        error.response?.data?.detail ||
        'Unable to update your profile. Please try again.'
      )
    } finally {
      setProfileLoading(false)
    }
  }

  const handlePasswordSubmit = async (event) => {
    event.preventDefault()

    setPasswordMessage('')
    setPasswordError('')

    if (passwords.new_password !== passwords.confirm_password) {
      setPasswordError('New password and confirmation do not match.')
      return
    }

    if (passwords.new_password.length < 8) {
      setPasswordError('Your new password must contain at least 8 characters.')
      return
    }

    setPasswordLoading(true)

    try {
      const response = await changePassword({
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      })

      setPasswordMessage(
        response.message || 'Your password has been updated successfully.'
      )

      setPasswords({
        current_password: '',
        new_password: '',
        confirm_password: '',
      })
    } catch (error) {
      setPasswordError(
        error.response?.data?.detail ||
        'Unable to change your password. Please try again.'
      )
    } finally {
      setPasswordLoading(false)
    }
  }

  const togglePasswordVisibility = (field) => {
    setShowPasswords((previous) => ({
      ...previous,
      [field]: !previous[field],
    }))
  }

  const initials = (user?.full_name || 'WebShield User')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

  const passwordFields = [
    {
      name: 'current_password',
      label: 'Current password',
      key: 'current',
      placeholder: 'Enter your current password',
    },
    {
      name: 'new_password',
      label: 'New password',
      key: 'new',
      placeholder: 'Enter your new password',
    },
    {
      name: 'confirm_password',
      label: 'Confirm new password',
      key: 'confirm',
      placeholder: 'Re-enter your new password',
    },
  ]

  return (
    <main className="settings-page">
      <section className="settings-welcome">
        <div>
          <div className="settings-eyebrow">
            <span className="settings-live-indicator" />
            ACCOUNT MANAGEMENT
          </div>

          <h1>Account Settings</h1>

          <p>
            Manage your personal information, account preferences
            and security credentials from one place.
          </p>
        </div>

        <div className="settings-shield">
          <ShieldCheck size={46} strokeWidth={1.3} />
          <span>ACCOUNT SECURITY</span>
        </div>
      </section>

      <section className="settings-section-heading">
        <div>
          <h2>Your account</h2>
          <p>Review and manage your WebShield account.</p>
        </div>
      </section>

      <section className="settings-account-card">
        <div className="settings-avatar">{initials || 'W'}</div>

        <div className="settings-account-details">
          <h2>{user?.full_name || 'WebShield User'}</h2>
          <p>{user?.email || 'No email available'}</p>
        </div>

        <div className="settings-account-status">
          <span className="settings-live-indicator" />
          {user?.is_active ? 'ACTIVE ACCOUNT' : 'INACTIVE ACCOUNT'}
        </div>
      </section>

      <section className="settings-grid">
        <article className="settings-panel">
          <div className="settings-panel-heading">
            <div className="settings-heading-icon">
              <UserRound size={20} />
            </div>

            <div>
              <h2>Personal information</h2>
              <p>Update your name and registered email address.</p>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit}>
            <div className="settings-form-group">
              <label htmlFor="settings-full-name">
                Full name
              </label>

              <div className="settings-input-wrapper">
                <UserRound size={17} />

                <input
                  id="settings-full-name"
                  type="text"
                  name="full_name"
                  value={profile.full_name}
                  onChange={handleProfileChange}
                  minLength={2}
                  maxLength={100}
                  required
                  autoComplete="name"
                  placeholder="Enter your full name"
                />
              </div>
            </div>

            <div className="settings-form-group">
              <label htmlFor="settings-email">
                Email address
              </label>

              <div className="settings-input-wrapper">
                <Mail size={17} />

                <input
                  id="settings-email"
                  type="email"
                  name="email"
                  value={profile.email}
                  onChange={handleProfileChange}
                  required
                  autoComplete="email"
                  placeholder="Enter your email address"
                />
              </div>
            </div>

            <div className="settings-form-group">
              <label>Account role</label>

              <div className="settings-readonly-field">
                <ShieldCheck size={17} />
                <span>{user?.role || 'user'}</span>
                <span className="settings-readonly-label">READ ONLY</span>
              </div>
            </div>

            {profileError && (
              <div className="settings-feedback settings-feedback-error" role="alert">
                <AlertTriangle size={17} />
                {profileError}
              </div>
            )}

            {profileMessage && (
              <div className="settings-feedback settings-feedback-success" role="status">
                <CheckCircle2 size={17} />
                {profileMessage}
              </div>
            )}

            <button
              className="settings-primary-button"
              type="submit"
              disabled={profileLoading}
            >
              {profileLoading ? (
                <RefreshCw className="settings-spin" size={17} />
              ) : (
                <Save size={17} />
              )}

              {profileLoading ? 'Saving changes...' : 'Save profile'}
            </button>
          </form>
        </article>

        <article className="settings-panel">
          <div className="settings-panel-heading">
            <div className="settings-heading-icon">
              <LockKeyhole size={20} />
            </div>

            <div>
              <h2>Change password</h2>
              <p>Update your password to protect your account.</p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit}>
            {passwordFields.map((field) => (
              <div className="settings-form-group" key={field.name}>
                <label htmlFor={`settings-${field.name}`}>
                  {field.label}
                </label>

                <div className="settings-input-wrapper">
                  <KeyRound size={17} />

                  <input
                    id={`settings-${field.name}`}
                    type={showPasswords[field.key] ? 'text' : 'password'}
                    name={field.name}
                    value={passwords[field.name]}
                    onChange={handlePasswordChange}
                    minLength={field.name === 'current_password' ? undefined : 8}
                    maxLength={128}
                    required
                    autoComplete={
                      field.name === 'current_password'
                        ? 'current-password'
                        : 'new-password'
                    }
                    placeholder={field.placeholder}
                  />

                  <button
                    className="settings-password-toggle"
                    type="button"
                    onClick={() => togglePasswordVisibility(field.key)}
                    aria-label={
                      showPasswords[field.key]
                        ? `Hide ${field.label.toLowerCase()}`
                        : `Show ${field.label.toLowerCase()}`
                    }
                  >
                    {showPasswords[field.key] ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
              </div>
            ))}

            <p className="settings-password-hint">
              Use at least 8 characters. Your new password must
              be different from your current password.
            </p>

            {passwordError && (
              <div className="settings-feedback settings-feedback-error" role="alert">
                <AlertTriangle size={17} />
                {passwordError}
              </div>
            )}

            {passwordMessage && (
              <div className="settings-feedback settings-feedback-success" role="status">
                <CheckCircle2 size={17} />
                {passwordMessage}
              </div>
            )}

            <button
              className="settings-primary-button"
              type="submit"
              disabled={passwordLoading}
            >
              {passwordLoading ? (
                <RefreshCw className="settings-spin" size={17} />
              ) : (
                <LockKeyhole size={17} />
              )}

              {passwordLoading ? 'Updating password...' : 'Update password'}
            </button>
          </form>
        </article>
      </section>

      <section className="settings-security-note">
        <ShieldCheck size={23} />

        <div>
          <h3>Your account security matters.</h3>
          <p>
            WebShield protects account operations through authenticated
            API requests and securely hashed passwords. Never share
            your password or authentication token with anyone.
          </p>
        </div>
      </section>
    </main>
  )
}

export default Settings
