import type { TestMode } from './typing'

export interface CompletedTestRecord {
  id: string
  timestamp: number // Epoch timestamp in ms
  wpm: number
  rawWpm: number
  accuracy: number
  correctChars: number
  incorrectChars: number
  totalChars: number
  durationSeconds: number
  mode: TestMode
  modeConfigSummary: string // e.g. "time 30s", "words 25", "quote (short)", "custom"
}

export interface WpmTrendPoint {
  testNumber: number
  date: string
  wpm: number
  rawWpm: number
}

export interface AccuracyTrendPoint {
  testNumber: number
  date: string
  accuracy: number
}

export interface DailyActivityPoint {
  date: string // YYYY-MM-DD
  dayLabel: string // Mon, Tue, etc.
  testCount: number
  durationSeconds: number
}

export interface AggregatedStats {
  bestWpm: number
  avgWpm: number
  bestAccuracy: number
  avgAccuracy: number
  totalTests: number
  totalPracticeTimeSeconds: number
  totalCharacters: number
  wpmTrend: WpmTrendPoint[]
  accuracyTrend: AccuracyTrendPoint[]
  activityByDay: DailyActivityPoint[]
  recentTests: CompletedTestRecord[]
}
