import React from 'react'
import { Target, TrendingUp, Zap, CheckCircle2 } from 'lucide-react'
import { Card, Badge, Heading } from '../ui'

interface CoachTargetCardProps {
  currentWpm: number
  targetWpm: number
  currentAccuracy: number
  targetAccuracy: number
}

export const CoachTargetCard: React.FC<CoachTargetCardProps> = ({
  currentWpm,
  targetWpm,
  currentAccuracy,
  targetAccuracy,
}) => {
  const wpmDiff = targetWpm - currentWpm
  const accDiff = Number((targetAccuracy - currentAccuracy).toFixed(1))

  return (
    <Card
      variant="highlight"
      className="p-6 bg-gradient-to-r from-[#121824] via-[#0f1420] to-[#141b2a] border-[#222c42] shadow-xl relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-amber-400" />
            <Heading as="h3" className="text-lg font-bold text-white">
              Target Milestone Calibration
            </Heading>
            <Badge variant="forge" size="sm">
              Next Goal
            </Badge>
          </div>
          <p className="text-xs text-slate-400 max-w-md">
            AI-prescribed milestones computed from your recent keystroke velocity, correction latency, and burst capacity.
          </p>
        </div>

        {/* Targets Columns */}
        <div className="grid grid-cols-2 gap-4 w-full md:w-auto font-mono">
          {/* Target Speed */}
          <div className="p-4 rounded-xl bg-[#0b0e14] border border-[#1b2333] space-y-1 min-w-[140px]">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Target Speed</span>
              <Zap className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-bold text-amber-400">{targetWpm}</span>
              <span className="text-xs text-slate-500">WPM</span>
            </div>
            <div className="text-[11px] text-emerald-400 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              <span>+{Math.max(1, wpmDiff)} WPM leap</span>
            </div>
          </div>

          {/* Target Accuracy */}
          <div className="p-4 rounded-xl bg-[#0b0e14] border border-[#1b2333] space-y-1 min-w-[140px]">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Target Accuracy</span>
              <Target className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-bold text-emerald-400">{targetAccuracy}</span>
              <span className="text-xs text-slate-500">%</span>
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span>{accDiff > 0 ? `+${accDiff}% boost` : 'Maintain baseline'}</span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  )
}
