import { useEffect, useRef, useState } from 'react'
import type { Club } from './directory'

interface MapProps {
  clubs: Club[]
  active?: Club
  area: string[]
  onSelect: (clubs: Club[]) => void
}

type Pin = { x: number; y: number; clubs: Club[] }

function markers(clubs: Club[], width: number) {
  const cities = new Map<string, Club[]>()
  for (const club of clubs) {
    const key = club.city + club.state
    const city = cities.get(key)
    if (city) city.push(club)
    else cities.set(key, [club])
  }
  const pins: Pin[] = []
  for (const city of [...cities.values()].sort((a, b) => b.length - a.length)) {
    const x = (city[0].longitude - 64) / 36
    const y = (38 - city[0].latitude) / 34
    const group = pins.find(pin => Math.hypot(pin.x - x, (pin.y - y) * 34 / 36) * width < 30)
    if (group) group.clubs.push(...city)
    else pins.push({ x, y, clubs: [...city] })
  }
  return pins.sort((a, b) => a.y - b.y)
}

const labels: Record<string, string> = {
  'New Delhi': 'east', Pune: 'west', Chennai: 'east',
  Hyderabad: 'east', Kolkata: 'east', Guwahati: 'north',
}

export default function ClubMap({ clubs, active, area, onSelect }: MapProps) {
  const map = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    if (!map.current) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(map.current)
    return () => observer.disconnect()
  }, [])

  // Keep an area selection fixed when the available space changes.
  const visible = active && clubs.includes(active) ? [active] : clubs
  const pins = width ? markers(visible, width) : []
  return (
    <figure className="india-atlas">
      <div ref={map} className="india-map">
        <img src="/images/clubs/india-at-night.jpg" alt="Satellite view of the Indian subcontinent at night" width={1350} height={1275} fetchPriority="high" />
        {pins.map(({ x, y, clubs: group }) => {
          const first = group[0]
          const cities = [...new Set(group.map(club => club.city))]
          const selected = active ? group.includes(active) : area.length > 0 && pins.length === 1
          const label = group.length === 1 ? '1 club' : group.length + ' clubs'
          const name = first.city
          const side = labels[first.city] || (x < .5 ? 'west' : 'east')
          return (
            <button key={first.id} type="button" className="atlas-pin" data-side={side}
              data-labelled={!!labels[first.city]} aria-pressed={selected}
              aria-label={label + ' in ' + cities.join(', ')}
              style={{ left: x * 100 + '%', top: y * 100 + '%' }}
              onClick={() => onSelect(group)}>
              <span>{group.length > 1 ? group.length : null}</span>
              <small aria-hidden="true">{name}{cities.length > 1 ? ' area' : ''}</small>
            </button>
          )
        })}
      </div>
      <figcaption>
        {area.length || active
          ? <button type="button" onClick={() => onSelect([])}>← Show all locations</button>
          : <span>{pins.length ? 'Select a marker to see nearby clubs.' : 'No locations to show.'}</span>}
        <a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/" target="_blank" rel="noopener noreferrer">NASA · Black Marble, 2016</a>
      </figcaption>
    </figure>
  )
}
