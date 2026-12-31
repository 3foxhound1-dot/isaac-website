import { useEffect, useState, type RefObject } from 'react'

// Mount expensive content once, then retain its state when it scrolls away.
export function useNearViewport(ref: RefObject<Element | null>, margin: number) {
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    if (near || !ref.current) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setNear(true)
    }, { rootMargin: `${margin}px 0px` })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref, margin, near])
  return near
}
