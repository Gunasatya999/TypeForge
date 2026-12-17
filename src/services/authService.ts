import { supabase, isSupabaseConfigured } from '../lib/supabase'
import type {
  AuthCredentials,
  SignUpCredentials,
  AuthResponseResult,
  Session,
  User,
} from '../types/auth'
import type { AuthChangeEvent } from '@supabase/supabase-js'

/**
 * Translates raw Supabase and network errors into human-friendly, user-facing error messages.
 */
export function formatAuthError(error: unknown): string {
  if (!error) return 'An unexpected authentication error occurred.'

  if (typeof error === 'string') return error

  const msg = (error as { message?: string }).message || ''

  // Known Supabase error code patterns
  if (msg.includes('Invalid login credentials')) {
    return 'Invalid email or password. Please check your credentials and try again.'
  }
  if (msg.includes('Email not confirmed')) {
    return 'Your email address has not been confirmed. Please check your inbox for the confirmation link.'
  }
  if (msg.includes('User already registered') || msg.includes('already registered')) {
    return 'An account with this email address already exists. Try signing in instead.'
  }
  if (msg.includes('Password should be at least 6 characters')) {
    return 'Password must be at least 6 characters in length.'
  }
  if (msg.includes('rate limit') || msg.includes('over_email_send_rate_limit')) {
    return 'Too many attempts. Please wait a few moments before trying again.'
  }
  if (msg.includes('Network') || msg.includes('fetch')) {
    return 'Network connection error. Please verify your internet connection.'
  }
  if (msg.includes('valid email')) {
    return 'Please enter a valid email address.'
  }

  return msg || 'Authentication request failed. Please try again.'
}

/**
 * Signs up a new user with email and password.
 */
export async function authSignUp(credentials: SignUpCredentials): Promise<AuthResponseResult> {
  if (!isSupabaseConfigured) {
    return {
      success: false,
      error:
        'Supabase authentication is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.',
    }
  }

  try {
    const emailRedirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined

    const { data, error } = await supabase.auth.signUp({
      email: credentials.email.trim(),
      password: credentials.password,
      options: {
        emailRedirectTo,
        data: {
          display_name: credentials.displayName?.trim() || credentials.email.split('@')[0],
        },
      },
    })

    if (error) {
      return {
        success: false,
        error: formatAuthError(error),
      }
    }

    // When Supabase email confirmation is enabled, session is null until user confirms
    const requiresEmailConfirmation = !data.session && Boolean(data.user)

    return {
      success: true,
      requiresEmailConfirmation,
    }
  } catch (err) {
    return {
      success: false,
      error: formatAuthError(err),
    }
  }
}

/**
 * Signs in an existing user with email and password.
 */
export async function authSignIn(credentials: AuthCredentials): Promise<AuthResponseResult> {
  if (!isSupabaseConfigured) {
    return {
      success: false,
      error:
        'Supabase authentication is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.',
    }
  }

  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: credentials.email.trim(),
      password: credentials.password,
    })

    if (error) {
      return {
        success: false,
        error: formatAuthError(error),
      }
    }

    return { success: true }
  } catch (err) {
    return {
      success: false,
      error: formatAuthError(err),
    }
  }
}

/**
 * Signs out the currently authenticated user.
 */
export async function authSignOut(): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured) {
    return { error: null }
  }

  try {
    const { error } = await supabase.auth.signOut()
    if (error) {
      return { error: formatAuthError(error) }
    }
    return { error: null }
  } catch (err) {
    return { error: formatAuthError(err) }
  }
}

/**
 * Retrieves the current active session.
 */
export async function authGetSession(): Promise<Session | null> {
  if (!isSupabaseConfigured) return null

  try {
    const { data } = await supabase.auth.getSession()
    return data.session
  } catch {
    return null
  }
}

/**
 * Retrieves the current authenticated user.
 */
export async function authGetUser(): Promise<User | null> {
  if (!isSupabaseConfigured) return null

  try {
    const { data } = await supabase.auth.getUser()
    return data.user
  } catch {
    return null
  }
}

/**
 * Subscribes to authentication state changes (SIGN_IN, SIGN_OUT, TOKEN_REFRESHED, etc.).
 */
export function authOnAuthStateChange(
  callback: (event: AuthChangeEvent, session: Session | null) => void
) {
  if (!isSupabaseConfigured) {
    return {
      data: {
        subscription: {
          unsubscribe: () => {},
        },
      },
    }
  }

  return supabase.auth.onAuthStateChange(callback)
}

// Canonical alias exports matching standard naming conventions
export const signUp = authSignUp
export const signIn = authSignIn
export const signOut = authSignOut
export const getCurrentUser = authGetUser
export const getSession = authGetSession
export const onAuthStateChange = authOnAuthStateChange
