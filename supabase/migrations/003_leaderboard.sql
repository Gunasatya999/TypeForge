-- ==============================================================================
-- TypeForge Migration: 003_leaderboard.sql
-- Description: Indexes, security policies, and aggregation function for Global Leaderboard
-- ==============================================================================

-- 1. Optimized compound index for leaderboard queries
CREATE INDEX IF NOT EXISTS idx_typing_tests_leaderboard
  ON public.typing_tests(created_at DESC, wpm DESC);

-- 2. Secure Leaderboard Aggregation RPC Function
-- This function runs with SECURITY DEFINER to aggregate public benchmark metrics
-- across users while strictly omitting emails, secrets, and private metadata.
CREATE OR REPLACE FUNCTION public.get_leaderboard(
  time_filter TEXT DEFAULT 'all_time',
  limit_count INTEGER DEFAULT 50
)
RETURNS TABLE (
  rank BIGINT,
  user_id UUID,
  username TEXT,
  display_name TEXT,
  avatar_url TEXT,
  best_wpm NUMERIC,
  avg_wpm NUMERIC,
  accuracy NUMERIC,
  completed_tests BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  start_cutoff TIMESTAMPTZ;
BEGIN
  -- Determine period boundary using UTC timestamps
  IF time_filter = 'daily' THEN
    start_cutoff := date_trunc('day', timezone('utc'::text, now()));
  ELSIF time_filter = 'weekly' THEN
    start_cutoff := date_trunc('week', timezone('utc'::text, now()));
  ELSIF time_filter = 'monthly' THEN
    start_cutoff := date_trunc('month', timezone('utc'::text, now()));
  ELSE
    start_cutoff := NULL;
  END IF;

  RETURN QUERY
  WITH filtered_tests AS (
    SELECT
      t.user_id,
      t.wpm,
      t.accuracy
    FROM public.typing_tests t
    WHERE (start_cutoff IS NULL OR t.created_at >= start_cutoff)
      AND t.wpm > 0
      AND t.accuracy >= 0
      AND t.accuracy <= 100
      AND t.test_duration > 0
  ),
  aggregated_users AS (
    SELECT
      ft.user_id,
      MAX(ft.wpm) AS user_best_wpm,
      ROUND(AVG(ft.wpm), 1) AS user_avg_wpm,
      ROUND(AVG(ft.accuracy), 1) AS user_avg_accuracy,
      COUNT(*) AS user_completed_tests
    FROM filtered_tests ft
    GROUP BY ft.user_id
  )
  SELECT
    ROW_NUMBER() OVER (
      ORDER BY
        au.user_best_wpm DESC,
        au.user_avg_accuracy DESC,
        au.user_completed_tests DESC,
        au.user_id ASC
    ) AS rank,
    au.user_id,
    COALESCE(p.username, 'typist_' || SUBSTRING(au.user_id::text FROM 1 FOR 6)) AS username,
    COALESCE(p.display_name, p.username, 'Typist') AS display_name,
    p.avatar_url,
    au.user_best_wpm AS best_wpm,
    au.user_avg_wpm AS avg_wpm,
    au.user_avg_accuracy AS accuracy,
    au.user_completed_tests AS completed_tests
  FROM aggregated_users au
  LEFT JOIN public.profiles p ON p.id = au.user_id
  ORDER BY
    au.user_best_wpm DESC,
    au.user_avg_accuracy DESC,
    au.user_completed_tests DESC,
    au.user_id ASC
  LIMIT GREATEST(1, LEAST(limit_count, 100));
END;
$$;

-- 3. Documentation
COMMENT ON FUNCTION public.get_leaderboard(TEXT, INTEGER) IS 
  'Computes deterministic public leaderboard rankings (best_wpm, avg_wpm, accuracy, count) without exposing private user emails or data.';

-- 4. Grant execution permissions for both anon visitors and authenticated users
GRANT EXECUTE ON FUNCTION public.get_leaderboard(TEXT, INTEGER) TO anon, authenticated;
