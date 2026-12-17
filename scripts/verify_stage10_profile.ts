/**
 * Stage 10 User Profile Verification Suite
 * Tests requirements 1-6 specified for TypeForge Stage 10.
 */
import fs from 'node:fs'
import path from 'node:path'
import {
  validateUsername,
  validateAvatarUrl,
  calculateTypingStreak,
} from '../src/services/profileService'

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ Assertion FAILED: ${message}`)
    process.exit(1)
  }
  console.log(`✅ ${message}`)
}

console.log('\n--- TYPEFORGE STAGE 10: USER PROFILE VERIFICATION SUITE ---\n')

// 1. Verify SQL Migration File for Profiles Exists and Contains Required Schema
const migrationPath = path.resolve(process.cwd(), 'supabase/migrations/002_user_profiles.sql')
assert(fs.existsSync(migrationPath), 'Migration file supabase/migrations/002_user_profiles.sql exists')

const sqlContent = fs.readFileSync(migrationPath, 'utf8')
assert(sqlContent.includes('CREATE TABLE IF NOT EXISTS public.profiles'), 'SQL creates profiles table')
assert(sqlContent.includes('id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE'), 'id references auth.users(id) with ON DELETE CASCADE')
assert(sqlContent.includes('username TEXT UNIQUE'), 'username column is UNIQUE')
assert(sqlContent.includes('display_name TEXT'), 'display_name column defined')
assert(sqlContent.includes('avatar_url TEXT'), 'avatar_url column defined')
assert(sqlContent.includes('bio TEXT'), 'bio column defined')
assert(sqlContent.includes('created_at TIMESTAMPTZ'), 'created_at timestamp defined')
assert(sqlContent.includes('updated_at TIMESTAMPTZ'), 'updated_at timestamp defined')
assert(sqlContent.includes('char_length(username) >= 3 AND char_length(username) <= 30'), 'username length constraint (3-30 chars)')
assert(sqlContent.includes("username ~* '^[a-zA-Z0-9_]+$'"), 'username format constraint')
assert(sqlContent.includes('ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY'), 'Row Level Security is enabled on profiles')
assert(sqlContent.includes('CREATE POLICY "Users can read own profile"'), 'RLS policy: Users can read own profile')
assert(sqlContent.includes('USING (auth.uid() = id)'), 'RLS select check uses auth.uid() = id')
assert(sqlContent.includes('CREATE POLICY "Users can insert own profile"'), 'RLS policy: Users can insert own profile')
assert(sqlContent.includes('WITH CHECK (auth.uid() = id)'), 'RLS insert check uses auth.uid() = id')
assert(sqlContent.includes('CREATE POLICY "Users can update own profile"'), 'RLS policy: Users can update own profile')
assert(sqlContent.includes('handle_new_user_profile'), 'Trigger defined to auto-provision profile on auth.users registration')

// 2. Verify Username Validation
assert(!validateUsername('').isValid, 'Empty username is rejected')
assert(!validateUsername('ab').isValid, 'Short username (< 3 chars) is rejected')
assert(!validateUsername('a'.repeat(31)).isValid, 'Long username (> 30 chars) is rejected')
assert(!validateUsername('speed coder!').isValid, 'Username with invalid characters is rejected')
assert(validateUsername('speed_coder').isValid, 'Valid username "speed_coder" is accepted')
assert(validateUsername('Coder99').isValid, 'Valid username "Coder99" is accepted')
assert(validateUsername('   typist_pro   ').isValid, 'Valid username with whitespace is trimmed and accepted')

// 3. Verify Avatar URL Validation
assert(validateAvatarUrl('').isValid, 'Empty avatar URL is accepted (fallback to initials)')
assert(validateAvatarUrl('   ').isValid, 'Whitespace avatar URL is accepted (fallback to initials)')
assert(validateAvatarUrl('https://example.com/avatar.png').isValid, 'Valid HTTPS URL is accepted')
assert(validateAvatarUrl('http://example.com/avatar.jpg').isValid, 'Valid HTTP URL is accepted')
assert(!validateAvatarUrl('not-a-valid-url').isValid, 'Malformed URL is rejected')
assert(!validateAvatarUrl('ftp://example.com/avatar.png').isValid, 'Non-http protocol is rejected')

// 4. Verify Streak Calculation Logic
const now = new Date()
const todayMs = now.getTime()
const yesterdayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12).getTime()
const twoDaysAgoMs = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2, 12).getTime()
const fourDaysAgoMs = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 4, 12).getTime()

// Active today + yesterday + 2 days ago -> 3 day streak
const streak3 = calculateTypingStreak([todayMs, yesterdayMs, twoDaysAgoMs])
assert(streak3.streakDays === 3, 'Consecutive tests for today, yesterday, 2 days ago yield 3-day streak')

// Active yesterday + 2 days ago (not yet practiced today) -> 2 day streak preserved
const streak2 = calculateTypingStreak([yesterdayMs, twoDaysAgoMs])
assert(streak2.streakDays === 2, 'Tests yesterday and 2 days ago preserve 2-day streak pending today')

// Practiced 4 days ago only -> streak is 0
const streakBroken = calculateTypingStreak([fourDaysAgoMs])
assert(streakBroken.streakDays === 0, 'Inactive user yields 0-day streak')

// Empty test history -> streak is 0
const streakEmpty = calculateTypingStreak([])
assert(streakEmpty.streakDays === 0, 'Empty test history yields 0-day streak')

// 5. Verify App Files Integration
const navbarPath = path.resolve(process.cwd(), 'src/components/layout/Navbar.tsx')
const navbarContent = fs.readFileSync(navbarPath, 'utf8')
assert(navbarContent.includes('Avatar'), 'Navbar imports and uses Avatar component')
assert(navbarContent.includes('/profile'), 'Navbar contains direct route to profile')

const userMenuPath = path.resolve(process.cwd(), 'src/components/auth/UserMenu.tsx')
const userMenuContent = fs.readFileSync(userMenuPath, 'utf8')
assert(userMenuContent.includes('Avatar'), 'UserMenu imports and uses Avatar component')
assert(userMenuContent.includes('/profile'), 'UserMenu contains direct route to Typist Profile')

const profilePagePath = path.resolve(process.cwd(), 'src/pages/ProfilePage.tsx')
const profilePageContent = fs.readFileSync(profilePagePath, 'utf8')
assert(profilePageContent.includes('fetchProfileWithStats'), 'ProfilePage fetches real profile data and stats')
assert(profilePageContent.includes('updateUserProfile'), 'ProfilePage supports updating user profile')
assert(profilePageContent.includes('bestWpm'), 'ProfilePage displays best WPM')
assert(profilePageContent.includes('avgWpm'), 'ProfilePage displays average WPM')
assert(profilePageContent.includes('avgAccuracy'), 'ProfilePage displays average accuracy')
assert(profilePageContent.includes('completedTests'), 'ProfilePage displays completed tests')
assert(profilePageContent.includes('formattedPracticeTime'), 'ProfilePage displays total practice time')
assert(profilePageContent.includes('currentStreakDays'), 'ProfilePage displays typing streak')

console.log('\n✨ ALL STAGE 10 USER PROFILE VERIFICATION CHECKS PASSED!\n')
