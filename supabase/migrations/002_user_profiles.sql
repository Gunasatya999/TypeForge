-- ==============================================================================
-- TypeForge Migration: 002_user_profiles.sql
-- Description: Schema, Row-Level Security, and Triggers for User Profiles
-- ==============================================================================

-- 1. Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT username_length_check CHECK (username IS NULL OR (char_length(username) >= 3 AND char_length(username) <= 30)),
  CONSTRAINT username_format_check CHECK (username IS NULL OR username ~* '^[a-zA-Z0-9_]+$'),
  CONSTRAINT avatar_url_format_check CHECK (avatar_url IS NULL OR avatar_url ~* '^(https?://|data:image/).*')
);

-- 2. Documentation comments
COMMENT ON TABLE public.profiles IS 'Stores user profile identity, display name, and avatar';
COMMENT ON COLUMN public.profiles.id IS 'References the auth.users id of the typist';
COMMENT ON COLUMN public.profiles.username IS 'Unique alphanumeric handle for the typist (3-30 chars)';
COMMENT ON COLUMN public.profiles.display_name IS 'Public display name for leaderboards and profile';
COMMENT ON COLUMN public.profiles.avatar_url IS 'External avatar URL or preset avatar image';
COMMENT ON COLUMN public.profiles.bio IS 'Optional short typist bio or motto';
COMMENT ON COLUMN public.profiles.created_at IS 'UTC timestamp when the profile was initialized';
COMMENT ON COLUMN public.profiles.updated_at IS 'UTC timestamp when the profile was last modified';

-- 3. Indexes
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 5. Security Policies
-- SELECT Policy: Users can read only their own profile
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- INSERT Policy: Users can only insert their own profile
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- UPDATE Policy: Users can only update their own profile
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Notice: No DELETE policy is defined. Profiles are deleted only when the underlying auth.users is deleted (ON DELETE CASCADE).

-- 6. Trigger for updated_at column
CREATE OR REPLACE FUNCTION public.handle_profiles_updated_at()
RETURNS trigger AS $$
BEGIN
  new.updated_at = timezone('utc'::text, now());
  RETURN new;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_profiles_updated_at ON public.profiles;
CREATE TRIGGER trigger_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_profiles_updated_at();

-- 7. Trigger to automatically provision profile row on auth.users registration
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS trigger AS $$
DECLARE
  clean_username TEXT;
BEGIN
  clean_username := LOWER(REGEXP_REPLACE(SPLIT_PART(new.email, '@', 1), '[^a-zA-Z0-9_]', '_', 'g'));
  IF char_length(clean_username) < 3 THEN
    clean_username := clean_username || '_' || SUBSTRING(new.id::text FROM 1 FOR 4);
  END IF;

  INSERT INTO public.profiles (id, username, display_name, avatar_url)
  VALUES (
    new.id,
    clean_username,
    COALESCE(new.raw_user_meta_data->>'display_name', SPLIT_PART(new.email, '@', 1)),
    COALESCE(new.raw_user_meta_data->>'avatar_url', NULL)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();
