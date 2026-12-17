import React, { useState, useEffect, useCallback } from 'react'
import {
  X,
  Mail,
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Info,
} from 'lucide-react'
import { useAuth } from '../../hooks'
import { Button, Card, Badge, Heading, Text } from '../ui'

export interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
  initialMode?: 'signin' | 'signup'
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'signin',
}) => {
  const { signIn, signUp, error, clearError, isConfigured } = useAuth()

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const [confirmationNotice, setConfirmationNotice] = useState<string | null>(null)

  const handleClose = useCallback(() => {
    setEmail('')
    setPassword('')
    setDisplayName('')
    setLocalError(null)
    setConfirmationNotice(null)
    clearError()
    onClose()
  }, [clearError, onClose])

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, handleClose])

  if (!isOpen) return null

  const handleTabChange = (newMode: 'signin' | 'signup') => {
    setMode(newMode)
    clearError()
    setLocalError(null)
    setConfirmationNotice(null)
  }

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
      setLocalError('Please enter your password.')
      return false
    }
    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.')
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
      if (mode === 'signin') {
        const result = await signIn({ email: email.trim(), password })
        if (result.success) {
          onClose()
        }
      } else {
        const result = await signUp({
          email: email.trim(),
          password,
          displayName: displayName.trim() || undefined,
        })
        if (result.success) {
          if (result.requiresEmailConfirmation) {
            setConfirmationNotice(
              'Account created! Please check your email inbox to confirm your address before logging in.'
            )
          } else {
            onClose()
          }
        }
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const activeError = localError || error

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <Card
        variant="highlight"
        className="w-full max-w-md bg-[#10141e] border-[#222c40] p-6 sm:p-8 space-y-6 shadow-2xl relative"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1a2336] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 transition-colors"
          aria-label="Close authentication modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="forge" size="sm">
              TypeForge Auth
            </Badge>
            <span className="text-[11px] text-slate-500 font-mono">Supabase Integration</span>
          </div>
          <Heading as="h3" id="auth-modal-title" className="text-xl sm:text-2xl text-white font-bold">
            {mode === 'signin' ? 'Welcome back, Typist' : 'Create your account'}
          </Heading>
          <Text variant="muted" className="text-xs sm:text-sm text-slate-400">
            {mode === 'signin'
              ? 'Sign in to access your typing telemetry, benchmarks, and profile.'
              : 'Join TypeForge to track long-term speed metrics and sync your history.'}
          </Text>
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

        {/* Sign In / Sign Up Mode Switcher Tabs */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-[#0b0e14] border border-[#1b2333]">
          <button
            type="button"
            onClick={() => handleTabChange('signin')}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              mode === 'signin'
                ? 'bg-[#182133] text-amber-400 shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('signup')}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              mode === 'signup'
                ? 'bg-[#182133] text-amber-400 shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Error Alert Banner */}
        {activeError && (
          <div
            className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 animate-in fade-in duration-150"
            role="alert"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <span className="leading-snug">{activeError}</span>
          </div>
        )}

        {/* Email Confirmation Banner */}
        {confirmationNotice && (
          <div
            className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5 animate-in fade-in duration-150"
            role="status"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            <span className="leading-snug">{confirmationNotice}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div className="space-y-1.5">
              <label
                htmlFor="auth-display-name"
                className="block text-xs font-medium text-slate-300"
              >
                Display Name <span className="text-slate-500">(Optional)</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-display-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Typist"
                  className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-[#090c12] border border-[#1f283b] rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-400/80 focus:ring-1 focus:ring-amber-400/80 transition-colors"
                  autoComplete="name"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="developer@typeforge.dev"
                required
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-[#090c12] border border-[#1f283b] rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-400/80 focus:ring-1 focus:ring-amber-400/80 transition-colors"
                autoComplete="email"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-[#090c12] border border-[#1f283b] rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-400/80 focus:ring-1 focus:ring-amber-400/80 transition-colors"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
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
            {mode === 'signup' && (
              <span className="text-[11px] text-slate-500 block">
                Must contain at least 6 characters.
              </span>
            )}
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
              {mode === 'signin' ? 'Sign In to TypeForge' : 'Create Account'}
            </Button>
          </div>
        </form>

        {/* Footer Note */}
        <div className="pt-2 border-t border-[#1a2233] text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400/70" />
          <span>Session encrypted & securely managed via Supabase</span>
        </div>
      </Card>
    </div>
  )
}
