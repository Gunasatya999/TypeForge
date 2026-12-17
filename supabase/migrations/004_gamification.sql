-- ==============================================================================
-- TypeForge Migration: 004_gamification.sql
-- Description: Schema, Row-Level Security, and Server-Side RPC for XP, Levels,
--              Streaks, and Achievements
-- ==============================================================================

-- 1. Create user_achievements table
CREATE TABLE IF NOT EXISTS public.user_achievements (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  PRIMARY KEY (user_id, achievement_id)
);

-- Documentation comments
COMMENT ON TABLE public.user_achievements IS 'Tracks unlocked achievements for authenticated typists';
COMMENT ON COLUMN public.user_achievements.user_id IS 'References the auth.users id of the typist';
COMMENT ON COLUMN public.user_achievements.achievement_id IS 'Unique identifier for the achievement rule';
COMMENT ON COLUMN public.user_achievements.unlocked_at IS 'UTC timestamp when the achievement condition was satisfied';

-- Index for fast user achievement queries
CREATE INDEX IF NOT EXISTS idx_user_achievements_user ON public.user_achievements(user_id);

-- 2. Add gamification columns to profiles table if they do not already exist
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS total_xp INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS current_level INTEGER NOT NULL DEFAULT 1;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS current_streak INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS longest_streak INTEGER NOT NULL DEFAULT 0;

-- 3. Enable Row Level Security
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

-- Security Policies: Users can only read and insert their own achievements
DROP POLICY IF EXISTS "Users can read own achievements" ON public.user_achievements;
CREATE POLICY "Users can read own achievements"
  ON public.user_achievements
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own achievements" ON public.user_achievements;
CREATE POLICY "Users can insert own achievements"
  ON public.user_achievements
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Notice: No UPDATE or DELETE policies are granted, ensuring append-only integrity.

-- 4. Server-Side Gamification Evaluation Function
-- This function runs with SECURITY DEFINER to evaluate verified typing_tests in PostgreSQL,
-- compute deterministic XP, levels, and streaks, and unlock achievements without relying on
-- forged client-side parameters.
CREATE OR REPLACE FUNCTION public.evaluate_user_gamification(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_test_count INTEGER := 0;
  v_max_wpm NUMERIC := 0;
  v_max_acc NUMERIC := 0;
  v_total_chars BIGINT := 0;
  v_total_xp INTEGER := 0;
  v_current_level INTEGER := 1;
  v_current_streak INTEGER := 0;
  v_longest_streak INTEGER := 0;
  v_distinct_days_count INTEGER := 0;
  v_unlocked_ids TEXT[] := ARRAY[]::TEXT[];
  rec RECORD;
  prev_date DATE := NULL;
  curr_streak_run INTEGER := 0;
  today_utc DATE := (timezone('utc'::text, now()))::DATE;
  yesterday_utc DATE := (timezone('utc'::text, now()) - interval '1 day')::DATE;
  has_today BOOLEAN := FALSE;
  has_yesterday BOOLEAN := FALSE;
  check_date DATE;
  v_res JSONB;
BEGIN
  -- Strict security guard: only allow the authenticated user to evaluate their own progress
  IF auth.uid() IS NULL OR auth.uid() <> p_user_id THEN
    RAISE EXCEPTION 'Unauthorized: cannot evaluate gamification for another user';
  END IF;

  -- 1. Compute aggregate statistics from verified completed typing tests
  SELECT
    COUNT(*),
    COALESCE(MAX(wpm), 0),
    COALESCE(MAX(accuracy), 0),
    COALESCE(SUM(correct_characters + incorrect_characters), 0)
  INTO
    v_test_count,
    v_max_wpm,
    v_max_acc,
    v_total_chars
  FROM public.typing_tests
  WHERE user_id = p_user_id
    AND wpm > 0
    AND accuracy >= 0
    AND accuracy <= 100
    AND test_duration > 0;

  -- 2. Compute XP deterministically:
  -- Base XP: 50 XP per test
  -- Accuracy Bonus: +25 XP if accuracy >= 95% and < 99%, +50 XP if >= 99%
  -- Daily Practice Bonus: +50 XP for the first test on each calendar day
  IF v_test_count > 0 THEN
    SELECT
      COALESCE(SUM(
        50 + -- Base XP
        CASE
          WHEN accuracy >= 99 THEN 50
          WHEN accuracy >= 95 THEN 25
          ELSE 0
        END
      ), 0)
    INTO v_total_xp
    FROM public.typing_tests
    WHERE user_id = p_user_id
      AND wpm > 0
      AND accuracy >= 0
      AND accuracy <= 100
      AND test_duration > 0;

    -- Add daily practice bonus (+50 XP per distinct UTC calendar practice day)
    SELECT COUNT(DISTINCT (created_at AT TIME ZONE 'UTC')::DATE)
    INTO v_distinct_days_count
    FROM public.typing_tests
    WHERE user_id = p_user_id
      AND wpm > 0
      AND test_duration > 0;

    v_total_xp := v_total_xp + (v_distinct_days_count * 50);
  END IF;

  -- 3. Calculate Level (300 XP per level, Level 1 at 0 XP)
  v_current_level := FLOOR(v_total_xp / 300) + 1;

  -- 4. Calculate Streaks using sorted UTC calendar days
  IF v_distinct_days_count > 0 THEN
    -- Calculate longest streak
    FOR rec IN (
      SELECT DISTINCT (created_at AT TIME ZONE 'UTC')::DATE AS practice_date
      FROM public.typing_tests
      WHERE user_id = p_user_id
        AND wpm > 0
        AND test_duration > 0
      ORDER BY practice_date ASC
    ) LOOP
      IF prev_date IS NULL THEN
        curr_streak_run := 1;
      ELSIF rec.practice_date = prev_date + 1 THEN
        curr_streak_run := curr_streak_run + 1;
      ELSE
        curr_streak_run := 1;
      END IF;

      IF curr_streak_run > v_longest_streak THEN
        v_longest_streak := curr_streak_run;
      END IF;

      IF rec.practice_date = today_utc THEN
        has_today := TRUE;
      END IF;
      IF rec.practice_date = yesterday_utc THEN
        has_yesterday := TRUE;
      END IF;

      prev_date := rec.practice_date;
    END LOOP;

    -- Calculate current streak
    IF has_today THEN
      check_date := today_utc;
    ELSIF has_yesterday THEN
      check_date := yesterday_utc;
    ELSE
      check_date := NULL;
    END IF;

    IF check_date IS NOT NULL THEN
      WHILE EXISTS (
        SELECT 1
        FROM public.typing_tests
        WHERE user_id = p_user_id
          AND (created_at AT TIME ZONE 'UTC')::DATE = check_date
          AND wpm > 0
          AND test_duration > 0
      ) LOOP
        v_current_streak := v_current_streak + 1;
        check_date := check_date - 1;
      END LOOP;
    END IF;
  END IF;

  -- 5. Evaluate the 10 Standard Achievements
  -- 1) First Test
  IF v_test_count >= 1 THEN
    INSERT INTO public.user_achievements (user_id, achievement_id)
    VALUES (p_user_id, 'first_test')
    ON CONFLICT (user_id, achievement_id) DO NOTHING;
    v_unlocked_ids := array_append(v_unlocked_ids, 'first_test');
  END IF;

  -- 2) Speed Starter (50 WPM)
  IF v_max_wpm >= 50 THEN
    INSERT INTO public.user_achievements (user_id, achievement_id)
    VALUES (p_user_id, 'speed_starter')
    ON CONFLICT (user_id, achievement_id) DO NOTHING;
    v_unlocked_ids := array_append(v_unlocked_ids, 'speed_starter');
  END IF;

  -- 3) Speed Builder (75 WPM)
  IF v_max_wpm >= 75 THEN
    INSERT INTO public.user_achievements (user_id, achievement_id)
    VALUES (p_user_id, 'speed_builder')
    ON CONFLICT (user_id, achievement_id) DO NOTHING;
    v_unlocked_ids := array_append(v_unlocked_ids, 'speed_builder');
  END IF;

  -- 4) Speed Master (100 WPM)
  IF v_max_wpm >= 100 THEN
    INSERT INTO public.user_achievements (user_id, achievement_id)
    VALUES (p_user_id, 'speed_master')
    ON CONFLICT (user_id, achievement_id) DO NOTHING;
    v_unlocked_ids := array_append(v_unlocked_ids, 'speed_master');
  END IF;

  -- 5) Speed Legend (125 WPM)
  IF v_max_wpm >= 125 THEN
    INSERT INTO public.user_achievements (user_id, achievement_id)
    VALUES (p_user_id, 'speed_legend')
    ON CONFLICT (user_id, achievement_id) DO NOTHING;
    v_unlocked_ids := array_append(v_unlocked_ids, 'speed_legend');
  END IF;

  -- 6) Precision (>= 99% accuracy)
  IF v_max_acc >= 99 THEN
    INSERT INTO public.user_achievements (user_id, achievement_id)
    VALUES (p_user_id, 'precision')
    ON CONFLICT (user_id, achievement_id) DO NOTHING;
    v_unlocked_ids := array_append(v_unlocked_ids, 'precision');
  END IF;

  -- 7) Practice Habit (100 tests completed)
  IF v_test_count >= 100 THEN
    INSERT INTO public.user_achievements (user_id, achievement_id)
    VALUES (p_user_id, 'practice_habit')
    ON CONFLICT (user_id, achievement_id) DO NOTHING;
    v_unlocked_ids := array_append(v_unlocked_ids, 'practice_habit');
  END IF;

  -- 8) Typing Marathon (>= 10,000 characters)
  IF v_total_chars >= 10000 THEN
    INSERT INTO public.user_achievements (user_id, achievement_id)
    VALUES (p_user_id, 'typing_marathon')
    ON CONFLICT (user_id, achievement_id) DO NOTHING;
    v_unlocked_ids := array_append(v_unlocked_ids, 'typing_marathon');
  END IF;

  -- 9) Seven-Day Streak (>= 7 days streak)
  IF v_longest_streak >= 7 THEN
    INSERT INTO public.user_achievements (user_id, achievement_id)
    VALUES (p_user_id, 'seven_day_streak')
    ON CONFLICT (user_id, achievement_id) DO NOTHING;
    v_unlocked_ids := array_append(v_unlocked_ids, 'seven_day_streak');
  END IF;

  -- 10) Thirty-Day Streak (>= 30 days streak)
  IF v_longest_streak >= 30 THEN
    INSERT INTO public.user_achievements (user_id, achievement_id)
    VALUES (p_user_id, 'thirty_day_streak')
    ON CONFLICT (user_id, achievement_id) DO NOTHING;
    v_unlocked_ids := array_append(v_unlocked_ids, 'thirty_day_streak');
  END IF;

  -- 6. Update user's profile with computed gamification milestones
  UPDATE public.profiles
  SET
    total_xp = v_total_xp,
    current_level = v_current_level,
    current_streak = v_current_streak,
    longest_streak = v_longest_streak,
    updated_at = timezone('utc'::text, now())
  WHERE id = p_user_id;

  -- 7. Build and return result JSON
  v_res := jsonb_build_object(
    'total_xp', v_total_xp,
    'current_level', v_current_level,
    'current_streak', v_current_streak,
    'longest_streak', v_longest_streak,
    'unlocked_achievements', v_unlocked_ids,
    'test_count', v_test_count,
    'total_chars', v_total_chars,
    'max_wpm', v_max_wpm,
    'max_accuracy', v_max_acc
  );

  RETURN v_res;
END;
$$;

-- Grant execution permission to authenticated users
GRANT EXECUTE ON FUNCTION public.evaluate_user_gamification(UUID) TO authenticated;
