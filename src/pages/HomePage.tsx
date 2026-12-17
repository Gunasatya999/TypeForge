import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'

import {
  Keyboard,
  Flame,
  Zap,
  BarChart3,
  Brain,
  Shield,
  ArrowRight,
  Sparkles,
  Trophy,
  CheckCircle2,
} from 'lucide-react'
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  Container,
  Badge,
  Heading,
  Text,
  Kbd,
} from '../components/ui'
import { TypingArena } from '../components/typing'
import { StatsDashboard } from '../components/stats'
import { useAuth } from '../hooks'
import type { TestModeConfig } from '../types/typing'

interface HomePageProps {
  onStartTyping?: () => void
  onOpenLoginModal?: () => void
}

interface LocationState {
  targetConfig?: Partial<TestModeConfig>
  autoFocusArena?: boolean
}

export const HomePage: React.FC<HomePageProps> = ({ onStartTyping, onOpenLoginModal }) => {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  const locationState = location.state as LocationState | null
  const [completedRunCount, setCompletedRunCount] = useState(0)

  // Auto-scroll to typing arena or hash target when navigating to HomePage
  useEffect(() => {
    if (locationState?.autoFocusArena) {
      const arenaEl = document.getElementById('typing-arena')
      if (arenaEl) {
        setTimeout(() => {
          arenaEl.scrollIntoView({ behavior: 'smooth' })
        }, 100)
      }
      return
    }

    if (location.hash) {
      const targetId = location.hash.slice(1)
      const targetEl = document.getElementById(targetId)
      if (targetEl) {
        setTimeout(() => {
          targetEl.scrollIntoView({ behavior: 'smooth' })
        }, 100)
      }
    }
  }, [locationState, location.hash])

  const handleStartTypingClick = () => {
    if (onStartTyping) {
      onStartTyping()
    } else {
      const arenaEl = document.getElementById('typing-arena')
      if (arenaEl) {
        arenaEl.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }

  return (
    <div className="space-y-24 py-6 md:py-12">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden">
        <Container size="lg" className="text-center space-y-8">
          {/* Subtle Top Badge */}
          <div className="inline-flex items-center gap-2">
            <Badge variant="forge" size="md" dot>
              TypeForge v1.0 — Developer Edition
            </Badge>
          </div>

          {/* Core Slogan / Heading */}
          <div className="space-y-4 max-w-4xl mx-auto">
            <Heading as="h1" className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.15]">
              Practice typing.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500">
                Improve your speed.
              </span>{' '}
              Track your progress.
            </Heading>
            <Text variant="lead" className="text-slate-400 max-w-2xl mx-auto text-base sm:text-lg sm:leading-relaxed">
              A distraction-free, low-latency typing platform built for developers, engineers, and keyboard enthusiasts. Clean telemetry, zero fluff.
            </Text>
          </div>

          {/* Primary Call to Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Button
              variant="primary"
              size="lg"
              onClick={handleStartTypingClick}
              leftIcon={<Flame className="w-5 h-5 fill-neutral-950 stroke-neutral-950" />}
              rightIcon={<ArrowRight className="w-4 h-4 ml-1" />}
              className="w-full sm:w-auto px-7 py-3 text-base shadow-lg shadow-amber-500/10 cursor-pointer"
            >
              Start Typing
            </Button>

            {isAuthenticated ? (
              <Link to="/profile">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto px-6 py-3 text-base"
                >
                  View Typist Profile
                </Button>
              </Link>
            ) : (
              <Link to="/login">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto px-6 py-3 text-base"
                >
                  Sign In to Save Stats
                </Button>
              </Link>
            )}
          </div>

          {/* Quick micro-hint */}
          <div className="flex items-center justify-center gap-2 text-xs text-slate-500 pt-2">
            <span>Press</span>
            <Kbd>tab</Kbd>
            <span>+</span>
            <Kbd>enter</Kbd>
            <span>to quick-start a 30s session</span>
          </div>
        </Container>
      </section>

      {/* 2. LIVE TYPING PRACTICE ARENA */}
      <section id="typing-arena" className="scroll-mt-24">
        <Container size="lg" className="space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <span className="text-xs uppercase tracking-wider font-semibold text-amber-400">
                  Interactive Practice Arena
                </span>
                {locationState?.targetConfig && (
                  <Badge variant="cyan" size="sm">
                    AI Prescribed Drill Active
                  </Badge>
                )}
              </div>
              <Heading as="h3">Typing Session Workspace</Heading>
            </div>
          </div>

          {/* Live Typing Engine Arena with Mode Selector & Custom Modal */}
          <TypingArena
            key={locationState?.targetConfig ? JSON.stringify(locationState.targetConfig) : 'default-arena'}
            initialConfig={locationState?.targetConfig}
            onComplete={() => setCompletedRunCount((c) => c + 1)}
          />
        </Container>
      </section>

      {/* 3. LOCAL STATISTICS DASHBOARD */}
      <section id="analytics" className="scroll-mt-24">
        <Container size="lg">
          <StatsDashboard
            refreshTrigger={completedRunCount}
            onStartTest={() => {
              const arenaEl = document.getElementById('typing-arena')
              if (arenaEl) arenaEl.scrollIntoView({ behavior: 'smooth' })
            }}
          />
        </Container>
      </section>

      {/* 4. FEATURE HIGHLIGHTS */}
      <section id="features">
        <Container size="lg" className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <Badge variant="cyan" size="sm">
              Architecture
            </Badge>
            <Heading as="h2">Built for Developer Flow State</Heading>
            <Text variant="muted">
              Designed from the keyboard up to eliminate friction, unnecessary clicks, and input delay.
            </Text>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <Card variant="interactive">
              <CardHeader>
                <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-2">
                  <Zap className="w-5 h-5" />
                </div>
                <CardTitle>Zero-Lag Engine</CardTitle>
                <CardDescription>
                  Sub-millisecond keyboard response using optimized React hooks and zero redundant render cycles.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card variant="interactive">
              <CardHeader>
                <div className="w-10 h-10 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 mb-2">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <CardTitle>In-Depth Telemetry</CardTitle>
                <CardDescription>
                  Instant breakdown of Net WPM, Raw WPM, character error heatmaps, and burst acceleration curves.
                </CardDescription>
              </CardHeader>
            </Card>

            <Link to="/ai-coach" className="block focus:outline-none">
              <Card variant="interactive" className="h-full hover:border-purple-500/50 transition-colors">
                <CardHeader>
                  <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-2">
                    <Brain className="w-5 h-5" />
                  </div>
                  <CardTitle className="flex items-center justify-between">
                    <span>AI Typing Coach</span>
                    <Badge variant="cyan" size="sm">New</Badge>
                  </CardTitle>
                  <CardDescription>
                    Identifies troublesome finger transitions and generates targeted practice drills to break plateaus.
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>

            <Card variant="interactive">
              <CardHeader>
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-2">
                  <Keyboard className="w-5 h-5" />
                </div>
                <CardTitle>Keyboard-First UX</CardTitle>
                <CardDescription>
                  Never lift your fingers from the home row. Complete control over restarts, modes, and dialogs.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card variant="interactive">
              <CardHeader>
                <div className="w-10 h-10 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-2">
                  <Trophy className="w-5 h-5" />
                </div>
                <CardTitle>Verified Leaderboards</CardTitle>
                <CardDescription>
                  Compete on daily, weekly, and all-time global ladders with server-side validation against bots.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card variant="interactive">
              <CardHeader>
                <div className="w-10 h-10 rounded-lg bg-slate-500/10 border border-slate-500/20 flex items-center justify-center text-slate-300 mb-2">
                  <Shield className="w-5 h-5" />
                </div>
                <CardTitle>Privacy & Cloud Sync</CardTitle>
                <CardDescription>
                  Practicing offline? Your stats sync seamlessly with Supabase Row Level Security when logged in.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </Container>
      </section>

      {/* 5. CALL TO ACTION BANNER */}
      <section>
        <Container size="lg">
          <Card variant="highlight" className="p-8 sm:p-12 text-center bg-gradient-to-b from-[#131926] to-[#0e121a]">
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto shadow-inner">
                <Sparkles className="w-6 h-6" />
              </div>

              <div className="space-y-2">
                <Heading as="h2" className="text-2xl sm:text-3xl font-bold">
                  Ready to test your typing speed?
                </Heading>
                <Text variant="muted" className="text-slate-400 max-w-lg mx-auto">
                  No account required to practice. Instant test initialization with clean telemetry.
                </Text>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleStartTypingClick}
                  leftIcon={<Flame className="w-5 h-5 fill-neutral-950 stroke-neutral-950" />}
                  className="w-full sm:w-auto px-8"
                >
                  Start Typing Now
                </Button>
                {isAuthenticated ? (
                  <Link to="/profile" className="w-full sm:w-auto">
                    <Button
                      variant="secondary"
                      size="lg"
                      className="w-full sm:w-auto"
                    >
                      View Your Profile
                    </Button>
                  </Link>
                ) : (
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={onOpenLoginModal}
                    className="w-full sm:w-auto"
                  >
                    Create Free Profile
                  </Button>
                )}
              </div>

              <div className="pt-4 flex items-center justify-center gap-4 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Free & Open
                </span>
                <span>·</span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Zero telemetry lag
                </span>
                <span>·</span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Privacy-first
                </span>
              </div>
            </div>
          </Card>
        </Container>
      </section>
    </div>
  )
}
