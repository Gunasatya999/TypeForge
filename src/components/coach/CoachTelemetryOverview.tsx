import React from 'react'
import { Flame, Zap, Target, Trophy, Clock, Database, Sparkles } from 'lucide-react'
import { Card, Badge } from '../ui'
import type { CoachTelemetrySnapshot } from '../../types/coach'
import { formatTime } from '../../utils'

interface CoachTelemetryOverviewProps {
  telemetry: CoachTelemetrySnapshot
  modelUsed?: string
  isCached?: boolean
  analyzedAt?: string
}

export const CoachTelemetryOverview: React.FC<CoachTelemetryOverviewProps> = ({
  telemetry,
  modelUsed,
  isCached,
  analyzedAt,
}) => {
  const formattedDate = analyzedAt
    ? new Date(analyzedAt).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  return (
    <div className="space-y-4">
      {/* Header Attribution Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
          <Database className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-semibold text-slate-300">Verified Database Telemetry</span>
          <span>·</span>
          <span>{telemetry.totalTests} tests analyzed</span>
        </div>

        <div className="flex items-center gap-2">
          {isCached ? (
            <Badge variant="outline" size="sm">
              Cached from {formattedDate}
            </Badge>
          ) : (
            <Badge variant="cyan" size="sm" dot>
              Live Analysis
            </Badge>
          )}

          {modelUsed && (
            <Badge variant="forge" size="sm">
              <Sparkles className="w-3 h-3 mr-1" />
              {modelUsed}
            </Badge>
          )}
        </div>
      </div>

      {/* Measured Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
        {/* Average Speed */}
        <Card variant="default" className="p-4 bg-[#10141f] border-[#1d2638]">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="text-[10px] uppercase tracking-wider text-slate-500">Average Speed</span>
            <Zap className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-amber-400">{telemetry.avgWpm}</span>
            <span className="text-xs text-slate-500">WPM</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            Raw: {telemetry.avgRawWpm} WPM
          </div>
        </Card>

        {/* Peak Speed */}
        <Card variant="default" className="p-4 bg-[#10141f] border-[#1d2638]">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="text-[10px] uppercase tracking-wider text-slate-500">Peak Velocity</span>
            <Flame className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-white">{telemetry.bestWpm}</span>
            <span className="text-xs text-slate-500">WPM</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            All-time record run
          </div>
        </Card>

        {/* Keystroke Accuracy */}
        <Card variant="default" className="p-4 bg-[#10141f] border-[#1d2638]">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="text-[10px] uppercase tracking-wider text-slate-500">Avg Accuracy</span>
            <Target className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-400">
              {telemetry.avgAccuracy}
            </span>
            <span className="text-xs text-slate-500">%</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            Keystroke precision
          </div>
        </Card>

        {/* Completed Tests & Practice Time */}
        <Card variant="default" className="p-4 bg-[#10141f] border-[#1d2638]">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="text-[10px] uppercase tracking-wider text-slate-500">Sessions</span>
            <Trophy className="w-3.5 h-3.5 text-sky-400" />
          </div>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-white">
              {telemetry.totalTests}
            </span>
            <span className="text-xs text-slate-500">runs</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
            <Clock className="w-2.5 h-2.5" />
            <span>{formatTime(telemetry.totalPracticeTimeSeconds)}</span>
          </div>
        </Card>
      </div>
    </div>
  )
}
