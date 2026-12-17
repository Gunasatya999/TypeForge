import React from 'react'
import {
  Sparkles,
  Zap,
  Flame,
  Trophy,
  Crown,
  Target,
  Award,
  Activity,
  Calendar,
  Lock,
  CheckCircle2,
} from 'lucide-react'
import type { UserAchievementState } from '../../types/gamification'
import { Card, Badge } from '../ui'

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Sparkles,
  Zap,
  Flame,
  Trophy,
  Crown,
  Target,
  Award,
  Activity,
  Calendar,
}

export interface AchievementCardProps {
  achievement: UserAchievementState
}

export const AchievementCard: React.FC<AchievementCardProps> = ({ achievement }) => {
  const IconComponent = ICONS[achievement.icon] || Award
  const isUnlocked = achievement.unlocked
  const progressPercent = Math.min(100, Math.floor((achievement.progress / achievement.threshold) * 100))

  const formattedDate = achievement.unlockedAt
    ? new Date(achievement.unlockedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null

  return (
    <Card
      variant={isUnlocked ? 'highlight' : 'default'}
      className={`p-5 transition-all duration-200 relative overflow-hidden ${
        isUnlocked
          ? 'bg-gradient-to-b from-[#141b29] to-[#0f141f] border-amber-500/40 shadow-lg shadow-amber-500/5'
          : 'bg-[#0d111a] border-[#1e2638] opacity-75 hover:opacity-90'
      }`}
    >
      {/* Background glow for unlocked achievements */}
      {isUnlocked && (
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />
      )}

      <div className="flex items-start gap-4">
        {/* Icon Badge */}
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform ${
            isUnlocked
              ? 'bg-amber-500/20 border border-amber-500/40 text-amber-400 shadow-md shadow-amber-500/10'
              : 'bg-[#151c2a] border border-[#232f46] text-slate-500'
          }`}
        >
          {isUnlocked ? (
            <IconComponent className="w-6 h-6" />
          ) : (
            <Lock className="w-5 h-5 text-slate-500" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <h4
              className={`text-sm font-bold truncate ${
                isUnlocked ? 'text-white' : 'text-slate-300'
              }`}
            >
              {achievement.name}
            </h4>
            {isUnlocked ? (
              <Badge variant="forge" size="sm" dot>
                Unlocked
              </Badge>
            ) : (
              <Badge variant="outline" size="sm">
                Locked
              </Badge>
            )}
          </div>

          <p className="text-xs text-slate-400 leading-snug">
            {achievement.description}
          </p>

          {/* Progress / Unlock Timestamp */}
          <div className="pt-2">
            {isUnlocked ? (
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Unlocked on {formattedDate}</span>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>Progress</span>
                  <span className="text-slate-300">
                    {achievement.progress} / {achievement.threshold} {achievement.thresholdUnit}
                  </span>
                </div>
                {/* Progress Bar */}
                <div className="w-full h-1.5 rounded-full bg-[#161d2b] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500/60 to-amber-400 transition-all duration-300 rounded-full"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  )
}
