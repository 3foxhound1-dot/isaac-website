import { useRef, useState, type PointerEvent } from 'react'
import './FocusLens.css'

const shifts: Record<string, [number, number]> = {
  ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6],
}

// Adapted from React Bits' Focus Lens. Use the original image for both layers so
// that poster lettering stays crisp. Percentages keep the lens in place on resize.
export default function FocusLens({ src, alt }: { src: string; alt: string }) {
  const [zoomed, setZoomed] = useState(false)
  const frame = useRef<HTMLSpanElement>(null)
  const point = useRef({ x: 50, y: 50 })
  const drag = useRef({ x: 0, y: 0, moved: false })

  function place(x: number, y: number) {
    point.current = { x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) }
    frame.current?.style.setProperty('--lens-x', point.current.x + '%')
    frame.current?.style.setProperty('--lens-y', point.current.y + '%')
  }

  function follow(e: PointerEvent<HTMLSpanElement>) {
    if (!e.isPrimary) return
    const bounds = e.currentTarget.getBoundingClientRect()
    place((e.clientX - bounds.left) / bounds.width * 100, (e.clientY - bounds.top) / bounds.height * 100)
  }

  return (
    <figure className="focus-lens">
      <button type="button" aria-label="Magnify image" aria-pressed={zoomed}
        aria-description="When magnified, drag or use the arrow keys to inspect the image."
        onKeyDown={e => {
          const delta = shifts[e.key]
          if (!zoomed || !delta) return
          e.preventDefault()
          place(point.current.x + delta[0], point.current.y + delta[1])
        }}
        onClick={e => {
          if (e.detail && drag.current.moved) return
          if (!zoomed && !e.detail) place(50, 50)
          setZoomed(!zoomed)
        }}
        onPointerDown={() => { drag.current.moved = false }}>
        <span className="focus-lens-frame" ref={frame}
          onPointerDown={e => {
            if (!e.isPrimary) return
            drag.current = { x: e.clientX, y: e.clientY, moved: false }
            e.currentTarget.setPointerCapture(e.pointerId)
            follow(e)
          }}
          onPointerMove={e => {
            if (!zoomed || !e.isPrimary) return
            const start = drag.current
            if (e.buttons && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) start.moved = true
            follow(e)
          }}>
          <img src={src} alt={alt} className="minimal-viewer-img" draggable={false} />
          <span className="focus-lens-glass" aria-hidden="true">
            <img src={src} alt="" draggable={false} />
          </span>
        </span>
        <span className="focus-lens-action">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 5 5M7 10.5h7" />
            {!zoomed && <path d="M10.5 7v7" />}
          </svg>
          {zoomed ? 'Reset zoom' : 'Magnify'}
        </span>
      </button>
      <figcaption>{alt}</figcaption>
    </figure>
  )
}
