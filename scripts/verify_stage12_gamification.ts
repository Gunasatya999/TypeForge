/**
 * Stage 12 Gamification, Achievements, XP, and Streaks Verification Suite
 * Tests requirements 1-11 specified for TypeForge Stage 12.
 */
import fs from 'node:fs'
import path from 'node:path'
import {
  ACHIEVEMENTS,
  calculateLevelFromXp,
  calculateSingleTestXp,
  calculateTotalXpFromRecords,
  calculateStreaks,
  evaluateAchievementsFromRecords,
  toUtcDateString,
} from '../src/services/gamificationService'
import type { CompletedTestRecord } from '../src/types/stats'
import type { StreakData } from '../src/types/gamification'

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ Assertion FAILED: ${message}`)
    process.exit(1)
  }
  console.log(`✅ ${message}`)
}

console.log('\n--- TYPEFORGE STAGE 12: GAMIFICATION VERIFICATION SUITE ---\n')

// -------------------------------------------------------------
// Requirement 4 & 9: Database Migration, Schema, and Security Verification
// -------------------------------------------------------------
console.log('--- Checking Migration & Security Isolation (Req 4 & 9) ---')
const migrationPath = path.resolve(process.cwd(), 'supabase/migrations/004_gamification.sql')
assert(fs.existsSync(migrationPath), 'Migration file supabase/migrations/004_gamification.sql exists')

const sqlContent = fs.readFileSync(migrationPath, 'utf8')
assert(sqlContent.includes('CREATE TABLE IF NOT EXISTS public.user_achievements'), 'Creates user_achievements table')
assert(sqlContent.includes('PRIMARY KEY (user_id, achievement_id)'), 'user_achievements has compound primary key (user_id, achievement_id)')
assert(sqlContent.includes('ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY'), 'RLS enabled on user_achievements')
assert(sqlContent.includes('CREATE POLICY "Users can read own achievements"'), 'Select own achievements policy exists')
assert(sqlContent.includes('CREATE POLICY "Users can insert own achievements"'), 'Strict insert own policy exists')
assert(sqlContent.includes('auth.uid() = user_id'), 'RLS checks auth.uid() = user_id')
assert(sqlContent.includes('ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS total_xp'), 'Adds total_xp column to profiles')
assert(sqlContent.includes('ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS current_level'), 'Adds current_level column to profiles')
assert(sqlContent.includes('ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS current_streak'), 'Adds current_streak column to profiles')
assert(sqlContent.includes('ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS longest_streak'), 'Adds longest_streak column to profiles')
assert(sqlContent.includes('CREATE OR REPLACE FUNCTION public.evaluate_user_gamification'), 'Creates evaluate_user_gamification secure RPC')
assert(sqlContent.includes('SECURITY DEFINER'), 'RPC function uses SECURITY DEFINER')
assert(sqlContent.includes('auth.uid() <> p_user_id'), 'RPC function prevents evaluating/modifying other users data (Req 9)')
assert(!sqlContent.includes('service_role'), 'SQL migration does NOT leak or expose service_role key')

// -------------------------------------------------------------
// Requirement 1: Verify all 10 Achievements Definition
// -------------------------------------------------------------
console.log('\n--- Checking All 10 Achievements Definitions (Req 1) ---')
assert(ACHIEVEMENTS.length === 10, 'Exactly 10 achievements are defined in ACHIEVEMENTS')

const requiredIds = [
  'first_test',
  'speed_starter',
  'speed_builder',
  'speed_master',
  'speed_legend',
  'precision',
  'practice_habit',
  'typing_marathon',
  'seven_day_streak',
  'thirty_day_streak',
]

for (const id of requiredIds) {
  const ach = ACHIEVEMENTS.find((a) => a.id === id)
  assert(!!ach, `Achievement ${id} is defined`)
  assert(!!ach?.name, `Achievement ${id} has a human-readable name: "${ach?.name}"`)
  assert(!!ach?.description, `Achievement ${id} has a description: "${ach?.description}"`)
  assert(!!ach?.icon, `Achievement ${id} has an icon: "${ach?.icon}"`)
  assert(ach?.threshold !== undefined && ach?.threshold > 0, `Achievement ${id} has valid threshold (${ach?.threshold} ${ach?.thresholdUnit})`)
}

// Helper to construct test records
function buildRecord(overrides: Partial<CompletedTestRecord> = {}): CompletedTestRecord {
  const correct = overrides.correctChars ?? 200
  const incorrect = overrides.incorrectChars ?? 5
  return {
    id: overrides.id || `test-${Math.random().toString(36).substring(2, 9)}`,
    timestamp: overrides.timestamp || Date.now(),
    wpm: overrides.wpm ?? 60,
    rawWpm: overrides.rawWpm ?? 62,
    accuracy: overrides.accuracy ?? 97,
    correctChars: correct,
    incorrectChars: incorrect,
    totalChars: overrides.totalChars ?? (correct + incorrect),
    durationSeconds: overrides.durationSeconds ?? 30,
    mode: overrides.mode ?? 'time',
    modeConfigSummary: overrides.modeConfigSummary ?? 'time 30s',
  }
}

const defaultStreak: StreakData = {
  currentStreak: 1,
  longestStreak: 1,
  lastActiveDate: '2026-10-14',
}

// -------------------------------------------------------------
// Test 1: First completed test unlocks First Test
// -------------------------------------------------------------
console.log('\n--- Test 1: First completed test unlocks First Test ---')
const zeroRecords: CompletedTestRecord[] = []
const zeroResult = evaluateAchievementsFromRecords(zeroRecords, { currentStreak: 0, longestStreak: 0, lastActiveDate: null })
const firstTestZero = zeroResult.find((a) => a.id === 'first_test')
assert(firstTestZero?.unlocked === false, '0 tests completed does NOT unlock first_test')

const singleRecord = buildRecord({
  id: 't-1',
  wpm: 45,
  rawWpm: 48,
  accuracy: 94,
  timestamp: new Date('2026-10-14T10:00:00.000Z').getTime(),
})
const singleResult = evaluateAchievementsFromRecords([singleRecord], defaultStreak)
const firstTestSingle = singleResult.find((a) => a.id === 'first_test')
assert(firstTestSingle?.unlocked === true, '1 test completed unlocks first_test')
assert(firstTestSingle?.progress === 1, 'first_test progress is 1')

// -------------------------------------------------------------
// Test 2: Speed achievements unlock at correct thresholds
// -------------------------------------------------------------
console.log('\n--- Test 2: Speed achievements unlock thresholds ---')
function createSpeedRecord(wpm: number): CompletedTestRecord {
  return buildRecord({
    id: `speed-${wpm}`,
    wpm,
    rawWpm: wpm,
    accuracy: 95,
  })
}

// 49 WPM
const res49 = evaluateAchievementsFromRecords([createSpeedRecord(49)], defaultStreak)
assert(!res49.find((a) => a.id === 'speed_starter')?.unlocked, '49 WPM does NOT unlock speed_starter (requires 50)')

// 50 WPM
const res50 = evaluateAchievementsFromRecords([createSpeedRecord(50)], defaultStreak)
assert(res50.find((a) => a.id === 'speed_starter')?.unlocked === true, '50 WPM unlocks speed_starter')
assert(!res50.find((a) => a.id === 'speed_builder')?.unlocked, '50 WPM does NOT unlock speed_builder (requires 75)')

// 75 WPM
const res75 = evaluateAchievementsFromRecords([createSpeedRecord(75)], defaultStreak)
assert(res75.find((a) => a.id === 'speed_starter')?.unlocked === true, '75 WPM unlocks speed_starter')
assert(res75.find((a) => a.id === 'speed_builder')?.unlocked === true, '75 WPM unlocks speed_builder')
assert(!res75.find((a) => a.id === 'speed_master')?.unlocked, '75 WPM does NOT unlock speed_master (requires 100)')

// 100 WPM
const res100 = evaluateAchievementsFromRecords([createSpeedRecord(100)], defaultStreak)
assert(res100.find((a) => a.id === 'speed_master')?.unlocked === true, '100 WPM unlocks speed_master')
assert(!res100.find((a) => a.id === 'speed_legend')?.unlocked, '100 WPM does NOT unlock speed_legend (requires 125)')

// 125 WPM
const res125 = evaluateAchievementsFromRecords([createSpeedRecord(125)], defaultStreak)
assert(res125.find((a) => a.id === 'speed_legend')?.unlocked === true, '125 WPM unlocks speed_legend')

// -------------------------------------------------------------
// Test 3: Accuracy achievement requires at least 99%
// -------------------------------------------------------------
console.log('\n--- Test 3: Precision achievement requires at least 99% accuracy ---')
const acc98Record = buildRecord({
  id: 'acc-98',
  accuracy: 98.9,
})
const resAcc98 = evaluateAchievementsFromRecords([acc98Record], defaultStreak)
assert(!resAcc98.find((a) => a.id === 'precision')?.unlocked, '98.9% accuracy does NOT unlock Precision achievement')

const acc99Record = buildRecord({
  id: 'acc-99',
  accuracy: 99.0,
})
const resAcc99 = evaluateAchievementsFromRecords([acc99Record], defaultStreak)
assert(resAcc99.find((a) => a.id === 'precision')?.unlocked === true, '99.0% accuracy unlocks Precision achievement')

// Volume & Marathon check
const hundredTests: CompletedTestRecord[] = Array.from({ length: 100 }, (_, i) =>
  buildRecord({
    id: `test-${i}`,
    correctChars: 105,
    incorrectChars: 2,
    totalChars: 107,
  })
)
const res100Tests = evaluateAchievementsFromRecords(hundredTests, defaultStreak)
assert(res100Tests.find((a) => a.id === 'practice_habit')?.unlocked === true, '100 tests completed unlocks Practice Habit')
assert(res100Tests.find((a) => a.id === 'typing_marathon')?.unlocked === true, '10,700 characters typed unlocks Typing Marathon (>= 10,000 chars)')

// -------------------------------------------------------------
// Test 4: Reprocessing a test does not duplicate XP
// -------------------------------------------------------------
console.log('\n--- Test 4: Reprocessing a test does not duplicate XP ---')
const testRecordA = buildRecord({
  id: 'fixed-test-uuid-1',
  wpm: 80,
  rawWpm: 82,
  accuracy: 96,
  timestamp: new Date('2026-10-14T12:00:00.000Z').getTime(),
})
const xpRun1 = calculateTotalXpFromRecords([testRecordA])
const xpRun2 = calculateTotalXpFromRecords([testRecordA])
assert(xpRun1 === xpRun2, `Deduplicated reprocessing yields identical XP: ${xpRun1} XP`)

// Duplicate records with same ID in array
const duplicateArray = [testRecordA, { ...testRecordA }, { ...testRecordA }]
const xpDupRun = calculateTotalXpFromRecords(duplicateArray)
assert(xpDupRun === xpRun1, `Multiple identical test IDs are deduplicated: ${xpDupRun} XP == ${xpRun1} XP`)

// Check level calculation transparency
const level1_zero = calculateLevelFromXp(0)
assert(level1_zero.currentLevel === 1 && level1_zero.xpInCurrentLevel === 0 && level1_zero.xpToNextLevel === 300, '0 XP is Level 1, 300 XP to next level')

const level1_max = calculateLevelFromXp(299)
assert(level1_max.currentLevel === 1 && level1_max.xpInCurrentLevel === 299 && level1_max.xpToNextLevel === 1, '299 XP is Level 1 (299/300 XP)')

const level2 = calculateLevelFromXp(300)
assert(level2.currentLevel === 2 && level2.xpInCurrentLevel === 0 && level2.xpToNextLevel === 300, '300 XP is Level 2 (0/300 XP)')

const level3 = calculateLevelFromXp(750)
assert(level3.currentLevel === 3 && level3.xpInCurrentLevel === 150 && level3.xpToNextLevel === 150, '750 XP is Level 3 (150 / 300 XP in level, 150 to level 4)')

// -------------------------------------------------------------
// Test 5: Multiple tests on the same day count as one practice day
// -------------------------------------------------------------
console.log('\n--- Test 5: Multiple tests on the same day count as one practice day ---')
const sameDayTimestamps = [
  new Date('2026-10-14T02:15:00.000Z').getTime(),
  new Date('2026-10-14T08:30:00.000Z').getTime(),
  new Date('2026-10-14T21:45:00.000Z').getTime(),
]
const sameDayStreak = calculateStreaks(sameDayTimestamps, new Date('2026-10-14T22:00:00.000Z'))
assert(sameDayStreak.currentStreak === 1, `3 tests on the same UTC day count as current streak of 1 day (got ${sameDayStreak.currentStreak})`)
assert(sameDayStreak.longestStreak === 1, `Longest streak is 1 day (got ${sameDayStreak.longestStreak})`)

// Daily practice bonus test: only 1st test gets the +50 daily bonus
const xp1 = calculateSingleTestXp({ accuracy: 96 }, true)
const xp2 = calculateSingleTestXp({ accuracy: 96 }, false)
assert(xp1.dailyPracticeBonus === 50, '1st test on calendar day receives +50 daily practice bonus')
assert(xp2.dailyPracticeBonus === 0, '2nd test on same day receives 0 daily practice bonus')
assert(xp1.totalXpEarned === 50 + 25 + 50, `1st test with 96% accuracy gets 125 XP (50 base + 25 acc + 50 daily): got ${xp1.totalXpEarned}`)
assert(xp2.totalXpEarned === 50 + 25 + 0, `2nd test with 96% accuracy gets 75 XP (50 base + 25 acc + 0 daily): got ${xp2.totalXpEarned}`)

// -------------------------------------------------------------
// Test 6: Consecutive days update streaks correctly
// -------------------------------------------------------------
console.log('\n--- Test 6: Consecutive days update streaks correctly ---')
const consecutiveTimestamps = [
  new Date('2026-10-10T10:00:00.000Z').getTime(),
  new Date('2026-10-11T12:00:00.000Z').getTime(),
  new Date('2026-10-12T14:00:00.000Z').getTime(),
  new Date('2026-10-13T16:00:00.000Z').getTime(),
  new Date('2026-10-14T09:00:00.000Z').getTime(),
]
const consecutiveStreak = calculateStreaks(consecutiveTimestamps, new Date('2026-10-14T10:00:00.000Z'))
assert(consecutiveStreak.currentStreak === 5, `5 consecutive days yield current streak of 5 (got ${consecutiveStreak.currentStreak})`)
assert(consecutiveStreak.longestStreak === 5, `5 consecutive days yield longest streak of 5 (got ${consecutiveStreak.longestStreak})`)

// Check 7-day and 30-day streak achievement evaluation
const sevenDayStreakData: StreakData = { currentStreak: 7, longestStreak: 7, lastActiveDate: '2026-10-14' }
const sevenDayAch = evaluateAchievementsFromRecords([], sevenDayStreakData).find((a) => a.id === 'seven_day_streak')
assert(sevenDayAch?.unlocked === true, '7-day streak unlocks seven_day_streak achievement')

const thirtyDayStreakData: StreakData = { currentStreak: 30, longestStreak: 30, lastActiveDate: '2026-10-14' }
const thirtyDayAch = evaluateAchievementsFromRecords([], thirtyDayStreakData).find((a) => a.id === 'thirty_day_streak')
assert(thirtyDayAch?.unlocked === true, '30-day streak unlocks thirty_day_streak achievement')

// -------------------------------------------------------------
// Test 7: Missing a day breaks the current streak
// -------------------------------------------------------------
console.log('\n--- Test 7: Missing a day breaks current streak ---')
const brokenStreakTimestamps = [
  // 3-day streak in past
  new Date('2026-10-05T10:00:00.000Z').getTime(),
  new Date('2026-10-06T12:00:00.000Z').getTime(),
  new Date('2026-10-07T14:00:00.000Z').getTime(),
  // Gap between Oct 7 and Oct 14
  // Today's test on Oct 14
  new Date('2026-10-14T09:00:00.000Z').getTime(),
]
const brokenStreak = calculateStreaks(brokenStreakTimestamps, new Date('2026-10-14T10:00:00.000Z'))
assert(brokenStreak.currentStreak === 1, `After missing days, current streak resets to 1 on practice day (got ${brokenStreak.currentStreak})`)
assert(brokenStreak.longestStreak === 3, `Longest streak preserves the historical 3-day peak (got ${brokenStreak.longestStreak})`)

// If user hasn't practiced today or yesterday, current streak is 0
const lapsedStreak = calculateStreaks(
  consecutiveTimestamps.filter((t) => t < new Date('2026-10-14T00:00:00.000Z').getTime()),
  new Date('2026-10-16T10:00:00.000Z') // 2 days after Oct 13
)
assert(lapsedStreak.currentStreak === 0, `Lapsed streak (missed yesterday & today) drops to 0 (got ${lapsedStreak.currentStreak})`)
assert(lapsedStreak.longestStreak === 4, `Longest streak remains 4 (got ${lapsedStreak.longestStreak})`)

// -------------------------------------------------------------
// Test 8: UTC Timezone Strategy Consistency
// -------------------------------------------------------------
console.log('\n--- Test 8: UTC Timezone Strategy Consistency ---')
const dateIso = '2026-10-14T23:59:59.999Z'
const dateStr = toUtcDateString(dateIso)
assert(dateStr === '2026-10-14', `UTC date string is deterministic: ${dateStr}`)

console.log('\n======================================================')
console.log('🎉 ALL STAGE 12 GAMIFICATION VERIFICATION TESTS PASSED!')
console.log('======================================================\n')
