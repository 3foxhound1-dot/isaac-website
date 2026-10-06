import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useMediaViewer } from '../../components/media-viewer'
import { useScrollReveal } from '../../hooks/useScrollReveal'
import './Events.css'

function PinIcon({ className = 'event-svg-icon' }: { className?: string }) {
  return (
    <svg
      className={className}
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  )
}

function CalendarIcon({ className = 'event-svg-icon' }: { className?: string }) {
  return (
    <svg
      className={className}
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
      <line x1="16" x2="16" y1="2" y2="6" />
      <line x1="8" x2="8" y1="2" y2="6" />
      <line x1="3" x2="21" y1="10" y2="10" />
    </svg>
  )
}

function CloseIcon({ className = 'event-svg-icon' }: { className?: string }) {
  return (
    <svg
      className={className}
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

export type EventCategory = 'all' | 'expedition' | 'workshop' | 'symposium' | 'virtual'

export interface EventItem {
  id: string
  title: string
  category: 'expedition' | 'workshop' | 'symposium' | 'virtual'
  categoryLabel: string
  date: string
  dateBadge: { month: string; day: string }
  year: string
  location: string
  region: string
  desc: string
  fullDetails: string
  image: string
  host: string
  status: 'open' | 'limited' | 'upcoming'
  statusLabel: string
}

const EVENTS_DATA: EventItem[] = [
  {
    id: 'hanle-star-party-2026',
    title: 'National Star Party 2026',
    category: 'expedition',
    categoryLabel: 'Dark-Sky Expedition',
    date: 'Oct 12 — 14, 2026',
    dateBadge: { month: 'OCT', day: '12' },
    year: '2026',
    location: 'Hanle Dark Sky Reserve',
    region: 'Ladakh, India',
    desc: 'Join astronomy clubs from across India for high-altitude observational astronomy and astrophotography beneath the Bortle Class 1 skies of Hanle.',
    fullDetails: 'The premier national gathering of collegiate astronomy societies and amateur astrophysicists. Includes 3 nights of uninterrupted deep-sky tracking, Bortle 1 telemetry, telescope alignment tutorials, and collaborative imaging campaigns.',
    image: '/images/star-party.webp',
    host: 'ISAAC National Observatory Council',
    status: 'open',
    statusLabel: 'Registrations Open',
  },
  {
    id: 'deep-sky-astrophotography-masterclass',
    title: 'Astrophotography Masterclass & Processing Pipeline',
    category: 'workshop',
    categoryLabel: 'Technical Workshop',
    date: 'Nov 14, 2026',
    dateBadge: { month: 'NOV', day: '14' },
    year: '2026',
    location: 'Virtual Telemetry Stream',
    region: 'National Broadcast',
    desc: 'Master deep-sky capture, calibration frame acquisition (darks/flats/biases), and PixInsight / Siril post-processing pipelines with veteran astrophotographers.',
    fullDetails: 'A rigorous hands-on computational astronomy session covering narrowband filtering (H-alpha, OIII, SII), mosaic stitching, deconvolution algorithms, and star-reduction techniques for publishable astrophotos.',
    image: '/images/astrophotography.webp',
    host: 'IISc Bangalore Astronomy Society & ISAAC',
    status: 'open',
    statusLabel: 'Registrations Open',
  },
  {
    id: 'solar-eclipse-symposium',
    title: 'Solar Corona & Occultation Symposium',
    category: 'symposium',
    categoryLabel: 'Research Symposium',
    date: 'Dec 04 — 05, 2026',
    dateBadge: { month: 'DEC', day: '04' },
    year: '2026',
    location: 'Udaipur Solar Observatory',
    region: 'Rajasthan, India',
    desc: 'Investigating coronal mass ejections, chromospheric dynamics, and solar filter engineering alongside researchers at the island observatory.',
    fullDetails: 'Co-hosted with regional research institutions, this symposium brings together student researchers to present papers on solar activity cycles, helioseismology, and coronagraph instrumentation.',
    image: '/images/about/about-solar-eclipse.webp',
    host: 'Physical Research Laboratory & ISAAC',
    status: 'limited',
    statusLabel: 'Limited Seats',
  },
  {
    id: 'spiti-solstice-camp',
    title: 'Winter Solstice High-Altitude Observation Camp',
    category: 'expedition',
    categoryLabel: 'Dark-Sky Expedition',
    date: 'Dec 20 — 23, 2026',
    dateBadge: { month: 'DEC', day: '20' },
    year: '2026',
    location: 'Spiti Valley Dark-Sky Base',
    region: 'Himachal Pradesh, India',
    desc: 'Sub-zero astronomical survey capturing winter constellation targets, Messier catalog sweeps, and zodiacal light phenomenon at 3,800m altitude.',
    fullDetails: 'Extreme environment stargazing expedition designed for experienced club delegates. Rigorous cold-weather telescope collimation, battery insulation techniques, and deep-space imaging across long winter nights.',
    image: '/images/about/about-ladakh-station.webp',
    host: 'ISAAC Northern Constellation Chapters',
    status: 'limited',
    statusLabel: 'Limited Seats',
  },
  {
    id: 'precision-optics-summit',
    title: 'Precision Optics & Telescope Mount Assembly',
    category: 'workshop',
    categoryLabel: 'Engineering Workshop',
    date: 'Jan 16 — 17, 2027',
    dateBadge: { month: 'JAN', day: '16' },
    year: '2027',
    location: 'IUCAA Instrumentation Lab',
    region: 'Pune, Maharashtra',
    desc: 'Comprehensive mirror grinding, Foucault testing, robotic equatorial mount building, and OnStep stepper drive integration for collegiate clubs.',
    fullDetails: 'Learn the foundational physics and engineering behind custom Newtonian reflectors and Dobsonian mounts. Includes mirror testing, optical alignment, and building Arduino-driven automated tracking mounts.',
    image: '/images/about/about-optics-gears.webp',
    host: 'IUCAA Student Astronomy Working Group',
    status: 'upcoming',
    statusLabel: 'Opening Soon',
  },
  {
    id: 'radio-astronomy-gmrt',
    title: 'Radio Astronomy & Interferometry Field Camp',
    category: 'workshop',
    categoryLabel: 'Research Camp',
    date: 'Feb 08 — 10, 2027',
    dateBadge: { month: 'FEB', day: '08' },
    year: '2027',
    location: 'Giant Metrewave Radio Telescope (GMRT)',
    region: 'Khodad, Maharashtra',
    desc: 'Experiencing world-class low-frequency radio astronomy, pulsar detection methodology, and antenna array telemetry at NCRA’s premier array.',
    fullDetails: 'A technical immersion into radio interferometry, 21cm hydrogen line measurements, and processing synthetic aperture radio maps alongside observatory engineers.',
    image: '/images/about/about-radio-dish.webp',
    host: 'NCRA-TIFR Student Outreach & ISAAC',
    status: 'upcoming',
    statusLabel: 'Opening Soon',
  },
  {
    id: 'spectrophotometry-summit',
    title: 'Spectral Photometry & Stellar Composition Summit',
    category: 'symposium',
    categoryLabel: 'Virtual Symposium',
    date: 'Feb 27, 2027',
    dateBadge: { month: 'FEB', day: '27' },
    year: '2027',
    location: 'Distributed Online Symposium',
    region: 'Virtual Session',
    desc: 'Deciphering stellar metallicity, spectral classification (OBAFGKM), and slit spectroscopy data captured with university-level diffraction gratings.',
    fullDetails: 'Learn how amateur spectrometers attached to 8-inch telescopes can measure star surface temperatures, chemical fingerprints, and radial velocities with high fidelity.',
    image: '/images/about/about-spectrum-lines.webp',
    host: 'ISAAC Academic Working Group',
    status: 'upcoming',
    statusLabel: 'Opening Soon',
  },
  {
    id: 'planetary-imaging-broadcast',
    title: 'Planetary Imaging & High-Frame-Rate Lucky Imaging',
    category: 'virtual',
    categoryLabel: 'Virtual Masterclass',
    date: 'Mar 15, 2027',
    dateBadge: { month: 'MAR', day: '15' },
    year: '2027',
    location: 'Distributed Multi-Observatory Stream',
    region: 'Virtual Session',
    desc: 'Live high-frame-rate capture session targeting Jupiter’s Great Red Spot and Saturn’s Cassini Division utilizing lucky imaging stacking.',
    fullDetails: 'Explores high-speed planetary CMOS cameras, FireCapture scripting, AutoStakkert wavelet sharpening in RegiStax, and atmospheric dispersion correction.',
    image: '/images/about/about-saturn-pedestal.webp',
    host: 'ISAAC Planetary Science Division',
    status: 'upcoming',
    statusLabel: 'Opening Soon',
  },
]

export default function Events() {
  const { openImage } = useMediaViewer()
  const pageRef = useRef<HTMLDivElement>(null)
  useScrollReveal(pageRef)
  const [selectedCategory, setSelectedCategory] = useState<EventCategory>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null)

  // Smooth click-to-view image in minimal media viewer
  const handleImageClick = (e: React.MouseEvent, src: string, alt?: string) => {
    e.stopPropagation()
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    openImage(src, alt, {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    })
  }

  // Filter events based on active category & search query
  const filteredEvents = EVENTS_DATA.filter((event) => {
    const matchesCategory = selectedCategory === 'all' || event.category === selectedCategory
    const query = searchQuery.toLowerCase().trim()
    const matchesSearch =
      !query ||
      event.title.toLowerCase().includes(query) ||
      event.location.toLowerCase().includes(query) ||
      event.region.toLowerCase().includes(query) ||
      event.host.toLowerCase().includes(query) ||
      event.categoryLabel.toLowerCase().includes(query)
    return matchesCategory && matchesSearch
  })

  // Premier spotlight event (Hanle Star Party)
  const spotlightEvent = EVENTS_DATA[0]

  // ESC key listener & body scroll lock when detail modal is open
  useEffect(() => {
    if (!selectedEvent) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedEvent(null)
      }
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [selectedEvent])

  const handleProposeEventClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    window.history.pushState(null, '', '/login?role=club')
    window.dispatchEvent(new Event('popstate'))
  }

  return (
    <div ref={pageRef} className="events-page-container">
      {/* ── 1. ARCHITECTURAL HERO HEADER ── */}
      <section className="events-hero-section">
        <div className="events-hero-inner">
          <div className="events-tag-wrap hero-anim hero-anim-1">
            <span className="events-tag-dash" />
            <span className="events-tag">EXPEDITIONS &amp; SYMPOSIA</span>
          </div>

          <h1 className="events-hero-title hero-anim hero-anim-2">
            ASTRONOMICAL EXPEDITIONS <br className="events-title-break" />&amp; NETWORK EVENTS
          </h1>

          <p className="events-hero-desc hero-anim hero-anim-3">
            National dark-sky star parties, telescope engineering workshops, observational campaigns, and computational astrophysics summits connecting student societies across India.
          </p>

          {/* Controls row: Category Filter Pills + Search Bar */}
          <div className="events-controls-row hero-anim hero-anim-4">
            <div className="events-filter-pills" role="tablist" aria-label="Event Categories">
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'all'}
                className={`events-pill-btn ${selectedCategory === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('all')}
              >
                ALL EVENTS
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'expedition'}
                className={`events-pill-btn ${selectedCategory === 'expedition' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('expedition')}
              >
                EXPEDITIONS
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'workshop'}
                className={`events-pill-btn ${selectedCategory === 'workshop' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('workshop')}
              >
                WORKSHOPS
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'symposium'}
                className={`events-pill-btn ${selectedCategory === 'symposium' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('symposium')}
              >
                SYMPOSIA
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'virtual'}
                className={`events-pill-btn ${selectedCategory === 'virtual' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('virtual')}
              >
                VIRTUAL
              </button>
            </div>

            <div className="events-search-box">
              <input
                type="text"
                placeholder="Search expeditions, locations, hosts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="events-search-input"
                aria-label="Filter events"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="events-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. SPOTLIGHT EVENT (National Star Party 2026) ── */}
      {selectedCategory === 'all' && searchQuery.trim() === '' && (
        <section className="events-spotlight-section reveal">
          <div className="events-spotlight-inner">
            <div className="events-spotlight-grid">
              {/* Media Column - Left half, Borderless, Soft Fade Right */}
              <div
                className="events-spotlight-media-box"
                onClick={(e) => handleImageClick(e, spotlightEvent.image, spotlightEvent.title)}
                title="Click to view image in full resolution"
              >
                <img
                  src={spotlightEvent.image}
                  alt={spotlightEvent.title}
                  className="events-spotlight-img"
                />
                <div className="events-spotlight-media-fade" />
              </div>

              {/* Editorial Content Column */}
              <div className="events-spotlight-dossier">
                <div className="events-spotlight-kicker-row">
                  <span className="events-spotlight-kicker">{spotlightEvent.categoryLabel}</span>
                  <span className="events-spotlight-date">{spotlightEvent.date}</span>
                </div>

                <h2 className="events-spotlight-title">
                  <span>NATIONAL STAR</span>
                  <span>PARTY 2026</span>
                </h2>
                <p className="events-spotlight-location">
                  <PinIcon />
                  <span>{spotlightEvent.location}, {spotlightEvent.region}</span>
                </p>

                <p className="events-spotlight-desc">
                  {spotlightEvent.desc}
                </p>

                <div className="events-spotlight-actions">
                  <button
                    type="button"
                    className="events-spotlight-btn"
                    onClick={() => setSelectedEvent(spotlightEvent)}
                  >
                    VIEW DETAILS
                  </button>
                  <a
                    href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(spotlightEvent.title)}&dates=20261012T000000Z/20261015T000000Z&details=${encodeURIComponent(spotlightEvent.desc)}&location=${encodeURIComponent(spotlightEvent.location)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="events-secondary-link"
                  >
                    ADD TO CALENDAR
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── 3. EDITORIAL DIVIDER BANNER ── */}
      <section className="events-banner-section reveal">
        <div className="events-spread-banner">
          <span className="events-banner-left">CALENDAR</span>
          <span className="events-banner-line" />
          <span className="events-banner-right">ALL EVENTS ({filteredEvents.length})</span>
        </div>
      </section>

      {/* ── 4. ARCHITECTURAL EVENTS GRID ── */}
      <section className="events-grid-section">
        <div className="events-grid-inner">
          {filteredEvents.length === 0 ? (
            <div className="events-empty-state">
              <p className="events-empty-title">NO EVENTS FOUND</p>
              <p className="events-empty-sub">No expeditions or sessions match your query. Try resetting your search.</p>
              <button
                type="button"
                className="events-reset-btn"
                onClick={() => {
                  setSelectedCategory('all')
                  setSearchQuery('')
                }}
              >
                RESET FILTERS
              </button>
            </div>
          ) : (
            <div className="events-cards-grid">
              {filteredEvents.map((event, idx) => (
                <article
                  key={event.id}
                  className={`event-plate-card reveal reveal-d${(idx % 4) + 1}`}
                  onClick={() => setSelectedEvent(event)}
                  tabIndex={0}
                  role="button"
                  aria-label={`View details for ${event.title}`}
                >
                  {/* Card Media Window with seamless dissolve */}
                  <div
                    className="event-card-media"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleImageClick(e, event.image, event.title)
                    }}
                    title="Click to view image in full resolution"
                  >
                    <img
                      src={event.image}
                      alt={event.title}
                      className="event-card-img"
                      loading="lazy"
                    />
                    <div className="event-card-media-fade" />
                  </div>

                  {/* Card Content Body */}
                  <div className="event-card-content">
                    <div className="event-card-meta-row">
                      <span className="event-card-date-badge">
                        {event.dateBadge.month} {event.dateBadge.day}
                      </span>
                      <div className="event-card-place">
                        <PinIcon />
                        <div className="event-card-place-lines">
                          <span className="event-card-place-text">{event.location},</span>
                          <span className="event-card-place-text">{event.region}</span>
                        </div>
                      </div>
                    </div>

                    <h3 className="event-card-title">{event.title}</h3>
                    <p className="event-card-desc">{event.desc}</p>

                    <div className="event-card-footer">
                      <span className="event-card-host">HOST: {event.host}</span>
                      <button
                        type="button"
                        className="event-card-detail-btn"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedEvent(event)
                        }}
                      >
                        VIEW DETAILS
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── 5. PROPOSE AN EVENT / HOST WITH ISAAC SECTION ── */}
      <section className="events-propose-section reveal">
        <div className="events-propose-inner">
          <div className="events-propose-grid">
            <div className="events-propose-copy">
              <div className="sidebar-tag-wrap">
                <span className="sidebar-tag-dash" />
                <span className="sidebar-tag">COLLABORATIVE PROGRAMMING</span>
              </div>
              <h2 className="events-propose-heading">
                CO-HOST AN EXPEDITION OR WORKSHOP WITH THE ISAAC NETWORK
              </h2>
              <p className="events-propose-desc">
                Affiliated university chapters can propose nationwide observation camps, coordinate regional telescope grinding workshops, or broadcast scientific symposia directly to hundreds of astronomy students across India.
              </p>
              <div className="events-propose-action">
                <a href="/login?role=club" className="events-propose-link" onClick={handleProposeEventClick}>
                  <span>SUBMIT EVENT PROPOSAL</span>
                  <span className="events-arrow-glyph">→</span>
                </a>
              </div>
            </div>

            <div className="events-propose-meta">
              <div className="events-meta-column">
                <span className="events-meta-title">Direct Links</span>
                <a href="/clubs" className="events-meta-link">Network Clubs Directory</a>
                <a href="/resources?type=all-resources" className="events-meta-link">Observation Resources</a>
                <a href="/gallery" className="events-meta-link">Astrophotography Archive</a>
              </div>
              <div className="events-meta-column">
                <span className="events-meta-title">Expedition Tooling</span>
                <span className="events-meta-item">Bortle Dark-Sky Mapping</span>
                <span className="events-meta-item">Collimation Field Toolkits</span>
                <span className="events-meta-item">CCD Calibration Telemetry</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. INTERACTIVE EVENT DETAIL MODAL ── */}
      {selectedEvent &&
        createPortal(
          <div
            className="event-modal-backdrop"
            onClick={() => setSelectedEvent(null)}
            role="dialog"
            aria-modal="true"
          >
            <div className="event-modal-container" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="event-modal-close"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close modal"
              >
                <CloseIcon />
              </button>

              {/* Left Side: Media Hero Cover with blended edge */}
              <div
                className="event-modal-hero-cover"
                onClick={(e) => handleImageClick(e, selectedEvent.image, selectedEvent.title)}
                title="Click to view full image in lightbox"
              >
                <img
                  src={selectedEvent.image}
                  alt={selectedEvent.title}
                  className="event-modal-cover-img"
                />
                <div className="event-modal-cover-gradient" />
              </div>

              {/* Right Side: Detailed Body with specs, descriptions, actions */}
              <div className="event-modal-content-body">
                <div className="event-modal-header-meta">
                  <span className="event-modal-date-tag">
                    <CalendarIcon />
                    <span>{selectedEvent.date}</span>
                  </span>
                  <span className="event-modal-loc-tag">
                    <PinIcon />
                    <span>{selectedEvent.location}, {selectedEvent.region}</span>
                  </span>
                </div>

                <h2 className="event-modal-title">{selectedEvent.title}</h2>
                <p className="event-modal-host">Organized by {selectedEvent.host}</p>

                <div className="event-modal-description-box">
                  <p className="event-modal-lead">{selectedEvent.desc}</p>
                  <p className="event-modal-body-text">{selectedEvent.fullDetails}</p>
                </div>

                <div className="event-modal-specs-grid">
                  <div className="event-modal-spec-cell">
                    <span className="event-modal-spec-label">EXPEDITION TYPE</span>
                    <span className="event-modal-spec-val">{selectedEvent.categoryLabel}</span>
                  </div>
                  <div className="event-modal-spec-cell">
                    <span className="event-modal-spec-label">REGIONAL STATION</span>
                    <span className="event-modal-spec-val">{selectedEvent.region}</span>
                  </div>
                  <div className="event-modal-spec-cell">
                    <span className="event-modal-spec-label">EXPEDITION HOST</span>
                    <span className="event-modal-spec-val">{selectedEvent.host}</span>
                  </div>
                  <div className="event-modal-spec-cell">
                    <span className="event-modal-spec-label">ACADEMIC CYCLE</span>
                    <span className="event-modal-spec-val">{selectedEvent.year} Season</span>
                  </div>
                </div>

                <div className="event-modal-footer-actions">
                  <a
                    href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(selectedEvent.title)}&details=${encodeURIComponent(selectedEvent.desc)}&location=${encodeURIComponent(selectedEvent.location)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="event-modal-cal-btn"
                  >
                    Add to Calendar <span className="events-arrow-glyph">↗</span>
                  </a>
                  <button
                    type="button"
                    className="event-modal-primary-btn"
                    onClick={() => {
                      alert(`Registration for "${selectedEvent.title}" logged. Affiliated members may proceed via their club portal.`)
                      setSelectedEvent(null)
                    }}
                  >
                    Register for Event →
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
