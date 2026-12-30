import { useEffect, useRef, useState } from 'react'
import * as sdk from '@maptiler/sdk'
import '@maptiler/sdk/dist/maptiler-sdk.css'
import { hasLocation, type Club } from './directory'

type Props = { clubs: Club[]; active?: Club; onSelect: (id: string) => void; satellite: boolean }

export default function StreetMap({ clubs, active, onSelect, satellite }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const map = useRef<sdk.Map | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!host.current) return
    try {
      sdk.config.apiKey = import.meta.env.VITE_MAPTILER_API_KEY
      const view = new sdk.Map({
        container: host.current, center: [80, 20], zoom: 4,
        style: satellite ? sdk.MapStyle.SATELLITE : sdk.MapStyle.STREETS.DARK,
        navigationControl: true, geolocateControl: true, cooperativeGestures: true,
      })
      map.current = view
      const observer = new ResizeObserver(() => view.resize())
      observer.observe(host.current)
      const timeout = setTimeout(() => setFailed(true), 15000)
      view.on('webglcontextlost', () => setFailed(true))
      view.on('load', () => {
        clearTimeout(timeout)
        setFailed(false)
      })
      return () => {
        clearTimeout(timeout)
        observer.disconnect()
        view.remove()
        map.current = null
      }
    } catch {
      // Keep the other layers and the list available on unsupported devices.
      const timeout = setTimeout(() => setFailed(true), 0)
      return () => clearTimeout(timeout)
    }
  }, [satellite])

  useEffect(() => {
    const view = map.current
    if (!view) return
    const markers = clubs.map(club => {
      const element = document.createElement('button')
      element.className = 'club-street-marker'
      element.type = 'button'
      element.title = club.club_name
      element.setAttribute('aria-label', club.club_name)
      element.addEventListener('click', () => onSelect(club.id))
      return new sdk.Marker({ element }).setLngLat([club.longitude, club.latitude]).addTo(view)
    })
    return () => markers.forEach(marker => marker.remove())
  }, [clubs, onSelect, satellite])

  useEffect(() => {
    if (active && hasLocation(active)) {
      map.current?.flyTo({ center: [active.longitude, active.latitude], zoom: 11 })
    } else {
      map.current?.flyTo({ center: [80, 20], zoom: 4 })
    }
  }, [active, satellite])

  return (
    <div className="club-streets">
      <div ref={host} />
      {failed && <p role="status">Map unavailable. Choose Night or Day to use the globe.</p>}
    </div>
  )
}
