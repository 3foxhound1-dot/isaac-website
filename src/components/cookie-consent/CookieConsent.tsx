import { useState, useEffect } from 'react'
import './CookieConsent.css'

export default function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false)
  const [isDismissing, setIsDismissing] = useState(false)

  useEffect(() => {
    const fromStorage = localStorage.getItem('isaac_cookie_consent')
    const hasCookie = document.cookie.split('; ').some(row => row.startsWith('isaac_cookie_consent='))

    if (fromStorage || hasCookie) {
      if (!fromStorage && hasCookie) {
        localStorage.setItem('isaac_cookie_consent', 'all')
      }
      setIsVisible(false)
      return
    }

    // Small timeout so it doesn't jarringly jump immediately on first paint
    const timer = setTimeout(() => setIsVisible(true), 1200)
    return () => clearTimeout(timer)
  }, [])

  const handleConsent = (level: 'all' | 'essential') => {
    localStorage.setItem('isaac_cookie_consent', level)
    document.cookie = `isaac_cookie_consent=${level}; max-age=${365 * 24 * 60 * 60}; path=/; SameSite=Lax`
    setIsDismissing(true)
    setTimeout(() => {
      setIsVisible(false)
      setIsDismissing(false)
    }, 300)
  }

  if (!isVisible) return null

  return (
    <aside
      className={`cookie-consent-bar ${isDismissing ? 'dismissing' : ''}`}
      role="region"
      aria-label="Cookie consent notice"
    >
      <div className="cookie-consent-content">
        <div className="cookie-consent-header">
          <span className="cookie-consent-icon">✦</span>
          <span className="cookie-consent-title">TELEMETRY &amp; COOKIES</span>
        </div>
        <p className="cookie-consent-desc">
          ISAAC uses cookies and local device telemetry to store performance tier preferences, celestial map configurations, and secure authentication tokens. We do not sell your data or serve commercial third-party ads. Read our{' '}
          <a href="/privacy" className="cookie-consent-link">
            Privacy Policy
          </a>
          .
        </p>
      </div>

      <div className="cookie-consent-actions">
        <button
          type="button"
          onClick={() => handleConsent('essential')}
          className="cookie-consent-btn cookie-consent-btn-sec"
        >
          ESSENTIAL ONLY
        </button>
        <button
          type="button"
          onClick={() => handleConsent('all')}
          className="cookie-consent-btn cookie-consent-btn-prim"
        >
          ACCEPT ALL
        </button>
      </div>
    </aside>
  )
}
