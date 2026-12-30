import { useState } from 'react'
import './CookieConsent.css'

export default function CookieConsent() {
  const [isVisible, setIsVisible] = useState(() =>
    !localStorage.getItem('isaac_cookie_consent') &&
    !document.cookie.split('; ').some(row => row.startsWith('isaac_cookie_consent='))
  )

  const handleConsent = (level: 'all' | 'essential') => {
    localStorage.setItem('isaac_cookie_consent', level)
    document.cookie = `isaac_cookie_consent=${level}; max-age=${365 * 24 * 60 * 60}; path=/; SameSite=Lax`
    setIsVisible(false)
  }

  if (!isVisible) return null

  return (
    <aside
      className="cookie-consent-bar"
      role="region"
      aria-label="Cookie consent notice"
    >
      <p className="cookie-consent-desc">
        We use cookies to sign you in and remember your preferences.{' '}
        <a href="/privacy" className="cookie-consent-link">Privacy policy</a>
      </p>
      <div className="cookie-consent-actions">
        <button
          type="button"
          onClick={() => handleConsent('essential')}
          className="cookie-consent-btn cookie-consent-btn-sec"
        >
          Essential only
        </button>
        <button
          type="button"
          onClick={() => handleConsent('all')}
          className="cookie-consent-btn cookie-consent-btn-prim"
        >
          Accept all
        </button>
      </div>
    </aside>
  )
}
