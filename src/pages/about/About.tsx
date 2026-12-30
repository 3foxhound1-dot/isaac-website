import { useRef, useState } from 'react'
import { useMediaViewer } from '../../components/media-viewer'
import { useScrollReveal } from '../../hooks/useScrollReveal'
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
        <p>ISAAC began with a simple observation. Astronomy clubs across India often work in isolation. A club might organise a talk, run a workshop or spend a night at the telescope without anyone at the next campus hearing about it.</p>
        <p>Access to resources varies just as much. Some clubs have telescopes, faculty guidance and years of experience to draw on. Others are still figuring out how to hold their first observing night.</p>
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
  const painting = images + 'orrery.webp'
  const title = 'A Philosopher Lecturing on the Orrery'
  return (
    <section className="mission-history reveal" aria-labelledby="history-title">
      <div className="mission-journal">
        <h2 id="history-title">First entries</h2>
        <p>Students run the Indian Synergy of Astronomy and Astrophysics Clubs. Here’s how the first clubs found each other and what they did together.</p>
        <dl>
          <dt><time dateTime="2025-06-25">25 June 2025</time></dt>
          <dd>Singularity, the astronomy club at IISER Kolkata, invited clubs across India to join the network.</dd>
          <dt><time dateTime="2025-11-16">16 November 2025</time></dt>
          <dd>Students joined Prof. Dhruba Saikia online for <cite>Black Holes in Our Universe</cite>.</dd>
          <dt><time dateTime="2026-04">April 2026</time></dt>
          <dd>Our first newsletter, <cite>Echoes in the Void</cite>, brought writing from different campuses into one issue. That month we also joined Antariksh for a Messier Marathon livestream.</dd>
        </dl>
        <a className="mission-link" href="/home#events">Explore past events</a>
      </div>
      <figure>
        <button type="button" className="mission-art" onClick={() => openImage(painting, title)} aria-label="Enlarge the orrery painting">
          <img src={painting} width="1480" height="1038" alt="A group gathered in the light of a model solar system" loading="lazy" />
        </button>
        <figcaption><cite>{title}</cite><br />Joseph Wright of Derby, c. 1766</figcaption>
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
    </main>
  )
}
