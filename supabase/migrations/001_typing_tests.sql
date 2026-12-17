-- ==============================================================================
-- TypeForge Migration: 001_typing_tests.sql
-- Description: Schema and Row-Level Security for persistent typing history
-- ==============================================================================

-- 1. Create table
CREATE TABLE IF NOT EXISTS public.typing_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  wpm NUMERIC(6, 2) NOT NULL CHECK (wpm >= 0),
  raw_wpm NUMERIC(6, 2) NOT NULL CHECK (raw_wpm >= 0),
  accuracy NUMERIC(5, 2) NOT NULL CHECK (accuracy >= 0 AND accuracy <= 100),
  correct_characters INTEGER NOT NULL CHECK (correct_characters >= 0),
  incorrect_characters INTEGER NOT NULL CHECK (incorrect_characters >= 0),
  test_duration INTEGER NOT NULL CHECK (test_duration > 0),
  test_mode TEXT NOT NULL CHECK (test_mode IN ('time', 'words', 'quote', 'custom')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. Documentation comments
COMMENT ON TABLE public.typing_tests IS 'Stores completed typing test results for authenticated users';
COMMENT ON COLUMN public.typing_tests.id IS 'Unique identifier for each completed typing test';
COMMENT ON COLUMN public.typing_tests.user_id IS 'References the auth.users id of the typist';
COMMENT ON COLUMN public.typing_tests.wpm IS 'Net calculated words per minute';
COMMENT ON COLUMN public.typing_tests.raw_wpm IS 'Raw/gross words per minute without error penalty';
COMMENT ON COLUMN public.typing_tests.accuracy IS 'Typing accuracy percentage between 0 and 100';
COMMENT ON COLUMN public.typing_tests.correct_characters IS 'Total correct keystrokes registered';
COMMENT ON COLUMN public.typing_tests.incorrect_characters IS 'Total error keystrokes registered';
COMMENT ON COLUMN public.typing_tests.test_duration IS 'Total duration of test in seconds';
COMMENT ON COLUMN public.typing_tests.test_mode IS 'Test mode: time, words, quote, or custom';
COMMENT ON COLUMN public.typing_tests.created_at IS 'UTC timestamp when the test was completed';

-- 3. Optimized indexes
CREATE INDEX IF NOT EXISTS idx_typing_tests_user_created 
  ON public.typing_tests(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_typing_tests_mode 
  ON public.typing_tests(test_mode);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.typing_tests ENABLE ROW LEVEL SECURITY;

-- 5. Security Policies
-- SELECT Policy: Users can only read their own test records
DROP POLICY IF EXISTS "Users can read own typing tests" ON public.typing_tests;
CREATE POLICY "Users can read own typing tests"
  ON public.typing_tests
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- INSERT Policy: Users can only insert records for themselves
DROP POLICY IF EXISTS "Users can insert own typing tests" ON public.typing_tests;
CREATE POLICY "Users can insert own typing tests"
  ON public.typing_tests
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Notice: No UPDATE or DELETE policies are created, ensuring append-only integrity.
