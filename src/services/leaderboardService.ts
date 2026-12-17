import { supabase, isSupabaseConfigured } from '../lib/supabase'
import type {
  LeaderboardEntry,
  LeaderboardResponse,
  LeaderboardTimeFilter,
} from '../types/leaderboard'
import type { CompletedTestRecord } from '../types/stats'
import { getTestRecords } from './statsService'

/**
 * Returns UTC timestamp cutoff for a given leaderboard time filter.
 */
export function getCutoffForFilter(filter: LeaderboardTimeFilter): number | null {
  const now = new Date()

  if (filter === 'daily') {
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    return today.getTime()
  }

  if (filter === 'weekly') {
    // Current UTC week (Monday start)
    const day = now.getUTCDay()
    const diff = (day === 0 ? -6 : 1) - day
    const weekStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + diff))
    return weekStart.getTime()
  }

  if (filter === 'monthly') {
    // Current UTC month (1st of month)
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
    return monthStart.getTime()
  }

  return null
}

/**
 * Computes deterministic ranking entries from a list of test records grouped by user.
 */
export function rankUserTestRecords(
  userRecords: Map<string, { username: string; displayName: string; avatarUrl: string | null; records: CompletedTestRecord[] }>,
  filter: LeaderboardTimeFilter
): LeaderboardEntry[] {
  const cutoff = getCutoffForFilter(filter)
  const entries: Omit<LeaderboardEntry, 'rank'>[] = []

  for (const [userId, userData] of userRecords.entries()) {
    const eligibleRecords = userData.records.filter((r) => {
      if (cutoff !== null && r.timestamp < cutoff) return false
      return r.wpm > 0 && r.accuracy >= 0 && r.accuracy <= 100 && r.durationSeconds > 0
    })

    if (eligibleRecords.length === 0) continue

    let bestWpm = 0
    let totalWpm = 0
    let totalAccuracy = 0

    for (const r of eligibleRecords) {
      if (r.wpm > bestWpm) bestWpm = r.wpm
      totalWpm += r.wpm
      totalAccuracy += r.accuracy
    }

    const avgWpm = Number((totalWpm / eligibleRecords.length).toFixed(1))
    const avgAccuracy = Number((totalAccuracy / eligibleRecords.length).toFixed(1))

    entries.push({
      userId,
      username: userData.username,
      displayName: userData.displayName,
      avatarUrl: userData.avatarUrl,
      bestWpm,
      avgWpm,
      accuracy: avgAccuracy,
      completedTests: eligibleRecords.length,
    })
  }

  // Deterministic sort: Best WPM DESC -> Avg Accuracy DESC -> Completed Tests DESC -> User ID ASC
  entries.sort((a, b) => {
    if (b.bestWpm !== a.bestWpm) return b.bestWpm - a.bestWpm
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy
    if (b.completedTests !== a.completedTests) return b.completedTests - a.completedTests
    return a.userId.localeCompare(b.userId)
  })

  return entries.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }))
}

interface RawRpcLeaderboardRow {
  rank: number | string
  user_id: string
  username: string
  display_name: string
  avatar_url: string | null
  best_wpm: number | string
  avg_wpm: number | string
  accuracy: number | string
  completed_tests: number | string
}

/**
 * Fetches the global leaderboard from Supabase with graceful fallback to real local tests.
 */
export async function fetchLeaderboard(
  filter: LeaderboardTimeFilter = 'all_time',
  limit: number = 50
): Promise<LeaderboardResponse> {
  // If Supabase is configured, call the secure RPC function
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.rpc('get_leaderboard', {
        time_filter: filter,
        limit_count: limit,
      })

      if (!error && Array.isArray(data)) {
        const entries: LeaderboardEntry[] = (data as RawRpcLeaderboardRow[]).map((row) => ({
          rank: Number(row.rank),
          userId: row.user_id,
          username: row.username,
          displayName: row.display_name || row.username,
          avatarUrl: row.avatar_url || null,
          bestWpm: Number(row.best_wpm),
          avgWpm: Number(row.avg_wpm),
          accuracy: Number(row.accuracy),
          completedTests: Number(row.completed_tests),
        }))

        return {
          success: true,
          data: entries,
          filter,
          isFromCloud: true,
        }
      }

      // If RPC failed (e.g., function not created yet in Supabase SQL editor)
      console.warn('[TypeForge Leaderboard] RPC query failed, checking fallback:', error?.message)
    } catch (err) {
      console.warn('[TypeForge Leaderboard] Error invoking get_leaderboard RPC:', err)
    }
  }

  // Fallback: If user is signed in or has real local practice records, compute real personal ranking
  try {
    const localRecords = getTestRecords()
    if (localRecords.length === 0) {
      return {
        success: true,
        data: [],
        filter,
        isFromCloud: false,
      }
    }

    let userId = 'local_user'
    let username = 'guest_typist'
    let displayName = 'Guest Typist'
    let avatarUrl: string | null = null

    if (isSupabaseConfigured) {
      const { data: userData } = await supabase.auth.getUser()
      if (userData?.user) {
        userId = userData.user.id
        username =
          userData.user.user_metadata?.username ||
          userData.user.email?.split('@')[0] ||
          'typist'
        displayName = userData.user.user_metadata?.display_name || username
        avatarUrl = userData.user.user_metadata?.avatar_url || null
      }
    }

    const userMap = new Map<string, { username: string; displayName: string; avatarUrl: string | null; records: CompletedTestRecord[] }>()
    userMap.set(userId, {
      username,
      displayName,
      avatarUrl,
      records: localRecords,
    })

    const computed = rankUserTestRecords(userMap, filter)

    return {
      success: true,
      data: computed,
      filter,
      isFromCloud: false,
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Failed to compute leaderboard'
    return {
      success: false,
      data: [],
      filter,
      error: errMsg,
      isFromCloud: false,
    }
  }
}
