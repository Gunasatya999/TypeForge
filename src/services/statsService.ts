import type {
  CompletedTestRecord,
  AggregatedStats,
  WpmTrendPoint,
  AccuracyTrendPoint,
  DailyActivityPoint,
} from '../types/stats'

const STORAGE_KEY = 'typeforge_test_history_v1'

/**
 * Safe local storage reader
 */
function readStorage(): CompletedTestRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * Safe local storage writer
 */
function writeStorage(records: CompletedTestRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
  } catch {
    // Ignore storage quota or disabled storage errors
  }
}

/**
 * Saves a completed test record locally.
 * Designed to be swapped or augmented with Supabase insert in Stage 9.
 */
export function saveTestRecord(
  data: Omit<CompletedTestRecord, 'id' | 'timestamp'>
): CompletedTestRecord {
  const records = readStorage()
  const newRecord: CompletedTestRecord = {
    ...data,
    id: `test_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    timestamp: Date.now(),
  }

  const updated = [newRecord, ...records]
  writeStorage(updated)
  return newRecord
}

/**
 * Returns all saved test records ordered newest to oldest.
 */
export function getTestRecords(): CompletedTestRecord[] {
  return readStorage()
}

/**
 * Clears all locally stored test history.
 */
export function clearTestHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

/**
 * Computes aggregated statistics and trend series for charting.
 */
export function getAggregatedStats(): AggregatedStats {
  const records = readStorage()

  if (records.length === 0) {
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

  // Basic totals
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

  // Initialize last 7 days with zero counts
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const dateKey = d.toISOString().split('T')[0]
    const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' })
    dayMap.set(dateKey, { testCount: 0, durationSeconds: 0, dayLabel })
  }

  // Accumulate activity from records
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
 * Seeds a realistic set of initial sample test records so users can preview the
 * dashboard immediately before completing dozens of personal runs.
 */
export function seedSampleTestHistory(): CompletedTestRecord[] {
  const now = Date.now()
  const DAY_MS = 24 * 60 * 60 * 1000

  const samples: CompletedTestRecord[] = [
    {
      id: 'demo_1',
      timestamp: now - DAY_MS * 5,
      wpm: 68,
      rawWpm: 74,
      accuracy: 94.2,
      correctChars: 340,
      incorrectChars: 21,
      totalChars: 361,
      durationSeconds: 60,
      mode: 'time',
      modeConfigSummary: 'time 60s',
    },
    {
      id: 'demo_2',
      timestamp: now - DAY_MS * 4 - 3600000 * 2,
      wpm: 72,
      rawWpm: 77,
      accuracy: 95.8,
      correctChars: 180,
      incorrectChars: 8,
      totalChars: 188,
      durationSeconds: 30,
      mode: 'time',
      modeConfigSummary: 'time 30s',
    },
    {
      id: 'demo_3',
      timestamp: now - DAY_MS * 4,
      wpm: 76,
      rawWpm: 81,
      accuracy: 96.5,
      correctChars: 125,
      incorrectChars: 5,
      totalChars: 130,
      durationSeconds: 20,
      mode: 'words',
      modeConfigSummary: 'words 25',
    },
    {
      id: 'demo_4',
      timestamp: now - DAY_MS * 3,
      wpm: 79,
      rawWpm: 84,
      accuracy: 97.1,
      correctChars: 237,
      incorrectChars: 7,
      totalChars: 244,
      durationSeconds: 36,
      mode: 'words',
      modeConfigSummary: 'words 50',
    },
    {
      id: 'demo_5',
      timestamp: now - DAY_MS * 2,
      wpm: 84,
      rawWpm: 88,
      accuracy: 98.4,
      correctChars: 105,
      incorrectChars: 2,
      totalChars: 107,
      durationSeconds: 15,
      mode: 'time',
      modeConfigSummary: 'time 15s',
    },
    {
      id: 'demo_6',
      timestamp: now - DAY_MS * 2 + 3600000 * 3,
      wpm: 88,
      rawWpm: 92,
      accuracy: 98.9,
      correctChars: 140,
      incorrectChars: 2,
      totalChars: 142,
      durationSeconds: 19,
      mode: 'quote',
      modeConfigSummary: 'quote (medium)',
    },
    {
      id: 'demo_7',
      timestamp: now - DAY_MS,
      wpm: 91,
      rawWpm: 94,
      accuracy: 99.2,
      correctChars: 228,
      incorrectChars: 2,
      totalChars: 230,
      durationSeconds: 30,
      mode: 'time',
      modeConfigSummary: 'time 30s',
    },
    {
      id: 'demo_8',
      timestamp: now - 3600000 * 2,
      wpm: 95,
      rawWpm: 97,
      accuracy: 100,
      correctChars: 50,
      incorrectChars: 0,
      totalChars: 50,
      durationSeconds: 6,
      mode: 'words',
      modeConfigSummary: 'words 10',
    },
  ]

  writeStorage(samples)
  return samples
}
