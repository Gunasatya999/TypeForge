/**
 * Stage 11 Global Leaderboard Verification Suite
 * Tests requirements 1-9 specified for TypeForge Stage 11.
 */
import fs from 'node:fs'
import path from 'node:path'
import {
  getCutoffForFilter,
  rankUserTestRecords,
} from '../src/services/leaderboardService'
import type { CompletedTestRecord } from '../src/types/stats'

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ Assertion FAILED: ${message}`)
    process.exit(1)
  }
  console.log(`✅ ${message}`)
}

console.log('\n--- TYPEFORGE STAGE 11: GLOBAL LEADERBOARD VERIFICATION SUITE ---\n')

// 1. Verify SQL Migration File for Leaderboard Exists and Contains Required Schema
const migrationPath = path.resolve(process.cwd(), 'supabase/migrations/003_leaderboard.sql')
assert(fs.existsSync(migrationPath), 'Migration file supabase/migrations/003_leaderboard.sql exists')

const sqlContent = fs.readFileSync(migrationPath, 'utf8')
assert(sqlContent.includes('CREATE OR REPLACE FUNCTION public.get_leaderboard'), 'SQL creates get_leaderboard RPC function')
assert(sqlContent.includes('SECURITY DEFINER'), 'RPC function uses SECURITY DEFINER')
assert(sqlContent.includes('SET search_path = public'), 'Search path is pinned to public')
assert(sqlContent.includes('idx_typing_tests_leaderboard'), 'Compound leaderboard index is defined')
assert(sqlContent.includes('GRANT EXECUTE ON FUNCTION public.get_leaderboard'), 'Execute granted to anon and authenticated roles')

// Verify No Private Information is Exposed
assert(!sqlContent.includes('email TEXT') && !sqlContent.includes('p.email'), 'RPC function does NOT select or expose email addresses')
assert(!sqlContent.includes('password'), 'RPC function does NOT select or expose password fields')
assert(!sqlContent.includes('service_role'), 'RPC function does NOT reference or expose service-role key')

// 2. Verify Period Filter Cutoff Calculations
const now = new Date()
const dailyCutoff = getCutoffForFilter('daily')
const weeklyCutoff = getCutoffForFilter('weekly')
const monthlyCutoff = getCutoffForFilter('monthly')
const allTimeCutoff = getCutoffForFilter('all_time')

assert(dailyCutoff !== null, 'Daily cutoff produces non-null timestamp')
assert(weeklyCutoff !== null, 'Weekly cutoff produces non-null timestamp')
assert(monthlyCutoff !== null, 'Monthly cutoff produces non-null timestamp')
assert(allTimeCutoff === null, 'All-time cutoff is null (no lower bound)')

assert(dailyCutoff! <= now.getTime(), 'Daily cutoff is in the past or present')
assert(weeklyCutoff! <= dailyCutoff!, 'Weekly cutoff is before or equal to daily cutoff')
assert(monthlyCutoff! <= dailyCutoff!, 'Monthly cutoff is before or equal to daily cutoff')

// 3. Verify Deterministic Ranking & Tie-Breaking Logic
const userA_Record1: CompletedTestRecord = {
  id: 'a1',
  timestamp: now.getTime() - 1000,
  wpm: 120,
  rawWpm: 125,
  accuracy: 98,
  correctChars: 600,
  incorrectChars: 12,
  totalChars: 612,
  durationSeconds: 60,
  mode: 'time',
  modeConfigSummary: 'time 60s',
}

const userB_Record1: CompletedTestRecord = {
  id: 'b1',
  timestamp: now.getTime() - 2000,
  wpm: 110,
  rawWpm: 115,
  accuracy: 99,
  correctChars: 550,
  incorrectChars: 5,
  totalChars: 555,
  durationSeconds: 60,
  mode: 'time',
  modeConfigSummary: 'time 60s',
}

const userC_Record1: CompletedTestRecord = {
  id: 'c1',
  timestamp: now.getTime() - 3000,
  wpm: 120, // Tied in Best WPM with userA
  rawWpm: 122,
  accuracy: 99, // Higher accuracy than userA (99 vs 98) -> should rank higher!
  correctChars: 600,
  incorrectChars: 6,
  totalChars: 606,
  durationSeconds: 60,
  mode: 'time',
  modeConfigSummary: 'time 60s',
}

const testMap = new Map<string, { username: string; displayName: string; avatarUrl: string | null; records: CompletedTestRecord[] }>()
testMap.set('user-a', { username: 'alice', displayName: 'Alice Typist', avatarUrl: null, records: [userA_Record1] })
testMap.set('user-b', { username: 'bob', displayName: 'Bob Fast', avatarUrl: null, records: [userB_Record1] })
testMap.set('user-c', { username: 'charlie', displayName: 'Charlie Precision', avatarUrl: null, records: [userC_Record1] })

const rankings = rankUserTestRecords(testMap, 'all_time')
assert(rankings.length === 3, 'All 3 users are ranked')

// Charlie has 120 WPM & 99% accuracy; Alice has 120 WPM & 98% accuracy
assert(rankings[0].userId === 'user-c', 'Tie-breaker: User with higher accuracy wins tie (Charlie is Rank 1)')
assert(rankings[0].rank === 1, 'Charlie is assigned Rank 1')
assert(rankings[1].userId === 'user-a', 'Alice is assigned Rank 2')
assert(rankings[1].rank === 2, 'Alice is assigned Rank 2')
assert(rankings[2].userId === 'user-b', 'Bob is assigned Rank 3 (110 WPM)')
assert(rankings[2].rank === 3, 'Bob is assigned Rank 3')

// 4. Verify Period Filtering Excludes Out-of-Period Tests
const oldRecord: CompletedTestRecord = {
  id: 'old1',
  timestamp: now.getTime() - 40 * 24 * 60 * 60 * 1000, // 40 days ago
  wpm: 150,
  rawWpm: 155,
  accuracy: 100,
  correctChars: 750,
  incorrectChars: 0,
  totalChars: 750,
  durationSeconds: 60,
  mode: 'time',
  modeConfigSummary: 'time 60s',
}

const oldMap = new Map<string, { username: string; displayName: string; avatarUrl: string | null; records: CompletedTestRecord[] }>()
oldMap.set('user-old', { username: 'veteran', displayName: 'Old Typist', avatarUrl: null, records: [oldRecord] })

const dailyResult = rankUserTestRecords(oldMap, 'daily')
assert(dailyResult.length === 0, 'Tests older than today are excluded from daily leaderboard')

const monthlyResult = rankUserTestRecords(oldMap, 'monthly')
assert(monthlyResult.length === 0, 'Tests from 40 days ago are excluded from monthly leaderboard')

const allTimeResult = rankUserTestRecords(oldMap, 'all_time')
assert(allTimeResult.length === 1 && allTimeResult[0].bestWpm === 150, 'Historical tests are included in all-time leaderboard')

// 5. Verify App Routes and Navigation
const appPath = path.resolve(process.cwd(), 'src/App.tsx')
const appContent = fs.readFileSync(appPath, 'utf8')
assert(appContent.includes('/leaderboard'), 'App.tsx defines route for /leaderboard')
assert(appContent.includes('LeaderboardPage'), 'App.tsx routes to LeaderboardPage')

const navbarPath = path.resolve(process.cwd(), 'src/components/layout/Navbar.tsx')
const navbarContent = fs.readFileSync(navbarPath, 'utf8')
assert(navbarContent.includes("href: '/leaderboard'"), 'Navbar links to /leaderboard')

const leaderboardPagePath = path.resolve(process.cwd(), 'src/pages/LeaderboardPage.tsx')
const leaderboardContent = fs.readFileSync(leaderboardPagePath, 'utf8')
assert(leaderboardContent.includes('TIME_FILTERS'), 'LeaderboardPage contains time filters')
assert(leaderboardContent.includes('fetchLeaderboard'), 'LeaderboardPage calls fetchLeaderboard service')
assert(leaderboardContent.includes('isCurrentUser'), 'LeaderboardPage highlights signed-in user row')

console.log('\n✨ ALL STAGE 11 GLOBAL LEADERBOARD VERIFICATION CHECKS PASSED!\n')
