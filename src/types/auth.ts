import type { User, Session, AuthError } from '@supabase/supabase-js'

export type { User, Session, AuthError }

export interface AuthCredentials {
  email: string
  password: string
}

export interface SignUpCredentials extends AuthCredentials {
  displayName?: string
}

export interface AuthResponseResult {
  success: boolean
  error?: string
  requiresEmailConfirmation?: boolean
}

export interface AuthContextValue {
  user: User | null
  session: Session | null
  loading: boolean
  isLoading: boolean
  isAuthenticated: boolean
  isConfigured: boolean
  error: string | null
  signIn: (credentials: AuthCredentials) => Promise<AuthResponseResult>
  signUp: (credentials: SignUpCredentials) => Promise<AuthResponseResult>
  signOut: () => Promise<void>
  clearError: () => void
}
