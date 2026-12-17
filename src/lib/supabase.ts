import { createClient } from '@supabase/supabase-js'

const getEnvVar = (key: string): string => {
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
    return import.meta.env[key] as string
  }
  try {
    const proc = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process
    return proc?.env?.[key] || ''
  } catch {
    return ''
  }
}

const supabaseUrl = getEnvVar('VITE_SUPABASE_URL')
const supabaseAnonKey = getEnvVar('VITE_SUPABASE_ANON_KEY')

// Check if credentials are provided and not placeholders
export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl !== 'https://your-project-id.supabase.co' &&
    supabaseAnonKey !== 'your-supabase-anon-key-here' &&
    supabaseUrl.trim() !== '' &&
    supabaseAnonKey.trim() !== ''
)

if (!isSupabaseConfigured) {
  console.warn(
    '[TypeForge Auth] Supabase credentials not detected or using placeholder values. ' +
      'Please copy .env.example to .env and set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable live authentication.'
  )
}

// Fallback to placeholder to prevent module crash during SSR or unconfigured dev
const fallbackUrl = 'https://placeholder.supabase.co'
const fallbackKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.placeholder'

export const supabase = createClient(
  isSupabaseConfigured ? (supabaseUrl as string) : fallbackUrl,
  isSupabaseConfigured ? (supabaseAnonKey as string) : fallbackKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
)
