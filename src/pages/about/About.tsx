import { useRef, useState } from 'react'
import { useMediaViewer } from '../../components/media-viewer'
import { useScrollReveal } from '../../hooks/useScrollReveal'
import MissionTrajectory from './MissionTrajectory'
import PageQuote from '../../components/page-quote/PageQuote'
import './About.css'

const images = '/images/about/'

const observations = [
  {
    club: 'AstroNITR',
    campus: 'NIT Rourkela',
    photo: 'rourkela.webp',
    alt: 'Bright Venus beside a slender amber crescent Moon.',
    note: 'Look just beyond the bright edge of the Moon. The small point of light is Venus.',
  },
  {
    club: 'NISER Astronomy Club',
    campus: 'NISER Bhubaneswar',
    photo: 'bhubaneswar.webp',
    alt: 'A sliver of Venus seen just above the Moon’s rugged surface.',
    note: 'A close view through the club’s eight-inch Bhaskara telescope. Clouds moved in before the team could capture Venus disappearing.',
  },
  {
    club: 'Singularity',
    campus: 'IISER Kolkata',
    photo: 'kolkata.webp',
    alt: 'Venus above a faint crescent in a wide field of dark blue sky.',
    note: 'A wider frame takes in the evening sky. Follow the Moon’s upper tip to find Venus.',
  },
]

function MissionIntro() {
  return (
    <header className="mission-intro">
      <img className="mission-disc" src={images + 'voyager-cover.jpg'} alt="The engraved cover of Voyager’s Golden Record"
        width="2389" height="2389" fetchPriority="high" />
      <h1><span>ISAAC</span> Mission Log</h1>
      <div className="mission-prose">
        <p>ISAAC began with a simple observation. Astronomy clubs across India are active and enthusiastic, yet they often operate in isolation. Talks, workshops and observing sessions are organised regularly, but they rarely reach beyond an individual campus.</p>
        <p>Access to resources varies just as sharply. Some clubs draw on telescopes, faculty guidance and senior mentorship, while others are still building themselves from the ground up — not for lack of interest, but because no shared platform connects them.</p>
        <p className="mission-answer">ISAAC was formed in response to this gap.</p>
      </div>
      <a className="mission-voyager" href="https://science.nasa.gov/mission/voyager/golden-record-cover/" target="_blank" rel="noopener noreferrer">
        <img src={images + 'voyager.webp'} width="840" height="610" alt="" />
        <span>Voyager and the Golden Record</span>
        <small>NASA/JPL-Caltech</small>
      </a>
    </header>
  )
}

function MissionHistory() {
  const { openImage } = useMediaViewer()
  const painting = images + 'starry-night-rhone.webp'
  const title = 'Starry Night Over the Rhône'
  return (
    <section className="mission-history reveal" aria-labelledby="history-title">
      <div className="mission-journal">
        <h2 id="history-title">First entries</h2>
        <p>On 25 June 2025, Singularity at IISER Kolkata invited astronomy clubs across India to form a network. In August, we met online and formed our first core committee.</p>
        <dl>
          <dt><time dateTime="2025-09-07">7 September 2025</time></dt>
          <dd>Our network became ISAAC, the Indian Synergy of Astronomy and Astrophysics Clubs.</dd>
          <dt><time dateTime="2025-11">November 2025</time></dt>
          <dd>We hosted our first talk, <cite>Black Holes in Our Universe</cite>. Nine days later, we had 50 member clubs.</dd>
          <dt><time dateTime="2026-03">March</time><time dateTime="2026-04">–April 2026</time></dt>
          <dd>We met in person for the first time at IUCAA, Pune, on 5 March. In April, we published the first issue of <cite>Echoes in the Void</cite>.</dd>
        </dl>
        <a className="mission-link" href="/events#recent-events">Explore recent events</a>
      </div>
      <figure>
        <button type="button" className="mission-art" onClick={() => openImage(painting, title)} aria-label="Enlarge Starry Night Over the Rhône painting">
          <img src={painting} width="1600" height="1236" alt="Vincent van Gogh’s painting of gas lamps and stars reflecting across the Rhône river at Arles" loading="lazy" />
        </button>
        <figcaption>
          <cite>{title}</cite><br />Vincent van Gogh, 1888 · Public Domain via Wikimedia Commons
          <span className="mission-art-note">Painted along the bank at Arles beneath the Big Dipper and gas-lit reflections on the river — a quiet reminder that looking up together predates any observatory.</span>
        </figcaption>
      </figure>
    </section>
  )
}

function ObservationLog() {
  const [index, setIndex] = useState(0)
  const { openImage } = useMediaViewer()
  const observation = observations[index]
  return (
    <section className="mission-observation reveal" aria-labelledby="venus-title">
      <div className="mission-observation-copy">
        <time dateTime="2026-09-14">14 September 2026</time>
        <h2 id="venus-title">When the Moon<br />hid Venus</h2>
        <p>Nine clubs photographed the Moon passing in front of Venus. Compare the view from three campuses as the planet approached the lunar edge.</p>
        <div className="mission-choices" role="group" aria-label="Choose an observing site">
          {observations.map((site, i) => (
            <button key={site.photo} type="button" aria-pressed={index === i}
              onClick={() => setIndex(i)}>{site.campus}</button>
          ))}
        </div>
      </div>
      <figure aria-live="polite" aria-atomic="true">
        <button className="mission-art" type="button" aria-label={'Enlarge photograph from ' + observation.campus}
          onClick={() => openImage(images + observation.photo, observation.alt + ' ' + observation.club)}>
          <img key={observation.photo} src={images + observation.photo} alt={observation.alt} loading="lazy" />
        </button>
        <figcaption><strong>{observation.club}, {observation.campus}</strong>{observation.note}</figcaption>
      </figure>
    </section>
  )
}

export default function About() {
  const page = useRef<HTMLElement>(null)
  useScrollReveal(page)

  return (
    <main ref={page} className="mission-log">
      <MissionIntro />
      <MissionHistory />
      <MissionTrajectory />
      <ObservationLog />
      <section className="mission-invite reveal" aria-labelledby="join-title">
        <div>
          <h2 id="join-title">Join ISAAC</h2>
          <p>Planning a public talk or looking for another campus to observe with? Find a club in the network or bring your own club to ISAAC.</p>
          <nav aria-label="Club participation">
            <a className="mission-link" href="/clubs">Find a club</a>
            <a className="mission-link" href="/login?role=club">Club portal</a>
            <a className="mission-link mission-link--cta" href="/team">Meet the team</a>
          </nav>
        </div>
        <figure>
          <img src={images + 'delhi-observatory.webp'} width="1650" height="1028" alt="A view of the instruments at Jantar Mantar, Delhi" loading="lazy" />
          <figcaption><cite>The Observatory at Delhi</cite> by Thomas and William Daniell, 1808</figcaption>
        </figure>
      </section>
      <PageQuote id="about" className="mission-quote" />
    </main>
  )
}
