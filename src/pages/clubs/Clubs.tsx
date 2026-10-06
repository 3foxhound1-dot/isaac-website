import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import * as maptilersdk from '@maptiler/sdk'
import '@maptiler/sdk/dist/maptiler-sdk.css'
import Toast, { type ToastType } from '../../components/toast/Toast'
import { useMediaViewer } from '../../components/media-viewer'
import { useScrollReveal } from '../../hooks/useScrollReveal'
import './Clubs.css'
import { type ClubData } from '../../dataset/clubsData'
import { supabase } from '../../supabase'

const STOCK_IMAGES = [
  '/images/astrophotography.webp',
  '/images/star-party.webp',
  '/images/Our-Mission-bg.webp',
  '/images/Moon-Hero.webp'
]

export const getStateColor = (state: string): string => {
  const s = state.toLowerCase()
  if (s.includes('maharashtra')) return '#a855f7'
  if (s.includes('karnataka')) return '#22c55e'
  if (s.includes('tamil nadu')) return '#ea580c'
  if (s.includes('west bengal')) return '#3b82f6'
  if (s.includes('delhi')) return '#ec4899'
  if (s.includes('odisha')) return '#06b6d4'
  if (s.includes('uttarakhand')) return '#eab308'
  return '#9ca3af'
}

export default function Clubs() {
  const pageRef = useRef<HTMLDivElement>(null)
  useScrollReveal(pageRef)
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maptilersdk.Map | null>(null)
  const interactionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const activePopupRef = useRef<maptilersdk.Popup | null>(null)
  const isSpinningRef = useRef(false)
  const markersRef = useRef<maptilersdk.Marker[]>([])

  const [activeStyle, setActiveStyle] = useState<'cosmos' | 'satellite' | 'streets'>(() => {
    const saved = localStorage.getItem('isaac_map_style')
    if (saved === 'cosmos' || saved === 'satellite' || saved === 'streets') {
      return saved
    }
    return 'cosmos'
  })
  const [mapError, setMapError] = useState<string | null>(null)
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null)
  const [resetKey, setResetKey] = useState<number>(0)

  // Filtering & Modal states
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { openImage } = useMediaViewer()

  const handleImageClick = (e: React.MouseEvent, src: string, alt?: string) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    openImage(src, alt, {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    })
  }

  // Dynamic clubs state
  const [clubsList, setClubsList] = useState<ClubData[]>([])
  const [isFetching, setIsFetching] = useState(true)

  // Helper for resolving social handles or full links safely
  const getSocialUrl = (val: string, platform: 'website' | 'instagram' | 'linkedin' | 'youtube' | 'facebook' | 'discord' | 'github') => {
    if (!val) return ''
    const trimmed = val.trim()
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('mailto:')) {
      return trimmed
    }
    if (platform === 'website') {
      if (trimmed.includes('@') && !trimmed.includes('/')) {
        return `mailto:${trimmed}`
      }
      return `https://${trimmed}`
    }
    if (platform === 'instagram') return `https://instagram.com/${trimmed}`
    if (platform === 'linkedin') {
      if (trimmed.startsWith('in/') || trimmed.startsWith('company/') || trimmed.startsWith('school/')) {
        return `https://linkedin.com/${trimmed}`
      }
      return `https://linkedin.com/company/${trimmed}`
    }
    if (platform === 'youtube') {
      if (trimmed.startsWith('@') || trimmed.startsWith('c/') || trimmed.startsWith('channel/') || trimmed.startsWith('user/')) {
        return `https://youtube.com/${trimmed}`
      }
      return `https://youtube.com/@${trimmed}`
    }
    if (platform === 'facebook') return `https://facebook.com/${trimmed}`
    if (platform === 'discord') return `https://discord.gg/${trimmed}`
    if (platform === 'github') return `https://github.com/${trimmed}`
    return trimmed
  }

  const mapRowToClubData = (row: any): ClubData => ({
    id: row.id,
    username: row.username,
    clubName: row.club_name,
    institution: row.institution,
    shortName: row.short_name || row.institution,
    city: row.city,
    state: row.state,
    country: row.country || 'India',
    latitude: Number(row.latitude) || 0,
    longitude: Number(row.longitude) || 0,
    verified: row.verified ?? false,
    estYear: row.est_year || '',
    logo: row.logo || '',
    banner: row.banner || '',
    description: row.description || '',
    activities: row.activities || [],
    customActivity: row.custom_activity || '',
    clubEmail: row.club_email,
    address: row.address || '',
    zipCode: row.zip_code || '',
    website: row.website || '',
    instagram: row.instagram || '',
    linkedin: row.linkedin || '',
    youtube: row.youtube || '',
    facebook: row.facebook || '',
    discord: row.discord || '',
    github: row.github || '',
    repFirstName: row.rep_first_name,
    repMiddleName: row.rep_middle_name || '',
    repLastName: row.rep_last_name,
    repDesignation: row.rep_designation,
    repCustomDesignation: row.rep_custom_designation || '',
    repEmail: row.rep_email,
    repPhone: row.rep_phone,
  })

  // Fetch real clubs on mount & subscribe to realtime updates
  useEffect(() => {
    const fetchClubs = async () => {
      try {
        const { data, error } = await supabase
          .from('clubs')
          .select('*')
          .neq('status', 'rejected')

        if (error) throw error

        const loadedClubs: ClubData[] = (data || []).map(mapRowToClubData)
        setClubsList(loadedClubs)
      } catch (err) {
        console.error("Error fetching clubs from Supabase:", err)
      } finally {
        setIsFetching(false)
      }
    }
    fetchClubs()

    // Realtime Postgres Changes Subscription
    const channel = supabase
      .channel('clubs_live_globe_sync')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'clubs',
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new as any
            if (row && row.status !== 'rejected') {
              const newClub = mapRowToClubData(row)
              setClubsList((prev) => {
                if (prev.some((c) => c.id === newClub.id)) return prev
                return [newClub, ...prev]
              })
              setToast({
                message: `New chapter registered: ${row.club_name || 'Astronomy Club'}!`,
                type: 'info'
              })
            }
          } else if (payload.eventType === 'UPDATE') {
            const row = payload.new as any
            if (row) {
              const updatedClub = mapRowToClubData(row)
              if (row.status === 'rejected') {
                setClubsList((prev) => prev.filter((c) => c.id !== updatedClub.id))
              } else {
                setClubsList((prev) => {
                  const exists = prev.some((c) => c.id === updatedClub.id)
                  if (exists) {
                    return prev.map((c) => (c.id === updatedClub.id ? updatedClub : c))
                  }
                  return [updatedClub, ...prev]
                })
              }
            }
          } else if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as any)?.id
            if (oldId) {
              setClubsList((prev) => prev.filter((c) => c.id !== oldId))
            }
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const changeMapStyle = (styleKey: 'cosmos' | 'satellite' | 'streets') => {
    try {
      if (!mapRef.current) return
      setActiveStyle(styleKey)
      localStorage.setItem('isaac_map_style', styleKey)

      let styleUri: any = maptilersdk.MapStyle.DATAVIZ.DARK
      if (styleKey === 'satellite') {
        styleUri = maptilersdk.MapStyle.SATELLITE
      } else if (styleKey === 'streets') {
        styleUri = maptilersdk.MapStyle.STREETS.DARK
      }

      mapRef.current.setStyle(styleUri)
      setToast({ message: `Map projection updated to ${styleKey.toUpperCase()}`, type: 'success' })
    } catch (err: any) {
      console.error("Failed to swap style:", err)
      setToast({ message: `Failed to load map style: ${err.message || 'Style download error'}`, type: 'error' })
    }
  }

  const handleResetMap = () => {
    if (activePopupRef.current) {
      activePopupRef.current.remove()
      activePopupRef.current = null
    }
    setMapError(null)
    setActiveStyle('cosmos')
    localStorage.setItem('isaac_map_style', 'cosmos')
    setResetKey(prev => prev + 1)
  }

  // Clear search query and zoom back out
  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedClubId(null)

    if (activePopupRef.current) {
      activePopupRef.current.remove()
      activePopupRef.current = null
    }

    if (mapRef.current) {
      mapRef.current.flyTo({
        center: [78.9629, 20.5937],
        zoom: 2.3,
        essential: true,
        duration: 1500
      })
    }
  }

  const handleSelectClub = (club: ClubData) => {
    if (!mapRef.current) return
    const { longitude, latitude } = club

    setSelectedClubId(club.id)

    // Close any existing popup
    if (activePopupRef.current) {
      activePopupRef.current.remove()
      activePopupRef.current = null
    }

    const stateColor = getStateColor(club.state)
    const websiteUrl = getSocialUrl(club.website, 'website')
    const instagramUrl = getSocialUrl(club.instagram, 'instagram')

    // Create custom space-themed map popup (acting as location-pointing toast)
    const popup = new maptilersdk.Popup({
      offset: 15,
      closeButton: false,
      closeOnClick: false,
      className: 'club-map-popup'
    }).setHTML(`
      <div class="popup-card">
        <div class="popup-header" style="border-bottom-color: ${stateColor}33">
          ${club.verified ? `<span class="popup-verified-badge" style="color: ${stateColor}">✓ Verified Chapter</span>` : ''}
          <h3 class="popup-club-name">${club.clubName}</h3>
          <p class="popup-institution">${club.institution}</p>
        </div>
        <div class="popup-body">
          <p class="popup-location">📍 ${club.city}, ${club.state}</p>
          ${club.description ? `<p class="popup-desc">${club.description}</p>` : ''}
        </div>
        <div class="popup-footer">
          <a href="/club/${club.username || club.id}" class="popup-action-btn" style="--btn-color: ${stateColor}">Profile</a>
          ${websiteUrl ? `<a href="${websiteUrl}" target="_blank" rel="noopener noreferrer" class="popup-action-btn" style="--btn-color: ${stateColor}">Contact</a>` : ''}
          ${instagramUrl ? `<a href="${instagramUrl}" target="_blank" rel="noopener noreferrer" class="popup-action-btn" style="--btn-color: ${stateColor}">Instagram</a>` : ''}
        </div>
      </div>
    `)
    .setLngLat([longitude, latitude])
    .addTo(mapRef.current)

    activePopupRef.current = popup

    // Smoothly fly camera to lock onto coordinates at MAX zoom (level 12.5)
    mapRef.current.flyTo({
      center: [longitude, latitude],
      zoom: 12.5,
      essential: true,
      duration: 2000
    })
  }

  // Filter clubs list based on Search
  const filteredClubs = clubsList.filter((club) => {
    return (
      (club.clubName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (club.institution || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (club.city || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (club.state || '').toLowerCase().includes(searchQuery.toLowerCase())
    )
  })

  // Render interactive markers on the 3D Globe
  const renderMarkers = (map: maptilersdk.Map, clubs: ClubData[]) => {
    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []

    clubs.forEach((club) => {
      if (typeof club.longitude !== 'number' || typeof club.latitude !== 'number') return
      if (isNaN(club.longitude) || isNaN(club.latitude)) return

      const markerEl = document.createElement('div')
      markerEl.className = 'isaac-globe-marker'
      markerEl.setAttribute('data-club-id', club.id)
      markerEl.title = `${club.clubName} (${club.city}, ${club.state})`

      const stateColor = getStateColor(club.state)
      markerEl.style.setProperty('--marker-color', stateColor)

      markerEl.innerHTML = `
        <div class="marker-pulse"></div>
        <div class="marker-core"></div>
      `

      markerEl.addEventListener('click', (e) => {
        e.stopPropagation()
        handleSelectClub(club)
      })

      const marker = new maptilersdk.Marker({
        element: markerEl,
        anchor: 'center',
      })
        .setLngLat([club.longitude, club.latitude])
        .addTo(map)

      markersRef.current.push(marker)
    })
  }

  // Update markers on globe whenever clubs list updates
  useEffect(() => {
    if (mapRef.current && clubsList.length > 0) {
      renderMarkers(mapRef.current, clubsList)
    }
  }, [clubsList])

  useEffect(() => {
    if (!mapContainerRef.current) return

    let map: maptilersdk.Map | null = null
    let animationFrameId: number
    let resizeInterval: ReturnType<typeof setInterval>

    try {
      const apiKey = import.meta.env.VITE_MAPTILER_API_KEY || 'YOUR_MAPTILER_API_KEY'
      maptilersdk.config.apiKey = apiKey

      const indiaCenter: [number, number] = [78.9629, 20.5937]

      let initialStyleUri: any = maptilersdk.MapStyle.DATAVIZ.DARK
      if (activeStyle === 'satellite') {
        initialStyleUri = maptilersdk.MapStyle.SATELLITE
      } else if (activeStyle === 'streets') {
        initialStyleUri = maptilersdk.MapStyle.STREETS.DARK
      }

      map = new maptilersdk.Map({
        container: mapContainerRef.current,
        style: initialStyleUri,
        center: indiaCenter,
        zoom: 2.3,
        minZoom: 1.5,
        maxZoom: 18,
        projection: 'globe',
        navigationControl: false,
        geolocateControl: false,
      })

      mapRef.current = map

      class CalibrateControl implements maptilersdk.IControl {
        private _container: HTMLDivElement | undefined

        onAdd(map: maptilersdk.Map) {
          this._container = document.createElement('div')
          this._container.className = 'maplibregl-ctrl maplibregl-ctrl-group'
          
          const button = document.createElement('button')
          button.type = 'button'
          button.className = 'map-calibrate-ctrl-btn'
          button.title = 'Calibrate Map View'
          button.style.width = '40px'
          button.style.height = '40px'
          button.style.background = 'transparent'
          button.style.border = 'none'
          button.style.display = 'flex'
          button.style.alignItems = 'center'
          button.style.justifyContent = 'center'
          button.style.cursor = 'pointer'
          button.style.color = '#ffffff'
          button.style.padding = '0'

          button.innerHTML = `
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="display: block; margin: auto;">
              <circle cx="12" cy="12" r="10"></circle>
              <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 8.88 9.88 16.24 7.76"></polygon>
            </svg>
          `
          
          button.onclick = () => {
            map.flyTo({
              center: [78.9629, 20.5937],
              zoom: 2.3,
              pitch: 0,
              bearing: 0,
              essential: true,
              duration: 1500
            })
          }
          
          this._container.appendChild(button)
          return this._container
        }

        onRemove() {
          if (this._container && this._container.parentNode) {
            this._container.parentNode.removeChild(this._container)
          }
        }
      }

      const geolocate = new maptilersdk.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
        showUserLocation: true,
        showAccuracyCircle: false
      })

      const nav = new maptilersdk.NavigationControl({ showCompass: false })

      map.addControl(geolocate, 'bottom-right')
      map.addControl(nav, 'bottom-right')
      map.addControl(new CalibrateControl(), 'bottom-right')

      // Close popups when user clicks blank areas of map
      map.on('click', (e) => {
        const target = e.originalEvent.target as HTMLElement
        if (target.closest('.maplibregl-popup') || target.closest('.maplibregl-ctrl')) {
          return
        }
        if (activePopupRef.current) {
          activePopupRef.current.remove()
          activePopupRef.current = null
        }
        setSelectedClubId(null)
      })

      map.on('error', (e: any) => {
        console.error("MapTiler internal error:", e)
        if (e?.error?.message?.includes('webgl') || e?.error?.message?.includes('context lost')) {
          setMapError("WebGL context error encountered.")
        }
      })

      map.on('webglcontextlost', () => {
        console.warn("WebGL Context Lost")
        setMapError("Graphics context lost. Tap re-initialize to recover.")
      })

      map.on('style.load', () => {
        try {
          if (map) {
            map.setProjection({ type: 'globe' })
            ;(map as any).setFog(null)
            if (clubsList.length > 0) {
              renderMarkers(map, clubsList)
            }
          }
        } catch (err) {
          console.error("Error setting globe projection:", err)
        }
      })

      // Globe spin logic
      const secondsPerRevolution = 240
      const maxSpinZoom = 5
      const slowSpinZoom = 3
      let userInteracting = false
      let lastFrameTime = 0

      function spinGlobe(now: number) {
        try {
          if (!mapRef.current) return
          const zoom = mapRef.current.getZoom()
          const hasActivePopup = activePopupRef.current !== null

          if (!userInteracting && zoom < maxSpinZoom && !hasActivePopup) {
            const dt = lastFrameTime > 0 ? Math.min((now - lastFrameTime) / 1000, 0.1) : 1 / 60
            lastFrameTime = now

            let degreesPerSecond = 360 / secondsPerRevolution
            if (zoom > slowSpinZoom) {
              const zoomFactor = (maxSpinZoom - zoom) / (maxSpinZoom - slowSpinZoom)
              degreesPerSecond *= zoomFactor
            }

            const center = mapRef.current.getCenter()
            center.lng += degreesPerSecond * dt

            isSpinningRef.current = true
            mapRef.current.easeTo({
              center,
              duration: 0,
              easing: (t) => t
            })
            isSpinningRef.current = false
          } else {
            lastFrameTime = now
          }
        } catch (err) {
          console.error("Spin error:", err)
        }
      }

      const animate = (now: number) => {
        spinGlobe(now)
        animationFrameId = requestAnimationFrame(animate)
      }

      const handleMovestart = () => {
        if (isSpinningRef.current) return
        userInteracting = true
      }

      map.on('mousedown', handleMovestart)
      map.on('touchstart', handleMovestart)
      map.on('mouseup', () => {
        if (interactionTimeoutRef.current) clearTimeout(interactionTimeoutRef.current)
        interactionTimeoutRef.current = setTimeout(() => {
          userInteracting = false
        }, 3000)
      })
      map.on('touchend', () => {
        if (interactionTimeoutRef.current) clearTimeout(interactionTimeoutRef.current)
        interactionTimeoutRef.current = setTimeout(() => {
          userInteracting = false
        }, 3000)
      })
      map.on('wheel', () => {
        userInteracting = true
        if (interactionTimeoutRef.current) clearTimeout(interactionTimeoutRef.current)
        interactionTimeoutRef.current = setTimeout(() => {
          userInteracting = false
        }, 3000)
      })

      map.on('load', () => {
        if (map) {
          map.resize()
          if (clubsList.length > 0) {
            renderMarkers(map, clubsList)
          }
          animationFrameId = requestAnimationFrame(animate)
        }
      })

      const resizeObserver = new ResizeObserver(() => {
        try {
          if (mapRef.current) mapRef.current.resize()
        } catch (err) {
          console.error("Resize error:", err)
        }
      })
      resizeObserver.observe(mapContainerRef.current)

      resizeInterval = setInterval(() => {
        try { if (mapRef.current) mapRef.current.resize() } catch {}
      }, 100)

      setTimeout(() => clearInterval(resizeInterval), 1500)

      return () => {
        markersRef.current.forEach((m) => m.remove())
        markersRef.current = []
        cancelAnimationFrame(animationFrameId)
        clearInterval(resizeInterval)
        resizeObserver.disconnect()
        if (interactionTimeoutRef.current) {
          clearTimeout(interactionTimeoutRef.current)
        }
        if (activePopupRef.current) {
          activePopupRef.current.remove()
          activePopupRef.current = null
        }
        if (map) {
          map.remove()
          mapRef.current = null
        }
      }
    } catch (err: any) {
      console.error("Map initialization failed:", err)
      setMapError(`Map failed to start: ${err.message || err}`)
    }
  }, [resetKey])

  useEffect(() => {
    if (isModalOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isModalOpen])

  return (
    <div ref={pageRef} className="clubs-page-container">
      {mapError ? (
        <div className="map-error-panel">
          <div className="error-glass-card">
            <h3 className="error-title">📡 CONNECTION INTERRUPTED</h3>
            <p className="error-desc">{mapError}</p>
            <button className="error-reset-btn" onClick={handleResetMap}>
              Re-initialize Interface
            </button>
          </div>
        </div>
      ) : null}

      {!mapError && (
        <div className="clubs-layout-inner">
          {/* Sidebar Background Grid Element (Desktop only) */}
          <div className="sidebar-bg" />

          {/* Header Panel */}
          <div className="sidebar-header-group">
            <div className="sidebar-tag-wrap hero-anim hero-anim-1">
              <span className="sidebar-tag-dash" />
              <span className="sidebar-tag">CONSTELLATION DIRECTORY</span>
            </div>
            <h1 className="sidebar-title hero-anim hero-anim-2">CLUBS &amp; CHAPTERS</h1>
            <p className="sidebar-desc hero-anim hero-anim-3">
              Explore collegiate astronomy chapters, astrophysics societies, and stargazing observatories across India.
            </p>
            <div className="search-wrapper hero-anim hero-anim-4">
              <span className="search-icon-span">
                <svg 
                  viewBox="0 0 24 24" 
                  width="16" 
                  height="16" 
                  stroke="currentColor" 
                  strokeWidth="2" 
                  fill="none" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
              </span>
              <input
                type="text"
                placeholder="Search a club, institute, or city..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input"
              />
              {searchQuery && (
                <button 
                  className="search-clear-btn" 
                  onClick={handleResetFilters}
                  title="Clear search query"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'rgba(240, 240, 250, 0.4)',
                    cursor: 'pointer',
                    padding: '0 4px',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'color 0.2s ease',
                  }}
                >
                  ✕
                </button>
              )}
            </div>

            {/* Mobile View Specific Map Style Selector (sits below search bar) */}
            <div className="mobile-style-selector-container">
              <div className="map-style-selector">
                <button
                  className={`style-btn ${activeStyle === 'cosmos' ? 'active' : ''}`}
                  onClick={() => changeMapStyle('cosmos')}
                >
                  Cosmos
                </button>
                <button
                  className={`style-btn ${activeStyle === 'satellite' ? 'active' : ''}`}
                  onClick={() => changeMapStyle('satellite')}
                >
                  Satellite
                </button>
                <button
                  className={`style-btn ${activeStyle === 'streets' ? 'active' : ''}`}
                  onClick={() => changeMapStyle('streets')}
                >
                  Streets
                </button>
              </div>
            </div>
          </div>

          {/* Map Display Panel */}
          <div className="map-wrapper-relative hero-anim hero-anim-2">
            {/* Desktop View Specific Map Style Selector (sits on top of map) */}
            <div className="desktop-style-selector-container">
              <div className="map-style-selector">
                <button
                  className={`style-btn ${activeStyle === 'cosmos' ? 'active' : ''}`}
                  onClick={() => changeMapStyle('cosmos')}
                >
                  Cosmos
                </button>
                <button
                  className={`style-btn ${activeStyle === 'satellite' ? 'active' : ''}`}
                  onClick={() => changeMapStyle('satellite')}
                >
                  Satellite
                </button>
                <button
                  className={`style-btn ${activeStyle === 'streets' ? 'active' : ''}`}
                  onClick={() => changeMapStyle('streets')}
                >
                  Streets
                </button>
              </div>
            </div>

            {/* Globe Canvas Container */}
            <div
              ref={mapContainerRef}
              className={`map-container ${activeStyle === 'satellite' ? 'satellite-mode' : ''}`}
            />
          </div>

          {/* Clubs List Section */}
          <div className="clubs-list-section">
            <div className="list-header">
              <span className="list-title">NETWORK DIRECTORY ({filteredClubs.length})</span>
            </div>

            <div className="clubs-list-scroll">
              {isFetching ? (
                <div style={{ padding: '20px', textAlign: 'center', color: 'rgba(240, 240, 250, 0.4)', fontFamily: 'D-Din', fontSize: '13px' }}>
                  Loading club telemetry...
                </div>
              ) : filteredClubs.length === 0 ? (
                <div style={{ padding: '32px 16px', textAlign: 'center', color: 'rgba(240, 240, 250, 0.5)', fontFamily: 'D-Din', fontSize: '13px' }}>
                  <div style={{ fontSize: '24px', marginBottom: '8px' }}>🔭</div>
                  {searchQuery ? (
                    <div>No chapters matching "{searchQuery}"</div>
                  ) : (
                    <div>
                      <div style={{ color: '#fcfeed', marginBottom: '4px', letterSpacing: '0.5px' }}>NO CHAPTERS PINNED YET</div>
                      <div style={{ fontSize: '12px', color: 'rgba(240, 240, 250, 0.4)', marginBottom: '14px' }}>
                        Registered clubs will broadcast live coordinates on the globe here in real-time.
                      </div>
                      <a 
                        href="/onboarding?role=club" 
                        style={{
                          display: 'inline-block',
                          color: '#fcfeed',
                          textDecoration: 'none',
                          border: '1px solid rgba(255, 255, 255, 0.25)',
                          padding: '6px 14px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          letterSpacing: '1px',
                          textTransform: 'uppercase',
                          transition: 'all 0.2s ease',
                          background: 'rgba(255, 255, 255, 0.05)'
                        }}
                      >
                        Register Chapter +
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                filteredClubs.map((club) => {
                  const stateColor = getStateColor(club.state)
                  const isSelected = selectedClubId === club.id
                  return (
                    <div
                      key={club.id}
                      className={`club-list-card ${isSelected ? 'active' : ''}`}
                      onClick={() => handleSelectClub(club)}
                    >
                      <div className="club-card-left">
                        <span className="club-indicator-dot" style={{ backgroundColor: stateColor }} />
                        <div className="club-meta">
                          <span className="club-card-name">{club.clubName}</span>
                          <span className="club-card-institution">{club.shortName || club.institution}</span>
                        </div>
                      </div>
                      <span className="club-card-arrow">
                        <svg 
                          viewBox="0 0 24 24" 
                          width="16" 
                          height="16" 
                          stroke="currentColor" 
                          strokeWidth="2" 
                          fill="none" 
                          strokeLinecap="round" 
                          strokeLinejoin="round"
                        >
                          <polyline points="9 18 15 12 9 6"></polyline>
                        </svg>
                      </span>
                    </div>
                  )
                })
              )}
            </div>

            <button className="view-all-clubs-btn" onClick={() => setIsModalOpen(true)}>
              VIEW ALL CLUBS <span className="btn-arrow-symbol">→</span>
            </button>
          </div>
        </div>
      )}

      {/* Overlay Modal Grid of Clubs */}
      {isModalOpen && createPortal(
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="header-left">
                <div className="sidebar-tag-wrap">
                  <span className="sidebar-tag-dash" />
                  <span className="sidebar-tag">AFFILIATED NETWORK</span>
                </div>
                <h2 className="modal-title">ALL MEMBER CHAPTERS</h2>
                <p className="modal-subtitle">A synergy network of student astronomical communities across India</p>
              </div>
              <button 
                type="button"
                className="modal-close-btn" 
                onClick={() => setIsModalOpen(false)}
                aria-label="Close"
                title="Close"
              >
                ✕
              </button>
            </div>

            <div className="modal-body-scroll">
                {clubsList.length === 0 ? (
                  <div style={{ gridColumn: '1 / -1', padding: '60px 20px', textAlign: 'center', color: 'rgba(240, 240, 250, 0.5)', fontFamily: 'D-Din' }}>
                    <div style={{ fontSize: '36px', marginBottom: '12px' }}>🔭</div>
                    <h3 style={{ fontSize: '18px', color: '#fcfeed', marginBottom: '8px', letterSpacing: '1px' }}>NO CHAPTERS REGISTERED YET</h3>
                    <p style={{ fontSize: '13px', maxWidth: '420px', margin: '0 auto 20px', color: 'rgba(255,255,255,0.6)', lineHeight: '1.5' }}>
                      Affiliated astronomy societies and collegiate chapters will appear here and on the 3D globe as soon as they register their coordinates.
                    </p>
                    <a 
                      href="/onboarding?role=club" 
                      style={{ 
                        display: 'inline-block', 
                        color: '#fcfeed', 
                        textDecoration: 'none', 
                        border: '1px solid rgba(255,255,255,0.25)', 
                        padding: '10px 22px', 
                        borderRadius: '4px', 
                        fontSize: '12px', 
                        letterSpacing: '1px', 
                        textTransform: 'uppercase',
                        background: 'rgba(255,255,255,0.06)'
                      }}
                    >
                      Register New Chapter +
                    </a>
                  </div>
                ) : (
                  <div className="clubs-grid">
                    {clubsList.map((club, idx) => {
                  const stateColor = getStateColor(club.state)
                  const stockImage = club.banner || STOCK_IMAGES[idx % STOCK_IMAGES.length]
                  return (
                    <div key={club.id} className="club-modal-card">
                      <div 
                        className="card-image-wrapper"
                        onClick={(e) => handleImageClick(e, stockImage, `${club.clubName} Banner`)}
                        title="Click to view full image"
                      >
                        <img src={stockImage} alt="Club Cover" className="card-bg-img" loading="lazy" />
                        <span className="card-state-tag" style={{ backgroundColor: stateColor }}>
                          {club.state}
                        </span>
                      </div>
                      <div className="card-details">
                        <h3 className="card-club-title">{club.clubName}</h3>
                        <p className="card-club-college">{club.institution}</p>
                        <p className="card-club-place">📍 {club.city}, {club.country}</p>
                        <p className="card-club-desc">{club.description}</p>

                        <div className="card-actions-row">
                          <div className="card-socials">
                            {club.website && (
                              <a 
                                href={getSocialUrl(club.website, 'website')} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="social-link" 
                                title="Website / Contact"
                              >
                                <svg 
                                  viewBox="0 0 24 24" 
                                  width="15" 
                                  height="15" 
                                  stroke="currentColor" 
                                  strokeWidth="2" 
                                  fill="none" 
                                  strokeLinecap="round" 
                                  strokeLinejoin="round"
                                >
                                  <circle cx="12" cy="12" r="10"></circle>
                                  <line x1="2" y1="12" x2="22" y2="12"></line>
                                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                                </svg>
                              </a>
                            )}
                            {club.instagram && (
                              <a 
                                href={getSocialUrl(club.instagram, 'instagram')} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="social-link" 
                                title="Instagram"
                              >
                                <svg 
                                  viewBox="0 0 24 24" 
                                  width="15" 
                                  height="15" 
                                  stroke="currentColor" 
                                  strokeWidth="2" 
                                  fill="none" 
                                  strokeLinecap="round" 
                                  strokeLinejoin="round"
                                >
                                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                                </svg>
                              </a>
                            )}
                            {club.linkedin && (
                              <a 
                                href={getSocialUrl(club.linkedin, 'linkedin')} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="social-link" 
                                title="LinkedIn"
                              >
                                <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
                                  <rect x="2" y="9" width="4" height="12"></rect>
                                  <circle cx="4" cy="4" r="2"></circle>
                                </svg>
                              </a>
                            )}
                            {club.github && (
                              <a 
                                href={getSocialUrl(club.github, 'github')} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="social-link" 
                                title="GitHub"
                              >
                                <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path>
                                </svg>
                              </a>
                            )}
                            {club.discord && (
                              <a 
                                href={getSocialUrl(club.discord, 'discord')} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="social-link" 
                                title="Discord"
                              >
                                <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                                  <circle cx="12" cy="12" r="10"></circle>
                                  <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
                                  <line x1="9" y1="9" x2="9.01" y2="9"></line>
                                  <line x1="15" y1="9" x2="15.01" y2="9"></line>
                                </svg>
                              </a>
                            )}
                            {club.youtube && (
                              <a 
                                href={getSocialUrl(club.youtube, 'youtube')} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="social-link" 
                                title="YouTube"
                              >
                                <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"></path>
                                  <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"></polygon>
                                </svg>
                              </a>
                            )}
                            {club.facebook && (
                              <a 
                                href={getSocialUrl(club.facebook, 'facebook')} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="social-link" 
                                title="Facebook"
                              >
                                <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
                                </svg>
                              </a>
                            )}
                          </div>

                          <div style={{ display: 'flex', gap: '8px' }}>
                            <a 
                              href={`/club/${club.username || club.id}`}
                              className="card-profile-btn"
                              onClick={() => {
                                setIsModalOpen(false)
                              }}
                            >
                              Profile
                            </a>
                            <button 
                              className="card-map-zoom-btn"
                              onClick={() => {
                                setIsModalOpen(false)
                                handleSelectClub(club)
                              }}
                            >
                              Locate <span className="action-arrow">→</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
            </div>
          </div>
        </div>,
        document.body
      )}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}
