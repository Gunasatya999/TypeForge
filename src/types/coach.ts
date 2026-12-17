import type { TestMode, TimeOption, WordsOption, QuoteLengthOption } from './typing'

export type CoachRecommendationType = 'accuracy' | 'speed' | 'endurance' | 'vocabulary'

export interface CoachExerciseConfig {
  timeLimit?: TimeOption
  wordCount?: WordsOption
  quoteLength?: QuoteLengthOption
  customText?: string
}

export interface CoachRecommendation {
  id: string
  title: string
  description: string
  type: CoachRecommendationType
  targetMode: TestMode
  config: CoachExerciseConfig
  actionLabel: string
}

export interface CoachAnalysis {
  summary: string
  strengths: string[]
  weaknesses: string[]
  errorPatterns: string[]
  recommendations: CoachRecommendation[]
  dailyPlan: string[]
  currentWpm: number
  targetWpm: number
  targetAccuracy: number
  insufficientData?: boolean
  testsAnalyzedCount: number
  isCached: boolean
  analyzedAt: string
  modelUsed: string
}

export interface CoachTelemetrySnapshot {
  totalTests: number
  avgWpm: number
  bestWpm: number
  avgRawWpm: number
  avgAccuracy: number
  totalPracticeTimeSeconds: number
  totalCharacters: number
}

export interface CoachServiceResponse {
  success: boolean
  data?: CoachAnalysis
  telemetry?: CoachTelemetrySnapshot
  error?: string
}
