import React, { useState, useEffect, useCallback } from 'react'
import {
  Flame,
  Target,
  Clock,
  Award,
  RotateCcw,
  Sparkles,
  Inbox,
  TrendingUp,
  BarChart2,
  Calendar,
  AlertCircle,
  Zap,
} from 'lucide-react'
import {
  getAggregatedStats,
  seedSampleTestHistory,
  clearTestHistory,
} from '../../services/statsService'
import { fetchUserDashboardStats } from '../../services/typingService'
import { useAuth } from '../../hooks'
import type { AggregatedStats, CompletedTestRecord } from '../../types/stats'
import { Button, Card, Heading, Text, Badge, EmptyState, Skeleton } from '../ui'
import { formatTime } from '../../utils'
import { WpmHistoryChart } from './WpmHistoryChart'
import { AccuracyHistoryChart } from './AccuracyHistoryChart'
import { ActivityChart } from './ActivityChart'

export interface StatsDashboardProps {
  onStartTest?: () => void
  refreshTrigger?: number // allows parent to trigger reload after a test completes
}

export const StatsDashboard: React.FC<StatsDashboardProps> = ({
  onStartTest,
  refreshTrigger,
}) => {
  const { user } = useAuth()
  const [stats, setStats] = useState<AggregatedStats | null>(() => {
    try {
      return getAggregatedStats()
    } catch {
      return null
    }
  })
  const [isLoading, setIsLoading] = useState(false)
  const [isCloudSource, setIsCloudSource] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeChartTab, setActiveChartTab] = useState<'wpm' | 'accuracy' | 'activity'>('wpm')

  const loadStats = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetchUserDashboardStats()
      setStats(response.data)
      setIsCloudSource(response.isFromCloud)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load telemetry statistics')
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Load stats on mount and whenever user or refreshTrigger changes
  useEffect(() => {
    let isCancelled = false

    const runFetch = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await fetchUserDashboardStats()
        if (!isCancelled) {
          setStats(response.data)
          setIsCloudSource(response.isFromCloud)
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load telemetry statistics')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    runFetch()

    return () => {
      isCancelled = true
    }
  }, [user?.id, refreshTrigger])


  const handleSeedData = () => {
    seedSampleTestHistory()
    loadStats()
  }

  const handleClearData = () => {
    if (window.confirm('Clear all local typing statistics? This cannot be undone.')) {
      clearTestHistory()
      loadStats()
    }
  }

  // Loading State
  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} variant="rectangular" className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton variant="rectangular" className="h-72 w-full rounded-xl" />
      </div>
    )
  }

  // Error State
  if (error) {
    return (
      <Card variant="default" className="p-8 text-center border-rose-500/30 bg-rose-500/5">
        <AlertCircle className="w-8 h-8 text-rose-400 mx-auto mb-2" />
        <Heading as="h4" className="text-white mb-1">
          Telemetry Error
        </Heading>
        <Text variant="muted" className="text-rose-300 mb-4">
          {error}
        </Text>
        <Button variant="secondary" size="sm" onClick={loadStats}>
          Retry Loading
        </Button>
      </Card>
    )
  }

  // Empty State (Zero Tests Recorded)
  if (!stats || stats.totalTests === 0) {
    return (
      <EmptyState
        icon={<Inbox className="w-8 h-8 text-slate-400" />}
        title="No Practice Records Recorded"
        description="Take your first typing test to see speed benchmarks, accuracy trends, and daily activity. Or load sample telemetry to preview the dashboard."
        action={
          <div className="flex flex-wrap items-center justify-center gap-3">
            {onStartTest && (
              <Button
                variant="primary"
                size="md"
                onClick={onStartTest}
                leftIcon={<Flame className="w-4 h-4 fill-neutral-950 stroke-neutral-950" />}
              >
                Start Practice Test
              </Button>
            )}
            <Button
              variant="outline"
              size="md"
              onClick={handleSeedData}
              leftIcon={<Sparkles className="w-4 h-4 text-amber-400" />}
            >
              Load Sample Telemetry
            </Button>
          </div>
        }
      />
    )
  }

  const formattedPracticeTime = (() => {
    const totalSecs = stats.totalPracticeTimeSeconds
    const mins = Math.floor(totalSecs / 60)
    const hours = (mins / 60).toFixed(1)
    if (mins < 60) {
      return `${mins}m ${totalSecs % 60}s`
    }
    return `${hours} hrs`
  })()

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Top Header & Local Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#1e2638]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`w-2 h-2 rounded-full ${
                isCloudSource ? 'bg-amber-400' : 'bg-emerald-400'
              } animate-pulse`}
            />
            <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
              {isCloudSource ? 'Supabase Cloud Telemetry' : 'Local Telemetry Engine'}
            </span>
            <Badge variant={isCloudSource ? 'forge' : 'outline'} size="sm">
              {isCloudSource ? 'Cloud Synced' : 'Local Storage'}
            </Badge>
          </div>
          <Heading as="h2" className="text-2xl font-bold">
            Personal Performance Dashboard
          </Heading>
        </div>

        {/* Local storage utility buttons */}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearData}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            className="text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
          >
            Reset History
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleSeedData}
            leftIcon={<Sparkles className="w-3.5 h-3.5 text-amber-400" />}
          >
            Load Sample Data
          </Button>
        </div>
      </div>

      {/* 1. PRIMARY METRIC SUMMARY TILES */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono">
        {/* Best WPM */}
        <Card variant="default" className="p-5 border-[#232f48] bg-[#121724]">
          <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider">
            <span>Peak Speed</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-amber-400">{stats.bestWpm}</span>
            <span className="text-xs text-slate-500 font-normal">WPM</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 border-t border-[#1b253b] pt-1">
            All-time best session
          </p>
        </Card>

        {/* Average WPM */}
        <Card variant="default" className="p-5 border-[#232f48] bg-[#121724]">
          <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider">
            <span>Average Speed</span>
            <Zap className="w-4 h-4 text-sky-400" />
          </div>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-sky-400">{stats.avgWpm}</span>
            <span className="text-xs text-slate-500 font-normal">WPM</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 border-t border-[#1b253b] pt-1">
            Across {stats.totalTests} completed tests
          </p>
        </Card>

        {/* Best Accuracy */}
        <Card variant="default" className="p-5 border-[#232f48] bg-[#121724]">
          <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider">
            <span>Peak Accuracy</span>
            <Target className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-3xl sm:text-4xl font-extrabold text-emerald-400">
              {stats.bestAccuracy}
            </span>
            <span className="text-xs text-slate-500 font-normal">%</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 border-t border-[#1b253b] pt-1">
            Avg accuracy: <strong className="text-slate-300">{stats.avgAccuracy}%</strong>
          </p>
        </Card>

        {/* Practice Time */}
        <Card variant="default" className="p-5 border-[#232f48] bg-[#121724]">
          <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider">
            <span>Practice Time</span>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-white">
              {formattedPracticeTime}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 border-t border-[#1b253b] pt-1">
            {stats.totalCharacters.toLocaleString()} characters keyed
          </p>
        </Card>
      </div>

      {/* 2. INTERACTIVE CHARTS SECTION */}
      <Card variant="default" className="p-6 bg-[#0f131c] border-[#1e2638] space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-3 border-b border-[#18202e]">
          <div className="flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-amber-400" />
            <Heading as="h3" className="text-base font-semibold">
              Telemetry Trends
            </Heading>
          </div>

          {/* Chart View Switcher */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#141a26] border border-[#20293d] text-xs">
            <button
              type="button"
              onClick={() => setActiveChartTab('wpm')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                activeChartTab === 'wpm'
                  ? 'bg-[#1e273b] text-amber-400 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>WPM Progression</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveChartTab('accuracy')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                activeChartTab === 'accuracy'
                  ? 'bg-[#1e273b] text-emerald-400 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>Accuracy Trend</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveChartTab('activity')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                activeChartTab === 'activity'
                  ? 'bg-[#1e273b] text-amber-400 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Daily Activity</span>
            </button>
          </div>
        </div>

        {/* Selected Chart Rendering */}
        <div className="pt-2">
          {activeChartTab === 'wpm' && <WpmHistoryChart data={stats.wpmTrend} />}
          {activeChartTab === 'accuracy' && <AccuracyHistoryChart data={stats.accuracyTrend} />}
          {activeChartTab === 'activity' && <ActivityChart data={stats.activityByDay} />}
        </div>
      </Card>

      {/* 3. RECENT PERFORMANCE LOG TABLE */}
      <Card variant="default" className="p-6 bg-[#0f131c] border-[#1e2638] space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-[#18202e]">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-400" />
            <Heading as="h3" className="text-base font-semibold">
              Recent Completed Tests
            </Heading>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            Showing latest {stats.recentTests.length} runs
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-[#1c2538] text-slate-400">
                <th className="py-2.5 px-3 font-medium">Mode</th>
                <th className="py-2.5 px-3 font-medium">Net WPM</th>
                <th className="py-2.5 px-3 font-medium">Raw WPM</th>
                <th className="py-2.5 px-3 font-medium">Accuracy</th>
                <th className="py-2.5 px-3 font-medium">Duration</th>
                <th className="py-2.5 px-3 font-medium">Characters</th>
                <th className="py-2.5 px-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#18202e] text-slate-300">
              {stats.recentTests.map((t: CompletedTestRecord) => {
                const dateStr = new Date(t.timestamp).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
                return (
                  <tr key={t.id} className="hover:bg-[#131926] transition-colors">
                    <td className="py-3 px-3">
                      <Badge variant="outline" size="sm">
                        {t.modeConfigSummary}
                      </Badge>
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-amber-400 font-bold text-sm">{t.wpm}</span>
                    </td>
                    <td className="py-3 px-3 text-sky-400">{t.rawWpm}</td>
                    <td className="py-3 px-3">
                      <span
                        className={
                          t.accuracy >= 98
                            ? 'text-emerald-400 font-semibold'
                            : t.accuracy >= 90
                            ? 'text-slate-200'
                            : 'text-rose-400'
                        }
                      >
                        {t.accuracy}%
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-400">{formatTime(t.durationSeconds)}</td>
                    <td className="py-3 px-3 text-slate-400">
                      <span className="text-emerald-400">{t.correctChars}</span> /{' '}
                      <span className="text-rose-400">{t.incorrectChars}</span>
                    </td>
                    <td className="py-3 px-3 text-slate-500 text-[11px]">{dateStr}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
