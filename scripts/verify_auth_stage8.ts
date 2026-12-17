import {
  formatAuthError,
  authSignUp,
  authSignIn,
  authSignOut,
  authGetSession,
  authGetUser,
  authOnAuthStateChange,
  signUp,
  signIn,
  signOut,
  getCurrentUser,
  getSession,
  onAuthStateChange,
} from '../src/services/authService'
import { isSupabaseConfigured, supabase } from '../src/lib/supabase'

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`)
    process.exit(1)
  }
  console.log(`✅ ${msg}`)
}

async function runTests() {
  console.log('--- TYPEFORGE STAGE 8 AUTH SUITE ---')

  // 1. Check exports and aliases
  assert(typeof signUp === 'function', 'signUp is exported as function')
  assert(typeof signIn === 'function', 'signIn is exported as function')
  assert(typeof signOut === 'function', 'signOut is exported as function')
  assert(typeof getCurrentUser === 'function', 'getCurrentUser is exported as function')
  assert(typeof getSession === 'function', 'getSession is exported as function')
  assert(typeof onAuthStateChange === 'function', 'onAuthStateChange is exported as function')
  assert(signUp === authSignUp, 'signUp is alias of authSignUp')
  assert(signIn === authSignIn, 'signIn is alias of authSignIn')
  assert(signOut === authSignOut, 'signOut is alias of authSignOut')
  assert(getCurrentUser === authGetUser, 'getCurrentUser is alias of authGetUser')
  assert(getSession === authGetSession, 'getSession is alias of authGetSession')
  assert(onAuthStateChange === authOnAuthStateChange, 'onAuthStateChange is alias of authOnAuthStateChange')

  // 2. Check Supabase client initialization
  assert(supabase !== undefined && supabase.auth !== undefined, 'Supabase client initialized with auth module')
  console.log('isSupabaseConfigured:', isSupabaseConfigured)

  // 3. Error formatting test cases
  const invalidCreds = formatAuthError({ message: 'Invalid login credentials' })
  assert(
    invalidCreds.includes('Invalid email or password'),
    'Format error translates invalid credentials to user-friendly message'
  )

  const alreadyReg = formatAuthError({ message: 'User already registered' })
  assert(
    alreadyReg.includes('already exists'),
    'Format error translates user already registered to user-friendly message'
  )

  const shortPass = formatAuthError({ message: 'Password should be at least 6 characters' })
  assert(
    shortPass.includes('at least 6 characters'),
    'Format error translates short password error'
  )

  const rateLimit = formatAuthError({ message: 'over_email_send_rate_limit' })
  assert(
    rateLimit.includes('Too many attempts'),
    'Format error handles rate limits smoothly'
  )

  const networkErr = formatAuthError({ message: 'Failed to fetch (Network error)' })
  assert(
    networkErr.includes('Network connection error'),
    'Format error handles network failures gracefully'
  )

  // 4. Input validation simulation for Sign In
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  function validateSignIn(email: string, pass: string) {
    if (!email.trim()) return 'Please enter your email address.'
    if (!emailRegex.test(email.trim())) return 'Please enter a valid email address.'
    if (!pass) return 'Please enter your password.'
    if (pass.length < 6) return 'Password must be at least 6 characters.'
    return null
  }

  assert(validateSignIn('', '123456') === 'Please enter your email address.', 'Validates empty email on signin')
  assert(validateSignIn('invalid-email', '123456') === 'Please enter a valid email address.', 'Validates bad email format on signin')
  assert(validateSignIn('dev@typeforge.dev', '') === 'Please enter your password.', 'Validates empty password on signin')
  assert(validateSignIn('dev@typeforge.dev', '123') === 'Password must be at least 6 characters.', 'Validates short password on signin')
  assert(validateSignIn('dev@typeforge.dev', 'secret123') === null, 'Passes valid signin input')

  // 5. Input validation simulation for Sign Up
  function validateSignUp(email: string, pass: string, confirm: string) {
    if (!email.trim()) return 'Please enter your email address.'
    if (!emailRegex.test(email.trim())) return 'Please enter a valid email address.'
    if (!pass) return 'Please enter a password.'
    if (pass.length < 6) return 'Password must be at least 6 characters in length.'
    if (!confirm) return 'Please confirm your password.'
    if (pass !== confirm) return 'Passwords do not match. Please re-enter.'
    return null
  }

  assert(validateSignUp('', '123456', '123456') === 'Please enter your email address.', 'Validates empty email on signup')
  assert(validateSignUp('bad@email', '123456', '123456') === 'Please enter a valid email address.', 'Validates malformed email on signup')
  assert(validateSignUp('dev@typeforge.dev', '123', '123') === 'Password must be at least 6 characters in length.', 'Validates short password on signup')
  assert(validateSignUp('dev@typeforge.dev', 'secret123', 'different') === 'Passwords do not match. Please re-enter.', 'Validates password mismatch on signup')
  assert(validateSignUp('dev@typeforge.dev', 'secret123', 'secret123') === null, 'Passes valid signup input')

  // 6. Graceful unconfigured / fallback behavior
  if (!isSupabaseConfigured) {
    const res = await authSignIn({ email: 'test@example.com', password: 'password123' })
    assert(!res.success, 'Unconfigured sign in fails safely')
    assert(
      res.error?.includes('Supabase authentication is not configured') || false,
      'Friendly message returned when Supabase is not configured'
    )
  }

  console.log('--- ALL STAGE 8 TESTS PASSED SUCCESSFULLY ---')
}

runTests().catch((err) => {
  console.error('Unhandled test failure:', err)
  process.exit(1)
})
