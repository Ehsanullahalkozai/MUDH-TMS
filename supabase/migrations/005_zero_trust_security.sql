-- ============================================================================
-- MUDH-TMS Next-Gen Zero-Trust Security Architecture
-- 1. Hardware-Bound Device DNA (public.trusted_devices + RPCs)
-- 2. Intruder Lockout & Silent Security Breach Alerts (public.security_breach_alerts + RPC)
-- 3. Cryptographic Audit Seal (SHA-512 trigger & verification on security_audit_logs)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Trusted Devices Table (Hardware-Bound Device DNA for Admin & Super Admin)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.trusted_devices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email TEXT NOT NULL,
  user_role TEXT NOT NULL,
  device_dna_hash TEXT NOT NULL,
  device_label TEXT,
  platform_info TEXT,
  browser_info TEXT,
  webauthn_key_id TEXT,
  is_approved BOOLEAN NOT NULL DEFAULT false,
  is_revoked BOOLEAN NOT NULL DEFAULT false,
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, device_dna_hash)
);

ALTER TABLE public.trusted_devices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own trusted devices" ON public.trusted_devices;
CREATE POLICY "Users can read own trusted devices"
  ON public.trusted_devices FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Super admin can manage all trusted devices" ON public.trusted_devices;
CREATE POLICY "Super admin can manage all trusted devices"
  ON public.trusted_devices FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role::text = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role::text = 'super_admin'
    )
  );

-- ----------------------------------------------------------------------------
-- 2. Security Breach Alerts Table (Intruder Lockout & Untrusted Device Alerts)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.security_breach_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  target_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  target_email TEXT,
  breach_type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'critical',
  attempt_count INTEGER NOT NULL DEFAULT 3,
  lockout_minutes INTEGER NOT NULL DEFAULT 15,
  client_ip TEXT,
  browser_info TEXT,
  device_dna_hash TEXT,
  details TEXT,
  is_resolved BOOLEAN NOT NULL DEFAULT false,
  resolved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.security_breach_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Only super_admin can view breach alerts" ON public.security_breach_alerts;
CREATE POLICY "Only super_admin can view breach alerts"
  ON public.security_breach_alerts FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role::text = 'super_admin'
    )
  );

DROP POLICY IF EXISTS "Only super_admin can update breach alerts" ON public.security_breach_alerts;
CREATE POLICY "Only super_admin can update breach alerts"
  ON public.security_breach_alerts FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role::text = 'super_admin'
    )
  );

-- ----------------------------------------------------------------------------
-- 3. Cryptographic Audit Seal (SHA-512) on public.security_audit_logs
-- ----------------------------------------------------------------------------
ALTER TABLE public.security_audit_logs
  ADD COLUMN IF NOT EXISTS seal_sha512 TEXT,
  ADD COLUMN IF NOT EXISTS sealed_at_iso TEXT,
  ADD COLUMN IF NOT EXISTS device_dna TEXT,
  ADD COLUMN IF NOT EXISTS client_ip TEXT;

CREATE OR REPLACE FUNCTION public.seal_security_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_headers JSON;
  v_ip TEXT;
  v_canonical TEXT;
BEGIN
  IF NEW.created_at IS NULL THEN
    NEW.created_at := NOW();
  END IF;

  IF NEW.sealed_at_iso IS NULL OR length(trim(NEW.sealed_at_iso)) = 0 THEN
    NEW.sealed_at_iso := to_char(timezone('UTC', NEW.created_at), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  END IF;

  IF NEW.client_ip IS NULL THEN
    BEGIN
      v_headers := current_setting('request.headers', true)::json;
      v_ip := COALESCE(
        NULLIF(v_headers->>'cf-connecting-ip', ''),
        NULLIF(split_part(COALESCE(v_headers->>'x-forwarded-for', ''), ',', 1), ''),
        'internal'
      );
      NEW.client_ip := trim(v_ip);
    EXCEPTION WHEN OTHERS THEN
      NEW.client_ip := 'internal';
    END;
  END IF;

  v_canonical :=
    COALESCE(NEW.actor_email, '') || '|' ||
    COALESCE(NEW.action, '') || '|' ||
    COALESCE(NEW.target_table, '') || '|' ||
    COALESCE(NEW.target_id, '') || '|' ||
    COALESCE(NEW.details, '') || '|' ||
    NEW.sealed_at_iso;

  NEW.seal_sha512 := encode(digest(convert_to(v_canonical, 'UTF8'), 'sha512'), 'hex');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_seal_security_audit_log ON public.security_audit_logs;
CREATE TRIGGER trg_seal_security_audit_log
  BEFORE INSERT ON public.security_audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.seal_security_audit_log();

-- Backfill SHA-512 cryptographic seals on existing audit log records
UPDATE public.security_audit_logs
SET
  sealed_at_iso = COALESCE(
    sealed_at_iso,
    to_char(timezone('UTC', COALESCE(created_at, NOW())), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  ),
  seal_sha512 = encode(
    digest(
      convert_to(
        COALESCE(actor_email, '') || '|' ||
        COALESCE(action, '') || '|' ||
        COALESCE(target_table, '') || '|' ||
        COALESCE(target_id, '') || '|' ||
        COALESCE(details, '') || '|' ||
        COALESCE(
          sealed_at_iso,
          to_char(timezone('UTC', COALESCE(created_at, NOW())), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
        ),
        'UTF8'
      ),
      'sha512'
    ),
    'hex'
  )
WHERE seal_sha512 IS NULL;

-- ----------------------------------------------------------------------------
-- 4. RPC: Silent Security Breach Logger (extracts real server-side IP)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.log_security_breach(
  p_target_user_id UUID DEFAULT NULL,
  p_target_email TEXT DEFAULT NULL,
  p_breach_type TEXT DEFAULT 'INTRUDER_LOCKOUT',
  p_browser_info TEXT DEFAULT NULL,
  p_device_dna_hash TEXT DEFAULT NULL,
  p_details TEXT DEFAULT NULL,
  p_attempt_count INTEGER DEFAULT 3,
  p_lockout_minutes INTEGER DEFAULT 15
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_headers JSON;
  v_ip TEXT := 'unknown';
  v_alert_id UUID;
BEGIN
  BEGIN
    v_headers := current_setting('request.headers', true)::json;
    v_ip := COALESCE(
      NULLIF(v_headers->>'cf-connecting-ip', ''),
      NULLIF(split_part(COALESCE(v_headers->>'x-forwarded-for', ''), ',', 1), ''),
      'unknown'
    );
  EXCEPTION WHEN OTHERS THEN
    v_ip := 'unknown';
  END;

  INSERT INTO public.security_breach_alerts (
    target_user_id,
    target_email,
    breach_type,
    severity,
    attempt_count,
    lockout_minutes,
    client_ip,
    browser_info,
    device_dna_hash,
    details
  )
  VALUES (
    p_target_user_id,
    COALESCE(p_target_email, 'unknown'),
    p_breach_type,
    'critical',
    COALESCE(p_attempt_count, 3),
    COALESCE(p_lockout_minutes, 15),
    trim(v_ip),
    p_browser_info,
    p_device_dna_hash,
    p_details
  )
  RETURNING id INTO v_alert_id;

  INSERT INTO public.security_audit_logs (
    actor_id,
    actor_email,
    action,
    target_table,
    target_id,
    details,
    device_dna,
    client_ip
  )
  VALUES (
    p_target_user_id,
    COALESCE(p_target_email, 'anonymous'),
    'SECURITY_BREACH_ALERT',
    'security_breach_alerts',
    v_alert_id::text,
    COALESCE(p_breach_type, 'BREACH') || ' | IP=' || trim(v_ip) || ' | ' || COALESCE(p_details, ''),
    p_device_dna_hash,
    trim(v_ip)
  );

  RETURN jsonb_build_object('success', true, 'alert_id', v_alert_id, 'client_ip', trim(v_ip));
END;
$$;

GRANT EXECUTE ON FUNCTION public.log_security_breach(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. RPC: Hardware-Bound Device DNA Check & Registration
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.register_or_check_device_dna(
  p_device_dna_hash TEXT,
  p_device_label TEXT DEFAULT NULL,
  p_platform_info TEXT DEFAULT NULL,
  p_browser_info TEXT DEFAULT NULL,
  p_webauthn_key_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_prof RECORD;
  v_dev RECORD;
  v_approved_count INTEGER := 0;
  v_headers JSON;
  v_ip TEXT := 'unknown';
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, email, role::text AS role INTO v_prof
  FROM public.profiles
  WHERE id = v_uid;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('allowed', true, 'status', 'no_profile');
  END IF;

  -- Enforce strict Device DNA Gate for admin & super_admin
  IF v_prof.role NOT IN ('admin', 'super_admin') THEN
    RETURN jsonb_build_object('allowed', true, 'status', 'non_privileged');
  END IF;

  BEGIN
    v_headers := current_setting('request.headers', true)::json;
    v_ip := COALESCE(
      NULLIF(v_headers->>'cf-connecting-ip', ''),
      NULLIF(split_part(COALESCE(v_headers->>'x-forwarded-for', ''), ',', 1), ''),
      'unknown'
    );
  EXCEPTION WHEN OTHERS THEN
    v_ip := 'unknown';
  END;

  SELECT * INTO v_dev
  FROM public.trusted_devices
  WHERE user_id = v_uid AND device_dna_hash = p_device_dna_hash;

  IF FOUND THEN
    IF v_dev.is_revoked THEN
      PERFORM public.log_security_breach(
        v_uid,
        v_prof.email,
        'REVOKED_DEVICE_ATTEMPT',
        p_browser_info,
        p_device_dna_hash,
        'Attempted access from a revoked device (' || COALESCE(p_device_label, 'Unknown') || ')',
        1,
        15
      );
      RETURN jsonb_build_object('allowed', false, 'status', 'revoked', 'device_id', v_dev.id);
    END IF;

    IF v_dev.is_approved THEN
      UPDATE public.trusted_devices
      SET
        last_seen_at = NOW(),
        webauthn_key_id = COALESCE(NULLIF(p_webauthn_key_id, ''), webauthn_key_id)
      WHERE id = v_dev.id;

      RETURN jsonb_build_object('allowed', true, 'status', 'approved', 'device_id', v_dev.id);
    ELSE
      UPDATE public.trusted_devices SET last_seen_at = NOW() WHERE id = v_dev.id;
      RETURN jsonb_build_object('allowed', false, 'status', 'pending', 'device_id', v_dev.id);
    END IF;
  END IF;

  -- New unknown device: auto-trust ONLY if this is super_admin's very first device
  SELECT COUNT(*) INTO v_approved_count
  FROM public.trusted_devices
  WHERE user_id = v_uid AND is_approved = true AND is_revoked = false;

  IF v_prof.role = 'super_admin' AND v_approved_count = 0 THEN
    INSERT INTO public.trusted_devices (
      user_id, user_email, user_role, device_dna_hash, device_label,
      platform_info, browser_info, webauthn_key_id, is_approved, approved_by, approved_at
    )
    VALUES (
      v_uid, v_prof.email, v_prof.role, p_device_dna_hash, p_device_label,
      p_platform_info, p_browser_info, p_webauthn_key_id, true, v_uid, NOW()
    )
    RETURNING id INTO v_dev;

    INSERT INTO public.security_audit_logs (
      actor_id, actor_email, action, target_table, target_id, details, device_dna, client_ip
    )
    VALUES (
      v_uid, v_prof.email, 'PRIMARY_DEVICE_DNA_BOUND', 'trusted_devices', v_dev.id::text,
      'Super Admin primary Hardware Device DNA registered (' || COALESCE(p_device_label, 'Device') || ')',
      p_device_dna_hash, trim(v_ip)
    );

    RETURN jsonb_build_object('allowed', true, 'status', 'auto_approved_primary', 'device_id', v_dev.id);
  END IF;

  -- Otherwise block unknown device & alert Super Admin silently
  INSERT INTO public.trusted_devices (
    user_id, user_email, user_role, device_dna_hash, device_label,
    platform_info, browser_info, webauthn_key_id, is_approved, is_revoked
  )
  VALUES (
    v_uid, v_prof.email, v_prof.role, p_device_dna_hash, p_device_label,
    p_platform_info, p_browser_info, p_webauthn_key_id, false, false
  )
  RETURNING id INTO v_dev;

  PERFORM public.log_security_breach(
    v_uid,
    v_prof.email,
    'UNTRUSTED_DEVICE_LOGIN',
    p_browser_info,
    p_device_dna_hash,
    'Blocked privileged login from unapproved device: ' || COALESCE(p_device_label, 'Unknown') || ' (Role: ' || v_prof.role || ')',
    1,
    0
  );

  RETURN jsonb_build_object('allowed', false, 'status', 'pending', 'device_id', v_dev.id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_or_check_device_dna(TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. RPC: Super Admin Approve / Revoke Device DNA
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.super_admin_decide_device(
  p_device_id UUID,
  p_decision TEXT -- 'approve' | 'revoke'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_caller RECORD;
  v_target RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, email, role::text AS role INTO v_caller
  FROM public.profiles WHERE id = v_uid;

  IF NOT FOUND OR v_caller.role <> 'super_admin' THEN
    RAISE EXCEPTION 'Only super_admin can approve or revoke trusted devices';
  END IF;

  SELECT * INTO v_target FROM public.trusted_devices WHERE id = p_device_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Device record not found';
  END IF;

  IF p_decision = 'approve' THEN
    UPDATE public.trusted_devices
    SET is_approved = true, is_revoked = false, approved_by = v_uid, approved_at = NOW()
    WHERE id = p_device_id;

    INSERT INTO public.security_audit_logs (
      actor_id, actor_email, action, target_table, target_id, details, device_dna
    )
    VALUES (
      v_uid, v_caller.email, 'DEVICE_DNA_APPROVED', 'trusted_devices', p_device_id::text,
      'Approved Device DNA for ' || v_target.user_email || ' (' || COALESCE(v_target.device_label, '') || ')',
      v_target.device_dna_hash
    );
  ELSE
    UPDATE public.trusted_devices
    SET is_approved = false, is_revoked = true
    WHERE id = p_device_id;

    INSERT INTO public.security_audit_logs (
      actor_id, actor_email, action, target_table, target_id, details, device_dna
    )
    VALUES (
      v_uid, v_caller.email, 'DEVICE_DNA_REVOKED', 'trusted_devices', p_device_id::text,
      'Revoked Device DNA for ' || v_target.user_email || ' (' || COALESCE(v_target.device_label, '') || ')',
      v_target.device_dna_hash
    );
  END IF;

  RETURN jsonb_build_object('success', true, 'decision', p_decision);
END;
$$;

GRANT EXECUTE ON FUNCTION public.super_admin_decide_device(UUID, TEXT) TO authenticated;
