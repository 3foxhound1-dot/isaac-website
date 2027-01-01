import { useState, useEffect, useCallback } from 'react'
import DriftWall, { type DriftWallItem } from '../../components/drift-wall/DriftWall'
import { useMediaViewer } from '../../components/media-viewer'
import { photographyForumUrl } from '../../forms'
import { photographs } from './photographs'
import './Gallery.css'
import PageQuote from '../../components/page-quote/PageQuote'

const tiles: DriftWallItem[] = photographs.map(({ name, title, credit, thumb }) => ({
  image: thumb ?? `/images/gallery/${name}-thumb.webp`,
  title: `${title} — ${credit}`,
}))

const slides = photographs.map(({ name, title, credit, description, image }) => ({
  image: image ?? `/images/gallery/${name}.jpg`,
  caption: `${title}\n${description}\nCredit: ${credit}`,
  alt: `${title} by ${credit}. ${description}`,
}))

export default function Gallery() {
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 768px)').matches)
  const [isTablet, setIsTablet] = useState(() => window.matchMedia('(max-width: 1099px)').matches)
  const { openGallery, isOpen } = useMediaViewer()
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [paused, setPaused] = useState(false)
  const grid = reduced || paused

  useEffect(() => {
    const mobileMq = window.matchMedia('(max-width: 768px)')
    const tabletMq = window.matchMedia('(max-width: 1099px)')
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMobile = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    const onTablet = (e: MediaQueryListEvent) => setIsTablet(e.matches)
    const onMotion = (e: MediaQueryListEvent) => setReduced(e.matches)
    mobileMq.addEventListener('change', onMobile)
    tabletMq.addEventListener('change', onTablet)
    motionMq.addEventListener('change', onMotion)
    return () => {
      mobileMq.removeEventListener('change', onMobile)
      tabletMq.removeEventListener('change', onTablet)
      motionMq.removeEventListener('change', onMotion)
    }
  }, [])

  const handleTileClick = useCallback((clickedItem: DriftWallItem, _colIndex: number, _itemIndex: number, event?: React.MouseEvent) => {
    let originRect = null
    if (event?.currentTarget) {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
      originRect = {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      }
    }
    openGallery(slides, tiles.indexOf(clickedItem), originRect)
  }, [openGallery])

  return (
    <main aria-label="Astrophotography gallery">
      <a className="gallery-skip" href="#forum" target="_self">Skip to the astrophotography forum</a>
      <header className="gallery-heading">
        <div>
          <h1>Gallery</h1>
          <p className="gallery-count">A collection of photographs from member clubs and the ISAAC Astrophotography Forum.</p>
        </div>
        <div>
          {!reduced && <button type="button" onClick={() => setPaused(!paused)}>
            {grid ? 'Show moving wall' : 'Pause and show grid'}
          </button>}
          <button type="button" onClick={() => openGallery(slides)}>Open viewer</button>
        </div>
      </header>
      {grid ? (
        <ul className="gallery-grid">
          {photographs.map((photo, index) => (
            <li key={photo.name}>
              <button type="button" onClick={event => handleTileClick(tiles[index], 0, index, event)}>
                <img src={tiles[index].image} alt="" loading="lazy" decoding="async" />
                <span className="gallery-card-title">{photo.title}</span>
                <span className="gallery-card-credit">{photo.credit}</span>
                <span className="gallery-card-desc">{photo.description}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
      <div className="gallery-page-container" aria-hidden="true">
        <DriftWall
          items={tiles}
          paused={isOpen}
          columns={isMobile ? 4 : isTablet ? 3 : 5}
          tileWidth={isMobile ? 136 : 230}
          tileHeight={isMobile ? 92 : 150}
          gap={isMobile ? 10 : 20}
          tilt={isMobile ? 8 : 12}
          turn={0}
          perspective={isMobile ? 900 : 1200}
          depth={isMobile ? 80 : 140}
          speed={isMobile ? 22 : 38}
          direction={isMobile ? 'left' : 'up'}
          variance={0.45}
          parallax={0}
          lift={72}
          fade={0}
          dim={1}
          overlayColor="#02020500"
          radius={4}
          roll={0}
          pauseOnHover={false}
          grayscale={false}
          onTileClick={handleTileClick}
        />
      </div>
      )}
      <section className="gallery-forum" id="forum" tabIndex={-1} aria-labelledby="forum-heading">
        <h2 id="forum-heading">Do you photograph the night sky?</h2>
        <a href={photographyForumUrl} target="_blank" rel="noopener noreferrer">
          Join the ISAAC Astrophotography Forum <span aria-hidden="true">↗</span>
        </a>
      </section>
      <PageQuote id="gallery" band surface="deep" />
    </main>
  )
}
