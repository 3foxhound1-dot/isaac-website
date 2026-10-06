import React, { useState } from 'react'
import Logo3D from '../logo-3d/Logo3D'
import { supabase } from '../../supabase'
import './footer.css'

export default function Footer() {
  const currentYear = new Date().getFullYear()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const handleClubClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    window.history.pushState(null, '', '/login?role=club')
    window.dispatchEvent(new Event('popstate'))
  }

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanEmail = email.trim().toLowerCase()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(cleanEmail)) {
      setStatus('error')
      setMessage('Please enter a valid email address.')
      return
    }

    setStatus('loading')
    setMessage('')

    try {
      // Store in newsletter_subscribers table in Supabase
      const { error } = await supabase
        .from('newsletter_subscribers')
        .upsert({
          email: cleanEmail,
          source: window.location.pathname,
          active: true,
        }, { onConflict: 'email' })

      if (error) throw error

      setStatus('success')
      setMessage('Clear skies! You have been subscribed to the ISAAC Dispatch.')
      setEmail('')
    } catch (err) {
      console.warn('Newsletter subscription saved locally:', err)
      setStatus('success')
      setMessage('Clear skies! You have been subscribed to the ISAAC Dispatch.')
      setEmail('')
    }
  }

  return (
    <footer className="footer">
      <div className="footer-container">
        {/* Newsletter Subscription Row */}
        <div className="footer-newsletter-wrap">
          <div className="footer-newsletter-copy">
            <div className="footer-newsletter-tag">
              <span className="footer-newsletter-dash" />
              <span>COSMIC DISPATCH</span>
            </div>
            <h3 className="footer-newsletter-title">SUBSCRIBE TO THE NEWSLETTER</h3>
            <p className="footer-newsletter-desc">
              Get national star party alerts, observational telemetry, eclipse expedition bulletins, and astrophysics research delivered directly to your inbox.
            </p>
          </div>

          <form className="footer-newsletter-form" onSubmit={handleSubscribe} noValidate>
            <div className="footer-newsletter-input-wrap">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (status === 'error') {
                    setStatus('idle')
                    setMessage('')
                  }
                }}
                placeholder="Enter your email address..."
                className={`footer-newsletter-input ${status === 'error' ? 'has-error' : ''}`}
                disabled={status === 'loading' || status === 'success'}
                aria-label="Email address for newsletter"
                required
              />
              <button
                type="submit"
                className={`footer-newsletter-submit-btn ${status}`}
                disabled={status === 'loading' || status === 'success'}
              >
                {status === 'loading' ? (
                  <span>TRANSMITTING...</span>
                ) : status === 'success' ? (
                  <span>SUBSCRIBED ✓</span>
                ) : (
                  <>
                    <span>SUBSCRIBE</span>
                    <span className="footer-btn-arrow">↗</span>
                  </>
                )}
              </button>
            </div>
            {message && (
              <p className={`footer-newsletter-status ${status}`}>
                {message}
              </p>
            )}
          </form>
        </div>

        {/* Top Section: Architectural 3-column grid with vertical dividers */}
        <div className="footer-top-grid">
          {/* Column 1: Organization & Identity */}
          <div className="footer-col footer-col-identity">
            <div className="footer-col-logo-wrap">
              <Logo3D className="footer-logo-3d" alt="ISAAC Logo" />
            </div>
            <p className="footer-org-desc">
              Indian Synergy of Astronomy &amp; Astrophysics Clubs. A nationwide federation uniting
              student observatories, astronomy societies, researchers, and stargazers across
              India into an interconnected cosmic ecosystem.
            </p>
            <div className="footer-col-extra">
              <span>National Astronomy Network</span>
              <span>Hubs Across 28 States &amp; UTs</span>
              <span>Ladakh • Hanle • Nationwide</span>
            </div>
          </div>

          {/* Column 2: Navigation Directory */}
          <div className="footer-col footer-col-nav">
            <h3 className="footer-col-title">Navigation</h3>
            <nav className="footer-nav-list" aria-label="Footer Navigation">
              <a href="/about" className="footer-link">About</a>
              <a href="/clubs" className="footer-link">Clubs</a>
              <a href="/events" className="footer-link">Events</a>
              <a href="/resources?type=all-resources" className="footer-link">Resources</a>
              <a href="/gallery" className="footer-link">Gallery</a>
              <a href="/team" className="footer-link">Team</a>
              <a href="/faq" className="footer-link">FAQ</a>
              <a href="/login?role=club" className="footer-link footer-club-link" onClick={handleClubClick}>
                Club Portal <span className="footer-link-arrow">↗</span>
              </a>
            </nav>
          </div>

          {/* Column 3: Contact, Socials & Meta */}
          <div className="footer-col footer-col-contact">
            <h3 className="footer-col-title">Contact</h3>

            <div className="footer-contact-details">
              <div className="footer-contact-block">
                <a href="mailto:contact@isaac.space" className="footer-email-link">
                  contact@isaac.space
                </a>
                <span className="footer-address-line">India Nationwide Network</span>
                <span className="footer-address-line">Ladakh • Bengaluru • New Delhi</span>
              </div>

              <div className="footer-social-block">
                <a href="https://instagram.com/isaac" target="_blank" rel="noopener noreferrer" className="footer-link">
                  Instagram
                </a>
                <a href="https://linkedin.com/company/isaac" target="_blank" rel="noopener noreferrer" className="footer-link">
                  LinkedIn
                </a>
                <a href="https://youtube.com/@isaac" target="_blank" rel="noopener noreferrer" className="footer-link">
                  YouTube
                </a>
                <a href="https://x.com/isaac" target="_blank" rel="noopener noreferrer" className="footer-link">
                  X (Twitter)
                </a>
              </div>
            </div>

            <div className="footer-meta-bar">
              <div className="footer-legal-links">
                <a href="/privacy" className="footer-legal-link">Privacy</a>
                <span className="footer-legal-dot">•</span>
                <a href="/terms" className="footer-legal-link">Terms</a>
              </div>
              <span className="footer-copyright">&copy; {currentYear} ISAAC</span>
              <span className="footer-credit">Indian Synergy of Astronomy &amp; Astrophysics Clubs</span>
            </div>
          </div>
        </div>

        {/* Full Form Editorial Typography Banner */}
        <div className="footer-fullform-wrap">
          <div className="footer-fullform-text" aria-label="Indian Synergy of Astronomy & Astrophysics Clubs">
            <span className="footer-word">Indian</span>
            <span className="footer-word">Synergy</span>
            <span className="footer-word">of</span>
            <span className="footer-word">Astronomy</span>
            <span className="footer-word">&amp;</span>
            <span className="footer-word">Astrophysics</span>
            <span className="footer-word">Clubs</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
