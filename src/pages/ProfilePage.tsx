import React, { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  User,
  Calendar,
  ShieldCheck,
  LogOut,
  ArrowLeft,
  Flame,
  Sparkles,
  Database,
  Target,
  Zap,
  Clock,
  Trophy,
  Edit3,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
  Link as LinkIcon,
  Smile,
  Award,
  Brain,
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
import {
  fetchProfileWithStats,
  updateUserProfile,
  validateUsername,
  validateAvatarUrl,
} from '../services/profileService'
import { fetchUserGamification } from '../services/gamificationService'
import { XpLevelCard, AchievementCard } from '../components/gamification'
import type { UserProfile, ProfileStats, UpdateProfilePayload } from '../types/profile'
import type { GamificationProgress } from '../types/gamification'

// Curated avatar presets that work instantly without file upload storage
const AVATAR_PRESETS = [
  { id: 'bot-1', label: 'Cyberbot', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Cyberbot' },
  { id: 'pixel-1', label: '8-Bit Typist', url: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=Speedy' },
  { id: 'adventurer-1', label: 'Explorer', url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Explorer' },
  { id: 'shapes-1', label: 'Identicon', url: 'https://api.dicebear.com/7.x/identicon/svg?seed=Matrix' },
  { id: 'fun-1', label: 'Neon Pixel', url: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=Neon' },
]

export const ProfilePage: React.FC = () => {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  // Profile data & statistics state
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [stats, setStats] = useState<ProfileStats | null>(null)
  const [gamification, setGamification] = useState<GamificationProgress | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isCloudSource, setIsCloudSource] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  // Edit profile state
  const [isEditing, setIsEditing] = useState(false)
  const [editUsername, setEditUsername] = useState('')
  const [editDisplayName, setEditDisplayName] = useState('')
  const [editAvatarUrl, setEditAvatarUrl] = useState('')
  const [editBio, setEditBio] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null)

  // Fetch profile, stats, and gamification
  const loadProfileData = useCallback(async () => {
    if (!user) return
    setIsLoading(true)
    setLoadError(null)

    try {
      const [result, gamifyRes] = await Promise.all([
        fetchProfileWithStats(user.id),
        fetchUserGamification(user.id),
      ])
      setProfile(result.profile)
      setStats(result.stats)
      setGamification(gamifyRes)
      setIsCloudSource(result.isFromCloud)
      if (result.error && !result.profile) {
        setLoadError(result.error)
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load profile data.')
    } finally {
      setIsLoading(false)
    }
  }, [user])

  useEffect(() => {
    let isCancelled = false

    const runFetch = async () => {
      if (!user) return
      setIsLoading(true)
      setLoadError(null)

      try {
        const [result, gamifyRes] = await Promise.all([
          fetchProfileWithStats(user.id),
          fetchUserGamification(user.id),
        ])
        if (!isCancelled) {
          setProfile(result.profile)
          setStats(result.stats)
          setGamification(gamifyRes)
          setIsCloudSource(result.isFromCloud)
          if (result.error && !result.profile) {
            setLoadError(result.error)
          }
        }
      } catch (err) {
        if (!isCancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load profile data.')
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
  }, [user])

  // Open edit modal / card
  const handleStartEdit = () => {
    if (!profile) return
    setEditUsername(profile.username || '')
    setEditDisplayName(profile.displayName || '')
    setEditAvatarUrl(profile.avatarUrl || '')
    setEditBio(profile.bio || '')
    setEditError(null)
    setSaveSuccessMsg(null)
    setIsEditing(true)
  }

  // Cancel edit
  const handleCancelEdit = () => {
    setIsEditing(false)
    setEditError(null)
  }

  // Save profile edits
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    // 1. Client-side input validation
    if (editUsername.trim()) {
      const usernameValidation = validateUsername(editUsername)
      if (!usernameValidation.isValid) {
        setEditError(usernameValidation.error || 'Invalid username')
        return
      }
    }

    if (editAvatarUrl.trim()) {
      const avatarValidation = validateAvatarUrl(editAvatarUrl)
      if (!avatarValidation.isValid) {
        setEditError(avatarValidation.error || 'Invalid avatar URL')
        return
      }
    }

    setIsSaving(true)
    setEditError(null)

    const payload: UpdateProfilePayload = {
      username: editUsername.trim() || undefined,
      displayName: editDisplayName.trim() || editUsername.trim(),
      avatarUrl: editAvatarUrl.trim() || undefined,
      bio: editBio.trim() || undefined,
    }

    const response = await updateUserProfile(user.id, payload)
    setIsSaving(false)

    if (response.success && response.data) {
      setProfile(response.data)
      setIsEditing(false)
      setSaveSuccessMsg('Profile updated successfully.')
      setTimeout(() => setSaveSuccessMsg(null), 4000)
    } else {
      setEditError(response.error || 'Failed to update profile.')
    }
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  if (!user) {
    return null
  }

  const displayUsername =
    profile?.username || user.user_metadata?.username || user.email?.split('@')[0] || 'typist'
  const displayName =
    profile?.displayName || user.user_metadata?.display_name || displayUsername
  const avatarUrl = profile?.avatarUrl || user.user_metadata?.avatar_url || null
  const email = user.email || 'No email associated'
  const createdAtFormatted = user.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Unknown'

  const formattedPracticeTime = (() => {
    const totalSecs = stats?.totalPracticeTimeSeconds || 0
    const mins = Math.floor(totalSecs / 60)
    const hours = (mins / 60).toFixed(1)
    if (mins < 60) {
      return `${mins}m ${totalSecs % 60}s`
    }
    return `${hours} hrs`
  })()

  return (
    <div className="py-10 md:py-16">
      <Container size="md" className="space-y-8">
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-amber-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Typing Arena</span>
          </Link>

          <Button
            variant="ghost"
            size="sm"
            onClick={loadProfileData}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            className="text-slate-400 hover:text-slate-200"
          >
            Sync
          </Button>
        </div>

        {/* Success Alert Banner */}
        {saveSuccessMsg && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-emerald-400 text-xs font-mono animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{saveSuccessMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setSaveSuccessMsg(null)}
              className="text-emerald-400 hover:text-emerald-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Load Error Banner */}
        {loadError && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between text-rose-300 text-xs font-mono">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400" />
              <span>{loadError}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={loadProfileData} className="text-rose-400">
              Retry
            </Button>
          </div>
        )}

        {/* 1. PRIMARY PROFILE IDENTITY HEADER CARD */}
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton variant="rectangular" className="h-44 w-full rounded-2xl" />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} variant="rectangular" className="h-28 rounded-xl" />
              ))}
            </div>
          </div>
        ) : (
          <>
            <Card
              variant="highlight"
              className="p-6 sm:p-8 bg-[#10141e] border-[#222c40] space-y-6 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
                <div className="flex items-start sm:items-center gap-4">
                  {/* User Avatar with fallbacks */}
                  <Avatar
                    src={avatarUrl}
                    name={displayName}
                    size="xl"
                    className="border-2 border-amber-500/40"
                  />

                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Heading as="h2" className="text-2xl font-bold text-white truncate">
                        {displayName}
                      </Heading>
                      <Badge variant="forge" size="sm">
                        Verified Typist
                      </Badge>
                      {isCloudSource && (
                        <Badge variant="cyan" size="sm" dot>
                          Cloud Synced
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-400">
                      <span className="text-amber-400 font-semibold">@{displayUsername}</span>
                      <span>·</span>
                      <span className="truncate">{email}</span>
                    </div>

                    {profile?.bio && (
                      <p className="text-xs text-slate-300 font-sans italic pt-1 max-w-lg">
                        "{profile.bio}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Profile Controls */}
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleStartEdit}
                    leftIcon={<Edit3 className="w-3.5 h-3.5 text-amber-400" />}
                    className="border-[#222c40] hover:border-amber-400/50"
                  >
                    Edit Profile
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleSignOut}
                    leftIcon={<LogOut className="w-3.5 h-3.5 text-rose-400" />}
                    className="text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                  >
                    Sign Out
                  </Button>
                </div>
              </div>

              {/* Profile Account Metadata Footer */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#1a2233] text-xs font-mono">
                <div className="p-3 rounded-xl bg-[#0b0e14] border border-[#1b2333] space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    Member Since
                  </span>
                  <span className="text-slate-200 font-semibold">{createdAtFormatted}</span>
                </div>

                <div className="p-3 rounded-xl bg-[#0b0e14] border border-[#1b2333] space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    Security & RLS
                  </span>
                  <span className="text-emerald-400 font-semibold">Isolated Row Security</span>
                </div>

                <div className="p-3 rounded-xl bg-[#0b0e14] border border-[#1b2333] space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    Practice Streak
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-amber-400 font-bold">
                      {gamification?.streak.currentStreak ?? stats?.currentStreakDays ?? 0} Days
                    </span>
                    <span className="text-[10px] text-slate-500 font-normal">
                      (Best: {gamification?.streak.longestStreak ?? stats?.currentStreakDays ?? 0}d)
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            {/* 2. EDIT PROFILE SECTION (INLINE EXPANDABLE FORM) */}
            {isEditing && (
              <Card
                variant="default"
                className="p-6 bg-[#0e131d] border-amber-500/40 shadow-xl space-y-5 animate-in fade-in slide-in-from-top-3 duration-200"
              >
                <div className="flex items-center justify-between pb-3 border-b border-[#1c2638]">
                  <div className="flex items-center gap-2">
                    <Edit3 className="w-4 h-4 text-amber-400" />
                    <Heading as="h3" className="text-base font-bold text-white">
                      Edit Typist Profile
                    </Heading>
                  </div>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {editError && (
                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                    <span>{editError}</span>
                  </div>
                )}

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Display Name */}
                    <div className="space-y-1.5">
                      <label htmlFor="edit-display-name" className="text-xs font-mono text-slate-300">
                        Display Name
                      </label>
                      <input
                        id="edit-display-name"
                        type="text"
                        value={editDisplayName}
                        onChange={(e) => setEditDisplayName(e.target.value)}
                        placeholder="e.g. Satya Sharma"
                        maxLength={50}
                        className="w-full px-3 py-2 rounded-xl bg-[#141a27] border border-[#222c40] text-sm text-slate-200 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 font-sans"
                      />
                    </div>

                    {/* Username */}
                    <div className="space-y-1.5">
                      <label htmlFor="edit-username" className="text-xs font-mono text-slate-300">
                        Username <span className="text-slate-500">(alphanumeric, 3-30 chars)</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-xs text-slate-500 font-mono">
                          @
                        </span>
                        <input
                          id="edit-username"
                          type="text"
                          value={editUsername}
                          onChange={(e) => setEditUsername(e.target.value.toLowerCase())}
                          placeholder="speed_coder"
                          minLength={3}
                          maxLength={30}
                          className="w-full pl-7 pr-3 py-2 rounded-xl bg-[#141a27] border border-[#222c40] text-sm text-slate-200 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Bio */}
                  <div className="space-y-1.5">
                    <label htmlFor="edit-bio" className="text-xs font-mono text-slate-300">
                      Typist Bio / Motto <span className="text-slate-500">(optional)</span>
                    </label>
                    <input
                      id="edit-bio"
                      type="text"
                      value={editBio}
                      onChange={(e) => setEditBio(e.target.value)}
                      placeholder="Keyboard warrior coding at the speed of thought."
                      maxLength={160}
                      className="w-full px-3 py-2 rounded-xl bg-[#141a27] border border-[#222c40] text-sm text-slate-200 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 font-sans"
                    />
                  </div>

                  {/* Avatar URL & Preset Picker */}
                  <div className="space-y-3 pt-1">
                    <div className="space-y-1.5">
                      <label htmlFor="edit-avatar-url" className="text-xs font-mono text-slate-300 flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <LinkIcon className="w-3.5 h-3.5 text-amber-400" />
                          Avatar Image URL
                        </span>
                        <span className="text-slate-500">HTTP/HTTPS link</span>
                      </label>
                      <input
                        id="edit-avatar-url"
                        type="url"
                        value={editAvatarUrl}
                        onChange={(e) => setEditAvatarUrl(e.target.value)}
                        placeholder="https://example.com/my-avatar.png"
                        className="w-full px-3 py-2 rounded-xl bg-[#141a27] border border-[#222c40] text-sm text-slate-200 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 font-mono"
                      />
                    </div>

                    {/* Quick Avatar Presets */}
                    <div className="space-y-2">
                      <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                        <Smile className="w-3.5 h-3.5 text-amber-400" />
                        Or choose a developer avatar preset:
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {AVATAR_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setEditAvatarUrl(preset.url)}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-mono transition-all ${
                              editAvatarUrl === preset.url
                                ? 'bg-amber-500/20 border-amber-400 text-amber-300 font-bold'
                                : 'bg-[#121724] border-[#222c40] text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            <img
                              src={preset.url}
                              alt={preset.label}
                              className="w-4 h-4 rounded-full"
                            />
                            <span>{preset.label}</span>
                          </button>
                        ))}
                        {editAvatarUrl && (
                          <button
                            type="button"
                            onClick={() => setEditAvatarUrl('')}
                            className="px-2 py-1 text-[11px] font-mono text-slate-400 hover:text-rose-400"
                          >
                            Clear (Use Initials)
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Form Action Buttons */}
                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#1c2638]">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleCancelEdit}
                      disabled={isSaving}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={isSaving}
                      leftIcon={isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    >
                      {isSaving ? 'Saving Changes...' : 'Save Profile'}
                    </Button>
                  </div>
                </form>
              </Card>
            )}

            {/* 3. GAMIFICATION: XP, LEVEL & STREAK OVERVIEW */}
            {gamification && (
              <div className="space-y-6">
                <XpLevelCard xp={gamification.xp} streak={gamification.streak} />

                {/* ACHIEVEMENTS SHOWCASE OVERVIEW */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Heading as="h3" className="text-lg font-bold text-white flex items-center gap-2">
                        <Award className="w-5 h-5 text-amber-400" />
                        Achievements & Badges
                      </Heading>
                      <Badge variant="forge" size="sm">
                        {gamification.unlockedCount} / {gamification.totalCount} Unlocked
                      </Badge>
                    </div>

                    <Link
                      to="/achievements"
                      className="text-xs font-mono text-amber-400 hover:text-amber-300 transition-colors flex items-center gap-1"
                    >
                      <span>View All 10 Badges</span>
                      <span>→</span>
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    {/* Show first 4 achievements, prioritizing unlocked ones */}
                    {[...gamification.achievements]
                      .sort((a, b) => (b.unlocked ? 1 : 0) - (a.unlocked ? 1 : 0))
                      .slice(0, 4)
                      .map((ach) => (
                        <AchievementCard key={ach.id} achievement={ach} />
                      ))}
                  </div>
                </div>

                {/* AI TYPING COACH BANNER */}
                <Link to="/ai-coach" className="block focus:outline-none">
                  <Card
                    variant="interactive"
                    className="p-5 bg-gradient-to-r from-[#141b2b] via-[#101524] to-[#141b2b] border-[#222c42] hover:border-amber-400/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all shadow-lg"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 flex-shrink-0">
                        <Brain className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <Heading as="h4" className="text-sm font-bold text-white">
                            Personalized AI Typing Coach
                          </Heading>
                          <Badge variant="forge" size="sm">
                            GPT Powered
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          View diagnostic assessments, keystroke error patterns, and targeted practice plans.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-mono text-amber-400 font-semibold self-end sm:self-auto flex-shrink-0">
                      <span>Open AI Coach</span>
                      <span>→</span>
                    </div>
                  </Card>
                </Link>
              </div>
            )}

            {/* 4. PERFORMANCE STATISTICS CARDS */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Heading as="h3" className="text-lg font-bold text-white flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  Typing Telemetry Benchmarks
                </Heading>
                <Link
                  to="/#analytics"
                  className="text-xs font-mono text-slate-400 hover:text-amber-400 transition-colors"
                >
                  View Full Analytics →
                </Link>
              </div>

              {/* Real Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 font-mono">
                {/* 1. Best WPM */}
                <Card variant="default" className="p-4 sm:p-5 border-[#232f48] bg-[#121724]">
                  <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider">
                    <span>Best Speed</span>
                    <Flame className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-3xl sm:text-4xl font-extrabold text-amber-400">
                      {stats?.bestWpm || 0}
                    </span>
                    <span className="text-xs text-slate-500 font-normal">WPM</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 border-t border-[#1b253b] pt-1">
                    All-time fastest run
                  </p>
                </Card>

                {/* 2. Average WPM */}
                <Card variant="default" className="p-4 sm:p-5 border-[#232f48] bg-[#121724]">
                  <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider">
                    <span>Average Speed</span>
                    <Zap className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-3xl sm:text-4xl font-extrabold text-sky-400">
                      {stats?.avgWpm || 0}
                    </span>
                    <span className="text-xs text-slate-500 font-normal">WPM</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 border-t border-[#1b253b] pt-1">
                    Normalized average
                  </p>
                </Card>

                {/* 3. Average Accuracy */}
                <Card variant="default" className="p-4 sm:p-5 border-[#232f48] bg-[#121724]">
                  <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider">
                    <span>Avg Accuracy</span>
                    <Target className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-3xl sm:text-4xl font-extrabold text-emerald-400">
                      {stats?.avgAccuracy || 0}
                    </span>
                    <span className="text-xs text-slate-500 font-normal">%</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 border-t border-[#1b253b] pt-1">
                    Keystroke precision
                  </p>
                </Card>

                {/* 4. Completed Tests */}
                <Card variant="default" className="p-4 sm:p-5 border-[#232f48] bg-[#121724]">
                  <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider">
                    <span>Completed Tests</span>
                    <Trophy className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-3xl sm:text-4xl font-extrabold text-white">
                      {stats?.completedTests || 0}
                    </span>
                    <span className="text-xs text-slate-500 font-normal">runs</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 border-t border-[#1b253b] pt-1">
                    Logged in database
                  </p>
                </Card>

                {/* 5. Total Practice Time */}
                <Card variant="default" className="p-4 sm:p-5 border-[#232f48] bg-[#121724]">
                  <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider">
                    <span>Practice Time</span>
                    <Clock className="w-4 h-4 text-slate-400" />
                  </div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-2xl sm:text-3xl font-extrabold text-white">
                      {formattedPracticeTime}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 border-t border-[#1b253b] pt-1">
                    Cumulative keystroke time
                  </p>
                </Card>

                {/* 6. Current Streak */}
                <Card variant="default" className="p-4 sm:p-5 border-[#232f48] bg-[#121724]">
                  <div className="flex items-center justify-between text-xs text-slate-400 uppercase tracking-wider">
                    <span>Typing Streak</span>
                    <Flame className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="flex items-baseline gap-1 mt-2">
                    <span className="text-3xl sm:text-4xl font-extrabold text-amber-400">
                      {gamification?.streak.currentStreak ?? stats?.currentStreakDays ?? 0}
                    </span>
                    <span className="text-xs text-slate-500 font-normal">days</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 border-t border-[#1b253b] pt-1">
                    {gamification?.streak.longestStreak
                      ? `Longest streak: ${gamification.streak.longestStreak} days`
                      : stats?.currentStreakDays
                      ? 'Streak active today'
                      : stats?.lastActiveDate
                      ? `Last active: ${stats.lastActiveDate}`
                      : 'Take a test to start streak'}
                  </p>
                </Card>
              </div>

              {/* Empty State Banner if 0 tests completed */}
              {(!stats || stats.completedTests === 0) && (
                <div className="p-6 rounded-2xl bg-[#0e131d] border border-[#1d2536] text-center space-y-3">
                  <Flame className="w-8 h-8 text-amber-400 mx-auto" />
                  <Heading as="h4" className="text-white text-base">
                    No Practice Tests Recorded Yet
                  </Heading>
                  <Text variant="muted" className="text-xs text-slate-400 max-w-sm mx-auto">
                    Take your first test in the Typing Arena to record speed, accuracy, and begin your daily practice streak.
                  </Text>
                  <div className="pt-2">
                    <Link to="/">
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Flame className="w-3.5 h-3.5 fill-neutral-950 stroke-neutral-950" />}
                      >
                        Start First Typing Test
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* 4. SECURITY & DATABASE STATUS CARD */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-6 bg-[#0f131c] border-[#1d2536] space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-[#18202e]">
                  <User className="w-4 h-4 text-amber-400" />
                  <Heading as="h4" className="text-sm font-bold text-white">
                    Identity & Auth Metadata
                  </Heading>
                </div>

                <div className="space-y-3 text-xs font-mono">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">User UUID</span>
                    <span className="text-slate-300 select-all break-all">{user.id}</span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Email</span>
                    <span className="text-slate-300">{email}</span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase">Provider</span>
                    <Badge variant="outline" size="sm">
                      {user.app_metadata?.provider || 'email'}
                    </Badge>
                  </div>
                </div>
              </Card>

              <Card className="p-6 bg-[#0f131c] border-[#1d2536] space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-[#18202e]">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-emerald-400" />
                    <Heading as="h4" className="text-sm font-bold text-white">
                      Row-Level Security (RLS)
                    </Heading>
                  </div>
                  <Badge variant="forge" size="sm">
                    Isolated
                  </Badge>
                </div>

                <div className="space-y-3 text-xs text-slate-400">
                  <p className="leading-relaxed">
                    Your profile data and typing telemetry are isolated by PostgreSQL Row Level Security.
                  </p>

                  <div className="p-3 rounded-lg bg-[#0b0e14] border border-[#1b2333] space-y-1 text-[11px] font-mono">
                    <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Zero-Trust Privacy</span>
                    </div>
                    <p className="text-slate-500">
                      Users can only select and update their own rows in <code className="text-amber-300">profiles</code> and <code className="text-amber-300">typing_tests</code>.
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </>
        )}
      </Container>
    </div>
  )
}
