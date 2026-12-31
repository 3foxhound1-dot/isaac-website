import { lazy, Suspense, useRef, useState } from 'react'
import type { FlexCarouselHandle } from '../../components/flex-carousel/FlexCarousel'
import { useMediaViewer } from '../../components/media-viewer'
import { eventId, posterUrl, programmeDate, type PosterEvent } from './programme'

const FlexCarousel = lazy(() => import('../../components/flex-carousel/FlexCarousel'))

function Arrow() {
  return (
    <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M3 12h17m-7-7 7 7-7 7" />
    </svg>
  )
}

interface RecentEventsProps {
  events: PosterEvent[]
  onRevisit: () => void
}

export default function RecentEvents({ events, onRevisit }: RecentEventsProps) {
  const { openImage } = useMediaViewer()
  const carousel = useRef<FlexCarouselHandle>(null)
  const [active, setActive] = useState(0)
  const posters = events.map(event => ({
    src: posterUrl(event.poster),
    alt: event.title + ' · ' + programmeDate(event) + ' · Archived poster',
    title: event.title,
  }))
  const current = events[active] ?? events[0]
  const poster = posters[active] ?? posters[0]
  const id = eventId(current.title)

  return (
    <section className="programme-recent" id="recent-events" aria-labelledby="recent-title">
      <div className="programme-measure programme-recent-header">
        <h2 id="recent-title">Recent events</h2>
        <div className="programme-steps">
          <button type="button" aria-label="Previous poster" onClick={() => carousel.current?.prev()}><Arrow /></button>
          <span aria-hidden="true"><b key={id}>{active + 1}</b> / {events.length}</span>
          <button type="button" aria-label="Next poster" onClick={() => carousel.current?.next()}><Arrow /></button>
        </div>
      </div>
      <div className="programme-strip">
        <Suspense fallback={<img className="programme-loading" src={poster.src} alt={poster.alt} />}>
          <FlexCarousel
            ref={carousel}
            items={posters}
            ariaLabel="Recent event posters"
            preset="liquid"
            intro="rise"
            fit="natural"
            cardHeight={0.76}
            gap={16}
            squeeze={0.12}
            bend={0.23}
            dispersion={0.16}
            liquid={0.35}
            captions={false}
            captureWheel={false}
            focusOnClick={false}
            ditherFocus={false}
            onChange={index => setActive(index)}
            onSelect={(_, item) => openImage(item.src, item.alt)}
          />
        </Suspense>
      </div>
      <div className="programme-measure programme-caption">
        <div key={id} className="programme-selected">
          <p><time dateTime={current.date}>{programmeDate(current)}</time> · {current.format}</p>
          <h3>{current.title}</h3>
          <p>{current.byline}</p>
        </div>
        <div className="programme-links">
          <button type="button" onClick={() => openImage(poster.src, poster.alt)}>View poster</button>
          <a href={'#' + id} target="_self" onClick={e => {
            // A second visit to the same link won't dispatch a hashchange.
            if (location.hash === e.currentTarget.hash && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) onRevisit()
          }}>Event details <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>
  )
}
