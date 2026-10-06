import './Privacy.css'

interface PolicySection {
  code: string
  num: string
  title: string
  content: string[]
  bullets?: { label: string; text: string }[]
}

const POLICY_SECTIONS: PolicySection[] = [
  {
    code: 'GOV-01-PRV',
    num: '01',
    title: 'Scope & Guiding Non-Profit Principles',
    content: [
      'The Indian Synergy of Astronomy & Astrophysics Clubs (ISAAC) operates as a non-profit, student-driven academic federation connecting collegiate observatories, student societies, and stargazers across India.',
      'We operate under the foundational principle that scientific curiosity requires trust and transparency. We do not sell, broker, rent, or monetize personal member data, student emails, or celestial observation telemetry to commercial data brokers or advertisers.',
    ],
  },
  {
    code: 'GOV-02-COL',
    num: '02',
    title: 'Information Collected & Minimum Telemetry',
    content: [
      'Data collection is strictly limited to information necessary for operating directory services and astronomical collaboration:',
    ],
    bullets: [
      {
        label: 'Club Chapter Dossiers:',
        text: 'Institution name, university department, student coordinator handles, verified social outreach links, and latitude/longitude coordinates voluntarily submitted for interactive mapping.',
      },
      {
        label: 'Account Credentials:',
        text: 'Email addresses, display names, and authentication tokens securely managed through Supabase Authentication with industry-standard encryption.',
      },
      {
        label: 'Observational Dispatch:',
        text: 'Email addresses submitted for the Cosmic Dispatch bulletin to receive national star party dates, eclipse warnings, and research preprints.',
      },
      {
        label: 'Device GPU Telemetry:',
        text: 'Anonymous browser graphics benchmarks and viewport dimensions collected in-memory to dynamically adjust WebGL galaxy star counts and Three.js shader render workloads.',
      },
    ],
  },
  {
    code: 'GOV-03-STR',
    num: '03',
    title: 'Cookies & Local Device Storage',
    content: [
      'We use local browser storage (localStorage) and session storage strictly for vital user preferences and authentication state:',
    ],
    bullets: [
      {
        label: 'Celestial Map Preferences:',
        text: 'Remembers your active vector style (Cosmos, Satellite, Night) across the interactive India chapter explorer.',
      },
      {
        label: 'Performance Tiers:',
        text: 'Caches your hardware capability tier (High, Medium, Low) to prevent battery drain and thermal throttling.',
      },
      {
        label: 'Session Tokens:',
        text: 'Maintains encrypted session authentication so club executives and student members remain signed into their respective dashboards.',
      },
      {
        label: 'Cookie Preferences:',
        text: 'Stores your selected cookie preference level without tracking your web activity across external domains.',
      },
    ],
  },
  {
    code: 'GOV-04-INF',
    num: '04',
    title: 'Cloud Infrastructure & Security',
    content: [
      'Our web architecture relies exclusively on established enterprise cloud platforms with rigorous data protection standards:',
    ],
    bullets: [
      {
        label: 'Supabase & PostgreSQL:',
        text: 'Row-Level Security (RLS) protected relational database, user authentication, and encrypted media storage buckets.',
      },
      {
        label: 'MapTiler Cloud:',
        text: 'High-performance vector tile rendering for India-wide collegiate astronomy club directory mapping.',
      },
      {
        label: 'Vercel Edge Network:',
        text: 'SSL/TLS encrypted Edge CDN delivering static web assets with zero external surveillance tracking.',
      },
    ],
  },
  {
    code: 'GOV-05-SOV',
    num: '05',
    title: 'Data Sovereignty, Export & Erasure Rights',
    content: [
      'Every student observer and chapter executive maintains absolute sovereignty over their data within the ISAAC ecosystem:',
    ],
    bullets: [
      {
        label: 'Data Portability:',
        text: 'Export a complete JSON snapshot of your registered event history, club profile, and observational telemetry directly from your user dashboard.',
      },
      {
        label: 'Live Rectification:',
        text: 'Modify your personal credentials, club executive designations, and campus telescope coordinates at any time.',
      },
      {
        label: 'Permanent Erasure:',
        text: 'Request permanent deletion of your Supabase account, personal details, and disassociation from chapter rosters with complete purge verification.',
      },
    ],
  },
  {
    code: 'GOV-06-CON',
    num: '06',
    title: 'Data Governance Officer & Inquiries',
    content: [
      'If you have questions regarding ISAAC data policies, wish to report a security audit observation, or request an account deletion, contact our coordination desk:',
    ],
  },
]

export default function Privacy() {
  return (
    <div className="privacy-page-container">
      {/* ── 1. ARCHITECTURAL EDITORIAL HERO (MATCHES ABOUT/FAQ) ── */}
      <section className="privacy-arch-hero">
        <div className="privacy-hero-stage">
          {/* Left Column: Eyebrow + Massive Title + Caption */}
          <div className="privacy-hero-left-col">
            <div className="privacy-eyebrow hero-anim hero-anim-1">
              <span className="privacy-eyebrow-code">[ SPEC // 01 ]</span>
              <span className="privacy-eyebrow-line" />
              <span className="privacy-eyebrow-text">LEGAL &amp; DATA GOVERNANCE</span>
            </div>

            <h1 className="privacy-massive-title hero-anim hero-anim-2">
              <span className="privacy-title-row">
                <span className="privacy-word-main">PRIVACY</span>
              </span>
              <span className="privacy-title-row privacy-title-row-indented">
                <span className="privacy-title-dash" />
                <span className="privacy-word-main">POLICY</span>
              </span>
            </h1>

            <p className="privacy-eyebrow-caption hero-anim hero-anim-3">
              Last Updated: September 2026 • Version 2.4 (LTS). Operating under strict academic non-profit governance: minimizing student telemetry and safeguarding observatory records.
            </p>
          </div>

          {/* Right Column: 3 Architectural Wireframe Apertures */}
          <div className="privacy-triptych-stage hero-anim hero-anim-3">
            <div className="privacy-triptych-monolith-container">
              {/* Window 1 */}
              <div className="privacy-monolith-window privacy-mwindow-1">
                <div className="privacy-mwindow-content">
                  <span className="privacy-mwindow-tag">PILLAR // 01</span>
                  <h4 className="privacy-mwindow-title">ZERO DATA BROKERAGE</h4>
                  <p className="privacy-mwindow-desc">
                    We do not sell, monetize, or broker personal student emails or observation coordinates.
                  </p>
                  <div className="privacy-mwindow-footer">
                    <span>STATUS: ENFORCED</span>
                  </div>
                </div>
              </div>

              {/* Window 2 (Center, tallest) */}
              <div className="privacy-monolith-window privacy-mwindow-2">
                <div className="privacy-mwindow-content">
                  <div className="privacy-mwindow-header">
                    <span className="privacy-mwindow-dot" />
                    <span className="privacy-mwindow-tag">SOVEREIGNTY // USER RIGHTS</span>
                  </div>
                  <blockquote className="privacy-mwindow-quote">
                    "SCIENTIFIC INQUIRY FLOURISHES ONLY IN AN ENVIRONMENT OF COMPLETE DATA INTEGRITY."
                  </blockquote>
                  <div className="privacy-mwindow-metrics">
                    <div className="privacy-metric-item">
                      <span className="privacy-metric-num">100%</span>
                      <span className="privacy-metric-lbl">DATA EXPORTABLE</span>
                    </div>
                    <div className="privacy-metric-item">
                      <span className="privacy-metric-num">TLS 1.3</span>
                      <span className="privacy-metric-lbl">ENCRYPTED AT REST</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Window 3 */}
              <div className="privacy-monolith-window privacy-mwindow-3">
                <div className="privacy-mwindow-content">
                  <span className="privacy-mwindow-tag">PILLAR // 03</span>
                  <h4 className="privacy-mwindow-title">VETTED CLOUD</h4>
                  <p className="privacy-mwindow-desc">
                    Hosted on Supabase PostgreSQL, MapTiler Cloud, and Vercel Edge infrastructure.
                  </p>
                  <div className="privacy-mwindow-footer">
                    <span>SECURITY: CERTIFIED</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Sub-caption below right edge */}
            <div className="privacy-hero-subcaption">
              <p>
                From collegiate observatory records to national expedition registrations, data governance is built into our software architecture.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. ASYMMETRICAL STATEMENT SECTION ── */}
      <section className="privacy-statement-section">
        <div className="privacy-statement-grid">
          <div className="privacy-statement-left">
            <span className="privacy-since-tag">ESTABLISHED FOR USER SOVEREIGNTY</span>
            <h2 className="privacy-statement-text">
              DATA MINIMIZATION IS WOVEN INTO <span className="privacy-highlight-word">EVERY CHAPTER</span>
            </h2>
            <p className="privacy-statement-desc">
              ISAAC collects only the minimal technical data needed to connect observers, render constellation maps, and verify collegiate chapter credentials across India.
            </p>
          </div>

          <div className="privacy-plinth-box">
            <div className="privacy-plinth-inner">
              <div className="privacy-plinth-wire-top">
                <span className="privacy-wire-label">DATA TELEMETRY // LTS PROTOCOL</span>
                <span className="privacy-wire-coord">REGULATION: ISO/IEC 27001</span>
              </div>
              <p className="privacy-plinth-quote">
                "NO UNNECESSARY TRACKING SCRIPTS. NO COMMERCIAL ADS. PURE OBSERVATIONAL SCIENCE."
              </p>
              <div className="privacy-plinth-wire-bottom">
                <div className="privacy-plinth-meta-group">
                  <span className="privacy-meta-key">POLICY SPEC:</span>
                  <span className="privacy-meta-val">ISAAC-PRV-2026.4</span>
                </div>
                <div className="privacy-plinth-meta-group">
                  <span className="privacy-meta-key">RETENTION:</span>
                  <span className="privacy-meta-val">USER-CONTROLLED</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. ARCHITECTURAL POLICY LEDGER ── */}
      <section className="privacy-ledger-section">
        {/* Horizontal Connecting Banner */}
        <div className="privacy-spread-banner">
          <span className="privacy-banner-left">TELEMETRY</span>
          <span className="privacy-banner-line" />
          <span className="privacy-banner-right">GOVERNANCE</span>
        </div>

        <div className="privacy-ledger-stack">
          {POLICY_SECTIONS.map((sec) => (
            <article key={sec.code} className="privacy-ledger-row">
              <div className="privacy-row-header">
                <span className="privacy-row-num">{sec.num}</span>
                <div className="privacy-row-title-wrap">
                  <span className="privacy-row-code">{sec.code}</span>
                  <h3 className="privacy-row-title">{sec.title}</h3>
                </div>
              </div>

              <div className="privacy-row-body">
                {sec.content.map((p, i) => (
                  <p key={i} className="privacy-paragraph">{p}</p>
                ))}

                {sec.bullets && (
                  <div className="privacy-bullet-grid">
                    {sec.bullets.map((b, bi) => (
                      <div key={bi} className="privacy-bullet-card">
                        <span className="privacy-bullet-label">{b.label}</span>
                        <p className="privacy-bullet-text">{b.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {sec.num === '06' && (
                  <div className="privacy-contact-action-box">
                    <div className="privacy-contact-meta">
                      <span className="privacy-contact-label">ELECTRONIC DISPATCH DESK</span>
                      <a href="mailto:contact@isaac.space" className="privacy-contact-link">
                        contact@isaac.space
                      </a>
                      <span className="privacy-contact-address">
                        National Observatory Coordination Desk • Hanle &amp; Bengaluru Nodes
                      </span>
                    </div>
                    <a href="mailto:contact@isaac.space" className="privacy-contact-btn">
                      <span>TRANSMIT INQUIRY</span>
                      <span className="privacy-arrow-glyph">→</span>
                    </a>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── 4. DISPATCH & ENROLLMENT (MATCHES ARCHITECTURE) ── */}
      <section className="privacy-enroll-section">
        <div className="privacy-spread-banner privacy-dispatch-banner">
          <span className="privacy-banner-left">ALLIANCE</span>
          <span className="privacy-banner-line" />
          <span className="privacy-banner-right">LEGAL</span>
        </div>

        <div className="privacy-enroll-grid">
          <div className="privacy-enroll-copy">
            <p className="privacy-enroll-prompt">
              REVIEW THE ETHICAL COMMUNITY STANDARDS AND TERMS OF CHAPTER ENGAGEMENT.
            </p>
            <div className="privacy-enroll-action">
              <a href="/terms" className="privacy-enroll-link">
                <span>TERMS OF SERVICE</span>
                <span className="privacy-arrow-glyph">→</span>
              </a>
            </div>
          </div>

          <div className="privacy-enroll-meta-links">
            <div className="privacy-meta-col">
              <span className="privacy-meta-header">Governance</span>
              <a href="/terms" className="privacy-meta-link">Terms of Service</a>
              <a href="/faq" className="privacy-meta-link">Codex &amp; FAQ</a>
              <a href="/about" className="privacy-meta-link">Alliance Charter</a>
            </div>
            <div className="privacy-meta-col">
              <span className="privacy-meta-header">Directory</span>
              <a href="/clubs" className="privacy-meta-link">Affiliated Clubs</a>
              <a href="/events" className="privacy-meta-link">Star Parties</a>
              <a href="/resources?type=all-resources" className="privacy-meta-link">Tooling Archives</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
