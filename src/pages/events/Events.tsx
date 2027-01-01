import { useCallback, useEffect, useRef, useState } from 'react'
import { useMediaViewer } from '../../components/media-viewer'
import { eventId, hasPoster, posterUrl, programmeDate, programmes, schedule, type Programme } from './programme'
import RecentEvents from './RecentEvents'
import PageQuote from '../../components/page-quote/PageQuote'
import './Events.css'

function ProgrammeEntry({ event, showYear = false }: { event: Programme; showYear?: boolean }) {
  const { openImage } = useMediaViewer()
  const { date, title, byline, format, description, photos, poster, post } = event
  const posterSrc = poster && posterUrl(poster)
  const posterLabel = title + ' · ' + programmeDate(event) + ' · ' + (showYear ? 'Event poster' : 'Archived poster')

  return (
    <details className="programme-entry" id={eventId(title)}>
      <summary>
        <time dateTime={date}>{programmeDate(event, showYear)}</time>
        <span className="programme-name">
          <strong>{title}</strong>
          <span>{byline}</span>
        </span>
        <span className="programme-format">{format}</span>
        <span className="programme-toggle" aria-hidden="true" />
      </summary>
      <div className="programme-details">
        <div>
          <p>{description}</p>
          <div className="programme-links">
            <a href={'/events#' + eventId(title)} target="_self">Link to event</a>
            {posterSrc && (
              <button type="button" onClick={() => openImage(posterSrc, posterLabel)}>
                View poster
              </button>
            )}
            {post && (
              <a href={'https://www.instagram.com/' + post + '/'} target="_blank" rel="noopener noreferrer">
                View on Instagram <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        </div>
        {photos ? (
          <div className="programme-photos">
            {photos.map(photo => (
              <figure key={photo.src}>
                <button type="button" onClick={() => openImage(photo.src, photo.caption)}
                  aria-label={'Enlarge photo. ' + photo.caption}>
                  <img src={photo.src} alt={photo.caption} loading="lazy" />
                </button>
                <figcaption>{photo.caption}</figcaption>
              </figure>
            ))}
          </div>
        ) : posterSrc && (
          <button type="button" className="programme-poster" onClick={() => openImage(posterSrc, posterLabel)}
            aria-label={'Enlarge poster for ' + title}>
            <img src={posterSrc} alt="" loading="lazy" />
          </button>
        )}
      </div>
    </details>
  )
}

export default function Events() {
  const [query, setQuery] = useState('')
  const [year, setYear] = useState('')
  const [format, setFormat] = useState('')
  const { upcoming, past } = schedule()

  function resetFilters() {
    setQuery('')
    setYear('')
    setFormat('')
  }

  const pendingFrame = useRef(0)
  const followLink = useCallback(() => {
    cancelAnimationFrame(pendingFrame.current)
    const id = location.hash.slice(1)
    const isEvent = programmes.some(event => eventId(event.title) === id)
    if (!isEvent && id !== 'recent-events' && id !== 'past-events') return

    // The carousel may link to an event hidden by the current archive filters.
    if (isEvent && !document.getElementById(id)) resetFilters()
    pendingFrame.current = requestAnimationFrame(() => {
      const target = document.getElementById(id)
      if (target instanceof HTMLDetailsElement) {
        target.open = true
        target.querySelector('summary')?.focus({ preventScroll: true })
      }
      target?.scrollIntoView({ block: 'start' })
    })
  }, [])

  useEffect(() => {
    pendingFrame.current = requestAnimationFrame(followLink)
    window.addEventListener('hashchange', followLink)
    return () => {
      cancelAnimationFrame(pendingFrame.current)
      window.removeEventListener('hashchange', followLink)
    }
  }, [followLink])

  const recent = past.filter(hasPoster).slice(0, 9)
  const years = [...new Set(past.map(event => event.date.slice(0, 4)))]
  const formats = [...new Set(past.map(event => event.format))].sort()
  const keywords = query.toLowerCase().trim().split(/\s+/)
  const matches = past.filter(event => {
    if (year && !event.date.startsWith(year)) return false
    if (format && event.format !== format) return false
    const text = [event.title, event.byline, event.description, event.format, event.date, programmeDate(event)].join(' ').toLowerCase()
    return keywords.every(word => text.includes(word))
  })

  return (
    <main className="event-archive">
      <header className="programme-hero">
        <picture>
          <source media="(max-width: 700px)" srcSet="/images/programme/carina-small.webp" />
          <img src="/images/programme/carina.webp" alt="" fetchPriority="high" />
        </picture>
        <div className="programme-measure">
          <h1>Events</h1>
          <p>Talks, workshops and nights at the telescope with astronomy clubs across India.</p>
        </div>
        <small>
          <a href="https://esawebb.org/images/weic2205a/" target="_blank" rel="noopener noreferrer">Cosmic Cliffs, cropped</a>
          {' · '}NASA, ESA, CSA, STScI{' · '}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>
        </small>
      </header>

      <section className="programme-measure programme-current" aria-labelledby="upcoming-title">
        <h2 id="upcoming-title">Upcoming events</h2>
        {upcoming.length ? upcoming.map(event => (
          <ProgrammeEntry key={event.title} event={event} showYear />
        )) : (
          <>
            <p>No dates announced yet.</p>
            <div className="programme-links">
              <a href="https://www.instagram.com/isaac.astro.india/" target="_blank" rel="noopener noreferrer">
                Follow ISAAC for updates <span aria-hidden="true">↗</span>
              </a>
            </div>
          </>
        )}
      </section>

      {recent.length > 0 && <RecentEvents events={recent} onRevisit={followLink} />}

      <section id="past-events" className="programme-measure programme-index" aria-labelledby="archive-title">
        <div className="programme-toolbar">
          <h2 id="archive-title">Past events</h2>
          <div className="programme-filters" role="search" aria-label="Past events">
            <label>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
              </svg>
              <input type="search" aria-label="Search all past events and speakers" placeholder="Search all past events"
                value={query} onChange={e => setQuery(e.target.value)} />
            </label>
            <select value={format} onChange={e => setFormat(e.target.value)} aria-label="Event type">
              <option value="">All types</option>
              {formats.map(type => <option key={type}>{type}</option>)}
            </select>
            <select value={year} onChange={e => setYear(e.target.value)} aria-label="Event year">
              <option value="">All years</option>
              {years.map(value => <option key={value}>{value}</option>)}
            </select>
          </div>
        </div>

        <div role="status" className="programme-status">
          {(!!query.trim() || !!format || !!year) && (
            <>
              {matches.length === 0 ? 'No events match these filters.' : matches.length + (matches.length === 1 ? ' event' : ' events')}
              <button type="button" onClick={resetFilters}>Clear filters</button>
            </>
          )}
        </div>
        {years.map(value => {
          const entries = matches.filter(event => event.date.startsWith(value))
          return entries.length > 0 && (
            <section className="programme-year" key={value} aria-label={value}>
              <h3>{value}</h3>
              {entries.map(event => <ProgrammeEntry key={event.title} event={event} />)}
            </section>
          )
        })}

        <nav className="programme-links programme-more" aria-label="More from ISAAC">
          <a href="/clubs">Member clubs</a>
          <a href="/gallery">Gallery</a>
          <a href="/publications">Publications</a>
          <a href="/login?role=club">Club sign in <span aria-hidden="true">→</span></a>
        </nav>
      </section>
      <PageQuote id="events" className="programme-quote" />
    </main>
  )
}
