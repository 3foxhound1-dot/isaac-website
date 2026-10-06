import './Terms.css'

interface TermsSection {
  code: string
  num: string
  title: string
  content: string[]
  bullets?: { label: string; text: string }[]
}

const TERMS_SECTIONS: TermsSection[] = [
  {
    code: 'ETH-01-ACC',
    num: '01',
    title: 'Federation Acceptance & Open Scope',
    content: [
      'By accessing the Indian Synergy of Astronomy & Astrophysics Clubs (ISAAC) digital infrastructure, collegiate society rosters, observational datasets, or participating in national star parties, you agree to uphold this Alliance Code of Conduct.',
      'ISAAC is governed as an egalitarian, non-profit academic collective. Access to our national directory, celestial coordinates, and computational resources is provided without commercial tariff, under the express condition that members respect academic attribution and student safety.',
    ],
  },
  {
    code: 'ETH-02-CHP',
    num: '02',
    title: 'Collegiate Chapter Affiliation & Accreditation',
    content: [
      'Student astronomy societies, collegiate physics councils, and amateur observation groups applying for certified chapter status agree to maintain strict institutional veracity:',
    ],
    bullets: [
      {
        label: 'Verifiable Affiliation:',
        text: 'Provide authenticated educational institution details, recognized faculty advisor endorsements, or official student union accreditation.',
      },
      {
        label: 'Designated Council Contacts:',
        text: 'Maintain active student executive points of contact (President, Secretary, Observation Lead) responsive to federation dispatches.',
      },
      {
        label: 'Democratic Access:',
        text: 'Conduct telescope sessions, dark-sky camps, and lecture symposiums free from socio-economic bias, hazing, or entry gatekeeping.',
      },
      {
        label: 'Accurate Event Reporting:',
        text: 'Ensure all registered stargazing events, workshops, and transit observations reflect genuine schedules and accurate public safety guidelines.',
      },
    ],
  },
  {
    code: 'ETH-03-OPS',
    num: '03',
    title: 'Open Science, Astrophotography & Intellectual Property',
    content: [
      'Scientific discoveries, astronomical processing pipelines, and educational modules published across the ISAAC platform are preserved for public benefit:',
    ],
    bullets: [
      {
        label: 'Open-Source Tooling (MIT):',
        text: 'Calibration scripts, photometer drivers, tracking utilities, and CAD blueprints for DIY Dobsonian mounts are released under the MIT Open Source License.',
      },
      {
        label: 'Creative Commons (CC BY-NC 4.0):',
        text: 'Observational essays, sky maps, planetary ephemeris logs, and educational lecture decks may be shared and adapted for non-commercial pedagogical study with proper attribution.',
      },
      {
        label: 'Astrophotography Rights:',
        text: 'Photographers retain 100% intellectual copyright over raw and processed astrophotographs submitted to the gallery, granting ISAAC a non-exclusive license to feature them in non-profit publications.',
      },
    ],
  },
  {
    code: 'ETH-04-FLD',
    num: '04',
    title: 'Field Expeditions, Dark-Sky Preserves & Safety',
    content: [
      'ISAAC coordinates expeditions to remote high-altitude dark-sky sanctuaries, including the Hanle Dark Sky Reserve, Spiti Valley, and Western Ghats observational nodes. All attendees must adhere to the Wilderness Stargazing Code:',
    ],
    bullets: [
      {
        label: 'Strict Dark-Sky Preservation:',
        text: 'Zero white light emission within observation perimeters during astronomical twilight and night imaging windows. Red monochromatic torches only.',
      },
      {
        label: 'Ecological Leave-No-Trace:',
        text: 'Absolute prohibition of single-use non-biodegradable waste, campfire lighting near optical instruments, or disturbance of fragile high-altitude flora.',
      },
      {
        label: 'Physiological Autonomy:',
        text: 'Participants in high-altitude expeditions (above 3,000m) are personally responsible for certified medical clearance, acclimatization schedules, and extreme-cold survival gear.',
      },
    ],
  },
  {
    code: 'ETH-05-CND',
    num: '05',
    title: 'Platform Conduct, Telemetry Integrity & Revocation',
    content: [
      'The ISAAC digital network is protected against automated surveillance, commercial monetization, and data vandalism:',
    ],
    bullets: [
      {
        label: 'Zero Automated Scraping:',
        text: 'Automated extraction of student email addresses, private observatory coordinates, or bulk chapter data without prior Governing Council API authorization is strictly prohibited.',
      },
      {
        label: 'Identity Authenticity:',
        text: 'Impersonation of university astronomical chapters, research scientists, or national council officers will lead to immediate domain blacklisting.',
      },
      {
        label: 'Revocation Protocol:',
        text: 'ISAAC reserves the sovereign right to suspend chapter credentials, event broadcasting privileges, or member profiles found in violation of academic ethics.',
      },
    ],
  },
  {
    code: 'ETH-06-LGL',
    num: '06',
    title: 'Governing Council Oversight & Institutional MoUs',
    content: [
      'For formal collegiate partnership agreements, academic MoUs, inter-university telescope network integration, or legal notices, contact our central secretariat:',
    ],
  },
]

export default function Terms() {
  return (
    <div className="terms-page-container">
      {/* ── 1. ARCHITECTURAL EDITORIAL HERO (INVERTED ASYMMETRY: MONOLITHS LEFT, TITLE RIGHT) ── */}
      <section className="terms-arch-hero">
        <div className="terms-hero-stage">
          {/* Left Column: 3 Architectural Wireframe Apertures */}
          <div className="terms-triptych-stage hero-anim hero-anim-3">
            <div className="terms-triptych-monolith-container">
              {/* Window 1 (68% height) */}
              <div className="terms-monolith-window terms-mwindow-1">
                <div className="terms-mwindow-content">
                  <span className="terms-mwindow-tag">PILLAR // 01</span>
                  <h4 className="terms-mwindow-title">ACADEMIC OPENNESS</h4>
                  <p className="terms-mwindow-desc">
                    Egalitarian scientific access. Free software, open CAD blueprints, and student governance.
                  </p>
                  <div className="terms-mwindow-footer">
                    <span>STATUS: NON-PROFIT</span>
                  </div>
                </div>
              </div>

              {/* Window 2 (Center, tallest, 100% height) */}
              <div className="terms-monolith-window terms-mwindow-2">
                <div className="terms-mwindow-content">
                  <div className="terms-mwindow-header">
                    <span className="terms-mwindow-dot" />
                    <span className="terms-mwindow-tag">ETHICS // COMMUNITY CHARTER</span>
                  </div>
                  <blockquote className="terms-mwindow-quote">
                    "WE EXPLORE THE HEAVENS AS ONE FEDERATION: EQUITABLE, UNCOMPROMISED, AND IN THE LIGHT OF TRUTH."
                  </blockquote>
                  <div className="terms-mwindow-metrics">
                    <div className="terms-metric-item">
                      <span className="terms-metric-num">MIT &amp; CC</span>
                      <span className="terms-metric-lbl">OPEN IP LICENSES</span>
                    </div>
                    <div className="terms-metric-item">
                      <span className="terms-metric-num">ZERO</span>
                      <span className="terms-metric-lbl">COMMERCIAL TARIFFS</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Window 3 (78% height) */}
              <div className="terms-monolith-window terms-mwindow-3">
                <div className="terms-mwindow-content">
                  <span className="terms-mwindow-tag">PILLAR // 03</span>
                  <h4 className="terms-mwindow-title">DARK-SKY CODE</h4>
                  <p className="terms-mwindow-desc">
                    Preserving pristine skies. Zero light contamination and leave-no-trace wilderness stewardship.
                  </p>
                  <div className="terms-mwindow-footer">
                    <span>STANDARD: MANDATORY</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Sub-caption below left edge */}
            <div className="terms-hero-subcaption">
              <p>
                From campus rooftop observatories to Himalayan dark-sky outposts, our federation stands on mutual integrity and shared wonder.
              </p>
            </div>
          </div>

          {/* Right Column: Eyebrow + Massive Title + Editorial Caption */}
          <div className="terms-hero-right-col">
            <div className="terms-eyebrow hero-anim hero-anim-1">
              <span className="terms-eyebrow-code">[ SPEC // 02 ]</span>
              <span className="terms-eyebrow-line" />
              <span className="terms-eyebrow-text">ALLIANCE &amp; COMMUNITY CODE</span>
            </div>

            <h1 className="terms-massive-title hero-anim hero-anim-2">
              <span className="terms-title-row">
                <span className="terms-word-main">TERMS OF</span>
              </span>
              <span className="terms-title-row terms-title-row-indented">
                <span className="terms-title-dash" />
                <span className="terms-word-main">ALLIANCE</span>
              </span>
            </h1>

            <p className="terms-eyebrow-caption hero-anim hero-anim-3">
              Last Updated: September 2026 • Version 2.1 (LTS). The governing principles, chapter accreditation rules, and open-science ethics for all affiliated astronomy societies across India.
            </p>
          </div>
        </div>
      </section>

      {/* ── 2. ASYMMETRICAL STATEMENT SECTION ── */}
      <section className="terms-statement-section">
        <div className="terms-statement-grid">
          <div className="terms-statement-left">
            <span className="terms-since-tag">ETHICS OF OPEN EXPLORATION</span>
            <h2 className="terms-statement-text">
              SCIENTIFIC TRUST IS THE <span className="terms-highlight-word">BEDROCK OF ALLIANCE</span>
            </h2>
            <p className="terms-statement-desc">
              Affiliation with ISAAC is predicated on academic honesty, responsible telescope stewardship, zero commercial exploitation of public curiosity, and peer safety during observational expeditions.
            </p>
          </div>

          <div className="terms-plinth-box">
            <div className="terms-plinth-inner">
              <div className="terms-plinth-wire-top">
                <span className="terms-wire-label">ETHICAL CHARTER // LTS PROTOCOL</span>
                <span className="terms-wire-coord">STANDARD: CC BY-NC 4.0 &amp; MIT</span>
              </div>
              <p className="terms-plinth-quote">
                "KNOWLEDGE OF THE COSMOS BELONGS TO EVERY INQUIRING MIND. WE SAFEGUARD THAT ACCESSIBILITY."
              </p>
              <div className="terms-plinth-wire-bottom">
                <div className="terms-plinth-meta-group">
                  <span className="terms-meta-key">CHARTER SPEC:</span>
                  <span className="terms-meta-val">ISAAC-ETH-2026.1</span>
                </div>
                <div className="terms-plinth-meta-group">
                  <span className="terms-meta-key">ENFORCEMENT:</span>
                  <span className="terms-meta-val">COUNCIL-VETTED</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. ARCHITECTURAL TERMS LEDGER ── */}
      <section className="terms-ledger-section">
        {/* Horizontal Connecting Banner */}
        <div className="terms-spread-banner">
          <span className="terms-banner-left">ALLIANCE</span>
          <span className="terms-banner-line" />
          <span className="terms-banner-right">PROTOCOLS</span>
        </div>

        <div className="terms-ledger-stack">
          {TERMS_SECTIONS.map((sec) => (
            <article key={sec.code} className="terms-ledger-row">
              <div className="terms-row-header">
                <span className="terms-row-num">{sec.num}</span>
                <div className="terms-row-title-wrap">
                  <span className="terms-row-code">{sec.code}</span>
                  <h3 className="terms-row-title">{sec.title}</h3>
                </div>
              </div>

              <div className="terms-row-body">
                {sec.content.map((p, i) => (
                  <p key={i} className="terms-paragraph">{p}</p>
                ))}

                {sec.bullets && (
                  <div className="terms-bullet-grid">
                    {sec.bullets.map((b, bi) => (
                      <div key={bi} className="terms-bullet-card">
                        <span className="terms-bullet-label">{b.label}</span>
                        <p className="terms-bullet-text">{b.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {sec.num === '06' && (
                  <div className="terms-contact-action-box">
                    <div className="terms-contact-meta">
                      <span className="terms-contact-label">INSTITUTIONAL AFFAIRS &amp; MOUs</span>
                      <a href="mailto:contact@isaac.space" className="terms-contact-link">
                        contact@isaac.space
                      </a>
                      <span className="terms-contact-address">
                        National Governing Council Secretariat • Bengaluru &amp; Hanle Coordination Nodes
                      </span>
                    </div>
                    <a href="mailto:contact@isaac.space" className="terms-contact-btn">
                      <span>TRANSMIT INQUIRY</span>
                      <span className="terms-arrow-glyph">→</span>
                    </a>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── 4. DISPATCH & ENROLLMENT FOOTER ── */}
      <section className="terms-enroll-section">
        <div className="terms-spread-banner terms-dispatch-banner">
          <span className="terms-banner-left">GOVERNANCE</span>
          <span className="terms-banner-line" />
          <span className="terms-banner-right">AFFILIATION</span>
        </div>

        <div className="terms-enroll-grid">
          <div className="terms-enroll-copy">
            <p className="terms-enroll-prompt">
              READY TO ACCREDIT YOUR COLLEGIATE SOCIETY AND PARTICIPATE IN NATIONAL OBSERVATION CAMPAIGNS?
            </p>
            <div className="terms-enroll-action">
              <a href="/clubs" className="terms-enroll-link">
                <span>EXPLORE CHAPTERS</span>
                <span className="terms-arrow-glyph">→</span>
              </a>
            </div>
          </div>

          <div className="terms-enroll-meta-links">
            <div className="terms-meta-col">
              <span className="terms-meta-header">Governance</span>
              <a href="/privacy" className="terms-meta-link">Privacy Policy</a>
              <a href="/faq" className="terms-meta-link">Codex &amp; FAQ</a>
              <a href="/about" className="terms-meta-link">Alliance Charter</a>
            </div>
            <div className="terms-meta-col">
              <span className="terms-meta-header">Community</span>
              <a href="/clubs" className="terms-meta-link">Affiliated Clubs</a>
              <a href="/events" className="terms-meta-link">Star Parties</a>
              <a href="/resources?type=all-resources" className="terms-meta-link">Tooling Archives</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
