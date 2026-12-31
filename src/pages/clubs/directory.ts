import { useEffect, useState } from 'react'
import { members } from './members'
import { supabase } from '../../supabase'
import type { Database } from '../../types/database.types'

type ClubRow = Database['public']['Tables']['clubs']['Row']
export type Club = Pick<ClubRow, 'id' | 'club_name' | 'institution' | 'city' | 'state' | 'latitude' | 'longitude'>
  & Partial<Pick<ClubRow, 'logo' | 'short_name' | 'username' | 'description' | 'website' | 'instagram' | 'verified'>>
  & { email?: string; lightLogo?: boolean; linkedin?: string }

export function hasLocation(club: Club) {
  return Number.isFinite(club.latitude) && Math.abs(club.latitude) <= 90 &&
    Number.isFinite(club.longitude) && Math.abs(club.longitude) <= 180 &&
    (club.latitude !== 0 || club.longitude !== 0)
}

// Geographic extent of the local equirectangular NASA Black Marble crop.
export function onMap(club: Club) {
  return hasLocation(club) && club.longitude >= 64 && club.longitude <= 100
    && club.latitude >= 4 && club.latitude <= 38
}

function normal(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}

// Live profiles complement the curated directory. An empty response or an
// interrupted refresh must never hide the submitted clubs or their logos.
function combined(live: Club[]) {
  const unique = [...members]
  for (const club of live) {
    const index = unique.findIndex(entry => normal(entry.institution) === normal(club.institution)
      && normal(entry.club_name) === normal(club.club_name))
    if (index < 0) unique.push(club)
    else {
      const local = unique[index]
      unique[index] = {
        ...local, username: club.username, verified: club.verified,
        logo: local.logo || club.logo, description: club.description || local.description,
        website: club.website || local.website, instagram: club.instagram || local.instagram,
      }
    }
  }
  return unique.sort((a, b) => a.club_name.localeCompare(b.club_name))
}

export function useDirectory() {
  const [clubs, setClubs] = useState<Club[]>(members)
  const [status, setStatus] = useState<'loading' | 'live' | 'empty' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let controller: AbortController | undefined
    async function refresh() {
      controller?.abort()
      const current = new AbortController()
      controller = current
      const timer = window.setTimeout(() => current.abort(), 10000)
      try {
        const { data, error } = await supabase.from('clubs')
          .select('id,club_name,institution,short_name,username,city,state,latitude,longitude,logo,description,website,instagram,verified')
          .eq('verified', true)
          .neq('status', 'rejected')
          .order('club_name')
          .abortSignal(current.signal)
        if (controller !== current) return
        if (error) throw error
        setClubs(combined(data))
        setStatus(data.length ? 'live' : 'empty')
      } catch {
        if (controller === current) setStatus('error')
      } finally {
        clearTimeout(timer)
      }
    }

    void refresh()
    const channel = supabase.channel('clubs_live_globe_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'clubs' }, () => void refresh())
      .subscribe()
    return () => {
      controller?.abort()
      controller = undefined
      void supabase.removeChannel(channel)
    }
  }, [attempt])

  return {
    clubs, status,
    retry() {
      setStatus('loading')
      setAttempt(previous => previous + 1)
    },
  }
}
