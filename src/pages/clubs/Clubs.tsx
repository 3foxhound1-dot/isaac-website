import { useEffect, useRef, useState } from 'react'
import CookieConsent from '../../components/cookie-consent/CookieConsent'
import { clubRegistrationUrl } from '../../forms'
import ClubMap from './ClubMap'
import { onMap, useDirectory, type Club } from './directory'
import PageQuote from '../../components/page-quote/PageQuote'
import './Clubs.css'

function parentInstitute(name: string) {
  return name
    .replace(/^IISER /, 'Indian Institute of Science Education and Research, ')
    .replace(/^IIT \(ISM\) Dhanbad$/, 'Indian Institute of Technology (Indian School of Mines), Dhanbad')
    .replace(/^IIT \(BHU\) Varanasi$/, 'Indian Institute of Technology (BHU), Varanasi')
    .replace(/^IIT /, 'Indian Institute of Technology, ')
    .replace(/^IIIT Surat$/, 'Indian Institute of Information Technology Surat')
    .replace(/^NIT /, 'National Institute of Technology, ')
    .replace(/^VNIT Nagpur$/, 'Visvesvaraya National Institute of Technology, Nagpur')
    .replace(/^IISc Bengaluru$/, 'Indian Institute of Science, Bengaluru')
    .replace(/^IIST$/, 'Indian Institute of Space Science and Technology')
    .replace(/^IACS Kolkata$/, 'Indian Association for the Cultivation of Science, Kolkata')
    .replace(/^NISER Bhubaneswar$/, 'National Institute of Science Education and Research, Bhubaneswar')
    .replace(/^IIM /, 'Indian Institute of Management, ')
    .replace(/^BITS Pilani, /, 'Birla Institute of Technology and Science, Pilani · ')
}

function Arrow({ external = false }: { external?: boolean }) {
  return <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d={external ? 'M4 16 16 4M5 4h11v11' : 'M2 10h16m-7-7 7 7-7 7'} />
  </svg>
}

function ClubImage({ club }: { club: Club }) {
  const [failed, setFailed] = useState(false)
  const src = club.logo
  const initials = club.short_name && /^[A-Z]{2,4}$/.test(club.short_name)
    ? club.short_name
    : club.club_name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
  return (
    <span className="directory-image" data-light={club.lightLogo} aria-hidden="true">
      {src && !failed
        ? <img src={src} loading="lazy" alt="" onError={() => setFailed(true)} />
        : initials}
    </span>
  )
}

function ClubLinks({ club }: { club: Club }) {
  const website = club.website?.trim()
  const instagram = club.instagram?.trim()
  return (
    <div className="directory-info">
      {parentInstitute(club.institution) !== club.institution && (
        <p className="directory-parent"><span>Parent institute</span>{parentInstitute(club.institution)}</p>
      )}
      {club.description && <p>{club.description}</p>}
      <div className="directory-links">
        {club.username && <a href={'/club/' + encodeURIComponent(club.username)}>Club profile <Arrow /></a>}
        {club.email && <a href={'mailto:' + club.email}>{club.email} <Arrow external /></a>}
        {!club.email && !club.username && <a href={'mailto:isaac.astro.india@gmail.com?subject=' + encodeURIComponent('Contact ' + club.club_name)}>Ask ISAAC for an introduction <Arrow external /></a>}
        {club.linkedin && <a href={club.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn <Arrow external /></a>}
        {website && <a href={/^(https?:\/\/|mailto:)/i.test(website) ? website : (website.includes('@') ? 'mailto:' : 'https://') + website}
          target="_blank" rel="noopener noreferrer">Website <Arrow external /></a>}
        {instagram && <a href={/^https?:\/\//i.test(instagram) ? instagram : 'https://www.instagram.com/' + instagram.replace(/^@/, '')}
          target="_blank" rel="noopener noreferrer">Instagram <Arrow external /></a>}
      </div>
    </div>
  )
}

function Filter({ label, options, value, onChange }: {
  label: string
  options: string[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="directory-filter">
      <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
        <option value="">{label}</option>
        {options.map(option => <option key={option}>{option}</option>)}
      </select>
      <svg width="14" height="8" viewBox="0 0 14 8" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="m1 1 6 6 6-6" />
      </svg>
    </label>
  )
}

function optionsFor(clubs: Club[], field: 'state' | 'institution') {
  return [...new Set(clubs.map(club => club[field]).filter(Boolean))].sort((a, b) => a.localeCompare(b))
}

export default function Clubs() {
  const { clubs, status, retry } = useDirectory()
  const end = useRef<HTMLDivElement>(null)
  const [area, setArea] = useState<string[]>([])
  const [page, setPage] = useState(0)
  const [query, setQuery] = useState('')
  const [state, setState] = useState('')
  const [institution, setInstitution] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const results = useRef<HTMLUListElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const states = optionsFor(clubs, 'state')
  const region = states.includes(state) ? state : ''
  const local = clubs.filter(club => !region || club.state === region)
  const institutions = optionsFor(local, 'institution')
  const campus = institutions.includes(institution) ? institution : ''
  const normalise = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replaceAll('bangalore', 'bengaluru').replaceAll('trichy', 'tiruchirappalli').replaceAll('bombay', 'mumbai')
    .replaceAll('indian institute of technology', 'iit').replaceAll('national institute of technology', 'nit')
    .replaceAll('indian institute of science education and research', 'iiser')
  const words = normalise(query).trim().split(/\s+/)
  const matches = local.filter(club => {
    if (campus && club.institution !== campus) return false
    const text = normalise([club.club_name, club.short_name, club.institution, parentInstitute(club.institution), club.city, club.state].join(' '))
    return words.every(word => text.includes(word))
  })
  const filtered = area.length ? matches.filter(club => area.includes(club.id)) : matches
  const perPage = 5
  const last = Math.max(0, Math.ceil(filtered.length / perPage) - 1)
  const current = Math.min(page, last)
  const start = current * perPage
  const visible = filtered.slice(start, start + perPage)
  const active = filtered.find(club => club.id === selected)
  const mapped = filtered.filter(onMap)
  const cities = [...new Set(filtered.map(club => club.city))]
  const location = cities.length === 1 ? cities[0] : cities.length + ' cities'
  const filtering = Boolean(area.length || region || campus || query.trim())

  useEffect(() => {
    const banner = end.current
    if (!banner || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      banner.classList.add('in-view')
      observer.disconnect()
    }, { threshold: .1 })
    observer.observe(banner)
    return () => observer.disconnect()
  }, [])

  function clearSelection() {
    setSelected(null)
    setArea([])
    setPage(0)
  }

  function clearFilters() {
    setQuery('')
    setState('')
    setInstitution('')
    clearSelection()
  }

  function reset() {
    clearFilters()
    search.current?.focus({ preventScroll: true })
  }

  function choose(group: Club[]) {
    if (!group.length) {
      reset()
      return
    }
    const ids = group.map(club => club.id)
    const same = ids.length === area.length && ids.every(id => area.includes(id))
    setArea(same ? [] : ids)
    setSelected(!same && ids.length === 1 ? ids[0] : null)
    setPage(0)
    if (!same) requestAnimationFrame(() => {
      const target = results.current?.querySelector<HTMLButtonElement>('button[aria-expanded=true]') ?? results.current?.querySelector('button')
      target?.focus({ preventScroll: true })
      target?.scrollIntoView({ block: 'nearest' })
    })
  }

  useEffect(() => {
    const row = results.current?.querySelector('.directory-selected')
    if (row) row.scrollIntoView({ block: 'nearest' })
  }, [active])

  return (
    <main className="club-directory" onKeyDown={event => {
      if (event.key === 'Escape' && event.target !== search.current) {
        results.current?.querySelector<HTMLButtonElement>('[aria-expanded=true]')?.focus()
        setSelected(null)
      }
    }}>
      <div className="directory-layout">
        <header className="directory-intro">
          <h1>Find a club</h1>
          <p>Explore {clubs.length} astronomy clubs across India. Find your campus or get in touch with a club near you.</p>
        </header>

        <section className="directory-map" aria-label="Club locations">
          <ClubMap clubs={mapped} active={active} area={area} onSelect={choose} />
          {filtered.length > mapped.length && <p className="directory-unmapped">Some clubs have no map location.</p>}
        </section>

        <div className="directory-tools" role="search" aria-label="Find a club">
          <label className="directory-search">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 6 6" />
            </svg>
            <input ref={search} type="search" placeholder="Club, college or city" aria-label="Search by club, college or city"
              value={query} onChange={event => { setQuery(event.target.value); clearSelection() }} />
          </label>
          <Filter label="All states" options={states} value={region} onChange={value => {
            setState(value)
            setInstitution('')
            clearSelection()
          }} />
          <Filter label="All institutions" options={institutions} value={campus} onChange={value => {
            setInstitution(value)
            clearSelection()
          }} />
          {area.length > 0 && cities.length > 1 && (
            <div className="directory-cities" role="group" aria-label="Narrow results to a city">
              {cities.sort().map(city => (
                <button key={city} type="button" onClick={() => choose(filtered.filter(club => club.city === city))}>
                  {city}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="directory-summary">
          <span role="status">
            {area.length ? location + ' · ' : ''}
            {last > 0 && (start + 1) + '–' + (start + visible.length) + ' of '}
            {filtered.length} {filtered.length === 1 ? 'club' : 'clubs'}
          </span>
          {filtering && <button type="button" onClick={reset}>Clear filters</button>}
          {last > 0 && <div className="directory-paging">
            <button type="button" disabled={!current} aria-label="Previous clubs" onClick={() => { setPage(current - 1); setSelected(null) }}><Arrow /></button>
            <button type="button" disabled={current >= last} aria-label="Next clubs" onClick={() => { setPage(current + 1); setSelected(null) }}><Arrow /></button>
          </div>}
        </div>
        {filtered.length === 0 ? (
          <div className="directory-empty">
            <h2>No matching clubs</h2>
            <p>Try a different name, city or state.</p>
            <button type="button" onClick={reset}>Show all clubs <Arrow /></button>
          </div>
        ) : (
          <ul className="directory-results" ref={results} aria-label="Clubs">
            {visible.map(club => (
              <li className={club === active ? 'directory-selected' : ''} key={club.id}>
                <button type="button" className="directory-row" aria-expanded={club === active}
                  onClick={() => setSelected(club === active ? null : club.id)}>
                  <ClubImage club={club} />
                  <span className="directory-name">
                    <strong>{club.club_name}</strong>
                    <span className="directory-institute"><span className="directory-sr">Parent institute, </span>{club.institution}</span>
                    <small>{[club.city, club.state].filter(Boolean).join(', ')}</small>
                  </span>
                  <span className="directory-view" aria-hidden="true">+</span>
                </button>
                {club === active && <ClubLinks club={club} />}
              </li>
            ))}
          </ul>
        )}

        <div className="directory-notice">
          {status === 'error' && <>December 2026 directory · <button type="button" onClick={retry}>Check for updates</button></>}
          {status === 'loading' && 'Checking for new listings…'}
        </div>
      </div>
      <div ref={end} className="directory-end">
        <figure>
          <img src="/images/clubs/jamieson-celestial-atlas-plate-1.jpg" alt="Northern celestial hemisphere star chart with constellation figures from Alexander Jamieson's Celestial Atlas" loading="lazy" width={1400} height={1167} />
          <figcaption>A Celestial Atlas, Plate 1, Alexander Jamieson, 1822</figcaption>
        </figure>
        <section>
          <h2>Bring your club to ISAAC</h2>
          <p>Register your campus astronomy club to plan observing nights, host talks and share work with other students across India.</p>
          <nav aria-label="Club membership">
            <a href={clubRegistrationUrl} target="_blank" rel="noopener noreferrer">Register your club <Arrow external /></a>
            <a href="/login?role=club">Club sign in <Arrow /></a>
          </nav>
        </section>
      </div>
      <PageQuote id="clubs" className="directory-quote" />
      <CookieConsent />
    </main>
  )
}
