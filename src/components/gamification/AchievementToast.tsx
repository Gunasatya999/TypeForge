import React, { useEffect } from 'react'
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
  X,
} from 'lucide-react'
import type { AchievementDefinition } from '../../types/gamification'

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

export interface AchievementToastProps {
  achievement: AchievementDefinition | null
  onClose: () => void
  duration?: number
}

export const AchievementToast: React.FC<AchievementToastProps> = ({
  achievement,
  onClose,
  duration = 5000,
}) => {
  useEffect(() => {
    if (!achievement) return
    const timer = setTimeout(() => {
      onClose()
    }, duration)
    return () => clearTimeout(timer)
  }, [achievement, duration, onClose])

  if (!achievement) return null

  const IconComponent = ICONS[achievement.icon] || Trophy

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full animate-in fade-in slide-in-from-bottom-5 duration-300">
      <div className="p-4 rounded-2xl bg-[#0f141f] border-2 border-amber-500/60 shadow-2xl shadow-amber-500/20 flex items-start gap-3.5 relative overflow-hidden backdrop-blur-md">
        {/* Amber glow accent */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/30 to-amber-600/15 border border-amber-500/50 flex items-center justify-center text-amber-400 flex-shrink-0 shadow-md shadow-amber-500/15">
          <IconComponent className="w-5 h-5" />
        </div>

        <div className="flex-1 min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold">
            <Sparkles className="w-3 h-3" />
            <span>Achievement Unlocked!</span>
          </div>
          <h4 className="text-sm font-bold text-white truncate">
            {achievement.name}
          </h4>
          <p className="text-xs text-slate-400 leading-tight">
            {achievement.description}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="text-slate-500 hover:text-white transition-colors p-1 -mr-1 -mt-1 cursor-pointer"
          aria-label="Close notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
