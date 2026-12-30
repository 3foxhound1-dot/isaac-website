import { useEffect, useRef, useState } from 'react'
import './AuroraLoader.css'

export interface AuroraLoaderProps {
  visible: boolean
  label?: string
  onExited?: () => void
  immediate?: boolean
  headingAs?: 'h1' | 'p'
  className?: string
}

const EXIT_FALLBACK_MS = 500
const EXIT_FALLBACK_REDUCED_MS = 200

export function AuroraLoader({
  visible,
  label = 'Loading',
  onExited,
  immediate = false,
  headingAs = 'p',
  className,
}: AuroraLoaderProps) {
  const [retained, setRetained] = useState(visible)
  const overlayRef = useRef<HTMLDivElement | null>(null)
  const onExitedRef = useRef(onExited)

  if (visible && !retained) {
    setRetained(true)
  }

  const exiting = !visible && retained

  useEffect(() => {
    onExitedRef.current = onExited
  }, [onExited])

  useEffect(() => {
    if (!exiting) return

    const node = overlayRef.current
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let finished = false
    let timerId: number | null = null

    const finishExit = () => {
      if (finished) return
      finished = true
      if (timerId !== null) {
        window.clearTimeout(timerId)
        timerId = null
      }
      if (node) {
        node.removeEventListener('transitionend', handleTransitionEnd)
      }
      setRetained(false)
      onExitedRef.current?.()
    }

    const handleTransitionEnd = (event: TransitionEvent) => {
      if (event.target === node && event.propertyName === 'opacity') {
        finishExit()
      }
    }

    if (node) {
      node.addEventListener('transitionend', handleTransitionEnd)
    }

    timerId = window.setTimeout(
      finishExit,
      prefersReduced ? EXIT_FALLBACK_REDUCED_MS : EXIT_FALLBACK_MS,
    )

    return () => {
      finished = true
      if (timerId !== null) {
        window.clearTimeout(timerId)
      }
      if (node) {
        node.removeEventListener('transitionend', handleTransitionEnd)
      }
    }
  }, [exiting])

  if (!visible && !retained) {
    return null
  }

  const HeadingTag = headingAs === 'h1' ? 'h1' : 'p'
  const resolvedLabel = label.trim().length > 0 ? label : 'Loading'
  const classes = [
    'aurora-loader',
    exiting ? 'aurora-loader--exiting' : '',
    immediate ? 'aurora-loader--immediate' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      ref={overlayRef}
      className={classes}
      inert={exiting || undefined}
      aria-hidden={exiting || undefined}
      data-immediate={immediate ? 'true' : undefined}
    >
      <picture className="aurora-loader-picture">
        <img
          className="aurora-loader-sky"
          src="/landing/aurora.webp"
          srcSet="/landing/aurora-small.webp 1050w, /landing/aurora.webp 2160w"
          sizes="(orientation: portrait) 150svh, 100vw"
          alt=""
          fetchPriority="high"
          decoding="async"
        />
      </picture>

      <div className="aurora-loader-lockup">
        <img
          className="aurora-loader-logo"
          src="/landing/isaac.webp"
          alt="ISAAC"
          width={445}
          height={313}
          decoding="async"
        />
        <HeadingTag className="aurora-loader-heading">
          Indian Synergy of Astronomy
          <br />
          and Astrophysics Clubs
        </HeadingTag>

        <div
          className="aurora-loader-status"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          <span className="aurora-loader-track" aria-hidden="true">
            <span className="aurora-loader-sweep" />
          </span>
          <span className="aurora-loader-label">{resolvedLabel}</span>
        </div>
      </div>

      <p className="aurora-loader-credit">
        <cite>Aurora Borealis</cite> by Frederic Edwin Church
      </p>
    </div>
  )
}
