import { useEffect, useRef, type RefObject } from 'react'

/**
 * Observes all `.reveal` elements inside the given container ref
 * and adds `.revealed` when they enter the viewport.
 * Fire-and-forget — each element reveals once, then gets unobserved.
 */
export function useScrollReveal<T extends HTMLElement>(
  containerRef?: RefObject<T | null>
) {
  const fallbackRef = useRef<HTMLElement>(null)
  const ref = containerRef ?? (fallbackRef as RefObject<T | null>)

  useEffect(() => {
    const root = ref.current ?? document.body
    const els = root.querySelectorAll('.reveal')
    if (els.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    )

    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [ref])

  return ref
}
