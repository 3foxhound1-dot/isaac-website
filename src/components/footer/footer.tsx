import React, { lazy, Suspense, useEffect, useRef, useState } from 'react'
import SpecularButton from '../specular-button/SpecularButton'
import { supabase } from '../../supabase'
import './footer.css'

const Logo3D = lazy(() => import('../logo-3d/Logo3D'))
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Footer() {
  const currentYear = new Date().getFullYear()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const logoSlot = useRef<HTMLDivElement>(null)
  const [nearFooter, setNearFooter] = useState(false)
  useEffect(() => {
    if (!logoSlot.current) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNearFooter(true)
        observer.disconnect()
      }
    }, { rootMargin: '420px' })
    observer.observe(logoSlot.current)
    return () => observer.disconnect()
  }, [])

  const handleClubClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    window.history.pushState(null, '', '/login?role=club')
    window.dispatchEvent(new Event('popstate'))
  }

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanEmail = email.trim().toLowerCase()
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
      setMessage('You’re subscribed to Echoes in the Void.')
      setEmail('')
    } catch {
      setStatus('error')
      setMessage('We couldn’t save your subscription. Please try again.')
    }
  }

  return (
    <footer className="footer">
      <div className="footer-container">
        {/* Newsletter Subscription Row */}
        <div className="footer-newsletter-wrap">
          <figure className="footer-newsletter-issue">
            <div className="footer-newsletter-cover-frame">
              <img
                src="/images/newsletter/echoes-issue-1-cover.webp"
                alt="Cover of Echoes in the Void, ISAAC Newsletter Issue 1 (April 2026), featuring golden Saturn against a starry sky, Ursa Major and Cygnus constellations, and the Hubble Space Telescope."
                width={520}
                height={736}
                loading="lazy"
                decoding="async"
                className="footer-newsletter-cover"
              />
            </div>
            <figcaption className="footer-newsletter-caption">
              Issue 1 · April 2026
            </figcaption>
          </figure>

          <div className="footer-newsletter-copy">
            <div className="footer-newsletter-tag">
              <span className="footer-newsletter-dash" />
              <span>Echoes in the Void</span>
            </div>
            <h3 className="footer-newsletter-title">Subscribe to the newsletter</h3>
            <p className="footer-newsletter-desc">
              Read articles, observing reports and news from ISAAC clubs across India.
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
                autoComplete="email"
                aria-invalid={status === 'error' && !emailRegex.test(email.trim())}
                aria-describedby="newsletter-status"
                required
              />
              <SpecularButton
                type="submit"
                className={`footer-newsletter-submit-btn footer-newsletter-specular ${status}`}
                disabled={status === 'loading' || status === 'success'}
                size="sm"
                radius={6}
                tint={status === 'success' ? '#22c55e' : '#fcfeed'}
                tintOpacity={status === 'success' ? 0.14 : status === 'loading' ? 0.03 : 0.08}
                blur={8}
                textColor={status === 'success' ? '#4ade80' : status === 'loading' ? 'rgba(252, 254, 237, 0.6)' : '#fcfeed'}
                lineColor={status === 'success' ? '#4ade80' : '#f6d7a2'}
                baseColor={status === 'success' ? '#22c55e' : '#635f56'}
                intensity={status === 'loading' ? 0.5 : 1.1}
                idleIntensity={0.42}
                shineSize={12}
                shineFade={36}
                thickness={1.25}
                glow={1}
                followMouse
                proximity={240}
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
              </SpecularButton>
            </div>
            <div id="newsletter-status" role="status">
              {message && <p className={`footer-newsletter-status ${status}`}>{message}</p>}
            </div>
          </form>
        </div>

        {/* Top Section: Architectural 3-column grid with vertical dividers */}
        <div className="footer-top-grid">
          {/* Column 1: Organization & Identity */}
          <div className="footer-col footer-col-identity">
            <div className="footer-col-logo-wrap" ref={logoSlot} style={{ minHeight: 124 }}>
              {nearFooter && <Suspense fallback={null}>
                <Logo3D className="footer-logo-3d" alt="ISAAC Logo" />
              </Suspense>}
            </div>
            <p className="footer-org-desc">
              The Indian Synergy of Astronomy and Astrophysics Clubs is a student-led network of astronomy clubs across India.
            </p>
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
                <a href="https://www.instagram.com/isaac.astro.india/" target="_blank" rel="noopener noreferrer" className="footer-link">
                  Instagram
                </a>
                <a href="https://linkedin.com/company/isaac" target="_blank" rel="noopener noreferrer" className="footer-link">
                  LinkedIn
                </a>
                <a href="https://www.youtube.com/@ISAACAstroIndia" target="_blank" rel="noopener noreferrer" className="footer-link">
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
