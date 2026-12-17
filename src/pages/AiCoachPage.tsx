import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Brain,
  Sparkles,
  ArrowLeft,
  RefreshCw,
  Play,
  AlertCircle,
  LogIn,
  Keyboard,
  ShieldAlert,
} from 'lucide-react'
import {
  Container,
  Heading,
  Text,
  Button,
  Card,
  Badge,
} from '../components/ui'
import { useAuth } from '../hooks'
import { fetchCoachAnalysis } from '../services/aiCoachService'
import type {
  CoachAnalysis,
  CoachTelemetrySnapshot,
  CoachRecommendation,
} from '../types/coach'
import {
  CoachTelemetryOverview,
  CoachTargetCard,
  CoachInsightCard,
  CoachRecommendationsList,
  CoachDailyPlanCard,
} from '../components/coach'

export const AiCoachPage: React.FC = () => {
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [analysis, setAnalysis] = useState<CoachAnalysis | null>(null)
  const [telemetry, setTelemetry] = useState<CoachTelemetrySnapshot | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasRequestedAnalysis, setHasRequestedAnalysis] = useState(false)

  // Load existing cached analysis on mount if available
  useEffect(() => {
    let isCancelled = false

    const runInitialFetch = async () => {
      if (!isAuthenticated && !user) {
        return
      }

      setIsLoading(true)
      setError(null)

      try {
        const res = await fetchCoachAnalysis({
          forceRefresh: false,
          userId: user?.id,
        })

        if (!isCancelled) {
          if (res.success && res.data) {
            setAnalysis(res.data)
            setTelemetry(res.telemetry || null)
            setHasRequestedAnalysis(true)
          } else if (res.error) {
            setError(res.error)
          }
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err instanceof Error ? err.message : 'Failed to retrieve AI Coach data.')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    runInitialFetch()

    return () => {
      isCancelled = true
    }
  }, [isAuthenticated, user])

  // Explicit user-triggered performance analysis
  const handleAnalyzePerformance = async (forceRefresh = true) => {
    setIsLoading(true)
    setError(null)
    setHasRequestedAnalysis(true)

    try {
      const res = await fetchCoachAnalysis({
        forceRefresh,
        userId: user?.id,
      })

      if (res.success && res.data) {
        setAnalysis(res.data)
        setTelemetry(res.telemetry || null)
      } else {
        setError(res.error || 'AI analysis could not be generated.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error generating AI analysis.')
    } finally {
      setIsLoading(false)
    }
  }

  // Handle direct launch of a recommended practice exercise
  const handleStartExercise = (rec: CoachRecommendation) => {
    navigate('/', {
      state: {
        targetConfig: {
          mode: rec.targetMode,
          timeLimit: rec.config.timeLimit || 30,
          wordCount: rec.config.wordCount || 25,
          quoteLength: rec.config.quoteLength || 'medium',
          customText: rec.config.customText,
        },
        autoFocusArena: true,
      },
    })
  }

  return (
    <div className="py-8 md:py-14 space-y-10">
      <Container size="lg" className="space-y-8">
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-amber-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Typing Arena</span>
          </Link>

          {analysis && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleAnalyzePerformance(true)}
              disabled={isLoading}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
              className="text-xs font-mono border-[#20293d] hover:border-amber-400/50"
            >
              {isLoading ? 'Synthesizing...' : 'Re-analyze Telemetry'}
            </Button>
          )}
        </div>

        {/* Hero Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#1b2336]">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-neutral-950 font-bold shadow-lg shadow-amber-500/10">
                <Brain className="h-6 w-6 fill-neutral-950 stroke-neutral-950" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <Heading as="h1" className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    AI Typing Coach
                  </Heading>
                  <Badge variant="forge" size="sm">
                    GPT Diagnostics
                  </Badge>
                </div>
              </div>
            </div>
            <Text variant="muted" className="text-xs sm:text-sm text-slate-400 max-w-xl">
              Intelligent performance diagnosis, keystroke cadence analysis, and personalized practice regimes powered by AI.
            </Text>
          </div>

          {/* Primary Action Button */}
          {!hasRequestedAnalysis && !analysis && (
            <div className="self-start md:self-auto">
              <Button
                variant="primary"
                size="md"
                onClick={() => handleAnalyzePerformance(false)}
                disabled={isLoading}
                leftIcon={<Sparkles className="w-4 h-4 fill-neutral-950 stroke-neutral-950" />}
                className="shadow-lg shadow-amber-500/20 text-sm font-bold"
              >
                {isLoading ? 'Analyzing Telemetry...' : 'Analyze My Performance'}
              </Button>
            </div>
          )}
        </div>

        {/* Unauthenticated Advisory Banner (When user is not signed in) */}
        {!isAuthenticated && (
          <Card
            variant="default"
            className="p-5 bg-gradient-to-r from-[#141b2a] via-[#101522] to-[#141b2a] border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="text-xs font-semibold text-white block">
                  Guest Session Detected
                </span>
                <p className="text-xs text-slate-400 max-w-lg leading-relaxed">
                  Sign in with Supabase to analyze your full cloud typing history and persist AI coaching milestones across devices.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto flex-shrink-0">
              <Link to="/login">
                <Button variant="outline" size="sm" leftIcon={<LogIn className="w-3.5 h-3.5" />}>
                  Sign In
                </Button>
              </Link>

              {!analysis && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleAnalyzePerformance(false)}
                  disabled={isLoading}
                  leftIcon={<Sparkles className="w-3.5 h-3.5 fill-neutral-950 stroke-neutral-950" />}
                >
                  Analyze Local Runs
                </Button>
              )}
            </div>
          </Card>
        )}

        {/* Error Alert Banner */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between text-rose-300 text-xs font-mono animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{error}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleAnalyzePerformance(true)}
              className="text-rose-400 hover:text-rose-200"
            >
              Retry
            </Button>
          </div>
        )}

        {/* Loading Skeleton Animation State */}
        {isLoading && (
          <div className="space-y-6 animate-pulse">
            <div className="p-6 rounded-2xl bg-[#0f1420] border border-[#1d2638] space-y-4 text-center">
              <div className="flex justify-center">
                <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center animate-spin">
                  <Sparkles className="w-6 h-6 text-amber-400" />
                </div>
              </div>
              <Heading as="h3" className="text-base font-bold text-white">
                Consulting AI Typing Coach...
              </Heading>
              <Text variant="muted" className="text-xs text-slate-400 max-w-md mx-auto">
                Synthesizing keystroke velocity, evaluating penalty gaps, and generating personalized exercises.
              </Text>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-24 rounded-xl bg-[#10141f] border border-[#1b2333]" />
              ))}
            </div>

            <div className="h-32 rounded-2xl bg-[#10141f] border border-[#1b2333]" />
          </div>
        )}

        {/* Empty History State (0 tests completed) */}
        {!isLoading && analysis && analysis.testsAnalyzedCount === 0 && (
          <Card className="p-8 sm:p-12 text-center bg-[#0d121c] border-[#1d2638] space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-400">
              <Keyboard className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <Heading as="h3" className="text-lg font-bold text-white">
                No Typing Sessions Recorded Yet
              </Heading>
              <Text variant="muted" className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
                Complete at least one practice test in the Typing Arena so the AI Coach can extract your keystroke cadence and error metrics.
              </Text>
            </div>

            <div className="pt-2">
              <Link to="/">
                <Button
                  variant="primary"
                  size="md"
                  leftIcon={<Play className="w-4 h-4 fill-neutral-950 stroke-neutral-950" />}
                >
                  Start First Typing Test
                </Button>
              </Link>
            </div>
          </Card>
        )}

        {/* Initial Prompt State (Before user clicks Analyze My Performance) */}
        {!isLoading && !analysis && !error && (
          <Card className="p-8 sm:p-12 text-center bg-[#0d121c] border-[#1d2638] space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto text-amber-400">
              <Brain className="w-7 h-7" />
            </div>

            <div className="space-y-1.5 max-w-md mx-auto">
              <Heading as="h3" className="text-lg font-bold text-white">
                Ready for AI Performance Analysis
              </Heading>
              <Text variant="muted" className="text-xs sm:text-sm text-slate-400">
                Click below to analyze your typing telemetry, identify blind spots, and receive structured exercises tailored to your pace.
              </Text>
            </div>

            <div>
              <Button
                variant="primary"
                size="md"
                onClick={() => handleAnalyzePerformance(false)}
                leftIcon={<Sparkles className="w-4 h-4 fill-neutral-950 stroke-neutral-950" />}
                className="shadow-lg shadow-amber-500/20"
              >
                Analyze My Performance
              </Button>
            </div>
          </Card>
        )}

        {/* Full Analysis Content State */}
        {!isLoading && analysis && analysis.testsAnalyzedCount > 0 && (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* 1. Measured Database Telemetry Overview */}
            {telemetry && (
              <CoachTelemetryOverview
                telemetry={telemetry}
                modelUsed={analysis.modelUsed}
                isCached={analysis.isCached}
                analyzedAt={analysis.analyzedAt}
              />
            )}

            {/* 2. Target Milestone Calibration Card */}
            <CoachTargetCard
              currentWpm={analysis.currentWpm}
              targetWpm={analysis.targetWpm}
              currentAccuracy={telemetry ? telemetry.avgAccuracy : 95}
              targetAccuracy={analysis.targetAccuracy}
            />

            {/* 3. Performance Summary, Strengths, Weaknesses, Error Patterns */}
            <CoachInsightCard
              summary={analysis.summary}
              strengths={analysis.strengths}
              weaknesses={analysis.weaknesses}
              errorPatterns={analysis.errorPatterns}
              insufficientData={analysis.insufficientData}
            />

            {/* 4. Personalized Practice Recommendations with Direct Launch */}
            <CoachRecommendationsList
              recommendations={analysis.recommendations}
              onStartExercise={handleStartExercise}
            />

            {/* 5. Recommended Daily Practice Plan */}
            <CoachDailyPlanCard dailyPlan={analysis.dailyPlan} />
          </div>
        )}
      </Container>
    </div>
  )
}
