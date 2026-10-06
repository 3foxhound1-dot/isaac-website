import { useState } from 'react'
import './FAQ.css'

interface FAQQuestion {
  id: string
  code: string
  question: string
  answer: string
  linkText?: string
  linkHref?: string
}

interface FAQSector {
  sectorId: string
  sectorNum: string
  sectorName: string
  sectorTag: string
  sectorDesc: string
  questions: FAQQuestion[]
}

const FAQ_SECTORS: FAQSector[] = [
  {
    sectorId: 'charter',
    sectorNum: '01',
    sectorName: 'FEDERATION & CHARTER',
    sectorTag: 'ORGANIZATIONAL MANDATE',
    sectorDesc: 'Guiding principles, non-profit academic structure, and student federation access across India.',
    questions: [
      {
        id: 'what-is-isaac',
        code: 'SEC-01-A',
        question: 'What is ISAAC and what is its primary national mandate?',
        answer: 'The Indian Synergy of Astronomy & Astrophysics Clubs (ISAAC) is a nationwide, non-profit federation uniting collegiate observatories, student societies, and amateur astrophysicists across 28 states and Union Territories. We coordinate national dark-sky expeditions, build open data pipelines, pool fabrication blueprints, and connect student researchers into a shared scientific ecosystem.',
        linkText: 'Read Federation Charter',
        linkHref: '/about',
      },
      {
        id: 'who-can-join',
        code: 'SEC-01-B',
        question: 'Who can join the ISAAC alliance?',
        answer: 'Any student, amateur astronomer, school society, or collegiate astronomy club can participate. University clubs affiliate as formal chapters with voting representation and directory pins, while individual stargazers gain full access to computational toolkits, expedition signups, and national observation campaigns.',
        linkText: 'Explore Clubs Directory',
        linkHref: '/clubs',
      },
      {
        id: 'is-isaac-free',
        code: 'SEC-01-C',
        question: 'Are there chapter affiliation fees or recurring membership dues?',
        answer: 'No. ISAAC is founded on open-science and democratized education. Access to the national chapter directory, open astrophotography pipelines, research archives, and computational software is 100% free. Field expeditions carry only subsidized shared travel and boarding expenses.',
        linkText: 'Review Financial & Data Policies',
        linkHref: '/terms',
      },
    ],
  },
  {
    sectorId: 'affiliation',
    sectorNum: '02',
    sectorName: 'CHAPTERS & PORTAL',
    sectorTag: 'COLLEGIATE AFFILIATION',
    sectorDesc: 'Protocols for university societies, directory dossiers, and chapter administrative tools.',
    questions: [
      {
        id: 'how-to-affiliate',
        code: 'SEC-02-A',
        question: 'How can our college astronomy club affiliate with the national network?',
        answer: 'Designated club executives can initiate affiliation through the Club Portal. You will submit your institutional affiliation, society executive contacts, social handles, and campus coordinates. Following verification by our regional desk, your club receives an official chapter dossier and interactive map listing.',
        linkText: 'Register College Chapter',
        linkHref: '/login?role=club',
      },
      {
        id: 'club-portal-features',
        code: 'SEC-02-B',
        question: 'What management tools does the Club Portal provide?',
        answer: 'Chapter executives use the dashboard to publish regional star parties, submit telescope engineering CAD models, announce workshops to students nationwide, recruit verified campus members, and log regional sky quality telemetry.',
        linkText: 'Access Club Portal',
        linkHref: '/login?role=club',
      },
      {
        id: 'community-clubs',
        code: 'SEC-02-C',
        question: 'Are community trusts or school astronomy societies eligible?',
        answer: 'Yes. While our primary base is university observatories, community-run astronomy trusts, independent planetary societies, and high-school observatories with active observing schedules are welcomed as associate chapters.',
        linkText: 'Contact Coordination Desk',
        linkHref: 'mailto:contact@isaac.space',
      },
    ],
  },
  {
    sectorId: 'expeditions',
    sectorNum: '03',
    sectorName: 'DARK-SKY EXPEDITIONS',
    sectorTag: 'FIELDWORK & TELEMETRY',
    sectorDesc: 'Observational campaigns in Bortle 1 sanctuaries, telescope arrays, and high-altitude safety.',
    questions: [
      {
        id: 'hanle-star-party',
        code: 'SEC-03-A',
        question: 'How are expedition slots allotted for Hanle and Spiti star parties?',
        answer: 'National expeditions to the Hanle Dark Sky Reserve in Ladakh or Spiti Valley carry strict ecological and logistical caps. Slots are allocated via chapter delegations and early application review on the Events portal.',
        linkText: 'View Upcoming Expeditions',
        linkHref: '/events',
      },
      {
        id: 'equipment-gear',
        code: 'SEC-03-B',
        question: 'Do attendees need to bring personal telescopes or tracking mounts?',
        answer: 'No personal optical rig is mandatory. ISAAC expeditions feature pooled arrays of large-aperture Dobsonians, motorized equatorial mounts, and cooled CMOS imaging cameras. Technical leads provide hands-on coaching in polar alignment and plate solving.',
        linkText: 'Browse Open Tooling',
        linkHref: '/resources?type=all-resources',
      },
      {
        id: 'dark-sky-safety',
        code: 'SEC-03-C',
        question: 'What observational and environmental safety rules are enforced?',
        answer: 'All attendees must observe strict dark-sky red-light etiquette (zero white light or screen glare in observing sectors), altitude acclimatization pacing, sub-zero thermal protocols, and leave-no-trace standards.',
        linkText: 'Read Community Safety Code',
        linkHref: '/terms',
      },
    ],
  },
  {
    sectorId: 'research',
    sectorNum: '04',
    sectorName: 'RESEARCH & COMPUTATION',
    sectorTag: 'OPEN SCIENCE PIPELINES',
    sectorDesc: 'Peer-reviewed student bulletins, photometric pipelines, and telescope fabrication files.',
    questions: [
      {
        id: 'submit-tooling',
        code: 'SEC-04-A',
        question: 'How do students contribute automated scripts or telescope CAD models?',
        answer: 'You can submit Python reduction scripts, Siril CLI automation pipelines, 3D-printable telescope adapters, and Arduino/OnStep tracking blueprints via the Resources portal. Contributions undergo technical review before indexing in the national repository.',
        linkText: 'Submit Open Tooling',
        linkHref: '/resources?type=all-resources',
      },
      {
        id: 'student-papers',
        code: 'SEC-04-B',
        question: 'Does ISAAC publish student research and observational bulletins?',
        answer: 'Yes. Variable star light curves, asteroid occultation reports, exoplanet transit photometry, and regional light-pollution telemetry authored by students are published in the open-access ISAAC Publications ledger and presented at our national symposium.',
        linkText: 'Explore Publications Archive',
        linkHref: '/publications',
      },
    ],
  },
]

export default function FAQ() {
  // Track expanded question IDs (first question open by default)
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(['what-is-isaac']))
  const [activeSectorFilter, setActiveSectorFilter] = useState<string>('all')

  const toggleQuestion = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const handleExpandAll = () => {
    const all = new Set<string>()
    for (const sec of FAQ_SECTORS) {
      for (const q of sec.questions) {
        all.add(q.id)
      }
    }
    setOpenIds(all)
  }

  const handleCollapseAll = () => {
    setOpenIds(new Set())
  }

  const filteredSectors = FAQ_SECTORS.filter((sec) =>
    activeSectorFilter === 'all' ? true : sec.sectorId === activeSectorFilter
  )

  const totalQuestions = FAQ_SECTORS.reduce((acc, sec) => acc + sec.questions.length, 0)

  return (
    <div className="faq-page-container">
      {/* ── 1. ARCHITECTURAL EDITORIAL HERO (INVERTED ASYMMETRY: DATA LEFT, TITLE RIGHT) ── */}
      <section className="faq-arch-hero">
        <div className="faq-hero-stage">
          {/* Left Column: 3 Architectural Typographic Monolith Windows */}
          <div className="faq-triptych-stage hero-anim hero-anim-1">
            <div className="faq-triptych-monolith-container">
              {/* Window 1: Left Wireframe Aperture */}
              <div className="faq-monolith-window faq-mwindow-1">
                <div className="faq-mwindow-content">
                  <span className="faq-mwindow-tag">LEDGER // 01</span>
                  <h4 className="faq-mwindow-title">FEDERATION SECTORS</h4>
                  <ul className="faq-mwindow-list">
                    <li>01. National Charter</li>
                    <li>02. College Chapters</li>
                    <li>03. Field Expeditions</li>
                    <li>04. Computational Archives</li>
                  </ul>
                  <div className="faq-mwindow-footer">
                    <span>STATUS: ACTIVE</span>
                  </div>
                </div>
              </div>

              {/* Window 2: Center Monolith (Tallest) */}
              <div className="faq-monolith-window faq-mwindow-2">
                <div className="faq-mwindow-content">
                  <div className="faq-mwindow-header">
                    <span className="faq-mwindow-dot" />
                    <span className="faq-mwindow-tag">TELEMETRY // CENTRAL</span>
                  </div>
                  <blockquote className="faq-mwindow-quote">
                    "EVERY CAMPUS OBSERVATORY CARRIES EQUAL SCIENTIFIC STANDING IN OUR ALLIANCE."
                  </blockquote>
                  <div className="faq-mwindow-metrics">
                    <div className="faq-metric-item">
                      <span className="faq-metric-num">28</span>
                      <span className="faq-metric-lbl">STATES &amp; UTs</span>
                    </div>
                    <div className="faq-metric-item">
                      <span className="faq-metric-num">BORTLE 1</span>
                      <span className="faq-metric-lbl">HANLE SANCTUARY</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Window 3: Right Wireframe Aperture */}
              <div className="faq-monolith-window faq-mwindow-3">
                <div className="faq-mwindow-content">
                  <span className="faq-mwindow-tag">AUDIT // 03</span>
                  <h4 className="faq-mwindow-title">OPEN SCIENCE</h4>
                  <p className="faq-mwindow-sub">
                    Zero commercial ads, non-profit academic data governance, and open access tools for all observers.
                  </p>
                  <div className="faq-mwindow-footer">
                    <span>{totalQuestions} INDEXED ENTRIES</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Sub-caption below left edge */}
            <div className="faq-hero-subcaption">
              <p>
                From college terraces in Bengaluru to sub-zero observatory ridges in Hanle, ISAAC maintains transparent protocols for every collaborator.
              </p>
            </div>
          </div>

          {/* Right Column: Eyebrow + Massive Title + Editorial Caption */}
          <div className="faq-hero-right-col">
            <div className="faq-eyebrow hero-anim hero-anim-2">
              <span className="faq-eyebrow-code">[ CODEX // 04 ]</span>
              <span className="faq-eyebrow-line" />
              <span className="faq-eyebrow-text">COMMUNITY KNOWLEDGE BASE</span>
            </div>

            <h1 className="faq-massive-title hero-anim hero-anim-2">
              <span className="faq-title-row">
                <span className="faq-word-main">FAQ</span>
              </span>
              <span className="faq-title-row faq-title-row-indented">
                <span className="faq-title-dash" />
                <span className="faq-word-main">CODEX</span>
              </span>
            </h1>

            <p className="faq-eyebrow-caption hero-anim hero-anim-3">
              A comprehensive national ledger outlining federation charters, chapter accreditations, dark-sky field expeditions, and open computational astronomy pipelines.
            </p>
          </div>
        </div>
      </section>

      {/* ── 2. ASYMMETRIC STATEMENT & TELEMETRY PLINTH ── */}
      <section className="faq-statement-section">
        <div className="faq-statement-grid">
          <div className="faq-statement-left">
            <span className="faq-since-tag">ESTABLISHED FOR SCIENTIFIC TRANSPARENCY</span>
            <h2 className="faq-statement-text">
              WE HAVE ARCHIVED SYSTEM PROTOCOLS FOR <span className="faq-highlight-word">EVERY OBSERVER</span>
            </h2>
            <p className="faq-statement-desc">
              Observational astronomy thrives when technical procedures, chapter criteria, and expedition logistics are openly cataloged. The ISAAC knowledge base ensures every aspiring astrophysicist navigates our synergy with clarity.
            </p>
          </div>

          <div className="faq-plinth-box">
            <div className="faq-plinth-inner">
              <div className="faq-plinth-wire-top">
                <span className="faq-wire-label">CODEX // OBSERVATIONAL DIRECTORY</span>
                <span className="faq-wire-coord">REF: 32°46'46"N 78°57'51"E</span>
              </div>
              <p className="faq-plinth-quote">
                "NO QUESTION IS INSIGNIFICANT WHEN PEERING INTO THE COSMOS. OUR FEDERATION FLOURISHES ON SHARED STANDARDS."
              </p>
              <div className="faq-plinth-wire-bottom">
                <div className="faq-plinth-meta-group">
                  <span className="faq-meta-key">KNOWLEDGE BASE:</span>
                  <span className="faq-meta-val">ALLIANCE CODEX v2.4</span>
                </div>
                <div className="faq-plinth-meta-group">
                  <span className="faq-meta-key">ACCESS LEVEL:</span>
                  <span className="faq-meta-val">PUBLIC FEDERATION</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. ASYMMETRICAL EDITORIAL SPREAD: INQUIRIES & PROTOCOLS ── */}
      <section className="faq-asym-spread-section">
        {/* Section Title Banner with Center Connecting Line */}
        <div className="faq-spread-banner">
          <span className="faq-banner-left">INQUIRIES</span>
          <span className="faq-banner-line" />
          <span className="faq-banner-right">PROTOCOLS</span>
        </div>

        {/* Minimal Sector Filter Nav & Batch Controls */}
        <div className="faq-filter-strip">
          <div className="faq-sector-chips" role="tablist" aria-label="Codex Sectors">
            <button
              type="button"
              role="tab"
              aria-selected={activeSectorFilter === 'all'}
              className={`faq-chip ${activeSectorFilter === 'all' ? 'active' : ''}`}
              onClick={() => setActiveSectorFilter('all')}
            >
              <span>ALL SECTORS [{totalQuestions}]</span>
            </button>
            {FAQ_SECTORS.map((sec) => (
              <button
                key={sec.sectorId}
                type="button"
                role="tab"
                aria-selected={activeSectorFilter === sec.sectorId}
                className={`faq-chip ${activeSectorFilter === sec.sectorId ? 'active' : ''}`}
                onClick={() => setActiveSectorFilter(sec.sectorId)}
              >
                <span>{sec.sectorNum}. {sec.sectorName}</span>
              </button>
            ))}
          </div>

          <div className="faq-batch-toggles">
            <button type="button" onClick={handleExpandAll} className="faq-batch-link">
              EXPAND ALL [ + ]
            </button>
            <span className="faq-batch-slash">/</span>
            <button type="button" onClick={handleCollapseAll} className="faq-batch-link">
              COLLAPSE ALL [ − ]
            </button>
          </div>
        </div>

        {/* Render Sectors */}
        <div className="faq-sectors-stack">
          {filteredSectors.map((sector) => (
            <div key={sector.sectorId} className="faq-sector-block">
              {/* Sector Header Line */}
              <div className="faq-sector-block-header">
                <div className="faq-sector-header-left">
                  <span className="faq-sector-index-pill">{sector.sectorNum}</span>
                  <div>
                    <h3 className="faq-sector-block-title">{sector.sectorName}</h3>
                    <p className="faq-sector-block-desc">{sector.sectorDesc}</p>
                  </div>
                </div>
                <span className="faq-sector-tag-badge">{sector.sectorTag}</span>
              </div>

              {/* Questions List under this sector */}
              <div className="faq-ledger-group">
                {sector.questions.map((q, qIdx) => {
                  const isOpen = openIds.has(q.id)
                  const itemIndex = `${sector.sectorNum}.${qIdx + 1}`

                  return (
                    <article
                      key={q.id}
                      className={`faq-ledger-row ${isOpen ? 'open' : ''}`}
                    >
                      <button
                        type="button"
                        className="faq-ledger-trigger"
                        onClick={() => toggleQuestion(q.id)}
                        aria-expanded={isOpen}
                        aria-controls={`answer-${q.id}`}
                      >
                        <span className="faq-ledger-num">{itemIndex}</span>

                        <div className="faq-ledger-title-wrap">
                          <span className="faq-ledger-code">{q.code}</span>
                          <h4 className="faq-ledger-qtext">{q.question}</h4>
                        </div>

                        <div className="faq-ledger-symbol">
                          <span className={`faq-symbol-box ${isOpen ? 'open' : ''}`}>
                            {isOpen ? '−' : '+'}
                          </span>
                        </div>
                      </button>

                      {/* Animated Drawer */}
                      <div
                        id={`answer-${q.id}`}
                        className={`faq-ledger-drawer ${isOpen ? 'open' : ''}`}
                      >
                        <div className="faq-ledger-drawer-inner">
                          <div className="faq-ledger-answer-content">
                            <p className="faq-ledger-atext">{q.answer}</p>
                            {q.linkText && q.linkHref && (
                              <div className="faq-ledger-action-wrap">
                                <a href={q.linkHref} className="faq-editorial-link">
                                  <span>{q.linkText}</span>
                                  <span className="faq-arrow-glyph">→</span>
                                </a>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── 4. DIRECT DISPATCH & TELEMETRY LEDGER ── */}
      <section className="faq-enroll-section">
        {/* Banner with Connecting Line */}
        <div className="faq-spread-banner faq-dispatch-banner">
          <span className="faq-banner-left">DIRECT</span>
          <span className="faq-banner-line" />
          <span className="faq-banner-right">TRANSMISSION</span>
        </div>

        <div className="faq-enroll-grid">
          <div className="faq-enroll-copy">
            <p className="faq-enroll-prompt">
              HAVE AN UNANSWERED INQUIRY OR WISH TO PROPOSE A REGIONAL WORKSHOP FOR YOUR REGION?
            </p>
            <div className="faq-enroll-action">
              <a href="mailto:contact@isaac.space" className="faq-enroll-link">
                <span>TRANSMIT INQUIRY</span>
                <span className="faq-arrow-glyph">→</span>
              </a>
            </div>
          </div>

          <div className="faq-enroll-meta-side">
            {/* 4-cell telemetry block */}
            <div className="faq-telemetry-compact-grid">
              <div className="faq-tcell">
                <span className="faq-tcell-code">NETWORK SCALE</span>
                <span className="faq-tcell-val">28 STATES &amp; UTs</span>
                <span className="faq-tcell-desc">Collegiate chapters</span>
              </div>
              <div className="faq-tcell">
                <span className="faq-tcell-code">DARK-SKY BASE</span>
                <span className="faq-tcell-val">HANLE &amp; SPITI</span>
                <span className="faq-tcell-desc">Bortle 1 expeditions</span>
              </div>
              <div className="faq-tcell">
                <span className="faq-tcell-code">OPEN TOOLING</span>
                <span className="faq-tcell-val">100% PUBLIC</span>
                <span className="faq-tcell-desc">Analysis pipelines</span>
              </div>
              <div className="faq-tcell">
                <span className="faq-tcell-code">ACCESS LEVEL</span>
                <span className="faq-tcell-val">ZERO DUES</span>
                <span className="faq-tcell-desc">Non-profit alliance</span>
              </div>
            </div>

            <div className="faq-enroll-meta-links">
              <div className="faq-meta-col">
                <span className="faq-meta-header">Directory</span>
                <a href="/clubs" className="faq-meta-link">Network Chapters</a>
                <a href="/events" className="faq-meta-link">Star Parties</a>
                <a href="/resources?type=all-resources" className="faq-meta-link">Tooling Archives</a>
              </div>
              <div className="faq-meta-col">
                <span className="faq-meta-header">Governance</span>
                <a href="/terms" className="faq-meta-link">Terms of Service</a>
                <a href="/privacy" className="faq-meta-link">Privacy Policy</a>
                <a href="/about" className="faq-meta-link">Alliance Charter</a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
