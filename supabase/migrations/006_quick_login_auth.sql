CREATE TABLE IF NOT EXISTS public.quick_login_credentials (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  pin_salt TEXT,
  pin_hash TEXT,
  pin_enabled BOOLEAN NOT NULL DEFAULT false,
  pattern_salt TEXT,
  pattern_hash TEXT,
  pattern_enabled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((pin_salt IS NULL) = (pin_hash IS NULL)),
  CHECK ((pattern_salt IS NULL) = (pattern_hash IS NULL))
);

CREATE TABLE IF NOT EXISTS public.quick_login_webauthn_credentials (
  credential_id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  public_key TEXT NOT NULL,
  sign_count BIGINT NOT NULL DEFAULT 0,
  transports TEXT[] NOT NULL DEFAULT '{}',
  device_type TEXT,
  backed_up BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS quick_login_webauthn_user_idx
  ON public.quick_login_webauthn_credentials(user_id);

CREATE TABLE IF NOT EXISTS public.quick_login_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  normalized_email TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('registration', 'authentication')),
  challenge TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS quick_login_challenges_expiry_idx
  ON public.quick_login_challenges(expires_at);

CREATE TABLE IF NOT EXISTS public.quick_login_rate_limits (
  key_hash TEXT PRIMARY KEY,
  window_started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0)
);

ALTER TABLE public.quick_login_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quick_login_webauthn_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quick_login_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quick_login_rate_limits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.quick_login_credentials FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.quick_login_webauthn_credentials FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.quick_login_challenges FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.quick_login_rate_limits FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.quick_login_credentials TO service_role;
GRANT ALL ON public.quick_login_webauthn_credentials TO service_role;
GRANT ALL ON public.quick_login_challenges TO service_role;
GRANT ALL ON public.quick_login_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.quick_login_consume_rate_limit(
  p_key_hash TEXT,
  p_max_attempts INTEGER,
  p_window_seconds INTEGER
)
RETURNS TABLE (allowed BOOLEAN, retry_after_seconds INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_started_at TIMESTAMPTZ;
  v_attempt_count INTEGER;
BEGIN
  IF p_max_attempts < 1 OR p_window_seconds < 1 OR p_window_seconds > 86400 THEN
    RAISE EXCEPTION 'Invalid quick login rate limit';
  END IF;

  INSERT INTO public.quick_login_rate_limits (key_hash, window_started_at, attempt_count)
  VALUES (p_key_hash, now(), 1)
  ON CONFLICT (key_hash) DO UPDATE
  SET
    attempt_count = CASE
      WHEN public.quick_login_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
        THEN 1
      ELSE public.quick_login_rate_limits.attempt_count + 1
    END,
    window_started_at = CASE
      WHEN public.quick_login_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
        THEN now()
      ELSE public.quick_login_rate_limits.window_started_at
    END
  RETURNING public.quick_login_rate_limits.window_started_at,
            public.quick_login_rate_limits.attempt_count
  INTO v_started_at, v_attempt_count;

  allowed := v_attempt_count <= p_max_attempts;
  retry_after_seconds := CASE
    WHEN allowed THEN 0
    ELSE GREATEST(
      1,
      CEIL(EXTRACT(EPOCH FROM (v_started_at + make_interval(secs => p_window_seconds) - now())))::INTEGER
    )
  END;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.quick_login_consume_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.quick_login_consume_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;

CREATE OR REPLACE FUNCTION public.super_admin_reset_app_lock(target_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_caller_profile RECORD;
  v_target_email TEXT;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, email, role::text AS role INTO v_caller_profile
  FROM public.profiles
  WHERE id = v_caller_id;

  IF NOT FOUND OR v_caller_profile.role <> 'super_admin' THEN
    RAISE EXCEPTION 'Only super_admin can reset user App Lock';
  END IF;

  SELECT email INTO v_target_email
  FROM public.profiles
  WHERE id = target_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Target user profile not found';
  END IF;

  UPDATE public.profiles
  SET
    app_lock_enabled = false,
    app_lock_method = 'pin',
    app_lock_pin_hash = NULL,
    app_lock_pattern_hash = NULL,
    app_lock_biometric_enabled = false,
    app_lock_webauthn_id = NULL,
    app_lock_webauthn_pub = NULL,
    app_lock_face_enabled = false,
    app_lock_face_descriptor = NULL,
    app_lock_updated_at = NOW(),
    updated_at = NOW()
  WHERE id = target_user_id;

  DELETE FROM public.quick_login_credentials WHERE user_id = target_user_id;
  DELETE FROM public.quick_login_webauthn_credentials WHERE user_id = target_user_id;
  DELETE FROM public.quick_login_challenges WHERE user_id = target_user_id;

  INSERT INTO public.security_audit_logs (actor_id, actor_email, action, target_table, target_id, details)
  VALUES (
    v_caller_id,
    v_caller_profile.email,
    'SUPER_ADMIN_RESET_APP_LOCK',
    'profiles',
    COALESCE(v_target_email, target_user_id::text),
    'Super Admin reset App Lock and revoked quick-login credentials'
  );

  RETURN jsonb_build_object('success', true, 'target_email', v_target_email);
END;
$$;
