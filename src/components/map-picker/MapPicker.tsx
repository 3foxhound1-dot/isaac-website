import { useEffect, useRef, useEffectEvent, useState } from 'react'
import * as maptilersdk from '@maptiler/sdk'
import '@maptiler/sdk/dist/maptiler-sdk.css'
import './MapPicker.css'

export interface ReverseAddressDetails {
  city?: string
  state?: string
  country?: string
  postcode?: string
  address?: string
}

interface MapPickerProps {
  latitude: number | null
  longitude: number | null
  onChange: (lat: number, lng: number, addressDetails?: ReverseAddressDetails) => void
  disabled?: boolean
}

export default function MapPicker({
  latitude,
  longitude,
  onChange,
  disabled = false
}: MapPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maptilersdk.Map | null>(null)
  const isInternalMoveRef = useRef(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [isResolving, setIsResolving] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  // Default coordinate: Center of India [lng, lat]
  const [initialView] = useState(() => ({
    center: [longitude ?? 78.9629, latitude ?? 20.5937] as [number, number],
    zoom: latitude && longitude ? 13 : 4
  }))

  // Reverse geocode lat/lng to regional data
  const handleReverseGeocode = (lat: number, lng: number) => {
    setIsResolving(true)
    setStatusMessage('Resolving regional details...')

    fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, {
      headers: {
        'Accept-Language': 'en',
        'User-Agent': 'isaac-astronomy-club-onboarding'
      }
    })
      .then((res) => {
        if (!res.ok) throw new Error('Reverse geocode error')
        return res.json()
      })
      .then((data) => {
        if (data && data.address) {
          const addr = data.address
          const city = addr.city || addr.town || addr.village || addr.suburb || addr.county || addr.state_district || ''
          const postcode = addr.postcode ? addr.postcode.replace(/\D/g, '') : ''
          const state = addr.state || ''
          const country = addr.country || 'India'
          const road = addr.road || ''
          const suburb = addr.suburb || addr.neighbourhood || ''
          const addressParts = [road, suburb, city, state].filter(Boolean)
          const formattedAddress = addressParts.join(', ')

          onChange(lat, lng, {
            city,
            state,
            country,
            postcode,
            address: formattedAddress || data.display_name || ''
          })
          setStatusMessage('Location coordinates updated.')
        } else {
          onChange(lat, lng)
          setStatusMessage(null)
        }
      })
      .catch((err) => {
        console.warn('Nominatim reverse geocode notice:', err)
        onChange(lat, lng)
        setStatusMessage(null)
      })
      .finally(() => {
        setIsResolving(false)
      })
  }

  // Initialize Map
  const onMapMove = useEffectEvent(handleReverseGeocode)
  useEffect(() => {
    if (!mapContainerRef.current) return

    if (mapRef.current) {
      mapRef.current.remove()
      mapRef.current = null
    }

    try {
      const apiKey = import.meta.env.VITE_MAPTILER_API_KEY || 'k5LQCbhm90Vhc0fzKiB6'
      maptilersdk.config.apiKey = apiKey

      const map = new maptilersdk.Map({
        container: mapContainerRef.current,
        style: maptilersdk.MapStyle.STREETS.DARK,
        ...initialView,
        minZoom: 2,
        maxZoom: 19,
        navigationControl: false,
        geolocateControl: false
      })

      mapRef.current = map

      const nav = new maptilersdk.NavigationControl({ showCompass: false })
      map.addControl(nav, 'bottom-right')

      // Listen for map movement
      map.on('moveend', () => {
        if (isInternalMoveRef.current) {
          isInternalMoveRef.current = false
          return
        }
        const center = map.getCenter()
        const lat = Number(center.lat.toFixed(6))
        const lng = Number(center.lng.toFixed(6))
        onMapMove(lat, lng)
      })

      // Fix sizes after render
      const timer = setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.resize()
        }
      }, 150)

      return () => {
        clearTimeout(timer)
        if (mapRef.current) {
          mapRef.current.remove()
          mapRef.current = null
        }
      }
    } catch (err) {
      console.error('Failed to initialize MapTiler map:', err)
    }
  }, [initialView])

  // Search address / institution via geocoding
  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    const query = searchQuery.trim()
    if (!query) return

    setIsSearching(true)
    setStatusMessage('Searching location...')
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'en',
            'User-Agent': 'isaac-astronomy-club-onboarding'
          }
        }
      )
      if (!res.ok) throw new Error('Search failed')
      const results = await res.json()
      if (results && results.length > 0) {
        const item = results[0]
        const lat = Number(parseFloat(item.lat).toFixed(6))
        const lng = Number(parseFloat(item.lon).toFixed(6))

        if (mapRef.current) {
          isInternalMoveRef.current = true
          mapRef.current.flyTo({ center: [lng, lat], zoom: 14 })
        }

        const addr = item.address || {}
        const city = addr.city || addr.town || addr.village || addr.suburb || addr.county || ''
        const postcode = addr.postcode ? addr.postcode.replace(/\D/g, '') : ''
        const state = addr.state || ''
        const country = addr.country || 'India'

        onChange(lat, lng, {
          city,
          state,
          country,
          postcode,
          address: item.display_name || ''
        })
        setStatusMessage('Location found and pinned.')
      } else {
        setStatusMessage('Location not found. Please try another query or drag the map.')
      }
    } catch (err) {
      console.warn('Geocoding search error:', err)
      setStatusMessage('Search temporarily unavailable. You can drag the map to your location.')
    } finally {
      setIsSearching(false)
    }
  }

  // Geolocate user position
  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      setStatusMessage('Geolocation is not supported by your browser.')
      return
    }

    setIsResolving(true)
    setStatusMessage('Acquiring high-accuracy GPS coordinates...')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6))
        const lng = Number(pos.coords.longitude.toFixed(6))
        if (mapRef.current) {
          isInternalMoveRef.current = true
          mapRef.current.flyTo({ center: [lng, lat], zoom: 15 })
        }
        handleReverseGeocode(lat, lng)
      },
      (err) => {
        console.warn('Geolocation denied or unavailable:', err)
        setIsResolving(false)
        setStatusMessage('Location access was not granted. Please drag the map or search.')
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  }

  return (
    <div className={`club-map-picker ${disabled ? 'disabled' : ''}`}>
      {/* Search Header Bar */}
      <div className="club-map-search-bar">
        <div className="club-map-search-input-wrap">
          <svg className="club-map-search-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className="club-map-search-input"
            placeholder="Search institution, campus, city, or address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch(e)}
            disabled={disabled || isSearching}
          />
        </div>

        <button
          type="button"
          className="club-map-btn club-map-search-btn"
          onClick={() => handleSearch()}
          disabled={disabled || isSearching || !searchQuery.trim()}
        >
          <span>{isSearching ? 'Searching...' : 'Search'}</span>
        </button>

        <button
          type="button"
          className="club-map-btn club-map-gps-btn"
          onClick={handleGeolocate}
          disabled={disabled || isResolving}
          title="Use current GPS location"
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="7" />
            <line x1="12" y1="1" x2="12" y2="5" />
            <line x1="12" y1="19" x2="12" y2="23" />
            <line x1="1" y1="12" x2="5" y2="12" />
            <line x1="19" y1="12" x2="23" y2="12" />
          </svg>
          <span>Locate Me</span>
        </button>
      </div>

      {/* Map Surface */}
      <div className="club-map-viewport-wrapper">
        <div ref={mapContainerRef} className="club-map-surface" />

        {/* Center Target Reticle / Fixed Pin */}
        <div className="club-map-center-reticle" pointer-events="none">
          <div className="club-reticle-pulse" />
          <svg className="club-reticle-pin" viewBox="0 0 24 24" width="28" height="28" fill="none">
            <path
              d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2Z"
              fill="#fcfeed"
              stroke="#0a0a0b"
              strokeWidth="1.5"
            />
            <circle cx="12" cy="9" r="3" fill="#000000" />
          </svg>
        </div>

        {/* Live Coordinate Badge Overlay */}
        <div className="club-map-overlay-badge">
          <span className="club-coords-dot" />
          <span>
            {latitude !== null && longitude !== null
              ? `${latitude.toFixed(6)}° N, ${longitude.toFixed(6)}° E`
              : 'Pan map to pin coordinates'}
          </span>
        </div>
      </div>

      {/* Status & Instructions */}
      <div className="club-map-footer-status">
        <span className="club-map-instruction">
          Drag the map to position the center pin exactly over your club or astronomy facility.
        </span>
        {statusMessage && (
          <span className={`club-map-status-msg ${isResolving ? 'resolving' : ''}`}>
            {statusMessage}
          </span>
        )}
      </div>
    </div>
  )
}
