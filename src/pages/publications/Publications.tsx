import { useLayoutEffect, useRef, useState } from 'react'
import CookieConsent from '../../components/cookie-consent/CookieConsent'
import PageQuote from '../../components/page-quote/PageQuote'
import './Publications.css'

type Issue = {
  id: string
  edition: string
  cover: string
  description: string
  pages: number
  contents: Record<number, string>
}

// Newest first. Each issue has a PDF and a matching folder of numbered page previews.
const issues: Issue[] = [
  {
    id: 'echoes-april-2026',
    edition: 'Issue 1 · April 2026',
    cover: '/images/newsletter/echoes-issue-1-cover.webp',
    description: 'Echoes in the Void is our biannual newsletter, written by students from astronomy clubs across India. In our first issue, we ask how astronomers find planets that orbit no star, what early humans saw in the night sky and where we might look for life beyond Earth.',
    pages: 30,
    contents: {
      1: 'Front cover', 2: 'Earth in space', 3: 'Introducing ISAAC', 4: 'Timeline',
      6: 'From the co-founders', 8: 'Contents', 10: 'Artemis II',
      11: 'The 21 cm line of hydrogen', 13: 'Crossword', 14: 'Thanu Padmanabhan',
      16: 'Early humans and the cosmos', 18: 'The search for extraterrestrial life',
      20: 'Open problems in heliophysics', 23: 'Quantum computing and rogue planets',
      26: 'Space facts', 27: 'References', 28: 'Core committee', 29: 'Newsletter team', 30: 'Back cover',
    },
  },
]

function Download({ issue }: { issue: Issue }) {
  return (
    <a className="publication-download" href={`/publications/${issue.id}.pdf`} download>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5" />
      </svg>
      Download PDF
    </a>
  )
}

const zoomLevels = [1, 1.5, 2, 3, 4]

function ReaderPage({ issue, page }: { issue: Issue, page: number }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  return (
    <div className="reader-page">
      {status === 'loading' && <span role="status">Loading page {page}…</span>}
      {status === 'failed' ? (
        <p>Page {page} couldn’t load. <button type="button" onClick={() => setStatus('loading')}>Try again</button> or download the PDF.</p>
      ) : (
        <img src={`/publications/${issue.id}/${page}.webp`}
          alt={`Page ${page} of ${issue.pages}${issue.contents[page] ? ' — ' + issue.contents[page] : ''}`}
          onLoad={() => setStatus('ready')} onError={() => setStatus('failed')} />
      )}
    </div>
  )
}

function NewsletterReader({ issue, onClose }: { issue: Issue, onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(0)
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 720px)').matches)
  const [layout, setLayout] = useState<boolean | null>(null)
  const twoPages = layout ?? wide
  const first = twoPages && page > 1 ? page - page % 2 : page
  const last = twoPages && first > 1 ? Math.min(first + 1, issue.pages) : first
  const paired = first !== last

  useLayoutEffect(() => {
    const media = window.matchMedia('(min-width: 720px)')
    const resize = () => setWide(media.matches)
    media.addEventListener('change', resize)
    return () => media.removeEventListener('change', resize)
  }, [])

  useLayoutEffect(() => {
    const viewport = sheet.current!
    viewport.scrollTo(page === first ? 0 : viewport.scrollWidth / 2, 0)
  }, [page, first, last])

  useLayoutEffect(() => {
    const reader = dialog.current!
    reader.showModal()
    return () => reader.close()
  }, [])

  function turn(forward: boolean) {
    if (forward && last < issue.pages) setPage(last + 1)
    if (!forward && first > 1) setPage(Math.max(1, first - (twoPages ? 2 : 1)))
  }

  return (
    <dialog className="publication-reader" ref={dialog} aria-labelledby="reader-title"
      onCancel={onClose}
      onKeyDown={event => {
        if (event.target instanceof HTMLSelectElement || event.altKey || event.metaKey || event.ctrlKey) return
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault()
          turn(event.key === 'ArrowRight')
        }
      }}>
      <header>
        <div id="reader-title">Echoes in the Void <span>{issue.edition}</span></div>
        <Download issue={issue} />
        <button type="button" aria-label="Close reader" onClick={onClose}>×</button>
      </header>
      <div className="reader-sheet" ref={sheet} tabIndex={0} role="region" aria-label="Newsletter">
        <div className="reader-spread" style={{ width: `calc(min(100cqw, ${paired ? 141.4 : 70.7}cqh) * ${zoomLevels[zoom]})` }}>
          <ReaderPage key={first} issue={issue} page={first} />
          {paired && <ReaderPage key={last} issue={issue} page={last} />}
        </div>
      </div>
      <div className="reader-tools">
        <button type="button" aria-label="Previous page" aria-disabled={first === 1} onClick={() => turn(false)}>‹</button>
        <label>
          <span aria-live="polite">{paired ? `${first}–${last}` : first} / {issue.pages}</span>
          <select value={page} aria-label="Go to page" onChange={event => setPage(Number(event.target.value))}>
            {Array.from({ length: issue.pages }, (_, i) => i + 1).map(n => (
              <option key={n} value={n}>{n} {issue.contents[n]}</option>
            ))}
          </select>
        </label>
        <button type="button" aria-label="Next page" aria-disabled={last === issue.pages} onClick={() => turn(true)}>›</button>
        <button type="button" aria-label="Two-page view" aria-pressed={twoPages}
          title={twoPages ? 'Show one page' : 'Show two pages'} onClick={() => setLayout(!twoPages)}>
          <svg width="23" height="20" viewBox="0 0 24 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M12 4Q7 1 2 3v14q5-2 10 1 5-3 10-1V3q-5-2-10 1v14" />
          </svg>
        </button>
        <button type="button" aria-label="Zoom out" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}>−</button>
        <button type="button" aria-label="Zoom in" disabled={zoom === zoomLevels.length - 1} onClick={() => setZoom(zoom + 1)}>+</button>
      </div>
    </dialog>
  )
}

export default function Publications() {
  const [issue, setIssue] = useState(issues[0])
  const [reading, setReading] = useState(false)

  return (
    <main className="publications">
      <header className="publication-hero">
        <img className="publication-sky" src="/publications/earthrise.webp" alt="Earth rising above the lunar horizon" />
        <div className="publication-measure">
          <h1>Publications</h1>
          <a className="publication-credit" href="https://images.nasa.gov/details/as08-14-2383" target="_blank" rel="noreferrer">
            <cite>Earthrise</cite> · NASA / Apollo 8
          </a>
        </div>
      </header>
      <section id="newsletter" aria-labelledby="newsletter-title">
        <div className="publication-measure">
          <h2 id="newsletter-title">Newsletter</h2>
          <div className="publication-feature">
            <div className="publication-copy">
              <h3>Echoes in the Void</h3>
              <p>{issue.description}</p>
              <div className="publication-edition">
                {issues.length === 1 ? <span>{issue.edition}</span> : (
                  <select aria-label="Choose newsletter edition" value={issue.id}
                    onChange={event => setIssue(issues[event.target.selectedIndex])}>
                    {issues.map(item => <option key={item.id} value={item.id}>{item.edition}</option>)}
                  </select>
                )}
              </div>
              <div className="publication-actions">
                <button type="button" onClick={() => setReading(true)} aria-haspopup="dialog">
                  <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                    <path d="M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15" />
                  </svg>
                  Read online
                </button>
                <Download issue={issue} />
              </div>
            </div>
            <button type="button" className="publication-cover" onClick={() => setReading(true)}
              aria-haspopup="dialog" aria-label={`Read Echoes in the Void, ${issue.edition}`}>
              <img key={issue.id} src={issue.cover} alt="" width="520" height="736" />
            </button>
          </div>
          <CookieConsent />
        </div>
      </section>
      <section id="blogs" aria-labelledby="blogs-title">
        <div className="publication-measure">
          <h2 id="blogs-title">Blogs</h2>
          <p>No posts yet.</p>
          <a className="publication-credit" href="https://commons.wikimedia.org/wiki/File:Kuindzhi_Moonlit_night_on_the_Dnieper_1880_grm_x2.jpg" target="_blank" rel="noreferrer">
            <cite>Moonlit Night on the Dnieper</cite> · Arkhip Kuindzhi, 1880
          </a>
        </div>
      </section>
      <PageQuote id="publications" className="publications-quote" />
      {reading && <NewsletterReader issue={issue} onClose={() => setReading(false)} />}
    </main>
  )
}
