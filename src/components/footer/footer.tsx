import React, { lazy, Suspense, useRef, useState } from 'react'
import { useNearViewport } from '../../hooks/useNearViewport'
import SpecularButton from '../specular-button/SpecularButton'
import { PORTRAIT_CREDITS } from '../page-quote/quotes'
import './footer.css'


const Logo3D = lazy(() => import('../logo-3d/Logo3D'))
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const backgroundArt = [
  ['Ursa Major · Book of Fixed Stars', 'Abd al-Rahman al-Sufi', 'https://commons.wikimedia.org/wiki/File:Al_Sufi_-_Book_of_Fixed_Stars_-_Ursa_Major_(The_Great_Bear)_-_Bodleian_Library_-_Marsh_144.jpg'],
  ['The Tychonic system', 'Andreas Cellarius', 'https://commons.wikimedia.org/wiki/File:Cellarius_Harmonia_Macrocosmica_-_Planisphaerium_Braheum.jpg'],
  ['Orion', 'Johannes Hevelius', 'https://commons.wikimedia.org/wiki/File:Johannes_Hevelius_--_Orion.jpg'],
  ['Aurora Borealis', 'Étienne Léopold Trouvelot', 'https://commons.wikimedia.org/wiki/File:Trouvelot_-_Aurora_Borealis_-_1872.jpg'],
  ['Cassiopeia · Urania’s Mirror', 'Sidney Hall', 'https://commons.wikimedia.org/wiki/File:Sidney_Hall_-_Urania%27s_Mirror_-_Cassiopeia_(image_right_side_up).jpg'],
  ['Ursa Major · Urania’s Mirror', 'Sidney Hall', 'https://commons.wikimedia.org/wiki/File:Sidney_Hall_-_Urania%27s_Mirror_-_Ursa_Major.jpg'],
  ['Gemini', 'Johann Elert Bode', 'https://commons.wikimedia.org/wiki/File:Gemini_(Uranographia_Bode).jpg'],
  ['The Copernican system', 'Andreas Cellarius', 'https://commons.wikimedia.org/wiki/File:Cellarius_Harmonia_Macrocosmica_-_Scenographia_Systematis_Copernicani.jpg'],
  ['The Ptolemaic system', 'Andreas Cellarius', 'https://commons.wikimedia.org/wiki/File:Cellarius_Harmonia_Macrocosmica_-_Hypothesis_Ptolemaica.jpg'],
  ['Flammarion woodcut', 'Unknown artist, published in Camille Flammarion’s L’Atmosphère', 'https://commons.wikimedia.org/wiki/File:FlammarionWoodcut.jpg'],
  ['Northern celestial hemisphere', 'Johannes Hevelius', 'https://commons.wikimedia.org/wiki/File:Johannes_Hevelius_-_Prodromus_Astronomia_-_Volume_III_%22Firmamentum_Sobiescianum,_sive_uranographia%22_-_Tavola_Emisfero_Boreale.jpg'],
  ['A Celestial Atlas · Plate 1', 'Alexander Jamieson', 'https://commons.wikimedia.org/wiki/File:Alexander_Jamieson_Celestial_Atlas-Plate_1.jpg'],
]

export default function Footer() {
  const currentYear = new Date().getFullYear()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const credits = useRef<HTMLDialogElement>(null)
  const logoSlot = useRef<HTMLDivElement>(null)
  const nearFooter = useNearViewport(logoSlot, 240)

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
      const { supabase } = await import('../../supabase')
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
              <a href="/publications" className="footer-link">Publications</a>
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
                <a href="mailto:isaac.astro.india@gmail.com" className="footer-email-link">
                  isaac.astro.india@gmail.com
                </a>
              </div>

              <div className="footer-social-block">
                <a href="https://www.instagram.com/isaac.astro.india/" target="_blank" rel="noopener noreferrer" className="footer-link">
                  Instagram
                </a>
                <a href="https://www.linkedin.com/company/isaac-astro-india/home/" target="_blank" rel="noopener noreferrer" className="footer-link">
                  LinkedIn
                </a>
              </div>
            </div>

            <figure className="footer-quote">
              <blockquote>
                “Astronomy compels the soul to look upwards and leads us from this world to another.”
              </blockquote>
              <figcaption>— Plato, <cite>The Republic</cite>, Book VII</figcaption>
            </figure>

            <div className="footer-meta-bar">
              <div className="footer-legal-links">
                <a href="/privacy" className="footer-legal-link">Privacy</a>
                <span className="footer-legal-dot">•</span>
                <a href="/terms" className="footer-legal-link">Terms</a>
                <span className="footer-legal-dot">•</span>
                <button type="button" className="footer-legal-link" aria-haspopup="dialog" onClick={() => credits.current?.showModal()}>
                  Artwork credits
                </button>
              </div>
              <span className="footer-copyright">&copy; {currentYear} ISAAC</span>
              <span className="footer-credit">Indian Synergy of Astronomy &amp; Astrophysics Clubs</span>
            </div>
          </div>
        </div>

        {/* Full Form Editorial Typography Banner */}
        <div className="footer-fullform-wrap">
          <dialog
            ref={credits}
            className="footer-art"
            aria-labelledby="art-title"
            onClick={event => {
              if (event.target === event.currentTarget) event.currentTarget.close()
            }}
          >
            <div className="footer-art-heading">
              <h2 id="art-title">Artwork credits</h2>
              <form method="dialog"><button aria-label="Close artwork credits">×</button></form>
            </div>
            <p>Our backgrounds use cropped, posterised and tinted versions of public-domain works from Wikimedia Commons.</p>
            <ul>
              {backgroundArt.map(([title, artist, source]) => (
                <li key={source}>
                  <a href={source} target="_blank" rel="noopener noreferrer">{title}</a>
                  {artist}
                </li>
              ))}
            </ul>
            <h3>Quote portraits</h3>
            <p className="footer-art-note">Portraits beside page quotes are cropped to 2:3 vertical framing and converted to balanced neutral grayscale to match the home page portrait.</p>
            <ul>
              {PORTRAIT_CREDITS.map(({ author, creditLine, sourceUrl }) => (
                <li key={author}>
                  <a href={sourceUrl} target="_blank" rel="noopener noreferrer">{author}</a>
                  {creditLine}
                </li>
              ))}
            </ul>
          </dialog>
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
