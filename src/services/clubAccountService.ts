import { hashPassword } from '../utils/security'

export interface DeleteClubResult {
  success: boolean
  message: string
}

/**
 * Permanently deletes a club account and all associated onboarding data,
 * storage assets (logos, banners, proof documents), and OTP records via the secure Edge Function.
 * Also completely clears all local storage session keys and drafts.
 */
export async function deleteClubAccount(
  clubId: string,
  plainPassword: string
): Promise<DeleteClubResult> {
  try {
    const passwordHash = await hashPassword(plainPassword.trim())

    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://swapzeukyuoutvdxkogf.supabase.co'
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3YXB6ZXVreXVvdXR2ZHhrb2dmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTExMzM2NDMsImV4cCI6MjEwNjcwOTY0M30.4-Spdga7vzM6kqXMOGbHwBbCp2ivVvYWV7-V7AtIXXk'

    const response = await fetch(`${supabaseUrl}/functions/v1/delete-club-account`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': anonKey,
        'Authorization': `Bearer ${anonKey}`,
      },
      body: JSON.stringify({
        clubId,
        passwordHash,
      }),
    })

    const data = await response.json()

    if (!response.ok || !data.success) {
      return {
        success: false,
        message: data.error || data.message || 'Failed to delete club account.',
      }
    }

    // Completely purge all club credentials, metadata, and drafts from localStorage
    const keysToRemove = [
      'isaac_logged_in',
      'isaac_role',
      'isaac_club_id',
      'isaac_user_id',
      'isaac_verified',
      'isaac_username',
      'isaac_fullname',
      'isaac_institution',
      'isaac_lat',
      'isaac_lng',
      'isaac_state',
      'isaac_bio',
      'isaac_logo',
      'isaac_banner',
      'isaac_onboarded',
      'isaac_social_instagram',
      'isaac_social_linkedin',
      'isaac_social_youtube',
      'isaac_social_facebook',
      'isaac_social_discord',
      'isaac_social_github',
      'isaac_est_year',
      'isaac_club_onboarding_draft_v1',
    ]

    for (const key of keysToRemove) {
      localStorage.removeItem(key)
    }

    return {
      success: true,
      message: data.message || 'Account successfully deleted.',
    }
  } catch (err) {
    console.error('Error invoking delete-club-account:', err)
    return {
      success: false,
      message: (err instanceof Error && err.message) || 'Network error while attempting account deletion.',
    }
  }
}
