import React, { useState, useMemo } from 'react'
import {
  RotateCcw,
  Play,
  Share2,
  Check,
  CheckCircle2,
  Award,
  Sparkles,
  TrendingUp,
  Activity,
  Zap,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import type { TypingStats, WpmHistoryPoint } from '../../types/typing'
import { Button, Card, Badge, Kbd, Heading, Text } from '../ui'
import { formatTime } from '../../utils'

export interface ResultsScreenProps {
  stats: TypingStats
  wpmHistory: WpmHistoryPoint[]
  modeLabel: string
  onRetry: () => void
  onNewTest: () => void
  saveStatus?: {
    isSaved: boolean
    isCloud: boolean
    error?: string
  } | null
  xpBreakdown?: {
    baseXp: number
    accuracyBonus: number
    dailyPracticeBonus: number
    totalXpEarned: number
  } | null
}

interface TooltipPayloadItem {
  value: number
  payload: {
    second: number
    wpm: number
    rawWpm: number
    errors: number
  }
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string | number
}

const CustomGraphTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const dataPoint = payload[0].payload
    return (
      <div className="bg-[#111622] border border-[#232f46] p-3 rounded-lg shadow-2xl text-xs font-mono space-y-1">
        <p className="text-slate-400 border-b border-[#1c273a] pb-1">Timestamp: {label}s</p>
        <div className="flex items-center justify-between gap-4">
          <span className="text-amber-400 font-semibold">Net WPM:</span>
          <span className="text-white font-bold">{dataPoint.wpm}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-sky-400">Raw WPM:</span>
          <span className="text-white">{dataPoint.rawWpm}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-rose-400">Cumulative Errors:</span>
          <span className="text-white">{dataPoint.errors}</span>
        </div>
      </div>
    )
  }
  return null
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  stats,
  wpmHistory,
  modeLabel,
  onRetry,
  onNewTest,
  saveStatus,
  xpBreakdown,
}) => {
  const [copied, setCopied] = useState(false)

  // Performance evaluation tier
  const performanceEvaluation = useMemo(() => {
    const { wpm, accuracy, mistakes, totalTypedChars } = stats

    let speedTitle = 'Foundational Velocity'
    let speedColor = 'text-slate-300'
    if (wpm >= 120) {
      speedTitle = 'Grandmaster Typist'
      speedColor = 'text-amber-400'
    } else if (wpm >= 100) {
      speedTitle = 'Master Developer Velocity'
      speedColor = 'text-amber-300'
    } else if (wpm >= 80) {
      speedTitle = 'Advanced Professional'
      speedColor = 'text-sky-400'
    } else if (wpm >= 60) {
      speedTitle = 'Proficient Speed'
      speedColor = 'text-emerald-400'
    } else if (wpm >= 40) {
      speedTitle = 'Solid Pace'
      speedColor = 'text-slate-200'
    }

    const isFlawless = mistakes === 0 && totalTypedChars >= 10
    const isHighError = accuracy < 85 && totalTypedChars >= 15
    const isVeryShort = totalTypedChars < 10

    let summaryText = 'Great rhythm and steady cadence throughout the session.'
    if (isFlawless) {
      summaryText = 'Flawless execution! 100% precision with zero registered mistakes.'
    } else if (isHighError) {
      summaryText =
        'Error rate was higher than ideal. Slow down by 10% to let muscle memory solidify before accelerating.'
    } else if (accuracy >= 98) {
      summaryText = 'Outstanding precision tier. Consistent finger transitions across all words.'
    } else if (isVeryShort) {
      summaryText = 'Short practice run completed. Complete longer passages for more detailed telemetry.'
    }

    return {
      speedTitle,
      speedColor,
      isFlawless,
      isHighError,
      isVeryShort,
      summaryText,
    }
  }, [stats])

  // Normalized graph data ensuring at least two valid coordinates
  const chartData = useMemo(() => {
    if (!wpmHistory || wpmHistory.length === 0) {
      // Fallback for immediate termination or empty tests
      return [
        { second: 0, wpm: 0, rawWpm: 0, errors: 0 },
        { second: Math.max(1, stats.elapsedSeconds), wpm: stats.wpm, rawWpm: stats.rawWpm, errors: stats.mistakes },
      ]
    }

    const data = [...wpmHistory]
    // Ensure smooth origin point at 0s
    if (data[0].second > 0) {
      data.unshift({ second: 0, wpm: 0, rawWpm: 0, errors: 0 })
    }

    // If only 1 point after unshift, add final duration point
    if (data.length === 1) {
      data.push({
        second: Math.max(1, stats.elapsedSeconds),
        wpm: stats.wpm,
        rawWpm: stats.rawWpm,
        errors: stats.mistakes,
      })
    }

    return data
  }, [wpmHistory, stats])

  // Share result to clipboard
  const handleShare = async () => {
    const text = `TypeForge Typing Test Result:\n🚀 Speed: ${stats.wpm} WPM (Raw: ${stats.rawWpm} WPM)\n🎯 Accuracy: ${stats.accuracy}%\n⏱️ Duration: ${stats.elapsedSeconds}s (${modeLabel})\nErrors: ${stats.mistakes}\nPractice at TypeForge!`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // fallback
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-200">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#1e2638]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-md">
            {performanceEvaluation.isFlawless ? (
              <Sparkles className="w-5 h-5 text-amber-400" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <Heading as="h3" className="text-xl font-bold tracking-tight text-white">
                Session Complete
              </Heading>
              {performanceEvaluation.isFlawless && (
                <Badge variant="forge" size="sm" dot>
                  100% Flawless
                </Badge>
              )}
              {performanceEvaluation.isHighError && (
                <Badge variant="danger" size="sm" dot>
                  High Errors
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <p className="text-xs text-slate-400 font-sans">
                Test mode: <span className="text-amber-400 font-medium capitalize">{modeLabel}</span>
              </p>
              {saveStatus && (
                <>
                  <span className="text-slate-600">·</span>
                  {saveStatus.isCloud ? (
                    <Badge variant="cyan" size="sm" dot>
                      Synced to Cloud
                    </Badge>
                  ) : saveStatus.error ? (
                    <Badge variant="warning" size="sm" dot title={saveStatus.error}>
                      Local Only (Sync Pending)
                    </Badge>
                  ) : (
                    <Badge variant="outline" size="sm" dot>
                      Local Practice
                    </Badge>
                  )}
                </>
              )}
              {xpBreakdown && (
                <>
                  <span className="text-slate-600">·</span>
                  <Badge variant="forge" size="sm" dot title={`Base: ${xpBreakdown.baseXp} XP, Accuracy: +${xpBreakdown.accuracyBonus} XP, Daily: +${xpBreakdown.dailyPracticeBonus} XP`}>
                    +{xpBreakdown.totalXpEarned} XP
                  </Badge>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Share Button Placeholder */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleShare}
          leftIcon={copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
          className="text-slate-300 hover:text-white"
        >
          {copied ? 'Summary Copied!' : 'Share Result'}
        </Button>
      </div>

      {/* Primary Hero Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono">
        {/* Net WPM */}
        <Card variant="default" className="p-5 border-[#232f48] bg-[#121724]">
          <span className="text-xs text-slate-400 block uppercase tracking-wider">Net WPM</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-4xl sm:text-5xl font-extrabold text-amber-400">{stats.wpm}</span>
            <span className="text-xs text-slate-500 font-normal">wpm</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 border-t border-[#1b253b] pt-1">
            Speed based on correct keys
          </p>
        </Card>

        {/* Accuracy */}
        <Card variant="default" className="p-5 border-[#232f48] bg-[#121724]">
          <span className="text-xs text-slate-400 block uppercase tracking-wider">Accuracy</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span
              className={`text-4xl sm:text-5xl font-extrabold ${
                stats.accuracy >= 98
                  ? 'text-emerald-400'
                  : stats.accuracy >= 90
                  ? 'text-slate-100'
                  : 'text-rose-400'
              }`}
            >
              {stats.accuracy}
            </span>
            <span className="text-xs text-slate-500 font-normal">%</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 border-t border-[#1b253b] pt-1">
            Correct keystroke ratio
          </p>
        </Card>

        {/* Raw WPM */}
        <Card variant="default" className="p-5 border-[#232f48] bg-[#121724]">
          <span className="text-xs text-slate-400 block uppercase tracking-wider">Raw WPM</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-4xl sm:text-5xl font-extrabold text-sky-400">{stats.rawWpm}</span>
            <span className="text-xs text-slate-500 font-normal">wpm</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 border-t border-[#1b253b] pt-1">
            Gross keystroke velocity
          </p>
        </Card>

        {/* Test Duration */}
        <Card variant="default" className="p-5 border-[#232f48] bg-[#121724]">
          <span className="text-xs text-slate-400 block uppercase tracking-wider">Duration</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-4xl sm:text-5xl font-extrabold text-slate-200">
              {formatTime(stats.elapsedSeconds)}
            </span>
            <span className="text-xs text-slate-500 font-normal">time</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 border-t border-[#1b253b] pt-1">
            Total elapsed time
          </p>
        </Card>
      </div>

      {/* Secondary Detailed Breakdown & Diagnostics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Characters Breakdown */}
        <Card variant="default" className="p-4 bg-[#0f131c] border-[#1d263a]">
          <div className="flex items-center gap-2 mb-3 text-xs text-slate-400 font-medium">
            <Activity className="w-4 h-4 text-sky-400" />
            <span>Character Telemetry</span>
          </div>
          <div className="space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between p-2 rounded-lg bg-[#141a26]">
              <span className="text-slate-400">Correct Characters:</span>
              <strong className="text-emerald-400">{stats.correctChars}</strong>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-[#141a26]">
              <span className="text-slate-400">Incorrect Characters:</span>
              <strong className="text-rose-400">{stats.incorrectChars}</strong>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-[#141a26]">
              <span className="text-slate-400">Total Characters Typed:</span>
              <strong className="text-white">{stats.totalTypedChars}</strong>
            </div>
          </div>
        </Card>

        {/* Performance Summary & Coaching Advice */}
        <Card variant="default" className="p-4 bg-[#0f131c] border-[#1d263a] md:col-span-2 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                <Award className="w-4 h-4 text-amber-400" />
                <span>Performance Evaluation</span>
              </div>
              <Badge variant="cyan" size="sm">
                {performanceEvaluation.speedTitle}
              </Badge>
            </div>

            <Text variant="body" className="text-sm text-slate-300 leading-relaxed font-sans">
              {performanceEvaluation.summaryText}
            </Text>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-3 border-t border-[#1b253b] mt-3">
            <span className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Velocity: <strong>{stats.wpm} WPM</strong></span>
            </span>
            <span>·</span>
            <span className="flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>Error Count: <strong>{stats.mistakes}</strong></span>
            </span>
          </div>
        </Card>
      </div>

      {/* WPM-Over-Time Graph (Recharts) */}
      <Card variant="default" className="p-5 bg-[#0f131c] border-[#1e2638] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-300 font-medium">
            <TrendingUp className="w-4 h-4 text-amber-400" />
            <span>Velocity Over Time</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
              <span>Net WPM</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />
              <span>Raw WPM</span>
            </span>
          </div>
        </div>

        {/* Chart Canvas */}
        <div className="w-full h-52 sm:h-64 pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="wpmGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="rawGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" stroke="#1c2538" vertical={false} />

              <XAxis
                dataKey="second"
                stroke="#64748b"
                tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'monospace' }}
                unit="s"
                axisLine={{ stroke: '#222d42' }}
                tickLine={false}
              />

              <YAxis
                stroke="#64748b"
                tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'monospace' }}
                axisLine={{ stroke: '#222d42' }}
                tickLine={false}
                allowDecimals={false}
              />

              <Tooltip content={<CustomGraphTooltip />} />

              {/* Raw WPM Area */}
              <Area
                type="monotone"
                dataKey="rawWpm"
                stroke="#38bdf8"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#rawGradient)"
                name="Raw WPM"
              />

              {/* Net WPM Area */}
              <Area
                type="monotone"
                dataKey="wpm"
                stroke="#f59e0b"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#wpmGradient)"
                name="Net WPM"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Action Buttons: Retry & New Test */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[#18202e]">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Shortcuts:</span>
          <Kbd>shift</Kbd>
          <span>+</span>
          <Kbd>enter</Kbd>
          <span className="ml-1">to instant restart</span>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Retry: repeats exact test */}
          <Button
            variant="secondary"
            size="md"
            onClick={onRetry}
            leftIcon={<RotateCcw className="w-4 h-4" />}
            className="flex-1 sm:flex-none cursor-pointer"
          >
            Retry Same Test
          </Button>

          {/* New Test: generates fresh passage */}
          <Button
            variant="primary"
            size="md"
            onClick={onNewTest}
            leftIcon={<Play className="w-4 h-4 fill-neutral-950 stroke-neutral-950" />}
            className="flex-1 sm:flex-none cursor-pointer shadow-md shadow-amber-500/10"
          >
            Next Test
          </Button>
        </div>
      </div>
    </div>
  )
}
