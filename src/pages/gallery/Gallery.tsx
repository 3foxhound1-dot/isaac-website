import { useState, useEffect } from 'react'
import DriftWall, { type DriftWallItem } from '../../components/drift-wall/DriftWall'
import { useMediaViewer } from '../../components/media-viewer'
import { photographyForumUrl } from '../../forms'
import { photographs } from './photographs'
import './Gallery.css'

const tiles: DriftWallItem[] = photographs.map(({ name, title, credit }) => ({
  image: '/images/gallery/' + name + '-thumb.jpg',
  title: `${title} — ${credit}`,
}))

const slides = photographs.map(({ name, title, credit, description }) => ({
  image: '/images/gallery/' + name + '.jpg',
  caption: `${title}\n${description}\nCredit: ${credit}`,
  alt: `${title} by ${credit}. ${description}`,
}))

export default function Gallery() {
  const [width, setWidth] = useState(() => window.innerWidth)
  const isMobile = width <= 768
  const { openGallery } = useMediaViewer()
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [paused, setPaused] = useState(false)
  const grid = reduced || paused

  useEffect(() => {
    const handleResize = () => {
      setWidth(window.innerWidth)
    }
    window.addEventListener('resize', handleResize)
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onPreference = () => setReduced(preference.matches)
    preference.addEventListener('change', onPreference)
    return () => {
      window.removeEventListener('resize', handleResize)
      preference.removeEventListener('change', onPreference)
    }
  }, [])

  const handleTileClick = (clickedItem: DriftWallItem, _colIndex: number, _itemIndex: number, event?: React.MouseEvent) => {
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
  }

  return (
    <main aria-label="Astrophotography gallery">
      <a className="gallery-skip" href="#forum" target="_self">Skip to the astrophotography forum</a>
      <header className="gallery-heading">
        <div>
          <h1>Gallery</h1>
          <p className="gallery-count">{photographs.length} photographs from member clubs and the ISAAC Astrophotography Forum</p>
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
                <img src={tiles[index].image} alt="" loading="lazy" />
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
          columns={width < 1100 ? 3 : 5}
          tileWidth={isMobile ? 160 : 230}
          tileHeight={isMobile ? 110 : 150}
          gap={isMobile ? 14 : 20}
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
    </main>
  )
}
