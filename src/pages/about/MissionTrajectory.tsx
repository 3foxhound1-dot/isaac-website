import { useRef } from 'react'
import { useNearViewport } from '../../hooks/useNearViewport'

const milestones = [
  ['Early 2025', 'First conceptualised'],
  ['25 June 2025', 'All-India invitation campaign'],
  ['20 August 2025', 'Club Heads group formed'],
  ['25 August 2025', 'First online community meetup'],
  ['31 August 2025', 'First Core Committee formed'],
  ['7 September 2025', 'Birth of ISAAC'],
  ['3 October 2025', 'Sub-communities & growing team'],
  ['24 October 2025', 'Official logo launched'],
  ['1 November 2025', 'Instagram & YouTube launched'],
  ['16 November 2025', 'First event: Black Holes in Our Universe'],
  ['25 November 2025', '50 official member clubs'],
  ['5 March 2026', 'First offline meeting at IUCAA, Pune'],
  ['April 2026', 'First newsletter: Echoes in the Void'],
]

export default function MissionTrajectory() {
  const spread = useRef<HTMLElement>(null)
  const near = useNearViewport(spread, 640)
  return (
    <figure id="timeline" ref={spread} className="mission-spread reveal">
      <div className="mission-scroll" tabIndex={0} role="region" aria-label="ISAAC timeline, scroll horizontally to follow the orbit">
        <div className="mission-orbit" style={near ? undefined : { backgroundImage: 'none' }}>
          {near && <>
            <img src="/publications/echoes-april-2026/4.webp" width="1627" height="2300" alt="ISAAC’s first seven milestones and the newsletter launch, illustrated around Earth" />
            <img src="/publications/echoes-april-2026/5.webp" width="1627" height="2300" alt="The mission path loops around the Moon through milestones eight to twelve" />
          </>}
        </div>
      </div>
      <figcaption>
        <span>From <a href="/publications"><cite>Echoes in the Void</cite>, April 2026</a>, pages 4–5 · Artemis II mission map by NASA</span>
        <ol className="mission-transcript">{milestones.map(([date, title]) => <li key={date}><strong>{date}</strong> · {title}</li>)}</ol>
      </figcaption>
    </figure>
  )
}
