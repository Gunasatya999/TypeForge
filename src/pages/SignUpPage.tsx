import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Flame,
  ArrowLeft,
  Sparkles,
  Info,
} from 'lucide-react'
import { useAuth } from '../hooks'
import { Button, Card, Container, Heading, Text } from '../components/ui'

export const SignUpPage: React.FC = () => {
  const { signUp, isAuthenticated, isLoading, error, clearError, isConfigured } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const [confirmationNotice, setConfirmationNotice] = useState<string | null>(null)

  // Redirect if already authenticated
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      const destination = (location.state as { from?: { pathname?: string } })?.from?.pathname || '/'
      navigate(destination, { replace: true })
    }
  }, [isAuthenticated, isLoading, navigate, location])

  // Clear context error on unmount
  useEffect(() => {
    return () => {
      clearError()
    }
  }, [clearError])

  const validate = (): boolean => {
    setLocalError(null)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!email.trim()) {
      setLocalError('Please enter your email address.')
      return false
    }
    if (!emailRegex.test(email.trim())) {
      setLocalError('Please enter a valid email address.')
      return false
    }
    if (!password) {
      setLocalError('Please enter a password.')
      return false
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters in length.')
      return false
    }
    if (!confirmPassword) {
      setLocalError('Please confirm your password.')
      return false
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match. Please re-enter.')
      return false
    }

    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setIsSubmitting(true)
    clearError()
    setConfirmationNotice(null)

    try {
      const result = await signUp({
        email: email.trim(),
        password,
        displayName: displayName.trim() || undefined,
      })

      if (result.success) {
        if (result.requiresEmailConfirmation) {
          setConfirmationNotice(
            'Account created successfully! Please check your email inbox to confirm your address before logging in.'
          )
        } else {
          const destination =
            (location.state as { from?: { pathname?: string } })?.from?.pathname || '/'
          navigate(destination, { replace: true })
        }
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const activeError = localError || error

  return (
    <Container size="sm" className="py-12 sm:py-20">
      <Card
        variant="highlight"
        className="bg-[#10141e] border-[#20293d] p-6 sm:p-10 space-y-6 shadow-2xl relative"
      >
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-200 text-xs transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Practice</span>
          </Link>

          <div className="flex items-center justify-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500 text-neutral-950 font-bold shadow-lg shadow-amber-500/20">
              <Flame className="h-6 w-6 fill-neutral-950 stroke-neutral-950" />
            </div>
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono">
              <span>Create Account</span>
            </div>
            <Heading as="h1" className="text-2xl sm:text-3xl text-white font-bold tracking-tight">
              Join TypeForge
            </Heading>
            <Text variant="muted" className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto">
              Create an account to track your typing benchmarks, accuracy graphs, and custom telemetry.
            </Text>
          </div>
        </div>

        {/* Supabase Unconfigured Warning Notice */}
        {!isConfigured && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
            <div className="space-y-1">
              <span className="font-semibold block">Supabase credentials pending setup</span>
              <p className="text-amber-300/80 leading-relaxed text-[11px]">
                Create a <code className="text-amber-200 font-mono">.env</code> file from{' '}
                <code className="text-amber-200 font-mono">.env.example</code> with your project URL
                and anon key to enable live database authentication.
              </p>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {activeError && (
          <div
            className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 animate-in fade-in duration-150"
            role="alert"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <span className="leading-snug">{activeError}</span>
          </div>
        )}

        {/* Confirmation Success Banner */}
        {confirmationNotice && (
          <div
            className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5 animate-in fade-in duration-150"
            role="status"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            <span className="leading-snug">{confirmationNotice}</span>
          </div>
        )}

        {/* Sign Up Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="signup-username" className="block text-xs font-medium text-slate-300">
              Username <span className="text-slate-500">(Optional)</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="signup-username"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="alex_typist"
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-[#090c12] border border-[#1f283b] rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-400/80 focus:ring-1 focus:ring-amber-400/80 transition-colors"
                autoComplete="name"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="signup-email" className="block text-xs font-medium text-slate-300">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="signup-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (activeError) setLocalError(null)
                }}
                placeholder="developer@typeforge.dev"
                required
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-[#090c12] border border-[#1f283b] rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-400/80 focus:ring-1 focus:ring-amber-400/80 transition-colors"
                autoComplete="email"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="signup-password" className="block text-xs font-medium text-slate-300">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (activeError) setLocalError(null)
                }}
                placeholder="••••••••••••"
                required
                className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-[#090c12] border border-[#1f283b] rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-400/80 focus:ring-1 focus:ring-amber-400/80 transition-colors"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <span className="text-[11px] text-slate-500 block">
              Must contain at least 6 characters.
            </span>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="signup-confirm-password" className="block text-xs font-medium text-slate-300">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="signup-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  if (activeError) setLocalError(null)
                }}
                placeholder="••••••••••••"
                required
                className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-[#090c12] border border-[#1f283b] rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-400/80 focus:ring-1 focus:ring-amber-400/80 transition-colors"
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full font-semibold shadow-md shadow-amber-500/10"
              isLoading={isSubmitting}
              rightIcon={!isSubmitting ? <ArrowRight className="w-4 h-4" /> : undefined}
            >
              Create Account
            </Button>
          </div>
        </form>

        {/* Sign In Link */}
        <div className="pt-2 text-center text-xs text-slate-400 space-y-2">
          <div>
            Already have an account?{' '}
            <Link
              to="/login"
              state={location.state}
              className="text-amber-400 hover:text-amber-300 font-semibold underline underline-offset-4 transition-colors"
            >
              Sign In
            </Link>
          </div>
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-2 border-t border-[#1a2233]">
            <Sparkles className="w-3.5 h-3.5 text-amber-400/70" />
            <span>Encrypted Supabase Authentication</span>
          </div>
        </div>
      </Card>
    </Container>
  )
}
