import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Trophy,
  Medal,
  Crown,
  Flame,
  Zap,
  Calendar,
  ArrowLeft,
  RefreshCw,
  Sparkles,
  AlertCircle,
  Inbox,
  Globe,
} from 'lucide-react'
import { useAuth } from '../hooks'
import {
  Button,
  Card,
  Container,
  Badge,
  Heading,
  Text,
  Avatar,
  Skeleton,
} from '../components/ui'
import { fetchLeaderboard } from '../services/leaderboardService'
import type { LeaderboardEntry, LeaderboardTimeFilter } from '../types/leaderboard'

const TIME_FILTERS: { id: LeaderboardTimeFilter; label: string; icon: typeof Calendar; description: string }[] = [
  { id: 'all_time', label: 'All Time', icon: Globe, description: 'All-time historical benchmarks' },
  { id: 'monthly', label: 'Monthly', icon: Calendar, description: 'Current calendar month' },
  { id: 'weekly', label: 'Weekly', icon: Flame, description: 'Current week rankings' },
  { id: 'daily', label: 'Daily', icon: Zap, description: 'Tests completed today' },
]

export const LeaderboardPage: React.FC = () => {
  const { user } = useAuth()
  const [filter, setFilter] = useState<LeaderboardTimeFilter>('all_time')
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCloudSource, setIsCloudSource] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadLeaderboardData = useCallback(async (timeFilter: LeaderboardTimeFilter) => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetchLeaderboard(timeFilter, 50)
      if (response.success) {
        setEntries(response.data)
        setIsCloudSource(Boolean(response.isFromCloud))
      } else {
        setError(response.error || 'Failed to retrieve leaderboard records.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let isCancelled = false

    const runFetch = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const response = await fetchLeaderboard(filter, 50)
        if (!isCancelled) {
          if (response.success) {
            setEntries(response.data)
            setIsCloudSource(Boolean(response.isFromCloud))
          } else {
            setError(response.error || 'Failed to retrieve leaderboard records.')
          }
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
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
  }, [filter])

  // Top 3 entries for visual podium highlight
  const topThree = entries.slice(0, 3)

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
              <span>Back to Practice Arena</span>
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-500/10">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <Heading as="h1" className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    Global Leaderboard
                  </Heading>
                  <Badge variant={isCloudSource ? 'forge' : 'outline'} size="sm">
                    {isCloudSource ? 'Cloud Synced' : 'Live Benchmarks'}
                  </Badge>
                </div>
                <Text variant="muted" className="text-xs text-slate-400">
                  Real completed typing tests ranked by Peak WPM, accuracy, and volume.
                </Text>
              </div>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => loadLeaderboardData(filter)}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            className="text-slate-400 hover:text-slate-200 self-end sm:self-auto"
          >
            Refresh
          </Button>
        </div>

        {/* 1. PERIOD SELECTOR TABS */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-1.5 rounded-xl bg-[#0f141f] border border-[#1e2638]">
          <div className="flex flex-wrap items-center gap-1">
            {TIME_FILTERS.map((t) => {
              const Icon = t.icon
              const isSelected = filter === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilter(t.id)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#1b2336] text-amber-400 font-bold border border-amber-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-[#141a27] border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              )
            })}
          </div>

          <div className="text-[11px] font-mono text-slate-500 px-2 hidden md:block">
            {TIME_FILTERS.find((t) => t.id === filter)?.description}
          </div>
        </div>

        {/* 2. TOP THREE PODIUM VISUAL TREATMENT (Visible when >= 3 entries exist) */}
        {!isLoading && !error && topThree.length >= 3 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {/* Rank #2 Silver */}
            <Card
              variant="default"
              className="p-5 bg-gradient-to-b from-[#141a27] to-[#0c1017] border-slate-400/30 text-center relative overflow-hidden order-2 md:order-1"
            >
              <div className="flex items-center justify-center gap-1.5 text-xs font-mono text-slate-300 mb-3">
                <Medal className="w-4 h-4 text-slate-300" />
                <span className="font-bold uppercase tracking-wider">Rank #2 · Silver</span>
              </div>
              <Avatar
                src={topThree[1].avatarUrl}
                name={topThree[1].displayName || topThree[1].username}
                size="lg"
                className="mx-auto mb-3 border-2 border-slate-300/40"
              />
              <div className="space-y-1">
                <h4 className="text-base font-bold text-white truncate px-2">
                  {topThree[1].displayName}
                </h4>
                <p className="text-xs font-mono text-slate-400">@{topThree[1].username}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#1e2638] flex items-center justify-around font-mono text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px]">PEAK</span>
                  <span className="text-lg font-extrabold text-white">{topThree[1].bestWpm} <span className="text-[10px] text-slate-400 font-normal">WPM</span></span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">ACCURACY</span>
                  <span className="text-sm font-semibold text-emerald-400">{topThree[1].accuracy}%</span>
                </div>
              </div>
            </Card>

            {/* Rank #1 Gold (Elevated & Glowing) */}
            <Card
              variant="highlight"
              className="p-6 bg-gradient-to-b from-[#1c1f2d] to-[#0f131c] border-amber-500/50 text-center relative overflow-hidden order-1 md:order-2 shadow-2xl shadow-amber-500/10 md:-mt-2"
            >
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500" />
              <div className="flex items-center justify-center gap-1.5 text-xs font-mono text-amber-400 mb-3 font-bold">
                <Crown className="w-4 h-4 text-amber-400 fill-amber-400/20" />
                <span className="uppercase tracking-wider">Champion · Rank #1</span>
              </div>
              <Avatar
                src={topThree[0].avatarUrl}
                name={topThree[0].displayName || topThree[0].username}
                size="xl"
                className="mx-auto mb-3 border-2 border-amber-400 shadow-lg shadow-amber-500/20"
              />
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-white truncate px-2">
                  {topThree[0].displayName}
                </h3>
                <p className="text-xs font-mono text-amber-400">@{topThree[0].username}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-amber-500/20 flex items-center justify-around font-mono text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">PEAK VELOCITY</span>
                  <span className="text-2xl font-black text-amber-400">{topThree[0].bestWpm} <span className="text-xs text-slate-400 font-normal">WPM</span></span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">AVG ACCURACY</span>
                  <span className="text-base font-bold text-emerald-400">{topThree[0].accuracy}%</span>
                </div>
              </div>
            </Card>

            {/* Rank #3 Bronze */}
            <Card
              variant="default"
              className="p-5 bg-gradient-to-b from-[#141a27] to-[#0c1017] border-amber-700/40 text-center relative overflow-hidden order-3"
            >
              <div className="flex items-center justify-center gap-1.5 text-xs font-mono text-amber-600 mb-3">
                <Medal className="w-4 h-4 text-amber-600" />
                <span className="font-bold uppercase tracking-wider">Rank #3 · Bronze</span>
              </div>
              <Avatar
                src={topThree[2].avatarUrl}
                name={topThree[2].displayName || topThree[2].username}
                size="lg"
                className="mx-auto mb-3 border-2 border-amber-700/50"
              />
              <div className="space-y-1">
                <h4 className="text-base font-bold text-white truncate px-2">
                  {topThree[2].displayName}
                </h4>
                <p className="text-xs font-mono text-slate-400">@{topThree[2].username}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#1e2638] flex items-center justify-around font-mono text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px]">PEAK</span>
                  <span className="text-lg font-extrabold text-white">{topThree[2].bestWpm} <span className="text-[10px] text-slate-400 font-normal">WPM</span></span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">ACCURACY</span>
                  <span className="text-sm font-semibold text-emerald-400">{topThree[2].accuracy}%</span>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* 3. LEADERBOARD RANKING TABLE */}
        <Card variant="default" className="p-0 bg-[#0d111a] border-[#1e2638] overflow-hidden shadow-xl">
          {/* Loading Skeletons */}
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="flex items-center justify-between gap-4 py-2 border-b border-[#161d2b]">
                  <div className="flex items-center gap-3">
                    <Skeleton variant="circular" className="w-8 h-8 rounded-lg" />
                    <Skeleton variant="text" className="w-32 h-4" />
                  </div>
                  <Skeleton variant="text" className="w-20 h-4" />
                  <Skeleton variant="text" className="w-16 h-4" />
                </div>
              ))}
            </div>
          ) : error ? (
            /* Error State */
            <div className="p-10 text-center space-y-3">
              <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
              <Heading as="h4" className="text-white text-base">
                Unable to Load Leaderboard
              </Heading>
              <Text variant="muted" className="text-xs text-rose-300 max-w-sm mx-auto">
                {error}
              </Text>
              <div className="pt-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => loadLeaderboardData(filter)}
                  leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                >
                  Retry Loading
                </Button>
              </div>
            </div>
          ) : entries.length === 0 ? (
            /* Empty State */
            <div className="p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
                <Inbox className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <Heading as="h4" className="text-lg font-bold text-white">
                  No Leaderboard Records for this Period
                </Heading>
                <Text variant="muted" className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  No qualifying completed tests found for the selected {filter.replace('_', ' ')} period.
                  Complete a typing test in the Typing Arena to claim rank #1!
                </Text>
              </div>
              <div className="pt-2">
                <Link to="/">
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Flame className="w-3.5 h-3.5 fill-neutral-950 stroke-neutral-950" />}
                  >
                    Start a Test Now
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            /* Populated Leaderboard Table */
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-[#1c2538] bg-[#090c13] text-slate-400">
                    <th className="py-3 px-4 font-semibold text-center w-16">Rank</th>
                    <th className="py-3 px-4 font-semibold">Typist</th>
                    <th className="py-3 px-4 font-semibold text-right">Best WPM</th>
                    <th className="py-3 px-4 font-semibold text-right">Avg WPM</th>
                    <th className="py-3 px-4 font-semibold text-right">Accuracy</th>
                    <th className="py-3 px-4 font-semibold text-right">Tests</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#151c2a] text-slate-300">
                  {entries.map((entry) => {
                    const isCurrentUser = Boolean(user && entry.userId === user.id)
                    const isRank1 = entry.rank === 1
                    const isRank2 = entry.rank === 2
                    const isRank3 = entry.rank === 3

                    return (
                      <tr
                        key={entry.userId}
                        className={`transition-colors ${
                          isCurrentUser
                            ? 'bg-amber-500/10 hover:bg-amber-500/15 border-l-2 border-l-amber-400'
                            : 'hover:bg-[#121824]'
                        }`}
                      >
                        {/* Rank Column */}
                        <td className="py-3 px-4 text-center">
                          {isRank1 ? (
                            <div className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 font-extrabold border border-amber-500/40 shadow-sm">
                              1
                            </div>
                          ) : isRank2 ? (
                            <div className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-400/20 text-slate-200 font-bold border border-slate-400/30">
                              2
                            </div>
                          ) : isRank3 ? (
                            <div className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-700/20 text-amber-500 font-bold border border-amber-700/30">
                              3
                            </div>
                          ) : (
                            <span className="text-slate-500 font-semibold">{entry.rank}</span>
                          )}
                        </td>

                        {/* Typist Profile Column */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <Avatar
                              src={entry.avatarUrl}
                              name={entry.displayName || entry.username}
                              size="sm"
                              className={
                                isRank1
                                  ? 'border-amber-400'
                                  : isRank2
                                  ? 'border-slate-300'
                                  : isRank3
                                  ? 'border-amber-600'
                                  : ''
                              }
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-sans font-semibold text-white truncate max-w-[140px] sm:max-w-[200px]">
                                  {entry.displayName}
                                </span>
                                {isCurrentUser && (
                                  <Badge variant="forge" size="sm" dot>
                                    You
                                  </Badge>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-400 truncate block">
                                @{entry.username}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Best WPM */}
                        <td className="py-3 px-4 text-right">
                          <span className="text-sm sm:text-base font-extrabold text-amber-400">
                            {entry.bestWpm}
                          </span>
                        </td>

                        {/* Average WPM */}
                        <td className="py-3 px-4 text-right text-sky-400 font-semibold">
                          {entry.avgWpm}
                        </td>

                        {/* Accuracy */}
                        <td className="py-3 px-4 text-right">
                          <span
                            className={
                              entry.accuracy >= 98
                                ? 'text-emerald-400 font-semibold'
                                : entry.accuracy >= 95
                                ? 'text-slate-200'
                                : 'text-rose-400'
                            }
                          >
                            {entry.accuracy}%
                          </span>
                        </td>

                        {/* Completed Tests Count */}
                        <td className="py-3 px-4 text-right text-slate-400">
                          {entry.completedTests}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* 4. SECURITY & METHODOLOGY FOOTER NOTE */}
        <div className="p-4 rounded-xl bg-[#0c1017] border border-[#1b2333] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono text-slate-500">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>
              Rankings calculated dynamically from verified test completions. No private emails exposed.
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <span>Deterministic tie-breaking: WPM &gt; Accuracy &gt; Tests</span>
          </div>
        </div>
      </Container>
    </div>
  )
}
