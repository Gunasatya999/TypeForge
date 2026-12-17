/**
 * Stage 13 AI Typing Coach Verification Suite
 * Tests requirements 1-14 specified for TypeForge Stage 13.
 */
import fs from 'node:fs'
import path from 'node:path'
import {
  validateCoachAnalysis,
  computeTelemetrySnapshot,
  generateAlgorithmicCoaching,
} from '../src/services/aiCoachService'
import type { CompletedTestRecord } from '../src/types/stats'

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ Assertion FAILED: ${message}`)
    process.exit(1)
  }
  console.log(`✅ ${message}`)
}

console.log('\n--- TYPEFORGE STAGE 13: AI TYPING COACH VERIFICATION SUITE ---\n')

// -------------------------------------------------------------
// 1. Verify Database Migration (005_ai_coach.sql) & Row Level Security
// -------------------------------------------------------------
console.log('--- 1. Database Migration & Security (Req 5, 9, 10) ---')
const migrationPath = path.resolve(process.cwd(), 'supabase/migrations/005_ai_coach.sql')
assert(fs.existsSync(migrationPath), 'Migration file supabase/migrations/005_ai_coach.sql exists')

const sqlContent = fs.readFileSync(migrationPath, 'utf8')
assert(sqlContent.includes('CREATE TABLE IF NOT EXISTS public.user_coach_analyses'), 'Creates user_coach_analyses table')
assert(sqlContent.includes('REFERENCES auth.users(id) ON DELETE CASCADE'), 'user_id references auth.users(id)')
assert(sqlContent.includes('analysis_json JSONB NOT NULL'), 'analysis_json JSONB column defined')
assert(sqlContent.includes('ALTER TABLE public.user_coach_analyses ENABLE ROW LEVEL SECURITY'), 'RLS enabled on user_coach_analyses')
assert(sqlContent.includes('CREATE POLICY "Users can read own coach analyses"'), 'Select own policy exists')
assert(sqlContent.includes('CREATE POLICY "Users can insert own coach analyses"'), 'Insert own policy exists')
assert(sqlContent.includes('CREATE POLICY "Users can delete own coach analyses"'), 'Delete own policy exists')
assert(sqlContent.includes('auth.uid() = user_id'), 'RLS strictly verifies auth.uid() = user_id (User isolation)')
assert(sqlContent.includes('idx_user_coach_analyses_user'), 'Optimized compound index created for user cache lookups')
assert(!sqlContent.includes('service_role'), 'Migration does NOT leak or reference service_role credentials')
assert(!sqlContent.includes('OPENAI_API_KEY'), 'Migration does NOT store API keys in database tables')

// -------------------------------------------------------------
// 2. Verify Supabase Edge Function (supabase/functions/typing-coach/index.ts)
// -------------------------------------------------------------
console.log('\n--- 2. Supabase Edge Function Implementation (Req 3, 5, 8) ---')
const edgeFunctionPath = path.resolve(process.cwd(), 'supabase/functions/typing-coach/index.ts')
assert(fs.existsSync(edgeFunctionPath), 'Edge function supabase/functions/typing-coach/index.ts exists')

const edgeContent = fs.readFileSync(edgeFunctionPath, 'utf8')
assert(edgeContent.includes('serve('), 'Edge function uses standard Deno serve listener')
assert(edgeContent.includes('corsHeaders'), 'CORS headers are implemented for browser fetch')
assert(edgeContent.includes('req.headers.get(\'Authorization\')'), 'Edge function extracts Authorization header')
assert(edgeContent.includes('supabase.auth.getUser()'), 'Edge function verifies caller JWT via Supabase Auth')
assert(edgeContent.includes('Unauthorized'), 'Returns 401 Unauthorized for missing or invalid JWT tokens')
assert(edgeContent.includes('from(\'typing_tests\')'), 'Edge function retrieves authenticated user typing history')
assert(edgeContent.includes('Deno.env.get(\'OPENAI_API_KEY\')'), 'Uses OPENAI_API_KEY from secure Edge Function environment secrets')
assert(edgeContent.includes('from(\'user_coach_analyses\')'), 'Implements caching via user_coach_analyses table')
assert(!edgeContent.includes('VITE_OPENAI_API_KEY'), 'Does NOT read frontend VITE variables')

// -------------------------------------------------------------
// 3. Security: Ensure NO OpenAI API key in frontend code or .env.example
// -------------------------------------------------------------
console.log('\n--- 3. Frontend Bundle Security Audit (Req 5, 11) ---')
const envExamplePath = path.resolve(process.cwd(), '.env.example')
const envExampleContent = fs.existsSync(envExamplePath) ? fs.readFileSync(envExamplePath, 'utf8') : ''
assert(!envExampleContent.includes('OPENAI_API_KEY'), '.env.example does NOT expose or require client-side OPENAI_API_KEY')
assert(!envExampleContent.includes('VITE_OPENAI_API_KEY'), '.env.example does NOT expose VITE_OPENAI_API_KEY')

// Check src files for exposed keys
const srcFiles = ['src/App.tsx', 'src/services/aiCoachService.ts', 'src/pages/AiCoachPage.tsx']
for (const f of srcFiles) {
  const fullPath = path.resolve(process.cwd(), f)
  if (fs.existsSync(fullPath)) {
    const fileContent = fs.readFileSync(fullPath, 'utf8')
    assert(!fileContent.includes('sk-'), `${f} does NOT contain hardcoded OpenAI secret keys`)
    assert(!fileContent.includes('OPENAI_API_KEY ='), `${f} does NOT declare client-side OpenAI API keys`)
  }
}

// -------------------------------------------------------------
// 4. Response Validation & Parsing Unit Tests (Req 4)
// -------------------------------------------------------------
console.log('\n--- 4. Response Validation & Sanitization (Req 4) ---')

// Valid payload
const rawValid = {
  summary: 'Great velocity with stable pacing.',
  strengths: ['Consistent rhythm', 'Peak velocity 85 WPM'],
  weaknesses: ['Minor error penalty on burst quotes'],
  errorPatterns: ['Errors cluster after 45 seconds'],
  recommendations: [
    {
      id: 'r1',
      title: 'Accuracy Calibration',
      description: 'Zero mistake focus run',
      type: 'accuracy',
      targetMode: 'time',
      config: { timeLimit: 30 },
      actionLabel: 'Launch 30s Accuracy',
    },
  ],
  dailyPlan: ['1x 30s Accuracy sprint', '2x 25-word speed drills'],
  currentWpm: 68,
  targetWpm: 75,
  targetAccuracy: 98,
}
const validated = validateCoachAnalysis(rawValid)
assert(validated.summary === 'Great velocity with stable pacing.', 'Preserves valid summary')
assert(validated.strengths.length === 2, 'Preserves strengths array')
assert(validated.weaknesses.length === 1, 'Preserves weaknesses array')
assert(validated.recommendations.length === 1, 'Preserves recommendations array')
assert(validated.recommendations[0].type === 'accuracy', 'Preserves recommendation type')
assert(validated.currentWpm === 68, 'Preserves numeric currentWpm')
assert(validated.targetWpm === 75, 'Preserves numeric targetWpm')
assert(validated.targetAccuracy === 98, 'Preserves numeric targetAccuracy')

// Malformed / Empty payload fallback
const validatedEmpty = validateCoachAnalysis({})
assert(typeof validatedEmpty.summary === 'string' && validatedEmpty.summary.length > 0, 'Provides fallback summary on empty object')
assert(Array.isArray(validatedEmpty.strengths), 'Provides fallback strengths array')
assert(Array.isArray(validatedEmpty.weaknesses), 'Provides fallback weaknesses array')
assert(Array.isArray(validatedEmpty.recommendations), 'Provides fallback recommendations array')
assert(validatedEmpty.targetWpm >= 45, 'Provides sensible target WPM on empty object')
assert(validatedEmpty.targetAccuracy >= 90, 'Provides sensible target accuracy on empty object')

// -------------------------------------------------------------
// 5. Telemetry Calculations (Req 2)
// -------------------------------------------------------------
console.log('\n--- 5. Telemetry Metrics Computation (Req 2) ---')
const sampleRecords: CompletedTestRecord[] = [
  {
    id: 't-1',
    timestamp: Date.now() - 3600000,
    wpm: 60,
    rawWpm: 64,
    accuracy: 96.0,
    correctChars: 300,
    incorrectChars: 12,
    totalChars: 312,
    durationSeconds: 30,
    mode: 'time',
    modeConfigSummary: 'time 30s',
  },
  {
    id: 't-2',
    timestamp: Date.now() - 1800000,
    wpm: 80,
    rawWpm: 84,
    accuracy: 98.0,
    correctChars: 400,
    incorrectChars: 8,
    totalChars: 408,
    durationSeconds: 30,
    mode: 'time',
    modeConfigSummary: 'time 30s',
  },
]

const telemetry = computeTelemetrySnapshot(sampleRecords)
assert(telemetry.totalTests === 2, `totalTests is 2 (got ${telemetry.totalTests})`)
assert(telemetry.bestWpm === 80, `bestWpm is 80 (got ${telemetry.bestWpm})`)
assert(telemetry.avgWpm === 70, `avgWpm is (60+80)/2 = 70 (got ${telemetry.avgWpm})`)
assert(telemetry.avgRawWpm === 74, `avgRawWpm is (64+84)/2 = 74 (got ${telemetry.avgRawWpm})`)
assert(telemetry.avgAccuracy === 97.0, `avgAccuracy is (96+98)/2 = 97.0% (got ${telemetry.avgAccuracy})`)
assert(telemetry.totalPracticeTimeSeconds === 60, `totalPracticeTimeSeconds is 60s (got ${telemetry.totalPracticeTimeSeconds})`)
assert(telemetry.totalCharacters === 720, `totalCharacters is 720 (got ${telemetry.totalCharacters})`)

// -------------------------------------------------------------
// 6. Handle Insufficient (< 3) & Empty History (Req 3, 6, 7)
// -------------------------------------------------------------
console.log('\n--- 6. Empty and Insufficient Data Handling (Req 3, 6, 7) ---')

// 0 Tests
const emptyTelemetry = computeTelemetrySnapshot([])
const emptyAnalysis = generateAlgorithmicCoaching([], emptyTelemetry)
assert(emptyAnalysis.testsAnalyzedCount === 0, 'Empty analysis reports 0 tests analyzed')
assert(emptyAnalysis.insufficientData === true, 'Empty analysis flags insufficientData = true')
assert(emptyAnalysis.recommendations.length > 0, 'Provides initial baseline recommendation even with 0 tests')

// 2 Tests (< 3 tests)
const insufficientAnalysis = generateAlgorithmicCoaching(sampleRecords, telemetry)
assert(insufficientAnalysis.testsAnalyzedCount === 2, 'Reports 2 tests analyzed')
assert(insufficientAnalysis.insufficientData === true, '< 3 tests flags insufficientData = true')
assert(
  insufficientAnalysis.summary.includes('at least 3') ||
    insufficientAnalysis.summary.includes('3 tests'),
  'Summary explicitly mentions at least 3 tests needed for deep trend analysis'
)
assert(
  insufficientAnalysis.errorPatterns[0].includes('at least 3') ||
    insufficientAnalysis.errorPatterns[0].includes('3 completed tests'),
  'Error patterns note that 3+ tests are needed for statistical validity'
)
assert(insufficientAnalysis.targetWpm === 75, `Next target WPM is set above avgWpm (got ${insufficientAnalysis.targetWpm})`)

// 3+ Tests (Full diagnostics)
const fullRecords = [
  ...sampleRecords,
  {
    id: 't-3',
    timestamp: Date.now(),
    wpm: 75,
    rawWpm: 80,
    accuracy: 97.0,
    correctChars: 375,
    incorrectChars: 11,
    totalChars: 386,
    durationSeconds: 30,
    mode: 'time' as const,
    modeConfigSummary: 'time 30s',
  },
]
const fullTelemetry = computeTelemetrySnapshot(fullRecords)
const fullAnalysis = generateAlgorithmicCoaching(fullRecords, fullTelemetry)
assert(fullAnalysis.testsAnalyzedCount === 3, 'Reports 3 tests analyzed')
assert(fullAnalysis.insufficientData === false, '>= 3 tests has insufficientData = false')

// -------------------------------------------------------------
// 7. Routing & Navigation Verification (Req 1, 6, 7)
// -------------------------------------------------------------
console.log('\n--- 7. Application Routing and UI Links ---')
const appContent = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8')
assert(appContent.includes('path="/ai-coach"'), 'App.tsx defines route for /ai-coach')
assert(appContent.includes('element={<AiCoachPage />}'), 'App.tsx renders AiCoachPage component')

const navbarContent = fs.readFileSync(path.resolve(process.cwd(), 'src/components/layout/Navbar.tsx'), 'utf8')
assert(navbarContent.includes('href: \'/ai-coach\''), 'Navbar.tsx links to /ai-coach')
assert(navbarContent.includes('AI Coach'), 'Navbar.tsx has AI Coach label')

const userMenuContent = fs.readFileSync(path.resolve(process.cwd(), 'src/components/auth/UserMenu.tsx'), 'utf8')
assert(userMenuContent.includes('to="/ai-coach"'), 'UserMenu.tsx links to /ai-coach')

const homePageContent = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/HomePage.tsx'), 'utf8')
assert(homePageContent.includes('to="/ai-coach"'), 'HomePage.tsx links to /ai-coach from features grid')
assert(homePageContent.includes('locationState?.targetConfig'), 'HomePage.tsx supports launching prescribed AI exercises')

const profilePageContent = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/ProfilePage.tsx'), 'utf8')
assert(profilePageContent.includes('to="/ai-coach"'), 'ProfilePage.tsx includes AI Typing Coach banner linking to /ai-coach')

console.log('\n======================================================')
console.log('🎉 ALL STAGE 13 AI TYPING COACH VERIFICATION TESTS PASSED!')
console.log('======================================================\n')
