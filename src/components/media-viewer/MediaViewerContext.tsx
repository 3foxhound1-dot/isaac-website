import React, { useState, useCallback } from 'react'
import type { MorphItem } from '../morph-slider/MorphSlider'
import { MediaViewerContext, type MediaItem, type OriginRect } from './useMediaViewer'

export const MediaViewerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentMedia, setCurrentMedia] = useState<MediaItem | null>(null)

  const openImage = useCallback((src: string, alt?: string, originRect?: OriginRect | null) => {
    setCurrentMedia({
      type: 'image',
      src,
      alt: alt || 'Enlarged image view',
      originRect: originRect || null,
    })
  }, [])

  const openLogo3D = useCallback((originRect?: OriginRect | null) => {
    setCurrentMedia({
      type: 'logo3d',
      originRect: originRect || null,
    })
  }, [])

  const openGallery = useCallback(
    (items: MorphItem[], startIndex: number = 0, originRect?: OriginRect | null) => {
      setCurrentMedia({
        type: 'gallery',
        items,
        startIndex,
        originRect: originRect || null,
      })
    },
    []
  )

  const closeMedia = useCallback(() => {
    setCurrentMedia(null)
  }, [])

  return (
    <MediaViewerContext.Provider
      value={{
        isOpen: Boolean(currentMedia),
        currentMedia,
        openImage,
        openLogo3D,
        openGallery,
        openMorphSlider: openGallery,
        closeMedia,
      }}
    >
      {children}
    </MediaViewerContext.Provider>
  )
}
