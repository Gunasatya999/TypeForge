import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Trophy,
  ArrowLeft,
  RefreshCw,
  Sparkles,
  Lock,
  CheckCircle2,
  AlertCircle,
  Flame,
  Zap,
  Target,
  Award,
} from 'lucide-react'
import { useAuth } from '../hooks'
import {
  Button,
  Container,
  Badge,
  Heading,
  Text,
  Skeleton,
} from '../components/ui'
import { XpLevelCard, AchievementCard } from '../components/gamification'
import { fetchUserGamification } from '../services/gamificationService'
import type { GamificationProgress } from '../types/gamification'

type AchievementFilter = 'all' | 'unlocked' | 'locked' | 'speed' | 'accuracy' | 'volume' | 'streak'

export const AchievementsPage: React.FC = () => {
  const { user } = useAuth()
  const userId = user?.id
  const [progress, setProgress] = useState<GamificationProgress | null>(null)
  const [filter, setFilter] = useState<AchievementFilter>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await fetchUserGamification(userId)
      setProgress(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load achievements.')
    } finally {
      setIsLoading(false)
    }
  }, [userId])

  useEffect(() => {
    let isCancelled = false

    const runFetch = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const data = await fetchUserGamification(userId)
        if (!isCancelled) {
          setProgress(data)
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load achievements.')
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
  }, [userId])

  const achievements = progress?.achievements || []

  // Filter achievements based on selected category / state
  const filteredAchievements = achievements.filter((a) => {
    if (filter === 'all') return true
    if (filter === 'unlocked') return a.unlocked
    if (filter === 'locked') return !a.unlocked
    return a.category === filter
  })

  const unlockedCount = progress?.unlockedCount || 0
  const totalCount = progress?.totalCount || achievements.length

  return (
    <div className="py-8 md:py-14 space-y-8 animate-in fade-in duration-200">
      <Container size="lg" className="space-y-8">
        {/* Navigation & Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#1e2638]">
          <div className="space-y-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-amber-400 transition-colors mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Typing Arena</span>
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-500/10">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <Heading as="h1" className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    Achievements & XP
                  </Heading>
                  <Badge variant="forge" size="sm">
                    {unlockedCount} / {totalCount} Unlocked
                  </Badge>
                  {progress?.isFromCloud && (
                    <Badge variant="cyan" size="sm" dot>
                      Cloud Synced
                    </Badge>
                  )}
                </div>
                <Text variant="muted" className="text-xs text-slate-400">
                  Earn XP, advance typing rank levels, and unlock milestones with verified typing runs.
                </Text>
              </div>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={loadData}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            className="text-slate-400 hover:text-slate-200 self-end sm:self-auto"
          >
            Refresh
          </Button>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="space-y-6">
            <Skeleton variant="rectangular" className="h-44 w-full rounded-2xl" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} variant="rectangular" className="h-28 rounded-xl" />
              ))}
            </div>
          </div>
        ) : error ? (
          /* Error State */
          <div className="p-8 text-center space-y-3 rounded-2xl bg-[#0f141f] border border-rose-500/30">
            <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
            <Heading as="h4" className="text-white text-base">
              Failed to Load Gamification Data
            </Heading>
            <Text variant="muted" className="text-xs text-rose-300 max-w-sm mx-auto">
              {error}
            </Text>
            <div className="pt-2">
              <Button variant="secondary" size="sm" onClick={loadData}>
                Retry Loading
              </Button>
            </div>
          </div>
        ) : (
          progress && (
            <>
              {/* 1. XP & LEVEL HERO CARD */}
              <XpLevelCard xp={progress.xp} streak={progress.streak} />

              {/* 2. CATEGORY & STATUS FILTER SELECTOR */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-1.5 rounded-xl bg-[#0f141f] border border-[#1e2638] font-mono text-xs">
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setFilter('all')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      filter === 'all'
                        ? 'bg-[#1b2336] text-amber-400 font-bold border border-amber-500/40'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-[#141a27]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>All ({totalCount})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFilter('unlocked')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      filter === 'unlocked'
                        ? 'bg-[#1b2336] text-emerald-400 font-bold border border-emerald-500/40'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-[#141a27]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Unlocked ({unlockedCount})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFilter('locked')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      filter === 'locked'
                        ? 'bg-[#1b2336] text-slate-300 font-bold border border-slate-500/40'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-[#141a27]'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Locked ({totalCount - unlockedCount})</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1 border-t sm:border-t-0 sm:border-l border-[#1e2638] pt-1 sm:pt-0 sm:pl-2">
                  <button
                    type="button"
                    onClick={() => setFilter('speed')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                      filter === 'speed' ? 'text-amber-400 font-bold bg-[#141a27]' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Zap className="w-3 h-3" />
                    <span>Speed</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFilter('accuracy')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                      filter === 'accuracy' ? 'text-emerald-400 font-bold bg-[#141a27]' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Target className="w-3 h-3" />
                    <span>Precision</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFilter('volume')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                      filter === 'volume' ? 'text-sky-400 font-bold bg-[#141a27]' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Award className="w-3 h-3" />
                    <span>Volume</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFilter('streak')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                      filter === 'streak' ? 'text-amber-500 font-bold bg-[#141a27]' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Flame className="w-3 h-3" />
                    <span>Streak</span>
                  </button>
                </div>
              </div>

              {/* 3. ACHIEVEMENTS GRID */}
              {filteredAchievements.length === 0 ? (
                <div className="p-12 text-center space-y-3 rounded-2xl bg-[#0d111a] border border-[#1e2638]">
                  <Trophy className="w-8 h-8 text-slate-500 mx-auto" />
                  <Heading as="h4" className="text-white text-base">
                    No Achievements in this View
                  </Heading>
                  <Text variant="muted" className="text-xs text-slate-400">
                    Switch filters or practice in the Typing Arena to unlock achievements.
                  </Text>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredAchievements.map((ach) => (
                    <AchievementCard key={ach.id} achievement={ach} />
                  ))}
                </div>
              )}
            </>
          )
        )}
      </Container>
    </div>
  )
}
