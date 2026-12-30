import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { hasLocation, type Club } from './directory'
import { drawGlobe, india, project, readTexture, releaseTextures, type Camera } from './globe'

const StreetMap = lazy(() => import('./StreetMap'))
type MapProps = { clubs: Club[]; active?: Club; filtered: boolean; onSelect: (id: string | null) => void; onGroup: (ids: string[]) => void }
type Layer = 'night' | 'day' | 'streets' | 'satellite'
type Point = { x: number; y: number; clubs: Club[] }

function pointsFor(clubs: Club[], camera: Camera, size: number) {
  const points: Point[] = []
  for (const club of clubs) {
    const location = project(camera, club.latitude, club.longitude)
    if (!location) continue
    const near = points.find(p => Math.hypot(p.x - location.x, p.y - location.y) * size < (size < 420 ? 28 : 32))
    if (near) near.clubs.push(club)
    else points.push({ ...location, clubs: [club] })
  }
  return points
}

function cameraFor(clubs: Club[], filtered: boolean, active?: Club): Camera {
  if (active && hasLocation(active)) return { lat: active.latitude, lon: active.longitude, zoom: 1 }
  if (!filtered || !clubs.length) return india
  const middle = (values: number[]) => (Math.max(...values) + Math.min(...values)) / 2
  const lat = middle(clubs.map(club => club.latitude))
  const lon = middle(clubs.map(club => club.longitude))
  if (clubs.every(c => c.latitude === lat && c.longitude === lon)) return { lat, lon, zoom: 1 }

  // Fit every matching city inside the globe, with space around the outer pins.
  for (let zoom = 4; zoom >= 0; zoom--) {
    const view = { lat, lon, zoom }
    if (clubs.every(club => {
      const point = project(view, club.latitude, club.longitude)
      return point && Math.hypot(point.x - .5, point.y - .5) < .42
    })) return view
  }
  return india
}

function Globe({ clubs, filtered, active, onSelect, onGroup, day }: MapProps & { day: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ x: number; y: number; camera: Camera } | null>(null)
  const [size, setSize] = useState(0)
  const [texture, setTexture] = useState<ImageData>()
  const [lights, setLights] = useState<ImageData>()
  const [failed, setFailed] = useState(false)
  const [moving, setMoving] = useState(false)
  const [camera, setCamera] = useState(() => cameraFor(clubs, filtered, active))

  useEffect(() => {
    let disposed = false
    readTexture(true).then(image => {
      if (!disposed) setTexture(image)
    }).catch(() => {
      if (!disposed) setFailed(true)
    })
    if (!day) readTexture(false).then(image => {
      if (!disposed) setLights(image)
    }).catch(() => { if (!disposed) setFailed(true) })
    return () => { disposed = true }
  }, [day])

  useEffect(() => {
    if (!canvas.current) return
    const observer = new ResizeObserver(entries => setSize(entries[0].contentRect.width))
    observer.observe(canvas.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!texture || (!day && !lights) || !size || !canvas.current) return
    const target = canvas.current
    const frame = requestAnimationFrame(() =>
      drawGlobe(target, texture, camera, Math.min(moving ? 340 : 1120, Math.round(size * window.devicePixelRatio)), day ? undefined : lights))
    return () => cancelAnimationFrame(frame)
  }, [camera, texture, size, moving, day, lights])

  function move(origin: Camera, x: number, y: number) {
    const sensitivity = 32 * 2 ** (-origin.zoom / 2)
    setCamera({
      ...origin, lat: Math.max(-89, Math.min(89, origin.lat + sensitivity * y)),
      lon: ((origin.lon - sensitivity * x + 540) % 360 + 360) % 360 - 180,
    })
  }

  function zoom(delta: number) {
    setCamera({ ...camera, zoom: Math.max(-3, Math.min(4, camera.zoom + delta)) })
  }

  const ready = texture && (day || lights)
  const pins = pointsFor(active && hasLocation(active) ? [active] : clubs, camera, size)
  if (failed) return <p role="status">The globe couldn’t load. You can still browse the club list.</p>
  return (
    <>
      <div className="club-planet">
        {!ready && <p role="status">Loading globe…</p>}
        <canvas ref={canvas} tabIndex={0} aria-label="Earth. Use the arrow keys to rotate, plus and minus to zoom, and Home to reset."
          onKeyDown={event => {
            switch (event.key) {
              case 'ArrowUp': move(camera, 0, .15); break
              case 'ArrowDown': move(camera, 0, -.15); break
              case 'ArrowRight': move(camera, -.15, 0); break
              case 'ArrowLeft': move(camera, .15, 0); break
              case 'Home': setCamera(india); onSelect(null); break
              case '+': case '=': zoom(1); break
              case '-': zoom(-1); break
              default: return
            }
            event.preventDefault()
          }}
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current = { x: event.clientX, y: event.clientY, camera }
          }}
          onPointerMove={event => {
            if (!drag.current || !event.isPrimary || !size) return
            const start = drag.current
            setMoving(true)
            move(start.camera, (event.clientX - start.x) / size, (event.clientY - start.y) / size)
          }}
          onLostPointerCapture={() => { drag.current = null; setMoving(false) }}
        />
        {ready && pins.map(({ clubs: members, x, y }) => {
          const first = members[0]
          const selected = active && members.includes(active)
          const multiple = members.length > 1
          const cities = [...new Set(members.map(club => club.city))]
          const caption = cities.length === 1 ? first.city : cities.length + ' cities'
          const label = multiple ? members.length + ' clubs in ' + cities.join(', ') : first.club_name + ', ' + first.city
          return (
            <button type="button" key={first.id} className="club-pin" title={label} aria-label={label}
              aria-pressed={!!selected} style={{ left: x * 100 + '%', top: y * 100 + '%' }}
              onClick={() => multiple ? onGroup(members.map(c => c.id)) : onSelect(first.id)}>
              <span>{multiple && members.length}</span>
              {!moving && <small className={x > .5 ? 'pin-left' : ''}>{caption}</small>}
            </button>
          )
        })}

      </div>
      <div className="club-map-controls" role="group" aria-label="Map controls">
        <button type="button" aria-label="Zoom in" title="Zoom in" disabled={camera.zoom >= 4} onClick={() => zoom(1)}>+</button>
        <button type="button" aria-label="Zoom out" title="Zoom out" disabled={camera.zoom <= -3} onClick={() => zoom(-1)}>−</button>
        <button type="button" aria-label="Reset to India" title="Reset to India" onClick={() => {
          setCamera(india)
          onSelect(null)
        }}>
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <circle cx="12" cy="12" r="7.5" /><circle cx="12" cy="12" r="2.4" />
            <path d="M12 1v4m0 14v4M1 12h4m14 0h4" />
          </svg>
        </button>
      </div>
    </>
  )
}

export default function ClubMap(props: MapProps) {
  useEffect(() => releaseTextures, [])
  const [layer, setLayer] = useState<Layer>('night')
  const local = layer === 'day' || layer === 'night'
  return (
    <div className="club-atlas">
      {local ? (
        <Globe {...props} key={(props.filtered ? 'subset:' : 'all:') + (props.active?.id ?? props.clubs.map(club => club.id).join('|'))} day={layer === 'day'} />
      ) : (
        <Suspense fallback={<p>Loading map…</p>}>
          <StreetMap {...props} satellite={layer === 'satellite'} />
        </Suspense>
      )}
      <div className="club-layers" role="group" aria-label="Map style">
        <button type="button" aria-pressed={layer === 'night'} onClick={() => setLayer('night')}>Night</button>
        <button type="button" aria-pressed={layer === 'day'} onClick={() => setLayer('day')}>Day</button>
        {import.meta.env.VITE_MAPTILER_API_KEY && <>
          <button type="button" aria-pressed={layer === 'satellite'} onClick={() => setLayer('satellite')}>Satellite</button>
          <button type="button" aria-pressed={layer === 'streets'} onClick={() => setLayer('streets')}>Streets</button>
        </>}
      </div>
    </div>
  )
}
