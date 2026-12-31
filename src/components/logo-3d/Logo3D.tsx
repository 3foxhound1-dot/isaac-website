import React, { useEffect, useRef, useState } from 'react'
import { useMediaViewer } from '../media-viewer'
import IsaacLogoVector from './IsaacLogoVector'
import {
  getDeviceTier,
  subscribeDeviceTier,
} from './deviceTier'
import './Logo3D.css'

interface Logo3DProps {
  className?: string
  alt?: string
  style?: React.CSSProperties
  disableModalView?: boolean
}

export default function Logo3D({ className = '', alt = 'ISAAC 3D Logo', style, disableModalView = false }: Logo3DProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isLowPerformance, setIsLowPerformance] = useState(() => getDeviceTier() === 'low')
  const [is3DReady, setIs3DReady] = useState(false)
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      setReduced(preference.matches)
      setIs3DReady(false)
    }
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])
  const { openLogo3D } = useMediaViewer()

  const isNavbar = disableModalView || className.includes('navbar')

  // Automatically sync with device tier demotions (if another component detected lag)
  useEffect(() => {
    return subscribeDeviceTier((tier) => {
      if (tier === 'low') {
        setIsLowPerformance(true)
      }
    })
  }, [])

  const handleClick = (e: React.MouseEvent) => {
    if (isNavbar) return
    e.stopPropagation()
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    openLogo3D({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    })
  }

  useEffect(() => {
    if (isLowPerformance || reduced) return

    const container = containerRef.current
    if (!container) return

    let disposed = false
    let cleanup: (() => void) | undefined
    void import('./logoScene').then(({ mountLogo }) => {
      if (disposed) return
      cleanup = mountLogo(container, () => setIs3DReady(true), () => setIsLowPerformance(true))
    }).catch(() => {
      if (!disposed) setIsLowPerformance(true)
    })
    return () => {
      disposed = true
      cleanup?.()
    }
  }, [isLowPerformance, reduced])

  return (
    <div
      ref={containerRef}
      className={`logo-3d-container ${className} ${!isNavbar ? 'is-clickable' : ''}`}
      style={style}
      role={!isNavbar ? 'button' : 'img'}
      aria-label={alt}
      tabIndex={isNavbar ? undefined : 0}
      onKeyDown={isNavbar ? undefined : e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          e.currentTarget.click()
        }
      }}
      onClick={!isNavbar ? handleClick : undefined}
      title={!isNavbar ? 'Click to inspect 3D model' : undefined}
    >
      {/* 
        Zero-network vector fallback:
        - Rendered immediately so user never sees a blank gap while 3D initializes.
        - Permanently active on low-end devices, when lag occurs, or if WebGL crashes.
        - Impossible to render browser broken-image placeholder boxes.
      */}
      {(isLowPerformance || reduced || !is3DReady) && (
        <IsaacLogoVector className="logo-3d-fallback" alt={alt} />
      )}
    </div>
  )
}

