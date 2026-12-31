import { lazy, Suspense, useLayoutEffect, useEffect, useRef, useState, useCallback } from 'react'
import gsap from 'gsap'
import { useMediaViewer } from './useMediaViewer'
import MorphSlider, { type MorphSliderHandle } from '../morph-slider/MorphSlider'
import './MediaViewerModal.css'
import FocusLens from './FocusLens'

const LogoViewer = lazy(() => import('./LogoViewer'))

export default function MediaViewerModal() {
  const { isOpen, currentMedia, closeMedia } = useMediaViewer()
  const overlayRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const sliderRef = useRef<MorphSliderHandle>(null)
  const [isClosing, setIsClosing] = useState(false)

  useLayoutEffect(() => {
    const overlay = overlayRef.current
    if (!isOpen || !overlay?.parentElement) return
    const trigger = document.activeElement
    const behind = Array.from(overlay.parentElement.children)
      .filter((el): el is HTMLElement => el instanceof HTMLElement && el !== overlay && !el.inert)
    closeRef.current?.focus({ preventScroll: true })
    behind.forEach(el => { el.inert = true })
    return () => {
      behind.forEach(el => { el.inert = false })
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [isOpen])

  // Smooth exit animation before unmounting
  const handleClose = useCallback(() => {
    if (isClosing || !isOpen) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return closeMedia()
    setIsClosing(true)

    const overlay = overlayRef.current
    const content = contentRef.current
    const originRect = currentMedia?.originRect

    const tl = gsap.timeline({
      onComplete: () => {
        setIsClosing(false)
        closeMedia()
      },
    })

    tl.to(overlay, {
      opacity: 0,
      duration: 0.25,
      ease: 'power2.inOut',
    }, 0)

    if (content && originRect) {
      const targetRect = content.getBoundingClientRect()
      const deltaX = originRect.left + originRect.width / 2 - (targetRect.left + targetRect.width / 2)
      const deltaY = originRect.top + originRect.height / 2 - (targetRect.top + targetRect.height / 2)
      const scaleX = originRect.width / Math.max(targetRect.width, 1)
      const scaleY = originRect.height / Math.max(targetRect.height, 1)

      tl.to(content, {
        x: deltaX,
        y: deltaY,
        scaleX,
        scaleY,
        opacity: 0,
        duration: 0.28,
        ease: 'power2.in',
      }, 0)
    } else if (content) {
      tl.to(content, {
        opacity: 0,
        duration: 0.2,
        ease: 'power2.in',
      }, 0)
    }
  }, [isClosing, isOpen, currentMedia, closeMedia])

  // ESC key listener & body scroll lock
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      // The slider handles arrows itself when its stage has focus.
      if (sliderRef.current && !e.defaultPrevented && !e.altKey && !e.ctrlKey && !e.metaKey &&
          (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault()
        if (e.key === 'ArrowRight') sliderRef.current.next()
        else sliderRef.current.prev()
      }
      if (e.key === 'Tab' && overlayRef.current) {
        const items = Array.from(overlayRef.current.querySelectorAll<HTMLElement>(
          'button:enabled, a[href], [tabindex="0"]'
        )).filter(el => el.tabIndex >= 0 && el.getClientRects().length)
        const first = items[0], last = items[items.length - 1]
        if (document.activeElement === (e.shiftKey ? first : last)) {
          e.preventDefault()
          const target = e.shiftKey ? last : first
          target?.focus()
        }
      }
      if (e.key === 'Escape') {
        handleClose()
      }
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [isOpen, handleClose])

  // Entry animation: smooth expand from clicked location
  useEffect(() => {
    if (!isOpen || isClosing || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const overlay = overlayRef.current
    const content = contentRef.current
    const originRect = currentMedia?.originRect

    // Fade in glass displacement overlay
    gsap.fromTo(
      overlay,
      { opacity: 0 },
      { opacity: 1, duration: 0.3, ease: 'power2.out' }
    )

    if (content && originRect) {
      // Measure target size
      const targetRect = content.getBoundingClientRect()
      const deltaX = originRect.left + originRect.width / 2 - (targetRect.left + targetRect.width / 2)
      const deltaY = originRect.top + originRect.height / 2 - (targetRect.top + targetRect.height / 2)
      const scaleX = originRect.width / Math.max(targetRect.width, 1)
      const scaleY = originRect.height / Math.max(targetRect.height, 1)

      gsap.fromTo(
        content,
        {
          x: deltaX,
          y: deltaY,
          scaleX,
          scaleY,
          opacity: 0.5,
        },
        {
          x: 0,
          y: 0,
          scaleX: 1,
          scaleY: 1,
          opacity: 1,
          duration: 0.38,
          ease: 'power3.out',
          onComplete: () => {
            window.dispatchEvent(new Event('resize'))
          },
        }
      )
    } else if (content) {
      gsap.fromTo(
        content,
        { opacity: 0 },
        { opacity: 1, duration: 0.25, ease: 'power2.out' }
      )
    }
  }, [isOpen, currentMedia, isClosing])

  if (!isOpen || !currentMedia) return null

  return (
    <div
      ref={overlayRef}
      className="minimal-viewer-overlay"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label={currentMedia.type === 'gallery' ? 'Photograph viewer' : currentMedia.type === 'logo3d' ? 'ISAAC logo' : currentMedia.alt || 'Image viewer'}
    >
      {/* Minimal "X" Close Button */}
      <button
        type="button"
        ref={closeRef}
        className="minimal-viewer-close-btn"
        onClick={(e) => {
          e.stopPropagation()
          handleClose()
        }}
        aria-label="Close"
        title="Close (Esc)"
      >
        ✕
      </button>

      {/* Pure Media Presentation */}
      <div
        ref={contentRef}
        className="minimal-viewer-content"
        onClick={(e) => e.stopPropagation()}
      >
        {currentMedia.type === 'image' ? (
          <FocusLens src={currentMedia.src} alt={currentMedia.alt || 'Full screen preview'} />
        ) : currentMedia.type === 'logo3d' ? (
          <div className="minimal-viewer-3d-stage">
            <Suspense fallback={<p role="status">Loading logo…</p>}><LogoViewer /></Suspense>
          </div>
        ) : (
          <div className="minimal-viewer-gallery-stage">
            <MorphSlider
              ref={sliderRef}
              key={`morph-${currentMedia.startIndex}`}
              items={currentMedia.items}
              startIndex={currentMedia.startIndex}
              fit="contain"
              showFallback={true}
              showControls={true}
              showIndicators={currentMedia.items.length <= 20}
              showCaptions={true}
              transition="melt"
              loop={true}
            />
          </div>
        )}
      </div>
    </div>
  )
}
