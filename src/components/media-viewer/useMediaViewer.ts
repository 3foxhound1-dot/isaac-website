import { createContext, useContext } from 'react'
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

export const MediaViewerContext = createContext<MediaViewerContextType | null>(null)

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
