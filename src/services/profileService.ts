import { supabase, isSupabaseConfigured } from '../lib/supabase'
import type { UserProfile, UpdateProfilePayload, ProfileStats, ProfileResponse } from '../types/profile'
import { fetchUserDashboardStats, fetchUserTestHistory } from './typingService'

/**
 * Validates a username according to platform rules:
 * - 3 to 30 characters
 * - Alphanumeric and underscores only
 */
export function validateUsername(username: string): { isValid: boolean; error?: string } {
  const trimmed = username.trim()
  if (!trimmed) {
    return { isValid: false, error: 'Username cannot be empty.' }
  }
  if (trimmed.length < 3) {
    return { isValid: false, error: 'Username must be at least 3 characters long.' }
  }
  if (trimmed.length > 30) {
    return { isValid: false, error: 'Username must be at most 30 characters long.' }
  }
  if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
    return { isValid: false, error: 'Username can only contain letters, numbers, and underscores.' }
  }
  return { isValid: true }
}

/**
 * Validates an avatar URL:
 * - Must be empty or a valid HTTP/HTTPS URL
 */
export function validateAvatarUrl(url: string): { isValid: boolean; error?: string } {
  const trimmed = url.trim()
  if (!trimmed) {
    return { isValid: true } // Empty is allowed (falls back to initials)
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { isValid: false, error: 'Avatar URL must use http or https protocol.' }
    }
    return { isValid: true }
  } catch {
    return { isValid: false, error: 'Please enter a valid URL (e.g., https://example.com/avatar.png).' }
  }
}

/**
 * Computes consecutive active practice days (streak) from test records.
 */
export function calculateTypingStreak(
  timestamps: Array<number | string>
): { streakDays: number; lastActiveDate?: string } {
  if (!timestamps || timestamps.length === 0) {
    return { streakDays: 0 }
  }

  // Extract unique active calendar dates in format YYYY-MM-DD
  const dateSet = new Set<string>()
  for (const item of timestamps) {
    const d = typeof item === 'number' ? new Date(item) : new Date(item)
    if (!isNaN(d.getTime())) {
      dateSet.add(d.toISOString().split('T')[0])
    }
  }

  if (dateSet.size === 0) {
    return { streakDays: 0 }
  }

  const sortedDates = Array.from(dateSet).sort().reverse() // Most recent first
  const todayStr = new Date().toISOString().split('T')[0]

  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = yesterday.toISOString().split('T')[0]

  // Check if active today or yesterday
  let currentCheckDate: Date
  if (dateSet.has(todayStr)) {
    currentCheckDate = new Date()
  } else if (dateSet.has(yesterdayStr)) {
    currentCheckDate = yesterday
  } else {
    // Neither today nor yesterday had practice -> streak is 0
    return { streakDays: 0, lastActiveDate: sortedDates[0] }
  }

  let streak = 0
  while (true) {
    const checkStr = currentCheckDate.toISOString().split('T')[0]
    if (dateSet.has(checkStr)) {
      streak++
      currentCheckDate.setDate(currentCheckDate.getDate() - 1)
    } else {
      break
    }
  }

  return { streakDays: streak, lastActiveDate: sortedDates[0] }
}

/**
 * Fetches user profile from Supabase with fallback to auth metadata.
 */
export async function fetchUserProfile(userId: string): Promise<ProfileResponse<UserProfile>> {
  if (!isSupabaseConfigured) {
    const fallbackProfile: UserProfile = {
      id: userId,
      username: 'typist',
      displayName: 'TypeForge Typist',
      avatarUrl: null,
      bio: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    return { success: true, data: fallbackProfile, isFromCloud: false }
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (error) {
      // If profile does not exist yet (PGRST116), auto-provision one
      if (error.code === 'PGRST116') {
        const { data: userData } = await supabase.auth.getUser()
        const user = userData?.user
        const fallbackName = user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'typist'
        const cleanUsername = fallbackName.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 25)

        const newProfile = {
          id: userId,
          username: cleanUsername.length >= 3 ? cleanUsername : `${cleanUsername}_${userId.slice(0, 4)}`,
          display_name: fallbackName,
          avatar_url: user?.user_metadata?.avatar_url || null,
          bio: null,
        }

        const { data: inserted, error: insertError } = await supabase
          .from('profiles')
          .insert(newProfile)
          .select()
          .single()

        if (!insertError && inserted) {
          return {
            success: true,
            data: {
              id: inserted.id,
              username: inserted.username,
              displayName: inserted.display_name,
              avatarUrl: inserted.avatar_url,
              bio: inserted.bio,
              createdAt: inserted.created_at,
              updatedAt: inserted.updated_at,
            },
            isFromCloud: true,
          }
        }
      }

      // If profiles table does not exist or network issue, fallback to metadata
      const { data: userData } = await supabase.auth.getUser()
      const user = userData?.user
      const displayName = user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'Typist'
      const username = displayName.toLowerCase().replace(/[^a-z0-9_]/g, '_')

      return {
        success: true,
        data: {
          id: userId,
          username,
          displayName,
          avatarUrl: user?.user_metadata?.avatar_url || null,
          bio: null,
          createdAt: user?.created_at || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        isFromCloud: false,
        error: error.message,
      }
    }

    return {
      success: true,
      data: {
        id: data.id,
        username: data.username,
        displayName: data.display_name,
        avatarUrl: data.avatar_url,
        bio: data.bio,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
      isFromCloud: true,
    }
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Failed to retrieve profile'
    return {
      success: false,
      error: errorMsg,
      isFromCloud: false,
    }
  }
}

/**
 * Updates the user's profile in Supabase profiles table and syncs user_metadata.
 */
export async function updateUserProfile(
  userId: string,
  payload: UpdateProfilePayload
): Promise<ProfileResponse<UserProfile>> {
  // 1. Validation
  if (payload.username !== undefined) {
    const validation = validateUsername(payload.username)
    if (!validation.isValid) {
      return { success: false, error: validation.error }
    }
  }

  if (payload.avatarUrl !== undefined && payload.avatarUrl !== '') {
    const validation = validateAvatarUrl(payload.avatarUrl)
    if (!validation.isValid) {
      return { success: false, error: validation.error }
    }
  }

  if (!isSupabaseConfigured) {
    return {
      success: false,
      error: 'Supabase is not configured. Profile changes cannot be persisted to cloud.',
    }
  }

  try {
    const cleanUsername = payload.username?.trim()
    const cleanDisplayName = payload.displayName?.trim() || cleanUsername
    const cleanAvatarUrl = payload.avatarUrl?.trim() || null
    const cleanBio = payload.bio?.trim() || null

    // 2. Update Supabase profiles table
    const { data, error } = await supabase
      .from('profiles')
      .upsert({
        id: userId,
        username: cleanUsername,
        display_name: cleanDisplayName,
        avatar_url: cleanAvatarUrl,
        bio: cleanBio,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    // 3. Update auth metadata so useAuth().user stays synchronized
    await supabase.auth.updateUser({
      data: {
        display_name: cleanDisplayName,
        avatar_url: cleanAvatarUrl,
        username: cleanUsername,
      },
    })

    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }

    return {
      success: true,
      data: {
        id: data.id,
        username: data.username,
        displayName: data.display_name,
        avatarUrl: data.avatar_url,
        bio: data.bio,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      },
      isFromCloud: true,
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Failed to update profile'
    return {
      success: false,
      error: errMsg,
    }
  }
}

/**
 * Fetches profile along with real aggregated typing history statistics.
 */
export async function fetchProfileWithStats(userId: string): Promise<{
  profile: UserProfile
  stats: ProfileStats
  isFromCloud: boolean
  error?: string
}> {
  // 1. Fetch Profile
  const profileRes = await fetchUserProfile(userId)
  const profile: UserProfile = profileRes.data || {
    id: userId,
    username: 'typist',
    displayName: 'Typist',
    avatarUrl: null,
    bio: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  // 2. Fetch real stats and history
  const dashboardStatsRes = await fetchUserDashboardStats()
  const historyRes = await fetchUserTestHistory(100)

  const aggregated = dashboardStatsRes.data

  // 3. Calculate streak from real test timestamps
  const historyTimestamps = (historyRes.data || []).map((t) => t.created_at)
  const { streakDays, lastActiveDate } = calculateTypingStreak(historyTimestamps)

  const stats: ProfileStats = {
    bestWpm: aggregated.bestWpm,
    avgWpm: aggregated.avgWpm,
    avgAccuracy: aggregated.avgAccuracy,
    completedTests: aggregated.totalTests,
    totalPracticeTimeSeconds: aggregated.totalPracticeTimeSeconds,
    currentStreakDays: streakDays,
    lastActiveDate,
  }

  return {
    profile,
    stats,
    isFromCloud: Boolean(profileRes.isFromCloud || dashboardStatsRes.isFromCloud),
    error: profileRes.error,
  }
}
