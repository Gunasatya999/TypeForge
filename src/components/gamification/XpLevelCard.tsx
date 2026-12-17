import React from 'react'
import { Zap, Flame, Award, TrendingUp, Sparkles, Target } from 'lucide-react'
import type { XpData, StreakData } from '../../types/gamification'
import { Card, Badge, Heading } from '../ui'

export interface XpLevelCardProps {
  xp: XpData
  streak: StreakData
}

export const XpLevelCard: React.FC<XpLevelCardProps> = ({ xp, streak }) => {
  return (
    <Card
      variant="highlight"
      className="p-6 bg-gradient-to-br from-[#101522] via-[#0d121c] to-[#0a0d14] border-[#222c40] space-y-6 shadow-2xl relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header: Level & Total XP */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500/25 to-amber-600/10 border border-amber-500/40 flex items-center justify-center text-amber-400 font-extrabold text-xl shadow-lg shadow-amber-500/10">
            Lvl {xp.currentLevel}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Heading as="h3" className="text-xl font-bold text-white">
                Typist Level {xp.currentLevel}
              </Heading>
              <Badge variant="forge" size="sm">
                Rank Progression
              </Badge>
            </div>
            <p className="text-xs font-mono text-slate-400 flex items-center gap-2">
              <span className="text-amber-400 font-bold">{xp.totalXp.toLocaleString()} Total XP</span>
              <span>·</span>
              <span>300 XP per Level</span>
            </p>
          </div>
        </div>

        {/* Streaks Badges */}
        <div className="flex items-center gap-3 self-start sm:self-auto font-mono text-xs">
          <div className="px-3 py-2 rounded-xl bg-[#090d14] border border-[#1b2333] flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-400" />
            <div>
              <span className="text-slate-500 block text-[10px] uppercase">Active Streak</span>
              <span className="text-amber-400 font-bold">{streak.currentStreak} Days</span>
            </div>
          </div>

          <div className="px-3 py-2 rounded-xl bg-[#090d14] border border-[#1b2333] flex items-center gap-2">
            <Award className="w-4 h-4 text-sky-400" />
            <div>
              <span className="text-slate-500 block text-[10px] uppercase">Longest Streak</span>
              <span className="text-white font-bold">{streak.longestStreak} Days</span>
            </div>
          </div>
        </div>
      </div>

      {/* Level XP Progress Bar */}
      <div className="space-y-2 relative z-10 font-mono">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
            Level {xp.currentLevel} Progress
          </span>
          <span className="text-slate-200">
            <strong className="text-amber-400">{xp.xpInCurrentLevel}</strong> / 300 XP ({xp.levelProgressPercent}%)
          </span>
        </div>

        <div className="w-full h-3 rounded-full bg-[#141b29] p-0.5 border border-[#1e2638] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full transition-all duration-500 shadow-sm shadow-amber-500/30"
            style={{ width: `${xp.levelProgressPercent}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
          <span>{xp.xpToNextLevel} XP needed for Level {xp.currentLevel + 1}</span>
          <span className="text-emerald-400 flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            XP awarded automatically upon test completion
          </span>
        </div>
      </div>

      {/* Transparent XP Rules Info Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#182133] text-[11px] font-mono text-slate-400">
        <div className="flex items-center gap-2 p-2 rounded-lg bg-[#0b0e14]">
          <Zap className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
          <span>Base: +50 XP per test</span>
        </div>
        <div className="flex items-center gap-2 p-2 rounded-lg bg-[#0b0e14]">
          <Target className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
          <span>Accuracy: up to +50 XP</span>
        </div>
        <div className="flex items-center gap-2 p-2 rounded-lg bg-[#0b0e14]">
          <Flame className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
          <span>Daily Bonus: +50 XP / day</span>
        </div>
      </div>
    </Card>
  )
}
