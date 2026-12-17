import React from 'react'
import { Calendar, CheckCircle2 } from 'lucide-react'
import { Card, Heading, Badge } from '../ui'

interface CoachDailyPlanCardProps {
  dailyPlan: string[]
}

export const CoachDailyPlanCard: React.FC<CoachDailyPlanCardProps> = ({ dailyPlan }) => {
  if (!dailyPlan || dailyPlan.length === 0) {
    return null
  }

  return (
    <Card variant="default" className="p-5 sm:p-6 bg-[#0f131c] border-[#1d2638] space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-[#18202e]">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-amber-400" />
          <Heading as="h3" className="text-sm font-bold text-white">
            Recommended Daily Practice Routine
          </Heading>
        </div>
        <Badge variant="outline" size="sm">
          {dailyPlan.length} Steps Routine
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {dailyPlan.map((step, idx) => (
          <div
            key={idx}
            className="p-4 rounded-xl bg-[#090c12] border border-[#171f2e] space-y-2 flex flex-col justify-between"
          >
            <div className="flex items-center gap-2 text-xs font-mono text-amber-400 font-semibold">
              <span className="w-5 h-5 rounded-md bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-[10px]">
                {idx + 1}
              </span>
              <span>Step {idx + 1}</span>
            </div>

            <p className="text-xs text-slate-300 font-sans leading-relaxed flex-1">
              {step}
            </p>

            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono pt-1 border-t border-[#141b29]">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span>Recommended daily habit</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}
