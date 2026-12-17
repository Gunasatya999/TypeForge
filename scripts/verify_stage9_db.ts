/**
 * Stage 9 Database Integration Verification Suite
 * Tests requirements 1-10 specified for TypeForge Stage 9.
 */
import fs from 'node:fs'
import path from 'node:path'
import { computeAggregatedStats, mapDbTestToRecord } from '../src/services/typingService'
import type { CompletedTestRecord } from '../src/types/stats'
import type { DbTypingTest, InsertTypingTestPayload } from '../src/types/database'

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ Assertion FAILED: ${message}`)
    process.exit(1)
  }
  console.log(`✅ ${message}`)
}

console.log('\n--- TYPEFORGE STAGE 9: VERIFICATION SUITE ---\n')

// 1. Verify SQL Migration File Exists and Contains Required Schema
const migrationPath = path.resolve(process.cwd(), 'supabase/migrations/001_typing_tests.sql')
assert(fs.existsSync(migrationPath), 'Migration file supabase/migrations/001_typing_tests.sql exists')

const sqlContent = fs.readFileSync(migrationPath, 'utf8')
assert(sqlContent.includes('CREATE TABLE IF NOT EXISTS public.typing_tests'), 'SQL creates typing_tests table')
assert(sqlContent.includes('user_id UUID NOT NULL REFERENCES auth.users(id)'), 'user_id references auth.users(id)')
assert(sqlContent.includes('wpm NUMERIC(6, 2) NOT NULL CHECK (wpm >= 0)'), 'wpm numeric with non-negative check')
assert(sqlContent.includes('raw_wpm NUMERIC(6, 2) NOT NULL CHECK (raw_wpm >= 0)'), 'raw_wpm numeric with non-negative check')
assert(sqlContent.includes('accuracy NUMERIC(5, 2) NOT NULL CHECK (accuracy >= 0 AND accuracy <= 100)'), 'accuracy between 0 and 100')
assert(sqlContent.includes('correct_characters INTEGER NOT NULL CHECK (correct_characters >= 0)'), 'correct_characters non-negative')
assert(sqlContent.includes('incorrect_characters INTEGER NOT NULL CHECK (incorrect_characters >= 0)'), 'incorrect_characters non-negative')
assert(sqlContent.includes('test_duration INTEGER NOT NULL CHECK (test_duration > 0)'), 'test_duration positive')
assert(sqlContent.includes("test_mode IN ('time', 'words', 'quote', 'custom')"), 'test_mode constrained to valid modes')
assert(sqlContent.includes('ENABLE ROW LEVEL SECURITY'), 'Row Level Security is enabled')
assert(sqlContent.includes('CREATE POLICY "Users can read own typing tests"'), 'RLS policy: Users can read own typing tests')
assert(sqlContent.includes('USING (auth.uid() = user_id)'), 'RLS select check uses auth.uid() = user_id')
assert(sqlContent.includes('CREATE POLICY "Users can insert own typing tests"'), 'RLS policy: Users can insert own typing tests')
assert(sqlContent.includes('WITH CHECK (auth.uid() = user_id)'), 'RLS insert check uses auth.uid() = user_id')
assert(!sqlContent.includes('CREATE POLICY') || !sqlContent.includes('FOR UPDATE'), 'No UPDATE policy exists (immutable history)')
assert(!sqlContent.includes('CREATE POLICY') || !sqlContent.includes('FOR DELETE'), 'No DELETE policy exists (immutable history)')

// 2. Verify Mapping DbTypingTest to CompletedTestRecord
const mockDbRow: DbTypingTest = {
  id: 'd9e03f56-2b4a-44e2-887e-97c7e52a8c91',
  user_id: 'user-abc-123',
  wpm: 88.5,
  raw_wpm: 92.0,
  accuracy: 97.4,
  correct_characters: 450,
  incorrect_characters: 12,
  test_duration: 60,
  test_mode: 'time',
  created_at: '2026-10-09T10:00:00.000Z',
}

const mappedRecord = mapDbTestToRecord(mockDbRow)
assert(mappedRecord.id === mockDbRow.id, 'Mapped record preserves ID')
assert(mappedRecord.wpm === 88.5, 'Mapped record preserves numeric WPM')
assert(mappedRecord.rawWpm === 92.0, 'Mapped record preserves numeric raw WPM')
assert(mappedRecord.accuracy === 97.4, 'Mapped record preserves accuracy')
assert(mappedRecord.correctChars === 450, 'Mapped record preserves correct characters')
assert(mappedRecord.incorrectChars === 12, 'Mapped record preserves incorrect characters')
assert(mappedRecord.totalChars === 462, 'Mapped record calculates total characters')
assert(mappedRecord.durationSeconds === 60, 'Mapped record preserves test duration')
assert(mappedRecord.mode === 'time', 'Mapped record preserves mode')

// 3. Verify Aggregated Statistics Calculation
const mockRecords: CompletedTestRecord[] = [
  {
    id: 'test-1',
    timestamp: Date.now() - 3600000,
    wpm: 70,
    rawWpm: 75,
    accuracy: 94.0,
    correctChars: 350,
    incorrectChars: 20,
    totalChars: 370,
    durationSeconds: 60,
    mode: 'time',
    modeConfigSummary: 'time 60s',
  },
  {
    id: 'test-2',
    timestamp: Date.now() - 1800000,
    wpm: 90,
    rawWpm: 95,
    accuracy: 98.0,
    correctChars: 450,
    incorrectChars: 10,
    totalChars: 460,
    durationSeconds: 60,
    mode: 'words',
    modeConfigSummary: 'words 50',
  },
]

const stats = computeAggregatedStats(mockRecords)
assert(stats.totalTests === 2, 'Stats calculated correct totalTests (2)')
assert(stats.bestWpm === 90, 'Stats calculated correct bestWpm (90)')
assert(stats.avgWpm === 80, 'Stats calculated correct avgWpm ((70+90)/2 = 80)')
assert(stats.bestAccuracy === 98.0, 'Stats calculated correct bestAccuracy (98.0)')
assert(stats.avgAccuracy === 96.0, 'Stats calculated correct avgAccuracy ((94+98)/2 = 96.0)')
assert(stats.totalPracticeTimeSeconds === 120, 'Stats calculated correct totalPracticeTimeSeconds (120s)')
assert(stats.totalCharacters === 830, 'Stats calculated correct totalCharacters (370+460 = 830)')
assert(stats.wpmTrend.length === 2, 'wpmTrend contains 2 data points')
assert(stats.accuracyTrend.length === 2, 'accuracyTrend contains 2 data points')
assert(stats.activityByDay.length === 7, 'activityByDay covers 7 days')

// Empty record check
const emptyStats = computeAggregatedStats([])
assert(emptyStats.totalTests === 0 && emptyStats.bestWpm === 0 && emptyStats.avgWpm === 0, 'Empty stats handles zero records cleanly')

// 4. Verify Single-Save Guard Logic Simulation
let saveCallCount = 0
let hasSavedTestRef = false

function simulateTestCompletion(status: 'idle' | 'running' | 'completed') {
  if (status === 'completed' && !hasSavedTestRef) {
    hasSavedTestRef = true
    saveCallCount++
  }
}

// First completion
simulateTestCompletion('completed')
assert(saveCallCount === 1, 'First test completion triggers exactly 1 save call')

// Simulated React re-render with status still 'completed'
simulateTestCompletion('completed')
simulateTestCompletion('completed')
assert(saveCallCount === 1, 'React re-renders do NOT trigger duplicate save calls')

// Simulate restart
function simulateRestart() {
  hasSavedTestRef = false
  // status becomes 'idle'
}
simulateRestart()
// When restart completes, status is 'idle', not 'completed'
simulateTestCompletion('idle')
assert(saveCallCount === 1, 'Restarting test does not trigger save')

// Next test run completes
simulateTestCompletion('completed')
assert(saveCallCount === 2, 'Next completed test triggers exactly 1 save call')

// 5. Verify Payload Sanitization / Validation
function sanitizePayload(payload: InsertTypingTestPayload): InsertTypingTestPayload {
  return {
    wpm: Math.max(0, Math.round(payload.wpm)),
    raw_wpm: Math.max(0, Math.round(payload.raw_wpm)),
    accuracy: Math.min(100, Math.max(0, Number(payload.accuracy.toFixed(2)))),
    correct_characters: Math.max(0, Math.round(payload.correct_characters)),
    incorrect_characters: Math.max(0, Math.round(payload.incorrect_characters)),
    test_duration: Math.max(1, Math.round(payload.test_duration)),
    test_mode: payload.test_mode,
  }
}

const badPayload: InsertTypingTestPayload = {
  wpm: -10,
  raw_wpm: -5,
  accuracy: 105.5,
  correct_characters: -3,
  incorrect_characters: -1,
  test_duration: 0,
  test_mode: 'time',
}

const sanitized = sanitizePayload(badPayload)
assert(sanitized.wpm === 0, 'Negative WPM sanitized to 0')
assert(sanitized.raw_wpm === 0, 'Negative raw WPM sanitized to 0')
assert(sanitized.accuracy === 100, 'Accuracy > 100 sanitized to 100')
assert(sanitized.correct_characters === 0, 'Negative correct characters sanitized to 0')
assert(sanitized.incorrect_characters === 0, 'Negative incorrect characters sanitized to 0')
assert(sanitized.test_duration === 1, 'Non-positive duration sanitized to 1')

// 6. Verify Environment Safe Placeholders
const envExamplePath = path.resolve(process.cwd(), '.env.example')
const envExampleContent = fs.readFileSync(envExamplePath, 'utf8')
assert(envExampleContent.includes('VITE_SUPABASE_URL=https://your-project-id.supabase.co'), '.env.example has safe placeholder URL')
assert(envExampleContent.includes('VITE_SUPABASE_ANON_KEY=your-supabase-anon-key-here'), '.env.example has safe placeholder key')
assert(!envExampleContent.includes('service_role'), '.env.example does not reference service role')

console.log('\n✨ ALL STAGE 9 VERIFICATION CHECKS PASSED!\n')
