-- ==============================================================================
-- Migration: 20261005022500_harden_club_identity_security.sql
-- Description: Database-level security constraints, sanitization triggers, 
-- case-insensitive uniqueness indexes, and RLS hardening.
-- Protects against inspect-tool tampering, script injection, and invalid payloads.
-- ==============================================================================

-- 1. Function: Sanitize and Validate Club Identity on DB Level
CREATE OR REPLACE FUNCTION public.sanitize_and_validate_club_identity()
RETURNS trigger AS $$
DECLARE
  v_clean_username text;
  v_clean_club_name text;
  v_clean_est_year text;
  v_clean_short_name text;
  v_current_year int;
BEGIN
  -- Extract current year dynamically
  v_current_year := EXTRACT(YEAR FROM CURRENT_DATE)::int;

  -- Strip invisible unicode, zero-width characters, control codes, and rogue whitespace
  v_clean_username := regexp_replace(NEW.username, '[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF\s]', '', 'g');
  v_clean_username := lower(v_clean_username);

  v_clean_club_name := trim(regexp_replace(NEW.club_name, '[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]', '', 'g'));

  IF NEW.est_year IS NOT NULL THEN
    v_clean_est_year := regexp_replace(NEW.est_year, '[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF\D]', '', 'g');
  ELSE
    v_clean_est_year := NULL;
  END IF;

  IF NEW.short_name IS NOT NULL THEN
    v_clean_short_name := trim(regexp_replace(NEW.short_name, '[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]', '', 'g'));
  ELSE
    v_clean_short_name := NULL;
  END IF;

  -- Reassign sanitized & normalized values to NEW record
  NEW.username := v_clean_username;
  NEW.club_name := v_clean_club_name;
  NEW.est_year := NULLIF(v_clean_est_year, '');
  NEW.short_name := NULLIF(v_clean_short_name, '');

  -- [SECURITY RULE 1] Username regex format (lowercase letters, numbers, underscore only)
  IF NEW.username !~ '^[a-z0-9_]{3,30}$' THEN
    RAISE EXCEPTION 'DB Security: Username must be 3-30 characters long and contain only lowercase letters, numbers, and underscores.'
      USING ERRCODE = '23514';
  END IF;

  -- [SECURITY RULE 2] Underscore boundary rules
  IF NEW.username LIKE '\_%' OR NEW.username LIKE '%\_' THEN
    RAISE EXCEPTION 'DB Security: Username cannot start or end with an underscore.'
      USING ERRCODE = '23514';
  END IF;

  -- [SECURITY RULE 3] No consecutive underscores
  IF NEW.username LIKE '%\_\_%' THEN
    RAISE EXCEPTION 'DB Security: Username cannot contain consecutive underscores.'
      USING ERRCODE = '23514';
  END IF;

  -- [SECURITY RULE 4] Reserved system usernames restriction
  IF NEW.username = ANY (ARRAY[
    'admin', 'administrator', 'root', 'isaac', 'official', 'support', 'help', 'contact',
    'info', 'moderator', 'mod', 'staff', 'team', 'security', 'system', 'api', 'dashboard',
    'login', 'register', 'onboarding', 'settings', 'auth', 'club', 'clubs', 'user', 'users',
    'explore', 'home', 'about', 'events', 'resources', 'gallery', 'null', 'undefined', 'anonymous',
    'test', 'isaacorg', 'isaac_official', 'superadmin', 'dev', 'developer', 'verified'
  ]) THEN
    RAISE EXCEPTION 'DB Security: Username "%" is reserved and cannot be registered.', NEW.username
      USING ERRCODE = '23514';
  END IF;

  -- [SECURITY RULE 5] Cross-table handle uniqueness against public.profiles
  IF EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE lower(username) = NEW.username
  ) THEN
    RAISE EXCEPTION 'DB Security: Username "%" is already taken by a user profile.', NEW.username
      USING ERRCODE = '23505';
  END IF;

  -- [SECURITY RULE 6] Club Name length & content validation
  IF char_length(NEW.club_name) < 2 OR char_length(NEW.club_name) > 100 THEN
    RAISE EXCEPTION 'DB Security: Club name must be between 2 and 100 characters.'
      USING ERRCODE = '23514';
  END IF;

  -- [SECURITY RULE 7] Year Established: exactly 4 digits, min 1800, max current year
  IF NEW.est_year IS NOT NULL THEN
    IF NEW.est_year !~ '^[0-9]{4}$' THEN
      RAISE EXCEPTION 'DB Security: Year established must be exactly 4 digits.'
        USING ERRCODE = '23514';
    END IF;
    IF NEW.est_year::int < 1800 OR NEW.est_year::int > v_current_year THEN
      RAISE EXCEPTION 'DB Security: Year established must be between 1800 and %.', v_current_year
        USING ERRCODE = '23514';
    END IF;
  END IF;

  -- [SECURITY RULE 8] Club Type validation
  IF NEW.club_type IS NOT NULL AND NEW.club_type != '' THEN
    IF NEW.club_type NOT IN ('College Club', 'University Club', 'School Club', 'Independent / Community Club', 'Other') THEN
      RAISE EXCEPTION 'DB Security: Invalid club type "%".', NEW.club_type
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Trigger on public.clubs
DROP TRIGGER IF EXISTS trg_sanitize_and_validate_club_identity ON public.clubs;
CREATE TRIGGER trg_sanitize_and_validate_club_identity
BEFORE INSERT OR UPDATE ON public.clubs
FOR EACH ROW EXECUTE FUNCTION public.sanitize_and_validate_club_identity();

-- 3. Case-Insensitive Unique Indexes
CREATE UNIQUE INDEX IF NOT EXISTS clubs_username_lower_idx ON public.clubs (LOWER(username));
CREATE UNIQUE INDEX IF NOT EXISTS clubs_club_name_lower_idx ON public.clubs (LOWER(TRIM(club_name)));
CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_lower_idx ON public.profiles (LOWER(username));

-- 4. Idempotent Check Constraints on public.clubs
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'clubs_username_format_check'
    AND conrelid = 'public.clubs'::regclass
  ) THEN
    ALTER TABLE public.clubs
    ADD CONSTRAINT clubs_username_format_check
    CHECK (
      username ~ '^[a-z0-9_]{3,30}$'
      AND username NOT LIKE '\_%'
      AND username NOT LIKE '%\_'
      AND username NOT LIKE '%\_\_%'
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'clubs_club_name_len_check'
    AND conrelid = 'public.clubs'::regclass
  ) THEN
    ALTER TABLE public.clubs
    ADD CONSTRAINT clubs_club_name_len_check
    CHECK (
      char_length(trim(club_name)) >= 2
      AND char_length(club_name) <= 100
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'clubs_est_year_check'
    AND conrelid = 'public.clubs'::regclass
  ) THEN
    ALTER TABLE public.clubs
    ADD CONSTRAINT clubs_est_year_check
    CHECK (
      est_year IS NULL
      OR (
        est_year ~ '^[0-9]{4}$'
        AND est_year::int >= 1800
        AND est_year::int <= EXTRACT(YEAR FROM CURRENT_DATE)
      )
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'clubs_club_type_check'
    AND conrelid = 'public.clubs'::regclass
  ) THEN
    ALTER TABLE public.clubs
    ADD CONSTRAINT clubs_club_type_check
    CHECK (
      club_type IS NULL
      OR club_type IN (
        'College Club',
        'University Club',
        'School Club',
        'Independent / Community Club',
        'Other'
      )
    );
  END IF;
END $$;

-- 5. Profiles Trigger: Protect against handle collision with clubs
CREATE OR REPLACE FUNCTION public.sanitize_and_validate_profile_username()
RETURNS trigger AS $$
DECLARE
  v_clean_username text;
BEGIN
  IF NEW.username IS NULL THEN
    RETURN NEW;
  END IF;

  v_clean_username := lower(regexp_replace(NEW.username, '[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF\s]', '', 'g'));
  NEW.username := v_clean_username;

  IF NEW.username !~ '^[a-z0-9_]{3,30}$' THEN
    RAISE EXCEPTION 'DB Security: Username must be 3-30 characters long and contain only lowercase letters, numbers, and underscores.'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.username LIKE '\_%' OR NEW.username LIKE '%\_' THEN
    RAISE EXCEPTION 'DB Security: Username cannot start or end with an underscore.'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.username LIKE '%\_\_%' THEN
    RAISE EXCEPTION 'DB Security: Username cannot contain consecutive underscores.'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.username = ANY (ARRAY[
    'admin', 'administrator', 'root', 'isaac', 'official', 'support', 'help', 'contact',
    'info', 'moderator', 'mod', 'staff', 'team', 'security', 'system', 'api', 'dashboard',
    'login', 'register', 'onboarding', 'settings', 'auth', 'club', 'clubs', 'user', 'users',
    'explore', 'home', 'about', 'events', 'resources', 'gallery', 'null', 'undefined', 'anonymous',
    'test', 'isaacorg', 'isaac_official', 'superadmin', 'dev', 'developer', 'verified'
  ]) THEN
    RAISE EXCEPTION 'DB Security: Username "%" is reserved and cannot be registered.', NEW.username
      USING ERRCODE = '23514';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.clubs
    WHERE lower(username) = NEW.username
  ) THEN
    RAISE EXCEPTION 'DB Security: Username "%" is already registered by a club.', NEW.username
      USING ERRCODE = '23505';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_sanitize_and_validate_profile_username ON public.profiles;
CREATE TRIGGER trg_sanitize_and_validate_profile_username
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.sanitize_and_validate_profile_username();

-- 6. RLS Hardening: Restrict arbitrary DELETE
ALTER POLICY "Allow delete club" ON public.clubs
TO authenticated
USING (auth.uid() = id);
