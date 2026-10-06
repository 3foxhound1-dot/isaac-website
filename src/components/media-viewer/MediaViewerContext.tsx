import React, { createContext, useContext, useState, useCallback } from 'react'
import type { MorphItem } from '../morph-slider/MorphSlider'

export interface OriginRect {
  top: number
  left: number
  width: number
  height: number
}

export type MediaItem =
  | {
      type: 'image'
      src: string
      alt?: string
      originRect?: OriginRect | null
    }
  | {
      type: 'logo3d'
      originRect?: OriginRect | null
    }
  | {
      type: 'gallery'
      items: MorphItem[]
      startIndex: number
      originRect?: OriginRect | null
    }

interface MediaViewerContextType {
  isOpen: boolean
  currentMedia: MediaItem | null
  openImage: (src: string, alt?: string, originRect?: OriginRect | null) => void
  openLogo3D: (originRect?: OriginRect | null) => void
  openGallery: (items: MorphItem[], startIndex?: number, originRect?: OriginRect | null) => void
  openMorphSlider: (items: MorphItem[], startIndex?: number, originRect?: OriginRect | null) => void
  closeMedia: () => void
}

const MediaViewerContext = createContext<MediaViewerContextType | null>(null)

const defaultContextValue: MediaViewerContextType = {
  isOpen: false,
  currentMedia: null,
  openImage: () => {},
  openLogo3D: () => {},
  openGallery: () => {},
  openMorphSlider: () => {},
  closeMedia: () => {},
}

export function useMediaViewer() {
  const context = useContext(MediaViewerContext)
  return context || defaultContextValue
}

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
