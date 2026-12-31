import { lazy, Suspense, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { LogIn, UserPlus } from 'lucide-react'
import './LandingPage.css'

const GlobeCanvas = lazy(() => import('./GlobeCanvas'))

function ShieldMark() {
  return (
    <svg
      className="shield-mark"
      viewBox="0 0 64 72"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M32 4L57 14V32C57 49 46 61 32 68C18 61 7 49 7 32V14L32 4Z"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path
        d="M32 15L47 21V32C47 43 41 51 32 57C23 51 17 43 17 32V21L32 15Z"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity=".5"
      />
      <path
        d="M23 35L29 41L42 27"
        stroke="#83F1FF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function LandingPage() {
  const revealPanelRef = useRef(null)
  const animationFrameRef = useRef(null)

  const handlePointerMove = (event) => {
    const panel = revealPanelRef.current
    if (!panel) return

    const bounds = panel.getBoundingClientRect()
    const x = event.clientX - bounds.left
    const y = event.clientY - bounds.top

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
    }

    animationFrameRef.current = requestAnimationFrame(() => {
      panel.style.setProperty('--spot-x', `${x}px`)
      panel.style.setProperty('--spot-y', `${y}px`)
      panel.classList.add('spotlight-active')
    })
  }

  const hideSpotlight = () => {
    const panel = revealPanelRef.current

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }

    if (panel) {
      panel.classList.remove('spotlight-active')
      panel.style.setProperty('--spot-x', '-500px')
      panel.style.setProperty('--spot-y', '-500px')
    }
  }

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [])

  return (
    <main className="landing-page">
      <header className="landing-nav">
        <Link to="/" className="brand" aria-label="WebShield home">
          <span className="brand-symbol">
            <ShieldMark />
            <span className="brand-initials">SS</span>
          </span>

          <span className="brand-word">
            WEB<span>SHIELD</span>
            <i>.</i>
          </span>
        </Link>

        <nav className="nav-actions" aria-label="Main navigation">
          <Link to="/login" className="nav-login">
            <LogIn size={16} strokeWidth={1.8} />
            <span>Login</span>
          </Link>

          <Link to="/register" className="nav-register">
            <UserPlus size={16} strokeWidth={1.8} />
            <span>Get Started</span>
          </Link>
        </nav>
      </header>

      <section className="landing-hero">
        <div
          ref={revealPanelRef}
          className="hero-stage"
          onPointerMove={handlePointerMove}
          onPointerLeave={hideSpotlight}
          onPointerDown={handlePointerMove}
        >
          <div className="hero-grid" />
          <div className="hero-glow" />

          <div className="lock-image-layer" />

          <div className="globe-background" aria-hidden="true">
            <Suspense fallback={null}>
              <GlobeCanvas />
            </Suspense>
          </div>

          <div className="webshield-overlay" />

          <div className="hero-content">
            <div className="hero-eyebrow">
              <span className="status-dot" />
              <span>INTELLIGENT WEB SECURITY PLATFORM</span>
              <span className="eyebrow-line" />
            </div>

            <div className="hero-logo-lockup">
              <div className="hero-shield">
                <ShieldMark />
                <span>SS</span>
              </div>

              <div className="glitch-wrap" data-text="WebShield">
                <h1 className="hero-brand-name">WebShield</h1>
              </div>
            </div>

            <p className="hero-description">
              Discover vulnerabilities. Understand risks.
              <br />
              Strengthen your digital presence.
            </p>

            <div className="hero-meta">
              <span>SCAN</span>
              <span className="meta-separator">/</span>
              <span>ANALYZE</span>
              <span className="meta-separator">/</span>
              <span>SECURE</span>
            </div>
          </div>

          <div className="stage-corner stage-corner-top">
            <span>WS // 001</span>
            <span>SECURE CONNECTION</span>
          </div>

          <div className="stage-corner stage-corner-bottom">
            <span>GLOBAL SECURITY NETWORK</span>
            <span className="network-status">
              <span className="status-dot" />
              SYSTEM ACTIVE
            </span>
          </div>

          <div className="flashlight-hint">
            MOVE YOUR CURSOR TO REVEAL
          </div>

          <div className="scanline" />
          <div className="glitch-flash" />
        </div>
      </section>

      <footer className="creator-attribution">
        <span className="creator-label">DESIGNED &amp; DEVELOPED BY</span>
        <h2>Surjyatapa Samanta</h2>
        <span className="creator-role">COMPUTER SCIENCE &amp; ENGINEERING</span>
      </footer>
    </main>
  )
}

export default LandingPage