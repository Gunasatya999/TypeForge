import React from 'react'
import { Sparkles, CheckCircle2, AlertTriangle, Activity, Brain } from 'lucide-react'
import { Card, Heading, Badge } from '../ui'

interface CoachInsightCardProps {
  summary: string
  strengths: string[]
  weaknesses: string[]
  errorPatterns: string[]
  insufficientData?: boolean
}

export const CoachInsightCard: React.FC<CoachInsightCardProps> = ({
  summary,
  strengths,
  weaknesses,
  errorPatterns,
  insufficientData,
}) => {
  return (
    <div className="space-y-6">
      {/* 1. Overall Summary */}
      <Card variant="default" className="p-5 sm:p-6 bg-[#0f131c] border-[#1d2638] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-amber-400" />
            <Heading as="h3" className="text-base font-bold text-white">
              AI Performance Assessment
            </Heading>
          </div>
          {insufficientData && (
            <Badge variant="warning" size="sm">
              Preliminary (3+ tests recommended)
            </Badge>
          )}
        </div>

        <p className="text-sm text-slate-300 leading-relaxed font-sans">
          {summary}
        </p>
      </Card>

      {/* 2. Strengths and Weaknesses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Strengths */}
        <Card variant="default" className="p-5 bg-[#0e131d] border-[#1b2434] space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-[#18202e]">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <Heading as="h4" className="text-xs uppercase tracking-wider font-bold text-emerald-400 font-mono">
              Key Strengths
            </Heading>
          </div>

          {strengths.length > 0 ? (
            <ul className="space-y-2 text-xs text-slate-300 font-sans">
              {strengths.map((str, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 flex-shrink-0" />
                  <span className="leading-relaxed">{str}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 italic">No specific strengths captured yet.</p>
          )}
        </Card>

        {/* Weaknesses */}
        <Card variant="default" className="p-5 bg-[#0e131d] border-[#1b2434] space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-[#18202e]">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <Heading as="h4" className="text-xs uppercase tracking-wider font-bold text-amber-400 font-mono">
              Focus Areas & Blindspots
            </Heading>
          </div>

          {weaknesses.length > 0 ? (
            <ul className="space-y-2 text-xs text-slate-300 font-sans">
              {weaknesses.map((w, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 flex-shrink-0" />
                  <span className="leading-relaxed">{w}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 italic">No specific weak points identified.</p>
          )}
        </Card>
      </div>

      {/* 3. Error Patterns & Keystroke Consistency */}
      {errorPatterns.length > 0 && (
        <Card variant="default" className="p-5 bg-[#0d121c] border-[#1a2336] space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-[#18202e]">
            <Activity className="w-4 h-4 text-sky-400" />
            <Heading as="h4" className="text-xs uppercase tracking-wider font-bold text-sky-400 font-mono">
              Cadence & Error Pattern Diagnostics
            </Heading>
          </div>

          <div className="space-y-2">
            {errorPatterns.map((ep, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-[#090c12] border border-[#171f2e] text-xs text-slate-300 font-sans flex items-start gap-2.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
                <span className="leading-relaxed">{ep}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
