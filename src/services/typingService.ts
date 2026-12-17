import { supabase, isSupabaseConfigured } from '../lib/supabase'
import type {
  DbTypingTest,
  InsertTypingTestPayload,
  SaveTestResponse,
} from '../types/database'
import type {
  AggregatedStats,
  CompletedTestRecord,
  WpmTrendPoint,
  AccuracyTrendPoint,
  DailyActivityPoint,
} from '../types/stats'
import { saveTestRecord, getTestRecords } from './statsService'

/**
 * Maps a database typing_test row to a local CompletedTestRecord format.
 */
export function mapDbTestToRecord(dbTest: DbTypingTest): CompletedTestRecord {
  return {
    id: dbTest.id,
    timestamp: new Date(dbTest.created_at).getTime(),
    wpm: Number(dbTest.wpm),
    rawWpm: Number(dbTest.raw_wpm),
    accuracy: Number(dbTest.accuracy),
    correctChars: dbTest.correct_characters,
    incorrectChars: dbTest.incorrect_characters,
    totalChars: dbTest.correct_characters + dbTest.incorrect_characters,
    durationSeconds: dbTest.test_duration,
    mode: dbTest.test_mode,
    modeConfigSummary: `${dbTest.test_mode}`,
  }
}

/**
 * Computes aggregated dashboard metrics and chart time-series from an array of test records.
 */
export function computeAggregatedStats(records: CompletedTestRecord[]): AggregatedStats {
  if (!records || records.length === 0) {
    return {
      bestWpm: 0,
      avgWpm: 0,
      bestAccuracy: 0,
      avgAccuracy: 0,
      totalTests: 0,
      totalPracticeTimeSeconds: 0,
      totalCharacters: 0,
      wpmTrend: [],
      accuracyTrend: [],
      activityByDay: [],
      recentTests: [],
    }
  }

  const totalTests = records.length
  let sumWpm = 0
  let bestWpm = 0
  let sumAccuracy = 0
  let bestAccuracy = 0
  let totalPracticeTimeSeconds = 0
  let totalCharacters = 0

  for (const r of records) {
    sumWpm += r.wpm
    if (r.wpm > bestWpm) bestWpm = r.wpm

    sumAccuracy += r.accuracy
    if (r.accuracy > bestAccuracy) bestAccuracy = r.accuracy

    totalPracticeTimeSeconds += r.durationSeconds
    totalCharacters += r.totalChars
  }

  const avgWpm = Math.round(sumWpm / totalTests)
  const avgAccuracy = Number((sumAccuracy / totalTests).toFixed(1))

  // Chronological order for trend series (oldest to newest)
  const chronological = [...records].reverse()

  const wpmTrend: WpmTrendPoint[] = chronological.map((r, index) => {
    const d = new Date(r.timestamp)
    return {
      testNumber: index + 1,
      date: `${d.getMonth() + 1}/${d.getDate()}`,
      wpm: r.wpm,
      rawWpm: r.rawWpm,
    }
  })

  const accuracyTrend: AccuracyTrendPoint[] = chronological.map((r, index) => {
    const d = new Date(r.timestamp)
    return {
      testNumber: index + 1,
      date: `${d.getMonth() + 1}/${d.getDate()}`,
      accuracy: r.accuracy,
    }
  })

  // Daily activity distribution (last 7 days)
  const dayMap = new Map<string, { testCount: number; durationSeconds: number; dayLabel: string }>()
  const now = new Date()

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const dateKey = d.toISOString().split('T')[0]
    const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' })
    dayMap.set(dateKey, { testCount: 0, durationSeconds: 0, dayLabel })
  }

  for (const r of records) {
    const dateKey = new Date(r.timestamp).toISOString().split('T')[0]
    if (dayMap.has(dateKey)) {
      const entry = dayMap.get(dateKey)!
      entry.testCount += 1
      entry.durationSeconds += r.durationSeconds
    }
  }

  const activityByDay: DailyActivityPoint[] = Array.from(dayMap.entries()).map(
    ([date, data]) => ({
      date,
      dayLabel: data.dayLabel,
      testCount: data.testCount,
      durationSeconds: data.durationSeconds,
    })
  )

  return {
    bestWpm,
    avgWpm,
    bestAccuracy,
    avgAccuracy,
    totalTests,
    totalPracticeTimeSeconds,
    totalCharacters,
    wpmTrend,
    accuracyTrend,
    activityByDay,
    recentTests: records.slice(0, 10),
  }
}

/**
 * Saves a completed typing test record.
 * If authenticated with Supabase, persists to the 'typing_tests' table.
 * Always saves locally as a reliable cache/fallback.
 */
export async function saveCompletedTest(
  payload: InsertTypingTestPayload
): Promise<SaveTestResponse> {
  // Validate payload before saving
  const validatedPayload: InsertTypingTestPayload = {
    wpm: Math.max(0, Math.round(payload.wpm)),
    raw_wpm: Math.max(0, Math.round(payload.raw_wpm)),
    accuracy: Math.min(100, Math.max(0, Number(payload.accuracy.toFixed(2)))),
    correct_characters: Math.max(0, Math.round(payload.correct_characters)),
    incorrect_characters: Math.max(0, Math.round(payload.incorrect_characters)),
    test_duration: Math.max(1, Math.round(payload.test_duration)),
    test_mode: payload.test_mode,
  }

  // Always save locally to maintain offline practice continuity
  saveTestRecord({
    wpm: validatedPayload.wpm,
    rawWpm: validatedPayload.raw_wpm,
    accuracy: validatedPayload.accuracy,
    correctChars: validatedPayload.correct_characters,
    incorrectChars: validatedPayload.incorrect_characters,
    totalChars: validatedPayload.correct_characters + validatedPayload.incorrect_characters,
    durationSeconds: validatedPayload.test_duration,
    mode: validatedPayload.test_mode,
    modeConfigSummary: `${validatedPayload.test_mode}`,
  })

  // If Supabase is not configured, complete gracefully with local save
  if (!isSupabaseConfigured) {
    return {
      success: true,
      isSavedToCloud: false,
    }
  }

  try {
    const { data: userData, error: userError } = await supabase.auth.getUser()

    if (userError || !userData?.user) {
      // Unauthenticated practice run
      return {
        success: true,
        isSavedToCloud: false,
      }
    }

    const { data, error } = await supabase
      .from('typing_tests')
      .insert({
        user_id: userData.user.id,
        wpm: validatedPayload.wpm,
        raw_wpm: validatedPayload.raw_wpm,
        accuracy: validatedPayload.accuracy,
        correct_characters: validatedPayload.correct_characters,
        incorrect_characters: validatedPayload.incorrect_characters,
        test_duration: validatedPayload.test_duration,
        test_mode: validatedPayload.test_mode,
      })
      .select()
      .single()

    if (error) {
      console.warn('[TypeForge DB] Failed to save typing test to Supabase:', error.message)
      return {
        success: false,
        error: error.message,
        isSavedToCloud: false,
      }
    }

    return {
      success: true,
      data: data as DbTypingTest,
      isSavedToCloud: true,
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unknown database error'
    console.warn('[TypeForge DB] Error saving typing test:', errMsg)
    return {
      success: false,
      error: errMsg,
      isSavedToCloud: false,
    }
  }
}

/**
 * Fetches the authenticated user's test history from Supabase.
 * Falls back to local storage if unauthenticated or offline.
 */
export async function fetchUserTestHistory(
  limit = 50
): Promise<{ success: boolean; data: DbTypingTest[]; isFromCloud: boolean; error?: string }> {
  if (!isSupabaseConfigured) {
    const local = getTestRecords()
    const converted: DbTypingTest[] = local.slice(0, limit).map((r) => ({
      id: r.id,
      user_id: 'local_user',
      wpm: r.wpm,
      raw_wpm: r.rawWpm,
      accuracy: r.accuracy,
      correct_characters: r.correctChars,
      incorrect_characters: r.incorrectChars,
      test_duration: r.durationSeconds,
      test_mode: r.mode,
      created_at: new Date(r.timestamp).toISOString(),
    }))
    return { success: true, data: converted, isFromCloud: false }
  }

  try {
    const { data: userData } = await supabase.auth.getUser()
    if (!userData?.user) {
      const local = getTestRecords()
      const converted: DbTypingTest[] = local.slice(0, limit).map((r) => ({
        id: r.id,
        user_id: 'local_user',
        wpm: r.wpm,
        raw_wpm: r.rawWpm,
        accuracy: r.accuracy,
        correct_characters: r.correctChars,
        incorrect_characters: r.incorrectChars,
        test_duration: r.durationSeconds,
        test_mode: r.mode,
        created_at: new Date(r.timestamp).toISOString(),
      }))
      return { success: true, data: converted, isFromCloud: false }
    }

    const { data, error } = await supabase
      .from('typing_tests')
      .select('*')
      .eq('user_id', userData.user.id)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) {
      return { success: false, data: [], isFromCloud: false, error: error.message }
    }

    return { success: true, data: (data as DbTypingTest[]) || [], isFromCloud: true }
  } catch (err) {
    return {
      success: false,
      data: [],
      isFromCloud: false,
      error: err instanceof Error ? err.message : 'Failed to fetch test history',
    }
  }
}

/**
 * Fetches dashboard statistics.
 * Uses real Supabase cloud data for authenticated users, with fallback to local stats.
 */
export async function fetchUserDashboardStats(): Promise<{
  success: boolean
  data: AggregatedStats
  isFromCloud: boolean
  error?: string
}> {
  if (!isSupabaseConfigured) {
    const localRecords = getTestRecords()
    return {
      success: true,
      data: computeAggregatedStats(localRecords),
      isFromCloud: false,
    }
  }

  try {
    const { data: userData } = await supabase.auth.getUser()
    if (!userData?.user) {
      const localRecords = getTestRecords()
      return {
        success: true,
        data: computeAggregatedStats(localRecords),
        isFromCloud: false,
      }
    }

    const { data, error } = await supabase
      .from('typing_tests')
      .select('*')
      .eq('user_id', userData.user.id)
      .order('created_at', { ascending: false })

    if (error) {
      // In case the table hasn't been created in Supabase yet, gracefully fallback to local records
      console.warn('[TypeForge DB] Supabase table query error, falling back to local storage:', error.message)
      const localRecords = getTestRecords()
      return {
        success: true,
        data: computeAggregatedStats(localRecords),
        isFromCloud: false,
        error: error.message,
      }
    }

    const cloudRecords: CompletedTestRecord[] = (data || []).map(mapDbTestToRecord)

    // If cloud has tests, compute from cloud tests; otherwise include local runs
    const effectiveRecords = cloudRecords.length > 0 ? cloudRecords : getTestRecords()

    return {
      success: true,
      data: computeAggregatedStats(effectiveRecords),
      isFromCloud: cloudRecords.length > 0,
    }
  } catch (err) {
    const localRecords = getTestRecords()
    return {
      success: true,
      data: computeAggregatedStats(localRecords),
      isFromCloud: false,
      error: err instanceof Error ? err.message : 'Database error',
    }
  }
}
