import React, { useEffect, useState, useMemo, useCallback } from 'react'
import type {
  User,
  Session,
  AuthCredentials,
  SignUpCredentials,
  AuthResponseResult,
  AuthContextValue,
} from '../types/auth'
import {
  authSignIn,
  authSignUp,
  authSignOut,
  authGetSession,
  authOnAuthStateChange,
} from '../services/authService'
import { isSupabaseConfigured } from '../lib/supabase'
import { AuthContext } from './authContextDef'

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Clear any existing error state
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  // Initialize session and subscribe to auth state changes
  useEffect(() => {
    let isMounted = true

    async function initAuth() {
      if (!isSupabaseConfigured) {
        if (isMounted) {
          setIsLoading(false)
        }
        return
      }

      try {
        const initialSession = await authGetSession()
        if (isMounted) {
          setSession(initialSession)
          setUser(initialSession?.user ?? null)
          setIsLoading(false)
        }
      } catch (err) {
        console.error('[TypeForge Auth] Failed to initialize session:', err)
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    initAuth()

    // Listen to Supabase auth events for realtime session persistence
    const { data: authListener } = authOnAuthStateChange((_event, currentSession) => {
      if (isMounted) {
        setSession(currentSession)
        setUser(currentSession?.user ?? null)
        setIsLoading(false)
      }
    })

    return () => {
      isMounted = false
      authListener.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (credentials: AuthCredentials): Promise<AuthResponseResult> => {
    setError(null)
    const result = await authSignIn(credentials)
    if (!result.success && result.error) {
      setError(result.error)
    }
    return result
  }, [])

  const signUp = useCallback(async (credentials: SignUpCredentials): Promise<AuthResponseResult> => {
    setError(null)
    const result = await authSignUp(credentials)
    if (!result.success && result.error) {
      setError(result.error)
    }
    return result
  }, [])

  const signOut = useCallback(async (): Promise<void> => {
    setError(null)
    const result = await authSignOut()
    if (result.error) {
      setError(result.error)
    } else {
      setUser(null)
      setSession(null)
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      loading: isLoading,
      isLoading,
      isAuthenticated: Boolean(user && session),
      isConfigured: isSupabaseConfigured,
      error,
      signIn,
      signUp,
      signOut,
      clearError,
    }),
    [user, session, isLoading, error, signIn, signUp, signOut, clearError]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
