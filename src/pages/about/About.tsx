import React, { useRef } from 'react'
import { useMediaViewer } from '../../components/media-viewer'
import { useScrollReveal } from '../../hooks/useScrollReveal'
import './About.css'

export default function About() {
  const { openImage } = useMediaViewer()
  const pageRef = useRef<HTMLDivElement>(null)
  useScrollReveal(pageRef)

  const handleImageClick = (e: React.MouseEvent, src: string, alt?: string) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    openImage(src, alt, {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    })
  }

  const handleClubPortalClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    window.history.pushState(null, '', '/login?role=club')
    window.dispatchEvent(new Event('popstate'))
  }

  return (
    <div ref={pageRef} className="about-page-container">
      {/* ── 1. EDITORIAL HERO: ABOUT / ISAAC & TALL APERTURES ── */}
      <section className="about-arch-hero">
        <div className="about-hero-stage">
          {/* Top Row: Left Eyebrow Description */}
          <div className="about-hero-left-col">
            <p className="about-eyebrow-caption hero-anim hero-anim-1">
              Our synergy's dedication to the cosmic expanse reflects a deep reverence for observational science, uniting student observatories and astrophysicists across India.
            </p>

            {/* Giant Overlapping Title: ABOUT / — ISAAC */}
            <h1 className="about-massive-title hero-anim hero-anim-2">
              <span className="about-title-row">
                <span className="about-word-main">ABOUT</span>
              </span>
              <span className="about-title-row about-title-row-indented">
                <span className="about-title-dash" />
                <span className="about-word-main">ISAAC</span>
              </span>
            </h1>
          </div>

          {/* Right Column: Architectural 3-Window Continuous Sliced Image Aperture */}
          <div className="about-triptych-stage hero-anim hero-anim-3">
            <div className="about-triptych-panoramic-container">
              {/* Window 1: Left Slice (offset start) */}
              <div
                className="about-pano-window about-window-1"
                onClick={(e) => handleImageClick(e, '/images/about/about-hero-triptych-source.webp', 'Observatory Arch Aperture')}
                title="Click to view full image"
              >
                <div className="about-pano-slice-track about-track-1">
                  <img
                    src="/images/about/about-hero-triptych-source.webp"
                    alt="Observatory Arch Aperture - Left Window"
                    className="about-pano-img"
                  />
                </div>
              </div>

              {/* Window 2: Middle Slice (tallest, center) */}
              <div
                className="about-pano-window about-window-2"
                onClick={(e) => handleImageClick(e, '/images/about/about-hero-triptych-source.webp', 'Observatory Arch Aperture')}
                title="Click to view full image"
              >
                <div className="about-pano-slice-track about-track-2">
                  <img
                    src="/images/about/about-hero-triptych-source.webp"
                    alt="Observatory Arch Aperture - Middle Window"
                    className="about-pano-img"
                  />
                </div>
              </div>

              {/* Window 3: Right Slice */}
              <div
                className="about-pano-window about-window-3"
                onClick={(e) => handleImageClick(e, '/images/about/about-hero-triptych-source.webp', 'Observatory Arch Aperture')}
                title="Click to view full image"
              >
                <div className="about-pano-slice-track about-track-3">
                  <img
                    src="/images/about/about-hero-triptych-source.webp"
                    alt="Observatory Arch Aperture - Right Window"
                    className="about-pano-img"
                  />
                </div>
              </div>
            </div>

            {/* Sub-caption below right edge of the windows */}
            <div className="about-hero-subcaption">
              <p>
                From college terraces to dark sky sanctuaries, ISAAC has been constructing the infrastructure of Indian student astronomy, connecting chapters into a unified national constellation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. MONOLITHIC STATEMENT SECTION ── */}
      <section className="about-statement-section">
        <div className="about-statement-header reveal">
          <span className="about-since-tag">ESTABLISHED FOR THE STARS</span>
          <h2 className="about-statement-text">
            WE HAVE BEEN BUILDING THE HORIZONS OF INDIAN ASTRONOMY FOR <span className="about-highlight-word">EVERY GENERATION</span>
          </h2>
        </div>

        {/* Monolith Pedestal Showcase Frame */}
        <div className="about-pedestal-display reveal reveal-d1">
          <div
            className="about-media-box about-pedestal-box"
            onClick={(e) => handleImageClick(e, '/images/about/about-saturn-pedestal.webp', 'Floating Plinth Pedestal with Saturn in Deep Space')}
            title="Click to view full image"
          >
            <img
              src="/images/about/about-saturn-pedestal.webp"
              alt="Floating Plinth Pedestal with Saturn in Deep Space"
              className="about-pedestal-img"
              loading="lazy"
            />
            <div className="about-pedestal-content">
              <p className="about-pedestal-quote">
                Observational endurance ensures that our network withstands the test of time, while collegiate synergy allows us to explore deeper cosmic frontiers and dark-sky frontiers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. ASYMMETRICAL EDITORIAL SPREAD: SYNERGY & STELLAR ── */}
      <section className="about-asym-spread-section">
        {/* Section Title Banner with Connecting Line */}
        <div className="about-spread-banner reveal">
          <span className="about-banner-left">SYNERGY</span>
          <span className="about-banner-line" />
          <span className="about-banner-right">STELLAR</span>
        </div>

        {/* Asymmetrical Grid Row 1 */}
        <div className="about-asym-row about-asym-row-1 reveal reveal-d1">
          <div className="about-asym-text-block">
            <h3 className="about-asym-block-title">COMMITTED TO RESEARCH &amp; OUTREACH</h3>
            <p className="about-asym-block-desc">
              At ISAAC, research excellence is woven into every chapter of our collective network. We recognize the intrinsic value of student-led discovery and foster it with state-of-the-art telemetry, telescope collimation workshops, and shared dark-sky excursions.
            </p>
            <div className="about-asym-link-wrap">
              <a href="/clubs" className="about-editorial-link">
                View Network Clubs <span className="about-arrow-glyph">→</span>
              </a>
            </div>
          </div>

          <div className="about-asym-media-block about-media-large">
            <div
              className="about-media-box"
              onClick={(e) => handleImageClick(e, '/images/about/about-ladakh-station.webp', 'High Altitude Dark Sky Observatory Station in Ladakh')}
              title="Click to view full image"
            >
              <img
                src="/images/about/about-ladakh-station.webp"
                alt="High Altitude Dark Sky Observatory Station in Ladakh"
                className="about-plate-img"
                loading="lazy"
              />
              <div className="about-placeholder-overlay">
                <span className="about-ph-badge">PLATE 01</span>
                <span className="about-ph-title">High Altitude Dark Sky Station</span>
                <span className="about-ph-meta">Hanle Reserve, Ladakh</span>
              </div>
            </div>
          </div>
        </div>

        {/* Asymmetrical Grid Row 2 */}
        <div className="about-asym-row about-asym-row-2 reveal">
          <div className="about-asym-media-block about-media-tall">
            <div
              className="about-media-box"
              onClick={(e) => handleImageClick(e, '/images/about/about-optics-gears.webp', 'Precision Optics Mirror Grinding and Telescope Gears Technical Sketch')}
              title="Click to view full image"
            >
              <img
                src="/images/about/about-optics-gears.webp"
                alt="Precision Optics Mirror Grinding and Telescope Gears Technical Sketch"
                className="about-plate-img"
                loading="lazy"
              />
              <div className="about-placeholder-overlay">
                <span className="about-ph-badge">PLATE 02</span>
                <span className="about-ph-title">Precision Optics &amp; Mount Assembly</span>
                <span className="about-ph-meta">Engineering Workshop Series</span>
              </div>
            </div>
          </div>

          <div className="about-asym-subcol">
            <div className="about-asym-text-block">
              <h3 className="about-asym-block-title">DISPERSION OF KNOWLEDGE</h3>
              <p className="about-asym-block-desc">
                By democratizing astrophotography processing pipelines and open astronomical data sets, we minimize barriers for regional universities and empower novice observers with world-class computational tools.
              </p>
            </div>

            {/* Split Duo Artwork Plates */}
            <div className="about-duo-placeholders">
              <div className="about-duo-item">
                <div
                  className="about-media-box"
                  onClick={(e) => handleImageClick(e, '/images/about/about-spectrum-lines.webp', 'Celestial Star Spectrum Line Refraction Sketch')}
                  title="Click to view full image"
                >
                  <img
                    src="/images/about/about-spectrum-lines.webp"
                    alt="Celestial Star Spectrum Line Refraction Sketch"
                    className="about-plate-img"
                    loading="lazy"
                  />
                  <div className="about-placeholder-overlay">
                    <span className="about-ph-badge">PLATE 03A</span>
                    <span className="about-ph-title">Spectral Photometry</span>
                  </div>
                </div>
              </div>

              <div className="about-duo-item">
                <div
                  className="about-media-box"
                  onClick={(e) => handleImageClick(e, '/images/about/about-solar-eclipse.webp', 'Total Solar Eclipse Corona and Observatory Silhouette')}
                  title="Click to view full image"
                >
                  <img
                    src="/images/about/about-solar-eclipse.webp"
                    alt="Total Solar Eclipse Corona and Observatory Silhouette"
                    className="about-plate-img"
                    loading="lazy"
                  />
                  <div className="about-placeholder-overlay">
                    <span className="about-ph-badge">PLATE 03B</span>
                    <span className="about-ph-title">Solar Corona &amp; Occultation</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. FILMSTRIP / HORIZONTAL GALLERY SECTION ── */}
      <section className="about-strip-section">
        <div className="about-strip-header reveal">
          <p className="about-strip-caption">
            Their collective passion transforms every campus rooftop into a cosmic window, cultivating timeless fascination and rigorous scientific literacy.
          </p>
          <a href="/gallery" className="about-see-gallery-link">
            SEE ARCHIVE <span className="about-arrow-glyph">↗</span>
          </a>
        </div>

        {/* Panoramic Filmstrip Artwork Showcase */}
        <div className="about-filmstrip-panoramic reveal reveal-d1">
          <div
            className="about-media-box about-filmstrip-box"
            onClick={(e) => handleImageClick(e, '/images/about/about-filmstrip-composite.webp', 'Five-panel architectural astronomy sequence')}
            title="Click to view full image"
          >
            <img
              src="/images/about/about-filmstrip-composite.webp"
              alt="Five-panel architectural astronomy sequence: Telescope, Saturn, Constellation, Stargazer, Observatory"
              className="about-filmstrip-composite-img"
              loading="lazy"
            />
          </div>
        </div>

        {/* Banner with Connecting Line */}
        <div className="about-spread-banner about-social-banner">
          <span className="about-banner-left">OUR</span>
          <span className="about-banner-line" />
          <span className="about-banner-right">ALLIANCE</span>
        </div>
      </section>

      {/* ── 5. ENROLLMENT & DIRECTORY LEDGER ── */}
      <section className="about-enroll-section">
        <div className="about-enroll-grid reveal">
          <div className="about-enroll-copy">
            <p className="about-enroll-prompt">
              AFFILIATE YOUR ASTRONOMY CLUB OR BECOME A RECOGNIZED CHAPTER IN THE NATIONAL CONSTELLATION.
            </p>
            <div className="about-enroll-action">
              <a href="/login?role=club" className="about-enroll-link" onClick={handleClubPortalClick}>
                <span>REGISTER CHAPTER</span>
                <span className="about-arrow-glyph">→</span>
              </a>
            </div>
          </div>

          <div className="about-enroll-meta-links">
            <div className="about-meta-col">
              <span className="about-meta-header">Directory</span>
              <a href="/clubs" className="about-meta-link">Institutional Clubs</a>
              <a href="/events" className="about-meta-link">Expeditions</a>
              <a href="/resources?type=all-resources" className="about-meta-link">Research Tooling</a>
            </div>
            <div className="about-meta-col">
              <span className="about-meta-header">Synergy</span>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="about-meta-link">Instagram</a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="about-meta-link">LinkedIn</a>
              <a href="https://discord.gg" target="_blank" rel="noopener noreferrer" className="about-meta-link">Discord</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
