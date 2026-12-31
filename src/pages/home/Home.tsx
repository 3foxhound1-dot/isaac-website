import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { useNearViewport } from '../../hooks/useNearViewport'
import CookieConsent from '../../components/cookie-consent/CookieConsent'
import Footer from '../../components/footer/footer'
import type { MorphItem, MorphSliderHandle } from '../../components/morph-slider/MorphSlider'
import SpecularButton from '../../components/specular-button/SpecularButton'
import { photographyForumUrl, clubRegistrationUrl } from '../../forms'
import { eventId } from '../events/programme'
import './Home.css'

const MorphSlider = lazy(() => import('../../components/morph-slider/MorphSlider'))

interface ApowPicture {
  image: string
  title: string
  credit?: string
  creditUrl?: string
  description?: string
  date?: string
  post?: string
  alt: string
}

// Dates are publication dates from the exported Instagram manifest where known.
const pictures: ApowPicture[] = [
  {
    image: '/landing/december.jpg',
    title: 'Milky Way panorama',
    credit: '@dorje_nyrchung',
    creditUrl: 'https://www.instagram.com/dorje_nyrchung/',
    description: 'A night alone in the Staklung ruins — documenting a night sky we may lose one day. This Mercator projection of the 360° night sky shows the gegenschein (a faint glow caused by sunlight scattered by interplanetary dust) on the left side just above Saturn.',
    date: '2 December 2026',
    post: 'DgeAUmRCIg9',
    alt: '360-degree Mercator panorama of the Milky Way arching over the Staklung ruins',
  },
  {
    image: '/landing/november.jpg',
    title: 'LDN 768 dark nebula',
    credit: '@dariusdalal',
    description: 'LDN 768, the Loch Ness Monster Nebula (bottom), is a complex of dark and reflection nebulae in the summer constellation Vulpecula.',
    date: '17 November 2026',
    post: 'Df2jddgE1O9',
    alt: 'LDN 768 dark nebula silhouetted against a dense field of stars in Vulpecula',
  },
  {
    image: '/landing/apow/belt-of-venus.webp',
    title: 'Belt of Venus over Sleeping Buddha',
    credit: 'Soumyadeep Mukherjee',
    description: 'The pink Belt of Venus twilight band above snow-covered mountain ridges and a sea of clouds.',
    alt: 'Snow-covered mountain ridges above low clouds beneath the pink Belt of Venus twilight sky',
  },
  {
    image: '/landing/apow/orion-barnard-loop.webp',
    title: 'Orion Nebula and Barnard’s Loop',
    credit: 'Harshwardhan Pathak',
    description: 'Wide-field deep-sky capture spanning the Rosette Nebula, Barnard’s Loop and the Orion Nebula.',
    alt: 'Wide-field deep-sky photograph of Barnard’s Loop, the Orion Nebula and the Rosette Nebula',
  },
  {
    image: '/landing/apow/mineral-moon.webp',
    title: 'Mineral Moon HDR',
    credit: 'Harshwardhan Pathak',
    description: 'HDR mineral composite bringing out colour variations across the lunar maria alongside earthshine.',
    alt: 'High-detail mineral Moon composite showing amber and blue maria with earthshine on the dark side',
  },
  {
    image: '/landing/apow/geminids-2026.webp',
    title: 'Geminids Meteor Shower 2026',
    credit: 'Aniruddh',
    description: 'Composite of meteor trails radiating across the winter Milky Way and Orion.',
    alt: 'Composite of Geminid meteor trails radiating across the Milky Way and Orion above a dark tree',
  },
  {
    image: '/landing/apow/summer-triangle.webp',
    title: 'Summer Triangle and Milky Way',
    credit: 'Sarthak Bondre',
    description: 'The Milky Way arching above silhouetted trees.',
    alt: 'The Milky Way rising diagonally through a starry sky framed by silhouetted trees',
  },
  {
    image: '/landing/apow/crab-nebula.webp',
    title: 'Crab Nebula (M1)',
    credit: 'Chinmay (Astrae, IISc)',
    description: 'The Crab Nebula supernova remnant in Taurus.',
    alt: 'The Crab Nebula supernova remnant glowing against a dark starfield',
  },
  {
    image: '/landing/apow/tiangong-station.webp',
    title: 'Tiangong Space Station',
    credit: 'Sai Srinivas Lokanadhan (©dustlit)',
    description: 'Three-frame sequence of the Tiangong Space Station in orbit.',
    alt: 'Three-frame sequence showing the Tiangong Space Station against a black sky',
  },
  {
    image: '/landing/apow.jpg',
    title: 'Astronomy Pictures of the Week',
    credit: 'ISAAC community archive',
    description: 'Cover graphic for the November 2026 Week 1 feature set on Instagram.',
    date: '9 November 2026',
    post: 'Dfhg1A6mPyg',
    alt: 'ISAAC Astronomy Pictures of the Week, November 2026 Week 1 cover graphic',
  },
]

const weeklySlides: MorphItem[] = pictures.map((picture) => ({
  image: picture.image,
  alt: picture.alt,
}))

const events = [
  { title: 'Black hole pairs in merging galaxies', date: '16 Nov 2026', image: 'galaxy-mergers',
    alt: 'Research talk with a projected slide of galaxy data',
    text: 'Prof. Mousumi Das of the Indian Institute of Astrophysics explored how astronomers use observations at different wavelengths to study pairs of supermassive black holes.' },
  { title: 'Decoding gravitational waves', date: '17 Oct 2026', image: 'ligo-workshop',
    alt: 'Participants in the gravitational wave data workshop',
    text: 'ISAAC and astronomy clubs in Pune joined a hands-on workshop on finding gravitational wave signals in data from LIGO.' },
  { title: 'Lunar occultation of Venus', date: '14 Sep 2026', image: 'venus',
    alt: 'Composite showing successive positions of Venus at the lunar limb',
    text: 'Nine clubs shared their views of Venus approaching the Moon. This composite comes from Gagan Vedhi at IIT Tirupati.' },
  { title: 'Messier Marathon', date: '16 Apr 2026', image: 'messier',
    alt: 'Messier Marathon observers gathered around their telescope',
    text: 'ISAAC and Antariksh shared live telescope views of deep-sky objects, including the Orion Nebula and the Whirlpool Galaxy.' },
]

function Arrow() {
  return <svg width="23" height="18" viewBox="0 0 24 18" aria-hidden="true"><path d="M1 9h21m-7-7 7 7-7 7" /></svg>
}

function PictureOfWeek() {
  const [index, setIndex] = useState(0)
  const sliderRef = useRef<MorphSliderHandle>(null)
  const frame = useRef<HTMLDivElement>(null)
  const nearFrame = useNearViewport(frame, 160)
  const dragStartRef = useRef<{ x: number; y: number } | null>(null)
  const didDragRef = useRef(false)
  const current = pictures[index]
  const post = current.post ? 'https://www.instagram.com/isaac.astro.india/p/' + current.post + '/' : null
  const instagramUrl = post ?? 'https://www.instagram.com/isaac.astro.india/'
  const instagramLabel = post ? 'View on Instagram' : 'ISAAC on Instagram'

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = { x: e.clientX, y: e.clientY }
    didDragRef.current = false
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return
    if (Math.hypot(e.clientX - dragStartRef.current.x, e.clientY - dragStartRef.current.y) > 6) {
      didDragRef.current = true
    }
  }

  const onPointerEnd = () => {
    dragStartRef.current = null
  }

  const onFrameClick = () => {
    if (didDragRef.current) {
      didDragRef.current = false
      return
    }
    if (post) window.open(post, '_blank', 'noopener,noreferrer')
  }

  return (
    <section className="sky-spread weekly" id="apow" aria-labelledby="weekly-heading">
      <div className="sky-copy">
        <h2 id="weekly-heading">Astronomy Picture of the Week</h2>
        <p>Each week, ISAAC highlights astrophotography from our community. Browse featured frames here, or visit Instagram for full weekly sets.</p>
        <div className="weekly-links">
          <a className="sky-link" href={instagramUrl} target="_blank" rel="noopener noreferrer">{instagramLabel} <Arrow /></a>
          <a className="sky-link" href={photographyForumUrl} target="_blank" rel="noopener noreferrer">Join the ISAAC Astrophotography Forum <Arrow /></a>
        </div>
      </div>
      <figure>
        <div
          ref={frame}
          className={post ? 'weekly-image-link is-linked' : 'weekly-image-link'}
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onClick={onFrameClick}
        >
          <Suspense fallback={<img className="weekly-preview" src={current.image} alt={current.alt} />}>
            {nearFrame ? <MorphSlider
              ref={sliderRef}
              items={weeklySlides}
              startIndex={0}
              transition="melt"
              duration={0.9}
              intensity={0.5}
              scale={2.4}
              aberration={0.3}
              drift={0}
              fit="contain"
              backgroundColor="#06070a"
              overlayColor="#06070a"
              dragThreshold={0.18}
              radius={0}
              loop={true}
              ariaLabel="Astronomy Picture of the Week photographs"
              stageTabIndex={0}
              showFallback={true}
              showCaptions={false}
              showControls={false}
              showIndicators={false}
              onIndexChange={setIndex}
            /> : <img className="weekly-preview" src={current.image} alt={current.alt} loading="lazy" />}
          </Suspense>
        </div>
        <figcaption className="weekly-caption">
          <div className="weekly-controls">
            <button type="button" aria-label="Previous picture" onClick={() => sliderRef.current?.prev()}><Arrow /></button>
            <span>{current.date ? `${current.date} · ` : ''}{index + 1} / {pictures.length}</span>
            <button type="button" aria-label="Next picture" onClick={() => sliderRef.current?.next()}><Arrow /></button>
          </div>
          <div className="weekly-meta" aria-live="polite" aria-atomic="true">
            <h3 className="weekly-title" key={index}>
              {current.title}
              {current.credit && (
                <span className="weekly-credit">
                  {' '}by{' '}
                  {current.creditUrl ? (
                    <a href={current.creditUrl} target="_blank" rel="noopener noreferrer">{current.credit}</a>
                  ) : (
                    current.credit
                  )}
                </span>
              )}
            </h3>
            {current.description && <p className="weekly-desc">{current.description}</p>}
          </div>
        </figcaption>
      </figure>
    </section>
  )
}

function PastEvents() {
  const [active, setActive] = useState(0)
  const [expanded, setExpanded] = useState(true)

  function toggle(index: number, button: HTMLButtonElement) {
    const opening = index !== active || !expanded
    setActive(index)
    setExpanded(opening)
    // Closing a taller row above the selection can move the new heading off screen.
    if (opening && window.matchMedia('(max-width: 1000px)').matches) {
      requestAnimationFrame(() => button.closest('.sky-event')?.scrollIntoView({ block: 'nearest' }))
    }
  }
  return (
    <section id="events" className="sky-past" aria-labelledby="past-heading">
      <h2 id="past-heading">Recent events</h2>
      <div className="sky-spread">
        <img className="event-view" key={events[active].image} loading="lazy" src={'/landing/' + events[active].image + '.webp'} alt={events[active].alt} />
        <div>
          {events.map((event, i) => (
            <div className="sky-event" key={event.image}>
              <h3>
                <button type="button" aria-expanded={expanded && active === i} aria-controls={event.image}
                  onClick={e => toggle(i, e.currentTarget)}>
                  <span>{event.date}</span>{event.title}
                  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M1 10h18" />
                    <path d="M10 1v18" />
                  </svg>
                </button>
              </h3>
              <div className="sky-event-panel" hidden={!expanded || active !== i} id={event.image}>
                {expanded && active === i && <img className="event-view" loading="lazy" src={'/landing/' + event.image + '.webp'} alt={event.alt} />}
                <div>
                  <p>{event.text}</p>
                  <a className="sky-link" href={'/events#' + eventId(event.title)}>Event details <Arrow /></a>
                </div>
              </div>
            </div>
          ))}
          <a className="sky-link" href="/events">All events <Arrow /></a>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  useEffect(() => {
    const section = window.location.hash.slice(1)
    if (section) document.getElementById(section)?.scrollIntoView()
  }, [])

  return (
    <>
      <main className="sky-home">
        <section className="sky-hero" aria-labelledby="sky-heading">
          <img className="sky-photo" src="/landing/under-the-milky-way.webp"
            srcSet="/landing/under-the-milky-way-small.webp 1280w, /landing/under-the-milky-way.webp 2400w"
            sizes="(orientation: portrait) 110svh, 100vw" alt="Four observers gathered around a telescope under the Milky Way"
            fetchPriority="high" />
          <h1 id="sky-heading"><span>Every civilization</span><br /><span>looks up.</span></h1>
          <div className="sky-intro">
            <p>We're an umbrella organisation of astronomy clubs across India.</p>
            <SpecularButton
              href="/clubs"
              className="sky-action sky-action--specular"
              size="md"
              radius={50}
              tint="#0c0d11"
              tintOpacity={0.55}
              blur={12}
              textColor="#fff8e9"
              lineColor="#f6d7a2"
              baseColor="#7a6d59"
              intensity={1.15}
              idleIntensity={0.45}
              shineSize={12}
              shineFade={36}
              thickness={1.4}
              glow={1.1}
              followMouse
              proximity={260}
            >
              Explore clubs <Arrow />
            </SpecularButton>
            <CookieConsent />
          </div>
          <small className="sky-hero-credit">Photo credit: Celestials, Astronomy Club of IIST</small>
        </section>

        <div className="sky-stories">
          <section id="mission" className="sky-spread sky-story" aria-labelledby="story-heading">
            <figure>
              <img src="/landing/moonwatchers.webp" width="1280" height="1024" loading="lazy" alt="Two figures contemplating a crescent moon beneath an arch of branches" />
              <figcaption><cite>Two Men Contemplating the Moon</cite> by Caspar David Friedrich</figcaption>
            </figure>
            <div className="sky-copy">
              <h2 id="story-heading">A shared sky</h2>
              <p>Across India, campus astronomy clubs often work in isolation — organising talks, workshops and observing nights that rarely reach beyond their own gates. While established societies have telescopes and faculty guidance, newer clubs are still building from the ground up.</p>
              <p>First proposed by Singularity at IISER Kolkata in June 2025 and formally founded that September, the Indian Synergy of Astronomy and Astrophysics Clubs is a student-led network built to bridge that gap and sustain collaboration across campuses.</p>
              <p>Today, 69 member clubs pool resources, co-host researcher talks and competitions, run inter-institutional observing nights, and publish a shared newsletter — making astronomy more accessible to every curious student.</p>
              <a className="sky-link" href="/about">About ISAAC <Arrow /></a>
            </div>
          </section>
          <PictureOfWeek />
          <PastEvents />
          <figure id="sagan" className="sky-quote">
            <img src="/landing/carl-sagan.jpg" width="443" height="692" alt="Carl Sagan" loading="lazy" />
            <blockquote cite="https://carlsaganinstitute.cornell.edu/news/misattribution-will-often-carry-us-quotes-never-were">
              “Somewhere, something incredible is waiting to be known”
            </blockquote>
            <figcaption>
              <a href="https://carlsaganinstitute.cornell.edu/news/misattribution-will-often-carry-us-quotes-never-were" target="_blank" rel="noopener noreferrer">
                Sharon Begley, writing about Carl Sagan
              </a>
            </figcaption>
          </figure>
        </div>
        <section className="sky-invite" id="why-join" aria-labelledby="join-heading">
          <img src="/landing/leonids.webp" loading="lazy" alt="" />
          <h2 id="join-heading">Why join ISAAC?</h2>
          <p>Meet students from astronomy clubs across India and learn from researchers at talks and workshops. Plan an observing night with another campus and share your photos or findings.</p>
          <div>
            <a className="sky-link" href="/clubs">Find a club <Arrow /></a>
            <a className="sky-link" href={clubRegistrationUrl} target="_blank" rel="noopener noreferrer">Register your club <Arrow /></a>
          </div>
          <small><cite>The November Meteors</cite> by Étienne Léopold Trouvelot</small>
        </section>
      </main>
      <Footer />
    </>
  )
}
