import { supabase, isSupabaseConfigured } from '../lib/supabase'
import type { CompletedTestRecord } from '../types/stats'
import type {
  CoachAnalysis,
  CoachTelemetrySnapshot,
  CoachServiceResponse,
  CoachRecommendation,
} from '../types/coach'
import { getTestRecords } from './statsService'
import { fetchUserTestHistory, mapDbTestToRecord } from './typingService'

// In-flight request lock to prevent duplicate concurrent calls
let isRequestInProgress = false

/**
 * Validates and sanitizes a raw CoachAnalysis payload.
 */
export function validateCoachAnalysis(raw: any): CoachAnalysis {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Analysis response is empty or not an object.')
  }

  const summary = typeof raw.summary === 'string' && raw.summary.trim()
    ? raw.summary.trim()
    : 'Performance evaluation completed successfully.'

  const strengths = Array.isArray(raw.strengths)
    ? raw.strengths.filter((s: unknown) => typeof s === 'string' && s.trim().length > 0)
    : []

  const weaknesses = Array.isArray(raw.weaknesses)
    ? raw.weaknesses.filter((w: unknown) => typeof w === 'string' && w.trim().length > 0)
    : []

  const errorPatterns = Array.isArray(raw.errorPatterns)
    ? raw.errorPatterns.filter((e: unknown) => typeof e === 'string' && e.trim().length > 0)
    : []

  const recommendations: CoachRecommendation[] = Array.isArray(raw.recommendations)
    ? raw.recommendations.map((r: any, idx: number) => ({
        id: String(r.id || `rec-${idx + 1}`),
        title: String(r.title || `Exercise ${idx + 1}`),
        description: String(r.description || 'Targeted typing practice session'),
        type: ['accuracy', 'speed', 'endurance', 'vocabulary'].includes(r.type)
          ? r.type
          : 'speed',
        targetMode: ['time', 'words', 'quote', 'custom'].includes(r.targetMode)
          ? r.targetMode
          : 'time',
        config: r.config && typeof r.config === 'object' ? r.config : { timeLimit: 30 },
        actionLabel: String(r.actionLabel || 'Start Exercise'),
      }))
    : []

  const dailyPlan = Array.isArray(raw.dailyPlan)
    ? raw.dailyPlan.filter((p: unknown) => typeof p === 'string' && p.trim().length > 0)
    : []

  const currentWpm = typeof raw.currentWpm === 'number' && !isNaN(raw.currentWpm)
    ? Math.max(0, Math.round(raw.currentWpm))
    : 0

  const targetWpm = typeof raw.targetWpm === 'number' && !isNaN(raw.targetWpm)
    ? Math.max(currentWpm + 1, Math.round(raw.targetWpm))
    : Math.max(currentWpm + 5, 45)

  const targetAccuracy = typeof raw.targetAccuracy === 'number' && !isNaN(raw.targetAccuracy)
    ? Math.min(100, Math.max(90, Math.round(raw.targetAccuracy)))
    : 98

  return {
    summary,
    strengths,
    weaknesses,
    errorPatterns,
    recommendations,
    dailyPlan,
    currentWpm,
    targetWpm,
    targetAccuracy,
    insufficientData: Boolean(raw.insufficientData),
    testsAnalyzedCount: typeof raw.testsAnalyzedCount === 'number' ? raw.testsAnalyzedCount : 0,
    isCached: Boolean(raw.isCached),
    analyzedAt: raw.analyzedAt || new Date().toISOString(),
    modelUsed: raw.modelUsed || 'typeforge-ai',
  }
}

/**
 * Computes telemetry metrics from an array of CompletedTestRecords.
 */
export function computeTelemetrySnapshot(records: CompletedTestRecord[]): CoachTelemetrySnapshot {
  if (!records || records.length === 0) {
    return {
      totalTests: 0,
      avgWpm: 0,
      bestWpm: 0,
      avgRawWpm: 0,
      avgAccuracy: 0,
      totalPracticeTimeSeconds: 0,
      totalCharacters: 0,
    }
  }

  const count = records.length
  const avgWpm = Math.round(records.reduce((acc, r) => acc + r.wpm, 0) / count)
  const bestWpm = Math.round(Math.max(...records.map((r) => r.wpm)))
  const avgRawWpm = Math.round(records.reduce((acc, r) => acc + r.rawWpm, 0) / count)
  const avgAccuracy = Number((records.reduce((acc, r) => acc + r.accuracy, 0) / count).toFixed(1))
  const totalPracticeTimeSeconds = records.reduce((acc, r) => acc + r.durationSeconds, 0)
  const totalCharacters = records.reduce((acc, r) => acc + r.totalChars, 0)

  return {
    totalTests: count,
    avgWpm,
    bestWpm,
    avgRawWpm,
    avgAccuracy,
    totalPracticeTimeSeconds,
    totalCharacters,
  }
}

/**
 * Generates an algorithmic diagnostic assessment when offline or before edge function deployment.
 */
export function generateAlgorithmicCoaching(
  _records: CompletedTestRecord[],
  telemetry: CoachTelemetrySnapshot
): CoachAnalysis {
  const { totalTests, avgWpm, bestWpm, avgRawWpm, avgAccuracy } = telemetry

  if (totalTests === 0) {
    return {
      summary: 'No completed typing sessions recorded yet. Complete at least one test in the Typing Arena to generate your AI coaching assessment.',
      strengths: [],
      weaknesses: [],
      errorPatterns: [],
      recommendations: [
        {
          id: 'rec-init-1',
          title: 'Initial Benchmark Sprint',
          description: 'Establish your baseline speed and accuracy with a standard 30-second timed run.',
          type: 'speed',
          targetMode: 'time',
          config: { timeLimit: 30 },
          actionLabel: 'Launch 30s Baseline Test',
        },
      ],
      dailyPlan: ['Complete 3 tests in the interactive arena to unlock full AI diagnostic insights.'],
      currentWpm: 0,
      targetWpm: 40,
      targetAccuracy: 95,
      insufficientData: true,
      testsAnalyzedCount: 0,
      isCached: false,
      analyzedAt: new Date().toISOString(),
      modelUsed: 'typeforge-heuristics-engine',
    }
  }

  const isInsufficient = totalTests < 3
  const targetWpm = Math.max(avgWpm + 5, 45)
  const targetAccuracy = Math.min(Math.max(Math.round(avgAccuracy + 1), 96), 99)
  const penalty = avgRawWpm - avgWpm

  const strengths: string[] = []
  if (avgAccuracy >= 97) {
    strengths.push(`High precision discipline: ${avgAccuracy}% average accuracy across ${totalTests} test(s).`)
  } else if (avgAccuracy >= 94) {
    strengths.push(`Stable typing accuracy foundation at ${avgAccuracy}%.`)
  }
  if (bestWpm > avgWpm + 8) {
    strengths.push(`Demonstrated burst velocity reaching ${bestWpm} WPM peak (+${bestWpm - avgWpm} WPM above average).`)
  } else {
    strengths.push(`Consistent pacing across ${totalTests} completed session(s).`)
  }

  const weaknesses: string[] = []
  if (avgAccuracy < 95) {
    weaknesses.push(`Accuracy volatility (${avgAccuracy}%) indicates premature rushing before finger placement settles.`)
  }
  if (penalty >= 5) {
    weaknesses.push(`Error penalty gap of ${penalty} WPM between gross velocity (${avgRawWpm} WPM) and net output (${avgWpm} WPM).`)
  } else {
    weaknesses.push(`Rhythm drop-off during extended typing blocks over 60 seconds.`)
  }

  const errorPatterns: string[] = isInsufficient
    ? ['Detailed error pattern modeling requires at least 3 completed tests for statistical validity.']
    : [
        penalty >= 6
          ? `High error penalty clustering: ${penalty} WPM lost to correction cycles.`
          : 'Low error clustering; keystrokes are evenly distributed.',
      ]

  const recommendations: CoachRecommendation[] = [
    {
      id: 'rec-acc-1',
      title: 'Precision Calibration Sprint',
      description: 'Prioritize 100% correct keystrokes over speed to solidify neuromuscular muscle memory.',
      type: 'accuracy',
      targetMode: 'time',
      config: { timeLimit: 30 },
      actionLabel: 'Launch 30s Accuracy Test',
    },
    {
      id: 'rec-spd-1',
      title: 'Velocity Threshold Sprint',
      description: `Push finger cadence towards the ${targetWpm} WPM target milestone.`,
      type: 'speed',
      targetMode: 'words',
      config: { wordCount: 25 },
      actionLabel: 'Launch 25-Word Burst',
    },
    {
      id: 'rec-end-1',
      title: 'Aerobic Typing Endurance',
      description: 'Maintain pacing and rhythmic typing across an extended 60-second test.',
      type: 'endurance',
      targetMode: 'time',
      config: { timeLimit: 60 },
      actionLabel: 'Launch 60s Endurance Run',
    },
  ]

  const dailyPlan = [
    'Warm up with 1x 30s Accuracy session focusing strictly on zero error penalties.',
    `Execute 2x 25-word speed sprints targeting ${targetWpm} WPM.`,
    'Finish with 1x 60s endurance run to solidify rhythmic consistency.',
  ]

  return {
    summary: isInsufficient
      ? `You have completed ${totalTests} test(s). Complete at least 3 tests for full trend analysis. Current baseline is ${avgWpm} WPM with ${avgAccuracy}% accuracy.`
      : `Performance assessment across ${totalTests} sessions: You average ${avgWpm} WPM (Peak: ${bestWpm} WPM) with ${avgAccuracy}% accuracy. Focus on narrowing the ${penalty} WPM correction gap.`,
    strengths,
    weaknesses,
    errorPatterns,
    recommendations,
    dailyPlan,
    currentWpm: avgWpm,
    targetWpm,
    targetAccuracy,
    insufficientData: isInsufficient,
    testsAnalyzedCount: totalTests,
    isCached: false,
    analyzedAt: new Date().toISOString(),
    modelUsed: 'typeforge-heuristics-engine',
  }
}

/**
 * Fetches the latest cached AI Coach analysis from the database.
 */
export async function fetchLatestCachedAnalysis(userId?: string): Promise<CoachAnalysis | null> {
  if (!isSupabaseConfigured || !userId) {
    return null
  }

  try {
    const { data, error } = await supabase
      .from('user_coach_analyses')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error || !data || !data.analysis_json) {
      return null
    }

    return {
      ...validateCoachAnalysis(data.analysis_json),
      isCached: true,
      analyzedAt: data.created_at,
      modelUsed: data.model_used,
    }
  } catch {
    return null
  }
}

/**
 * Main coordinator service to fetch or generate AI Typing Coach analysis.
 * Implements request deduplication, Supabase Edge Function invocation,
 * database caching, and graceful offline fallback.
 */
export async function fetchCoachAnalysis(options?: {
  forceRefresh?: boolean
  userId?: string
}): Promise<CoachServiceResponse> {
  if (isRequestInProgress) {
    return {
      success: false,
      error: 'An AI analysis is already currently in progress. Please wait a moment.',
    }
  }

  isRequestInProgress = true

  try {
    // 1. Gather User Test Telemetry
    let records: CompletedTestRecord[] = []

    if (isSupabaseConfigured && options?.userId) {
      const historyRes = await fetchUserTestHistory(50)
      if (historyRes.success && historyRes.data) {
        records = historyRes.data.map(mapDbTestToRecord)
      }
    } else {
      records = getTestRecords()
    }

    const telemetry = computeTelemetrySnapshot(records)

    // 2. If 0 tests exist, return empty state immediately without invoking AI
    if (telemetry.totalTests === 0) {
      const emptyAnalysis = generateAlgorithmicCoaching([], telemetry)
      return {
        success: true,
        data: emptyAnalysis,
        telemetry,
      }
    }

    // 3. Check for Cached Analysis if not forceRefresh
    if (!options?.forceRefresh && isSupabaseConfigured && options?.userId) {
      const cached = await fetchLatestCachedAnalysis(options.userId)
      if (cached && cached.testsAnalyzedCount === telemetry.totalTests) {
        return {
          success: true,
          data: cached,
          telemetry,
        }
      }
    }

    // 4. Invoke Supabase Edge Function if Supabase is configured
    if (isSupabaseConfigured) {
      try {
        const { data: edgeData, error: edgeError } = await supabase.functions.invoke(
          'typing-coach',
          {
            body: { forceRefresh: Boolean(options?.forceRefresh) },
          }
        )

        if (!edgeError && edgeData && !edgeData.error) {
          const validated = validateCoachAnalysis(edgeData)
          return {
            success: true,
            data: validated,
            telemetry,
          }
        }

        // If edge function returned an explicit error (e.g. 401 Unauthorized), return it
        if (edgeData?.error && edgeData.error.includes('Unauthorized')) {
          return {
            success: false,
            error: edgeData.error,
            telemetry,
          }
        }
      } catch (invokeErr) {
        console.warn(
          '[TypeForge AI Coach] Edge Function invocation bypassed or not deployed:',
          invokeErr
        )
      }
    }

    // 5. Fallback: Algorithmic heuristic analysis based on actual verified records
    const fallbackAnalysis = generateAlgorithmicCoaching(records, telemetry)

    // Attempt to cache fallback in database if authenticated
    if (isSupabaseConfigured && options?.userId) {
      supabase
        .from('user_coach_analyses')
        .insert({
          user_id: options.userId,
          summary: fallbackAnalysis.summary,
          analysis_json: fallbackAnalysis,
          tests_analyzed_count: fallbackAnalysis.testsAnalyzedCount,
          model_used: fallbackAnalysis.modelUsed,
        })
        .then(
          () => {},
          (err: unknown) => console.warn('[TypeForge AI Coach] Failed to cache fallback analysis:', err)
        )
    }

    return {
      success: true,
      data: fallbackAnalysis,
      telemetry,
    }
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Failed to analyze typing telemetry.'
    return {
      success: false,
      error: errorMsg,
    }
  } finally {
    isRequestInProgress = false
  }
}
