import { supabase, isSupabaseConfigured } from '../lib/supabase'
import type { CompletedTestRecord } from '../types/stats'
import type {
  AchievementDefinition,
  AchievementId,
  UserAchievementState,
  GamificationProgress,
  XpData,
  StreakData,
  TestXpBreakdown,
} from '../types/gamification'
import { getTestRecords } from './statsService'
import { fetchUserTestHistory } from './typingService'

// 1. Master Achievement Definitions
export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first_test',
    name: 'First Test',
    description: 'Complete your first typing test',
    icon: 'Sparkles',
    category: 'volume',
    threshold: 1,
    thresholdUnit: 'test',
  },
  {
    id: 'speed_starter',
    name: 'Speed Starter',
    description: 'Reach a typing speed of 50 WPM',
    icon: 'Zap',
    category: 'speed',
    threshold: 50,
    thresholdUnit: 'WPM',
  },
  {
    id: 'speed_builder',
    name: 'Speed Builder',
    description: 'Reach a typing speed of 75 WPM',
    icon: 'Flame',
    category: 'speed',
    threshold: 75,
    thresholdUnit: 'WPM',
  },
  {
    id: 'speed_master',
    name: 'Speed Master',
    description: 'Break the triple-digit barrier at 100 WPM',
    icon: 'Trophy',
    category: 'speed',
    threshold: 100,
    thresholdUnit: 'WPM',
  },
  {
    id: 'speed_legend',
    name: 'Speed Legend',
    description: 'Attain legendary velocity of 125 WPM',
    icon: 'Crown',
    category: 'speed',
    threshold: 125,
    thresholdUnit: 'WPM',
  },
  {
    id: 'precision',
    name: 'Precision',
    description: 'Complete a test with at least 99% accuracy',
    icon: 'Target',
    category: 'accuracy',
    threshold: 99,
    thresholdUnit: '%',
  },
  {
    id: 'practice_habit',
    name: 'Practice Habit',
    description: 'Log 100 completed typing tests',
    icon: 'Award',
    category: 'volume',
    threshold: 100,
    thresholdUnit: 'tests',
  },
  {
    id: 'typing_marathon',
    name: 'Typing Marathon',
    description: 'Type at least 10,000 characters across all tests',
    icon: 'Activity',
    category: 'volume',
    threshold: 10000,
    thresholdUnit: 'chars',
  },
  {
    id: 'seven_day_streak',
    name: 'Seven-Day Streak',
    description: 'Maintain a daily practice streak for 7 consecutive days',
    icon: 'Calendar',
    category: 'streak',
    threshold: 7,
    thresholdUnit: 'days',
  },
  {
    id: 'thirty_day_streak',
    name: 'Thirty-Day Streak',
    description: 'Maintain a daily practice streak for 30 consecutive days',
    icon: 'Flame',
    category: 'streak',
    threshold: 30,
    thresholdUnit: 'days',
  },
]

export const XP_PER_LEVEL = 300

/**
 * Normalizes any timestamp to a UTC date string: YYYY-MM-DD
 */
export function toUtcDateString(timestamp: number | string | Date): string {
  const d = new Date(timestamp)
  const year = d.getUTCFullYear()
  const month = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Calculates level and progress metrics from accumulated XP.
 */
export function calculateLevelFromXp(totalXp: number): XpData {
  const safeXp = Math.max(0, Math.floor(totalXp))
  const currentLevel = Math.floor(safeXp / XP_PER_LEVEL) + 1
  const xpInCurrentLevel = safeXp % XP_PER_LEVEL
  const xpToNextLevel = XP_PER_LEVEL - xpInCurrentLevel
  const levelProgressPercent = Math.min(100, Math.floor((xpInCurrentLevel / XP_PER_LEVEL) * 100))

  return {
    totalXp: safeXp,
    currentLevel,
    xpInCurrentLevel,
    xpToNextLevel,
    levelProgressPercent,
  }
}

/**
 * Calculates XP earned by an individual test.
 */
export function calculateSingleTestXp(
  test: Pick<CompletedTestRecord, 'accuracy'>,
  isFirstTestOfDay: boolean
): { baseXp: number; accuracyBonus: number; dailyPracticeBonus: number; totalXpEarned: number } {
  const baseXp = 50
  let accuracyBonus = 0

  if (test.accuracy >= 99) {
    accuracyBonus = 50
  } else if (test.accuracy >= 95) {
    accuracyBonus = 25
  }

  const dailyPracticeBonus = isFirstTestOfDay ? 50 : 0
  const totalXpEarned = baseXp + accuracyBonus + dailyPracticeBonus

  return {
    baseXp,
    accuracyBonus,
    dailyPracticeBonus,
    totalXpEarned,
  }
}

/**
 * Computes deterministic total XP across all verified test records.
 * Multiple tests on the same day only receive the daily practice bonus once.
 * Deduplicates by test ID to prevent double-award.
 */
export function calculateTotalXpFromRecords(records: CompletedTestRecord[]): number {
  if (!records || records.length === 0) return 0

  // Sort chronological
  const sorted = [...records].sort((a, b) => a.timestamp - b.timestamp)
  const seenDays = new Set<string>()
  const processedTestIds = new Set<string>()
  let totalXp = 0

  for (const r of sorted) {
    if (processedTestIds.has(r.id)) continue
    processedTestIds.add(r.id)

    const dateKey = toUtcDateString(r.timestamp)
    const isFirstOfDay = !seenDays.has(dateKey)
    seenDays.add(dateKey)

    const breakdown = calculateSingleTestXp(r, isFirstOfDay)
    totalXp += breakdown.totalXpEarned
  }

  return totalXp
}

/**
 * Calculates current streak and longest streak from completed test timestamps.
 * - Single calendar day collapse: multiple tests on same day count as 1 practice day.
 * - Consecutive days increment streak.
 * - Missing a calendar day breaks current streak.
 * - Uses UTC calendar day boundaries.
 */
export function calculateStreaks(
  timestamps: Array<number | string>,
  referenceDate: Date = new Date()
): StreakData {
  if (!timestamps || timestamps.length === 0) {
    return { currentStreak: 0, longestStreak: 0, lastActiveDate: null }
  }

  // Extract unique UTC dates in YYYY-MM-DD
  const dateSet = new Set<string>()
  for (const t of timestamps) {
    const dStr = toUtcDateString(t)
    if (dStr && !dStr.includes('NaN')) {
      dateSet.add(dStr)
    }
  }

  if (dateSet.size === 0) {
    return { currentStreak: 0, longestStreak: 0, lastActiveDate: null }
  }

  const sortedDates = Array.from(dateSet).sort() // Oldest to newest
  let longestStreak = 0
  let currentRun = 0
  let prevDate: Date | null = null

  for (const dateStr of sortedDates) {
    const [y, m, d] = dateStr.split('-').map(Number)
    const currentDate = new Date(Date.UTC(y, m - 1, d))

    if (!prevDate) {
      currentRun = 1
    } else {
      const diffDays = Math.round((currentDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24))
      if (diffDays === 1) {
        currentRun++
      } else {
        currentRun = 1
      }
    }

    if (currentRun > longestStreak) {
      longestStreak = currentRun
    }

    prevDate = currentDate
  }

  // Current Streak Calculation
  const now = referenceDate
  const todayUtcStr = toUtcDateString(now)
  const yesterday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1))
  const yesterdayUtcStr = toUtcDateString(yesterday)

  let checkDate: Date | null = null
  if (dateSet.has(todayUtcStr)) {
    checkDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  } else if (dateSet.has(yesterdayUtcStr)) {
    checkDate = yesterday
  }

  let currentStreak = 0
  if (checkDate !== null) {
    while (true) {
      const str = toUtcDateString(checkDate)
      if (dateSet.has(str)) {
        currentStreak++
        checkDate.setUTCDate(checkDate.getUTCDate() - 1)
      } else {
        break
      }
    }
  }

  return {
    currentStreak,
    longestStreak,
    lastActiveDate: sortedDates[sortedDates.length - 1],
  }
}

/**
 * Evaluates all 10 standard achievements against a set of test records and streak data.
 */
export function evaluateAchievementsFromRecords(
  records: CompletedTestRecord[],
  streak: StreakData,
  unlockedTimestamps: Map<AchievementId, string> = new Map()
): UserAchievementState[] {
  const completedTests = records.length
  let maxWpm = 0
  let maxAccuracy = 0
  let totalChars = 0

  for (const r of records) {
    if (r.wpm > maxWpm) maxWpm = r.wpm
    if (r.accuracy > maxAccuracy) maxAccuracy = r.accuracy
    totalChars += r.totalChars
  }

  return ACHIEVEMENTS.map((def) => {
    let unlocked = false
    let progress = 0

    switch (def.id) {
      case 'first_test':
        progress = completedTests
        unlocked = completedTests >= 1
        break
      case 'speed_starter':
        progress = maxWpm
        unlocked = maxWpm >= 50
        break
      case 'speed_builder':
        progress = maxWpm
        unlocked = maxWpm >= 75
        break
      case 'speed_master':
        progress = maxWpm
        unlocked = maxWpm >= 100
        break
      case 'speed_legend':
        progress = maxWpm
        unlocked = maxWpm >= 125
        break
      case 'precision':
        progress = maxAccuracy
        unlocked = maxAccuracy >= 99
        break
      case 'practice_habit':
        progress = completedTests
        unlocked = completedTests >= 100
        break
      case 'typing_marathon':
        progress = totalChars
        unlocked = totalChars >= 10000
        break
      case 'seven_day_streak':
        progress = Math.max(streak.currentStreak, streak.longestStreak)
        unlocked = streak.longestStreak >= 7
        break
      case 'thirty_day_streak':
        progress = Math.max(streak.currentStreak, streak.longestStreak)
        unlocked = streak.longestStreak >= 30
        break
    }

    const recordedUnlockedAt = unlockedTimestamps.get(def.id) || null
    const unlockedAt = unlocked ? recordedUnlockedAt || new Date().toISOString() : null

    return {
      ...def,
      unlocked,
      unlockedAt,
      progress: Math.min(progress, def.threshold),
    }
  })
}

// Local storage key for caching unlocked achievements when offline
const LOCAL_ACHIEVEMENTS_KEY = 'typeforge_unlocked_achievements'

function getLocalUnlockedTimestamps(): Map<AchievementId, string> {
  try {
    const raw = localStorage.getItem(LOCAL_ACHIEVEMENTS_KEY)
    if (!raw) return new Map()
    const parsed = JSON.parse(raw) as Record<string, string>
    return new Map(Object.entries(parsed) as [AchievementId, string][])
  } catch {
    return new Map()
  }
}

function saveLocalUnlockedTimestamps(map: Map<AchievementId, string>) {
  try {
    const obj = Object.fromEntries(map.entries())
    localStorage.setItem(LOCAL_ACHIEVEMENTS_KEY, JSON.stringify(obj))
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fetches user gamification progress (XP, Level, Streaks, Achievements).
 */
export async function fetchUserGamification(userId?: string): Promise<GamificationProgress> {
  const localMap = getLocalUnlockedTimestamps()

  // If Supabase is configured and user is signed in
  if (isSupabaseConfigured && userId) {
    try {
      // 1. Fetch cloud records & unlocked achievements
      const { data: achievementsData } = await supabase
        .from('user_achievements')
        .select('*')
        .eq('user_id', userId)

      const cloudMap = new Map<AchievementId, string>(localMap)
      if (Array.isArray(achievementsData)) {
        for (const item of achievementsData) {
          cloudMap.set(item.achievement_id as AchievementId, item.unlocked_at)
        }
      }

      // 2. Call evaluate_user_gamification RPC
      const { data: rpcData, error: rpcError } = await supabase.rpc('evaluate_user_gamification', {
        p_user_id: userId,
      })

      if (!rpcError && rpcData) {
        const totalXp = Number(rpcData.total_xp || 0)
        const xp = calculateLevelFromXp(totalXp)
        const streak: StreakData = {
          currentStreak: Number(rpcData.current_streak || 0),
          longestStreak: Number(rpcData.longest_streak || 0),
          lastActiveDate: null,
        }

        // Fetch user test history for accurate progress bars
        const historyRes = await fetchUserTestHistory(100)
        const records: CompletedTestRecord[] = (historyRes.data || []).map((t) => ({
          id: t.id,
          timestamp: new Date(t.created_at).getTime(),
          wpm: Number(t.wpm),
          rawWpm: Number(t.raw_wpm),
          accuracy: Number(t.accuracy),
          correctChars: t.correct_characters,
          incorrectChars: t.incorrect_characters,
          totalChars: t.correct_characters + t.incorrect_characters,
          durationSeconds: t.test_duration,
          mode: t.test_mode,
          modeConfigSummary: t.test_mode,
        }))

        const achievements = evaluateAchievementsFromRecords(records, streak, cloudMap)
        const unlockedCount = achievements.filter((a) => a.unlocked).length

        return {
          xp,
          streak,
          achievements,
          unlockedCount,
          totalCount: achievements.length,
          isFromCloud: true,
        }
      }

      // If RPC is pending execution in remote Supabase, fallback to client-side evaluation of cloud test history
      const historyRes = await fetchUserTestHistory(100)
      const records: CompletedTestRecord[] = (historyRes.data || []).map((t) => ({
        id: t.id,
        timestamp: new Date(t.created_at).getTime(),
        wpm: Number(t.wpm),
        rawWpm: Number(t.raw_wpm),
        accuracy: Number(t.accuracy),
        correctChars: t.correct_characters,
        incorrectChars: t.incorrect_characters,
        totalChars: t.correct_characters + t.incorrect_characters,
        durationSeconds: t.test_duration,
        mode: t.test_mode,
        modeConfigSummary: t.test_mode,
      }))

      const totalXp = calculateTotalXpFromRecords(records)
      const xp = calculateLevelFromXp(totalXp)
      const streak = calculateStreaks(records.map((r) => r.timestamp))
      const achievements = evaluateAchievementsFromRecords(records, streak, cloudMap)
      const unlockedCount = achievements.filter((a) => a.unlocked).length

      return {
        xp,
        streak,
        achievements,
        unlockedCount,
        totalCount: achievements.length,
        isFromCloud: true,
      }
    } catch (err) {
      console.warn('[TypeForge Gamification] Cloud evaluation fallback:', err)
    }
  }

  // Offline / Guest Fallback using local practice records
  const localRecords = getTestRecords()
  const totalXp = calculateTotalXpFromRecords(localRecords)
  const xp = calculateLevelFromXp(totalXp)
  const streak = calculateStreaks(localRecords.map((r) => r.timestamp))
  const achievements = evaluateAchievementsFromRecords(localRecords, streak, localMap)
  const unlockedCount = achievements.filter((a) => a.unlocked).length

  return {
    xp,
    streak,
    achievements,
    unlockedCount,
    totalCount: achievements.length,
    isFromCloud: false,
  }
}

/**
 * Evaluates gamification progress upon test completion.
 * Identifies any newly unlocked achievements for notification toasts.
 */
export async function evaluateTestCompletionGamification(
  completedTest: CompletedTestRecord,
  userId?: string
): Promise<TestXpBreakdown> {
  const localMap = getLocalUnlockedTimestamps()
  const priorRecords = getTestRecords()

  // Calculate XP earned for this single test
  const todayUtcStr = toUtcDateString(completedTest.timestamp)
  const isFirstTestOfDay = !priorRecords.some(
    (r) => r.id !== completedTest.id && toUtcDateString(r.timestamp) === todayUtcStr
  )

  const xpBreakdown = calculateSingleTestXp(completedTest, isFirstTestOfDay)

  // Fetch updated progress to find newly unlocked achievements
  const progress = await fetchUserGamification(userId)

  const newlyUnlocked: AchievementDefinition[] = []
  for (const ach of progress.achievements) {
    if (ach.unlocked && !localMap.has(ach.id)) {
      localMap.set(ach.id, new Date().toISOString())
      newlyUnlocked.push(ach)

      // If user is authenticated, persist to user_achievements table
      if (isSupabaseConfigured && userId) {
        supabase
          .from('user_achievements')
          .insert({
            user_id: userId,
            achievement_id: ach.id,
          })
          .then(
            () => {},
            (err: unknown) => console.warn('[TypeForge Gamification] Failed to save achievement:', err)
          )
      }
    }
  }

  if (newlyUnlocked.length > 0) {
    saveLocalUnlockedTimestamps(localMap)
  }

  return {
    ...xpBreakdown,
    newAchievements: newlyUnlocked,
  }
}
