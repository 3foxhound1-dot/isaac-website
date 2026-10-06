import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useMediaViewer } from '../../components/media-viewer'
import { useScrollReveal } from '../../hooks/useScrollReveal'
import './Resources.css'

export type ResourceCategory = 'all' | 'guides' | 'pipelines' | 'engineering' | 'datasets'

export interface ResourceItem {
  id: string
  title: string
  category: 'guides' | 'pipelines' | 'engineering' | 'datasets'
  categoryLabel: string
  format: string
  sizeOrVersion: string
  desc: string
  fullDetails: string
  image: string
  author: string
  license: string
  downloadUrl?: string
}

const RESOURCES_DATA: ResourceItem[] = [
  {
    id: 'io-app-pipeline',
    title: 'ISAAC Open Astrophotography Processing Pipeline (IO-APP)',
    category: 'pipelines',
    categoryLabel: 'Processing Pipeline',
    format: 'Python / Siril CLI Scripts',
    sizeOrVersion: 'v3.2.4 (LTS) • 42 MB',
    desc: 'Automated calibration, dark-frame subtraction, plate-solving, background neutralization, and photometric color calibration scripts optimized for student observatories.',
    fullDetails: 'A high-throughput command-line and Python workflow engineered for batch processing deep-sky astrophotography. Integrates Siril CLI, Astropy, and Starnet++ for seamless star removal, synthetic flat correction, and linear HDR stretching.',
    image: '/images/astrophotography.webp',
    author: 'ISAAC Computational Astrophysics Group',
    license: 'MIT Open Source License',
  },
  {
    id: 'high-altitude-calibration-guide',
    title: 'High-Altitude Astrophotography Field Manual',
    category: 'guides',
    categoryLabel: 'Observational Guide',
    format: 'Technical PDF Document',
    sizeOrVersion: 'Rev 4.1 • 28 MB',
    desc: 'Comprehensive manual for sub-zero deep-sky imaging under Bortle 1 skies, sensor gain optimization, and flat-field calibration in extreme climates.',
    fullDetails: 'Distilled from seven national observational expeditions in Hanle and Spiti. Covers cold-temperature battery mitigation, dew-heater calibration, CMOS camera unity-gain matching, and narrowband exposure framing.',
    image: '/images/about/about-ladakh-station.webp',
    author: 'ISAAC National Observatory Council',
    license: 'Creative Commons CC BY-NC 4.0',
  },
  {
    id: 'dobsonian-cad-blueprints',
    title: 'Truss-Tube Dobsonian & OnStep Stepper Mount CAD',
    category: 'engineering',
    categoryLabel: 'Engineering Blueprint',
    format: 'STEP / DXF / 3D CAD Files',
    sizeOrVersion: 'Complete Blueprint Pack • 64 MB',
    desc: 'Precision CNC cut patterns and 3D printable mechanical assemblies for an 8-inch f/6 telescope with Arduino-driven OnStep automated tracking.',
    fullDetails: 'Open hardware telescope blueprints designed for university fabrication labs. Includes finite-element mirror cell calculations, Teflon-bearing azimuth ground boards, and custom 3D-printed helical focusers.',
    image: '/images/about/about-optics-gears.webp',
    author: 'IUCAA Student Astronomy Working Group',
    license: 'CERN Open Hardware Licence (OHL-S)',
  },
  {
    id: 'dark-sky-reserve-atlas',
    title: 'India Dark-Sky Sanctuary Atlas & Bortle Maps',
    category: 'guides',
    categoryLabel: 'Observational Guide',
    format: 'GeoJSON / High-Res Atlas PDF',
    sizeOrVersion: '2026 Edition • 52 MB',
    desc: 'Calibrated light pollution telemetry covering Ladakh, Spiti Valley, the Western Ghats, and the Nilgiri hills with SQM readings and seasonal cloud models.',
    fullDetails: 'Derived from VIIRS day-night band satellite observations cross-referenced with hundreds of handheld Unihedron Sky Quality Meter (SQM) readings logged by ISAAC member clubs across India.',
    image: '/images/star-party.webp',
    author: 'ISAAC Cartography Division',
    license: 'Open Database License (ODbL)',
  },
  {
    id: 'stellar-photometry-pipeline',
    title: 'Stellar Photometry & Occultation Reduction Suite',
    category: 'pipelines',
    categoryLabel: 'Processing Pipeline',
    format: 'Jupyter Notebooks / Python',
    sizeOrVersion: 'v2.1.0 • 15 MB',
    desc: 'Aperture photometry light curve extraction pipelines for exoplanet transit monitoring and lunar asteroid occultation timestamping.',
    fullDetails: 'Provides robust differential photometry across variable stellar targets. Features automated comparison star selection, cosmic ray rejection, airmass detrending, and transit curve fitting with PyTransit.',
    image: '/images/about/about-spectrum-lines.webp',
    author: 'ISAAC Academic Working Group',
    license: 'GNU General Public License v3',
  },
  {
    id: 'hydrogen-line-radio-schematics',
    title: '21cm Neutral Hydrogen Radio Telescope Schematics',
    category: 'engineering',
    categoryLabel: 'Engineering Blueprint',
    format: 'KiCAD / Gerber / BOM Pack',
    sizeOrVersion: 'Hardware Spec v1.8 • 22 MB',
    desc: 'Low-noise amplifier (LNA) schematics, parabolic dish feeds, and SDR demodulation code to measure the Milky Way’s galactic rotation curve.',
    fullDetails: 'A student-buildable radio astronomy kit tuned to 1420.405 MHz. Includes two-stage SAW filter LNA designs, cantenna waveguide specifications, and GNU Radio scripts for Doppler frequency extraction.',
    image: '/images/about/about-radio-dish.webp',
    author: 'NCRA-TIFR Student Outreach & ISAAC',
    license: 'CERN Open Hardware Licence (OHL-P)',
  },
  {
    id: 'solar-eclipse-coronagraph-toolkit',
    title: 'Solar Occultation & Coronal Streamer Toolkit',
    category: 'pipelines',
    categoryLabel: 'Processing Pipeline',
    format: 'Shell Scripts & Python Algorithms',
    sizeOrVersion: 'v1.4 • 31 MB',
    desc: 'HDR exposure alignment scripts, Druckmüller-style adaptive contrast filters, and white-light coronal feature enhancement algorithms.',
    fullDetails: 'Processes high-speed solar eclipse bracketed sequences. Uses phase-correlation image stabilization, radial gradient filtration, and unsharp masking to resolve magnetic plasma loops in the solar corona.',
    image: '/images/about/about-solar-eclipse.webp',
    author: 'Physical Research Laboratory & ISAAC',
    license: 'MIT Open Source License',
  },
  {
    id: 'raw-fits-deepsky-archive',
    title: 'ISAAC National Calibrated Raw FITS Archive',
    category: 'datasets',
    categoryLabel: 'Scientific Dataset',
    format: '16-bit Raw FITS Images',
    sizeOrVersion: 'Public Cloud Bucket • 140 GB',
    desc: 'Curated repository of science-grade raw exposures (Messier, Caldwell, Sharpless objects) captured across university telescope networks for research analysis.',
    fullDetails: 'Uncompressed FITS files complete with WCS astrometric plate-solved headers, temperature sensor logs, and dark/flat calibration frames. Available for student data science experiments and image processing competitions.',
    image: '/images/about/about-saturn-pedestal.webp',
    author: 'ISAAC National Data Consortium',
    license: 'Open Data Commons (ODC-By)',
  },
]

export default function Resources() {
  const { openImage } = useMediaViewer()
  const pageRef = useRef<HTMLDivElement>(null)
  useScrollReveal(pageRef)
  const [selectedCategory, setSelectedCategory] = useState<ResourceCategory>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedResource, setSelectedResource] = useState<ResourceItem | null>(null)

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

  // Filter resources based on category and search query
  const filteredResources = RESOURCES_DATA.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory
    const query = searchQuery.toLowerCase().trim()
    const matchesSearch =
      !query ||
      item.title.toLowerCase().includes(query) ||
      item.desc.toLowerCase().includes(query) ||
      item.author.toLowerCase().includes(query) ||
      item.format.toLowerCase().includes(query) ||
      item.categoryLabel.toLowerCase().includes(query)
    return matchesCategory && matchesSearch
  })

  // Spotlight premier tool (IO-APP)
  const spotlightResource = RESOURCES_DATA[0]

  // ESC key listener & body scroll lock when detail modal is open
  useEffect(() => {
    if (!selectedResource) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedResource(null)
      }
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [selectedResource])

  const handleProposeToolClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    window.history.pushState(null, '', '/login?role=club')
    window.dispatchEvent(new Event('popstate'))
  }

  return (
    <div ref={pageRef} className="resources-page-container">
      {/* ── 1. ARCHITECTURAL HERO HEADER ── */}
      <section className="resources-hero-section">
        <div className="resources-hero-inner">
          <div className="resources-tag-wrap hero-anim hero-anim-1">
            <span className="resources-tag-dash" />
            <span className="resources-tag">KNOWLEDGE REPOSITORY &amp; TOOLING</span>
          </div>

          <h1 className="resources-hero-title hero-anim hero-anim-2">
            ASTRONOMICAL ARCHIVES <br className="resources-title-break" />&amp; OBSERVATIONAL TOOLING
          </h1>

          <p className="resources-hero-desc hero-anim hero-anim-3">
            Open-source astrophotography reduction pipelines, telescope construction blueprints, dark-sky reserve maps, and peer-reviewed telemetry archives engineered for student researchers across India.
          </p>

          {/* Controls: Category Filter Capsule + Search Bar */}
          <div className="resources-controls-row hero-anim hero-anim-4">
            <div className="resources-filter-pills" role="tablist" aria-label="Resource Categories">
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'all'}
                className={`resources-pill-btn ${selectedCategory === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('all')}
              >
                ALL ARCHIVES
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'pipelines'}
                className={`resources-pill-btn ${selectedCategory === 'pipelines' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('pipelines')}
              >
                PIPELINES
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'guides'}
                className={`resources-pill-btn ${selectedCategory === 'guides' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('guides')}
              >
                OBSERVATIONAL GUIDES
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'engineering'}
                className={`resources-pill-btn ${selectedCategory === 'engineering' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('engineering')}
              >
                ENGINEERING
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'datasets'}
                className={`resources-pill-btn ${selectedCategory === 'datasets' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('datasets')}
              >
                DATASETS
              </button>
            </div>

            <div className="resources-search-box">
              <span className="resources-search-icon">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tools, pipelines, or formats..."
                className="resources-search-input"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="resources-search-clear"
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. MONOLITHIC SPOTLIGHT SHOWCASE (FEATURED REPOSITORY TOOL) ── */}
      {selectedCategory === 'all' && !searchQuery && (
        <section className="resources-spotlight-section reveal">
          <div className="resources-spotlight-inner">
            <div className="resources-spotlight-grid">
              {/* Left Column: Media Box */}
              <div
                className="resources-spotlight-media-box"
                onClick={(e) => handleImageClick(e, spotlightResource.image, spotlightResource.title)}
                title="Click to view full image"
              >
                <img
                  src={spotlightResource.image}
                  alt={spotlightResource.title}
                  className="resources-spotlight-img"
                  loading="lazy"
                />
                <div className="resources-plate-badge-overlay">
                  <span className="resources-plate-tag">CORE INFRASTRUCTURE</span>
                  <span className="resources-plate-meta">{spotlightResource.format}</span>
                </div>
              </div>

              {/* Right Column: Dossier */}
              <div className="resources-spotlight-dossier">
                <div className="resources-dossier-header">
                  <span className="resources-status-indicator">
                    <span className="resources-pulse-dot" />
                    Open Access
                  </span>
                  <span className="resources-dossier-meta">{spotlightResource.sizeOrVersion}</span>
                </div>

                <h2 className="resources-spotlight-title">{spotlightResource.title}</h2>
                <p className="resources-spotlight-author">Maintained by {spotlightResource.author}</p>

                <p className="resources-spotlight-desc">
                  {spotlightResource.desc}
                </p>

                <div className="resources-dossier-specs">
                  <div className="resources-spec-item">
                    <span className="spec-label">RUNTIME COMPATIBILITY</span>
                    <span className="spec-val">Python 3.10+ / Siril CLI / Linux / macOS / Windows</span>
                  </div>
                  <div className="resources-spec-item">
                    <span className="spec-label">LICENSE AGREEMENT</span>
                    <span className="spec-val">{spotlightResource.license}</span>
                  </div>
                  <div className="resources-spec-item">
                    <span className="spec-label">DOCUMENTATION</span>
                    <span className="spec-val">Included Technical Manual &amp; Jupyter Tutorials</span>
                  </div>
                </div>

                <div className="resources-spotlight-actions">
                  <button
                    type="button"
                    className="resources-primary-btn"
                    onClick={() => setSelectedResource(spotlightResource)}
                  >
                    <span>TECHNICAL DOSSIER</span>
                    <span className="resources-arrow-glyph">→</span>
                  </button>
                  <a
                    href="https://github.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="resources-secondary-link"
                  >
                    VIEW REPOSITORY <span className="resources-arrow-glyph">↗</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── 3. EDITORIAL BANNER DIVIDER ── */}
      <section className="resources-banner-section reveal">
        <div className="resources-spread-banner">
          <span className="resources-banner-left">LEDGER</span>
          <span className="resources-banner-line" />
          <span className="resources-banner-right">ALL ARCHIVES ({filteredResources.length})</span>
        </div>
      </section>

      {/* ── 4. ARCHITECTURAL RESOURCES GRID ── */}
      <section className="resources-grid-section">
        <div className="resources-grid-inner">
          {filteredResources.length === 0 ? (
            <div className="resources-empty-state">
              <p className="resources-empty-title">NO TOOLING FOUND</p>
              <p className="resources-empty-sub">No resources match your search parameters. Try clearing your filters.</p>
              <button
                type="button"
                className="resources-reset-btn"
                onClick={() => {
                  setSelectedCategory('all')
                  setSearchQuery('')
                }}
              >
                RESET FILTERS
              </button>
            </div>
          ) : (
            <div className="resources-cards-grid">
              {filteredResources.map((item, idx) => (
                <article key={item.id} className={`resource-plate-card reveal reveal-d${(idx % 4) + 1}`}>
                  {/* Media Frame */}
                  <div
                    className="resource-card-media"
                    onClick={(e) => handleImageClick(e, item.image, item.title)}
                    title="Click to view full image"
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      className="resource-card-img"
                      loading="lazy"
                    />
                    <div className="resource-card-top-tags">
                      <span className="resource-category-badge">{item.categoryLabel}</span>
                      <span className="resource-format-tag">{item.format}</span>
                    </div>

                    <div className="resource-plate-stamp">
                      <span className="plate-stamp-num">PLATE 0{idx + 1}</span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="resource-card-content">
                    <div className="resource-card-meta-row">
                      <span className="resource-card-version">{item.sizeOrVersion}</span>
                      <span className="resource-card-license">{item.license.split(' ')[0]}</span>
                    </div>

                    <h3 className="resource-card-title">{item.title}</h3>
                    <p className="resource-card-desc">{item.desc}</p>

                    <div className="resource-card-footer">
                      <span className="resource-card-author">{item.author}</span>
                      <button
                        type="button"
                        className="resource-card-detail-btn"
                        onClick={() => setSelectedResource(item)}
                      >
                        <span>DOSSIER</span>
                        <span className="resources-arrow-glyph">→</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── 5. SUBMIT TOOLING / OPEN SCIENCE AFFILIATE SECTION ── */}
      <section className="resources-propose-section reveal">
        <div className="resources-propose-inner">
          <div className="resources-propose-grid">
            <div className="resources-propose-copy">
              <div className="sidebar-tag-wrap">
                <span className="sidebar-tag-dash" />
                <span className="sidebar-tag">OPEN ASTRONOMICAL INITIATIVE</span>
              </div>
              <h2 className="resources-propose-heading">
                PUBLISH OBSERVATIONAL BLUEPRINTS OR RESEARCH SCRIPTS WITH ISAAC
              </h2>
              <p className="resources-propose-desc">
                Have your club’s telescope automation software, custom optics grinding benchmarks, or reduction pipelines peer-reviewed and distributed to collegiate societies across the national constellation.
              </p>
              <div className="resources-propose-action">
                <a href="/login?role=club" className="resources-propose-link" onClick={handleProposeToolClick}>
                  <span>SUBMIT TOOLING FOR REVIEW</span>
                  <span className="resources-arrow-glyph">→</span>
                </a>
              </div>
            </div>

            <div className="resources-propose-meta">
              <div className="resources-meta-column">
                <span className="resources-meta-title">Repository Standards</span>
                <span className="resources-meta-item">Open Science Compliance</span>
                <span className="resources-meta-item">FITS World Coordinate Standard (WCS)</span>
                <span className="resources-meta-item">GPLv3 / MIT / CC-BY Licensing</span>
              </div>
              <div className="resources-meta-column">
                <span className="resources-meta-title">Quick Access</span>
                <a href="/clubs" className="resources-meta-link">Network Clubs Directory</a>
                <a href="/events" className="resources-meta-link">Upcoming Expeditions</a>
                <a href="/gallery" className="resources-meta-link">Astrophotography Gallery</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. RESOURCE DETAIL MODAL ── */}
      {selectedResource &&
        createPortal(
          <div
            className="resource-modal-backdrop"
            onClick={() => setSelectedResource(null)}
            role="dialog"
            aria-modal="true"
          >
            <div className="resource-modal-container" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="resource-modal-close"
                onClick={() => setSelectedResource(null)}
                aria-label="Close"
              >
                ✕
              </button>

              <div
                className="resource-modal-hero-cover"
                onClick={(e) => handleImageClick(e, selectedResource.image, selectedResource.title)}
                title="Click to expand image"
              >
                <img
                  src={selectedResource.image}
                  alt={selectedResource.title}
                  className="resource-modal-cover-img"
                />
                <div className="resource-modal-cover-gradient" />
                <div className="resource-modal-cover-badges">
                  <span className="resource-category-badge">{selectedResource.categoryLabel}</span>
                  <span className="resource-format-tag">{selectedResource.format}</span>
                </div>
              </div>

              <div className="resource-modal-content-body">
                <div className="resource-modal-header-meta">
                  <span className="resource-modal-meta-tag">📦 {selectedResource.sizeOrVersion}</span>
                  <span className="resource-modal-license-tag">⚖️ {selectedResource.license}</span>
                </div>

                <h2 className="resource-modal-title">{selectedResource.title}</h2>
                <p className="resource-modal-author">Published by {selectedResource.author}</p>

                <div className="resource-modal-description-box">
                  <p className="resource-modal-lead">{selectedResource.desc}</p>
                  <p className="resource-modal-body-text">{selectedResource.fullDetails}</p>
                </div>

                <div className="resource-modal-footer-actions">
                  <a
                    href="https://github.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="resource-modal-git-btn"
                  >
                    View Source Repository <span className="resources-arrow-glyph">↗</span>
                  </a>
                  <button
                    type="button"
                    className="resource-modal-primary-btn"
                    onClick={() => {
                      alert(`Downloading archive: ${selectedResource.title} (${selectedResource.sizeOrVersion})`)
                      setSelectedResource(null)
                    }}
                  >
                    Download Resource Archive ↓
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
