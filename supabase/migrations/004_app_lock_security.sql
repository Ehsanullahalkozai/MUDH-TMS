-- ============================================================================
-- MUDH-TMS App Lock (Biometric WebAuthn, 3x3 Pattern Lock, 4/6-digit PIN)
-- 1. Add App Lock columns to public.profiles
-- 2. RPC super_admin_reset_app_lock for Super Admin to unlock/reset any user
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS app_lock_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS app_lock_method TEXT NOT NULL DEFAULT 'pin',
  ADD COLUMN IF NOT EXISTS app_lock_pin_hash TEXT,
  ADD COLUMN IF NOT EXISTS app_lock_pin_length INTEGER NOT NULL DEFAULT 4,
  ADD COLUMN IF NOT EXISTS app_lock_pattern_hash TEXT,
  ADD COLUMN IF NOT EXISTS app_lock_biometric_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS app_lock_webauthn_id TEXT,
  ADD COLUMN IF NOT EXISTS app_lock_webauthn_pub TEXT,
  ADD COLUMN IF NOT EXISTS app_lock_face_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS app_lock_face_descriptor TEXT,
  ADD COLUMN IF NOT EXISTS app_lock_updated_at TIMESTAMPTZ;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_app_lock_method_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_app_lock_method_check
  CHECK (app_lock_method IN ('pin', 'pattern', 'biometric', 'face'));

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_app_lock_pin_length_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_app_lock_pin_length_check
  CHECK (app_lock_pin_length IN (4, 6));

-- RPC: Super Admin resets/unlocks any user's forgotten App Lock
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

  INSERT INTO public.security_audit_logs (actor_id, actor_email, action, target_table, target_id, details)
  VALUES (
    v_caller_id,
    v_caller_profile.email,
    'SUPER_ADMIN_RESET_APP_LOCK',
    'profiles',
    COALESCE(v_target_email, target_user_id::text),
    'Super Admin reset forgotten App Lock (PIN, Pattern, Face ID, and Biometric cleared)'
  );

  RETURN jsonb_build_object('success', true, 'target_email', v_target_email);
END;
$$;
