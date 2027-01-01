import { useEffect, useState, type MouseEvent } from 'react'
import { TEAM_BANDS, TEAM_CATEGORIES, type TeamArtwork, type TeamCategory } from './roster'
import PageQuote from '../../components/page-quote/PageQuote'
import './Team.css'

const DESKTOP_LAYOUT_QUERY = '(min-width: 1001px)'

function getInitialActiveId(): string {
  if (typeof window !== 'undefined') {
    const hash = window.location.hash.slice(1)
    if (TEAM_CATEGORIES.some((category) => category.id === hash)) {
      return hash
    }
  }
  return TEAM_CATEGORIES[0].id
}

function getIsDesktopLayout(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true
  }
  return window.matchMedia(DESKTOP_LAYOUT_QUERY).matches
}

export default function Team() {
  const [activeId, setActiveId] = useState<string>(getInitialActiveId)
  const [isDesktop, setIsDesktop] = useState<boolean>(getIsDesktopLayout)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const mediaQuery = window.matchMedia(DESKTOP_LAYOUT_QUERY)
    const handleChange = (event: MediaQueryListEvent) => {
      setIsDesktop(event.matches)
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    const sections = TEAM_CATEGORIES.map((category) => document.getElementById(category.id)).filter(
      (node): node is HTMLElement => node !== null,
    )
    if (sections.length === 0) return

    let frameId: number | null = null

    const updateActiveSection = () => {
      frameId = null
      const triggerY = Math.min(Math.max(window.innerHeight * 0.28, 120), 260)
      const scrollTop = window.scrollY
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight

      if (scrollTop <= 24 || sections[0].getBoundingClientRect().top > triggerY) {
        setActiveId(sections[0].id)
        return
      }

      if (maxScroll > 0 && scrollTop >= maxScroll - 24) {
        setActiveId(sections[sections.length - 1].id)
        return
      }

      let currentId = sections[0].id
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= triggerY) {
          currentId = section.id
        } else {
          break
        }
      }
      setActiveId(currentId)
    }

    const scheduleUpdate = () => {
      if (frameId !== null) return
      frameId = window.requestAnimationFrame(updateActiveSection)
    }

    scheduleUpdate()
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate, { passive: true })

    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId)
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
    }
  }, [isDesktop])

  const handleCategoryJump = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault()
    setActiveId(id)
    window.history.replaceState(null, '', `#${id}`)
    const target = document.getElementById(id)
    if (!target) return
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' })
  }

  const renderArtwork = (artwork: TeamArtwork, key?: string) => (
    <figure key={key} className="team-art">
      <img
        src={artwork.src}
        width={artwork.width}
        height={artwork.height}
        loading={artwork.loading}
        decoding={artwork.loading === 'lazy' ? 'async' : undefined}
        alt={artwork.alt}
      />
      <figcaption className="team-art-caption">
        <p className="team-art-credit">
          {artwork.artist}, <cite>{artwork.title}</cite>, {artwork.year}. {artwork.sourceCredit}
        </p>
        <p className="team-art-desc">
          {artwork.descriptionPrefix}
          {artwork.descriptionCite && <cite>{artwork.descriptionCite}</cite>}
          {artwork.descriptionSuffix}
        </p>
      </figcaption>
    </figure>
  )

  const renderCategory = (category: TeamCategory) => (
    <section
      key={category.id}
      id={category.id}
      className={category.isAlumni ? 'team-category team-category-alumni' : 'team-category'}
      aria-labelledby={`${category.id}-heading`}
    >
      <div className="team-category-head">
        <div className="team-category-title-row">
          <h2 id={`${category.id}-heading`}>{category.title}</h2>
          <span className="team-category-count">{category.countLabel}</span>
        </div>
        <p className="team-category-desc">
          {category.description}
          {category.publicationsNote && (
            <>
              {' '}
              Browse the{' '}
              <a className="team-inline-link" href="/publications">
                publications archive
              </a>{' '}
              (in development).
            </>
          )}
        </p>
      </div>

      {category.isAlumni ? (
        <div className="team-alumni-ledger">
          <p className="team-alumni-note">
            As ISAAC coordinators and team leads graduate, their names, clubs and terms will be preserved here.
          </p>
          <p className="team-alumni-status">Archival ledger — open for future cohorts.</p>
        </div>
      ) : (
        <ul className="team-roster">
          {category.members.map((member) => (
            <li
              key={member.id}
              className={member.isPlaceholder ? 'team-row team-row--placeholder' : 'team-row'}
            >
              {member.isPlaceholder ? (
                <>
                  <span className="team-placeholder-name">{member.name}</span>
                  <div className="team-member-meta team-member-meta--pending">
                    {member.pendingMeta}
                  </div>
                </>
              ) : (
                <>
                  <strong className="team-member-name">{member.name}</strong>
                  {member.club ? (
                    <div className="team-member-meta">
                      {member.club}
                      {member.institution && (
                        <span
                          className={
                            member.institutionPending
                              ? 'team-member-inst team-member-inst--pending'
                              : 'team-member-inst'
                          }
                        >
                          {member.institution}
                        </span>
                      )}
                    </div>
                  ) : member.institution ? (
                    <div className="team-member-meta">
                      <span className="team-member-inst team-member-inst--solo">
                        {member.institution}
                      </span>
                    </div>
                  ) : (
                    <div className="team-member-meta team-member-meta--pending">
                      {member.pendingMeta}
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )

  const renderFooterLinks = () => (
    <nav className="team-footer-links" aria-label="Related pages">
      <a href="/clubs">
        Explore the club directory <span aria-hidden="true">→</span>
      </a>
      <a href="/about">
        Read the Mission Log <span aria-hidden="true">→</span>
      </a>
    </nav>
  )

  return (
    <main className="isaac-team">
      <header className="team-header">
        <div className="team-header-top">
          <h1>The team</h1>
          <div className="team-header-lead">
            <p className="team-intro">
              Student organisers, builders and editors coordinating ISAAC across astronomy clubs in India.
            </p>
            <a className="team-contact-link" href="mailto:isaac.astro.india@gmail.com">
              Contact the team <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        <nav className="team-nav" aria-label="Team categories">
          <ul>
            {TEAM_CATEGORIES.map((category) => {
              const memberCount = category.members.filter((member) => !member.isPlaceholder).length
              const isCurrent = activeId === category.id
              return (
                <li key={category.id}>
                  <a
                    href={`#${category.id}`}
                    aria-current={isCurrent ? 'location' : undefined}
                    className={isCurrent ? 'team-nav-link is-active' : 'team-nav-link'}
                    onClick={(event) => handleCategoryJump(event, category.id)}
                  >
                    <span>{category.navLabel}</span>
                    {memberCount > 0 && (
                      <span className="team-nav-count" aria-label={`${memberCount} listed`}>
                        {memberCount}
                      </span>
                    )}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
      </header>

      {isDesktop ? (
        <div className="team-layout">
          <aside className="team-art-rail" aria-label="Astronomical artworks">
            {TEAM_BANDS.map((band) => renderArtwork(band.artwork, band.id))}
          </aside>
          <div className="team-ledger">
            {TEAM_CATEGORIES.map((category) => renderCategory(category))}
            {renderFooterLinks()}
          </div>
        </div>
      ) : (
        <div className="team-interleaved">
          {TEAM_BANDS.map((band) => (
            <div key={band.id} className="team-group">
              {renderArtwork(band.artwork)}
              <div className="team-group-ledger">
                {band.categories.map((category) => renderCategory(category))}
                {band.showFooterLinks && renderFooterLinks()}
              </div>
            </div>
          ))}
        </div>
      )}
      <PageQuote id="team" className="team-quote" />
    </main>
  )
}
