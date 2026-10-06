import { createClient } from '@supabase/supabase-js'
import type { Database } from './types/database.types'

const rawUrl = import.meta.env.VITE_SUPABASE_URL
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Primary production fallback credentials to prevent blank-screen module crash if hosting env vars are delayed
const defaultUrl = 'https://swapzeukyuoutvdxkogf.supabase.co'
const defaultAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3YXB6ZXVreXVvdXR2ZHhrb2dmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTExMzM2NDMsImV4cCI6MjEwNjcwOTY0M30.4-Spdga7vzM6kqXMOGbHwBbCp2ivVvYWV7-V7AtIXXk'

export const supabaseUrl = rawUrl || defaultUrl
export const supabaseAnonKey = rawAnonKey || defaultAnonKey

if (!rawUrl || !rawAnonKey) {
  console.info(
    'ℹ️ [ISAAC] Using primary production Supabase configuration. You can configure custom variables in Vercel or .env.'
  )
}

export const isSupabaseConfigured = Boolean(rawUrl && rawAnonKey)

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)
