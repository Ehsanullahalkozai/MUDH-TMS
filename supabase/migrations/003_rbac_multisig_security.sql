-- ============================================================================
-- MUDH-TMS RBAC & Multi-Signature Security Migration
-- 1. Ensure profiles has phone_number, full RBAC roles, and employee metadata
-- 2. system_security_settings table with Master Security Switch (admins_actions_enabled)
-- 3. multi_admin_approvals table for Multi-Signature Safe / Vault approvals
-- 4. approve_multi_sig_action & reject_multi_sig_action RPCs (all active admins must approve)
-- 5. admin_delete_user RPC for Super Admin 100% direct user/admin deletion
-- ============================================================================

-- 1. Update profiles columns & role check constraint
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS first_name TEXT,
  ADD COLUMN IF NOT EXISTS last_name TEXT,
  ADD COLUMN IF NOT EXISTS full_name_en TEXT,
  ADD COLUMN IF NOT EXISTS phone_number TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS job_title TEXT,
  ADD COLUMN IF NOT EXISTS position_title TEXT,
  ADD COLUMN IF NOT EXISTS deputy_ministry TEXT,
  ADD COLUMN IF NOT EXISTS sector TEXT,
  ADD COLUMN IF NOT EXISTS directorate TEXT,
  ADD COLUMN IF NOT EXISTS department TEXT,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS is_protected BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT false;

-- Backfill phone_number from phone if phone exists
UPDATE public.profiles
SET phone_number = phone
WHERE phone_number IS NULL AND phone IS NOT NULL;

-- Safely extend enum type (e.g. user_role) if profiles.role is a PostgreSQL ENUM,
-- or apply CHECK constraint if profiles.role is TEXT.
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;

DO $$
DECLARE
  v_enum_schema TEXT;
  v_enum_name TEXT;
  v_val TEXT;
  v_roles TEXT[] := ARRAY['user', 'officer', 'director', 'tracking_team', 'manager', 'admin', 'super_admin'];
BEGIN
  SELECT n.nspname, t.typname
  INTO v_enum_schema, v_enum_name
  FROM pg_attribute a
  JOIN pg_class c ON c.oid = a.attrelid
  JOIN pg_namespace cn ON cn.oid = c.relnamespace
  JOIN pg_type t ON t.oid = a.atttypid
  JOIN pg_namespace n ON n.oid = t.typnamespace
  WHERE cn.nspname = 'public'
    AND c.relname = 'profiles'
    AND a.attname = 'role'
    AND t.typtype = 'e';

  IF v_enum_name IS NOT NULL THEN
    FOREACH v_val IN ARRAY v_roles LOOP
      EXECUTE format(
        'ALTER TYPE %I.%I ADD VALUE IF NOT EXISTS %L',
        v_enum_schema,
        v_enum_name,
        v_val
      );
    END LOOP;
  ELSE
    EXECUTE 'ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role::text IN (''user'', ''officer'', ''director'', ''tracking_team'', ''manager'', ''admin'', ''super_admin'', ''employee'', ''staff'', ''viewer''))';
  END IF;
END $$;

-- 2. Security audit logs table
CREATE TABLE IF NOT EXISTS public.security_audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_email TEXT,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_table TEXT,
  target_id TEXT,
  details TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins and super admins can read audit logs" ON public.security_audit_logs;
CREATE POLICY "Admins and super admins can read audit logs"
  ON public.security_audit_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role::text IN ('admin', 'super_admin')
    )
  );

DROP POLICY IF EXISTS "Authenticated users can insert audit logs" ON public.security_audit_logs;
CREATE POLICY "Authenticated users can insert audit logs"
  ON public.security_audit_logs FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- 3. System Security Settings (Master Security Switch)
CREATE TABLE IF NOT EXISTS public.system_security_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  admins_actions_enabled BOOLEAN NOT NULL DEFAULT true,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by_email TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT single_settings_row CHECK (id = 1)
);

INSERT INTO public.system_security_settings (id, admins_actions_enabled)
VALUES (1, true)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.system_security_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read security settings" ON public.system_security_settings;
CREATE POLICY "Authenticated users can read security settings"
  ON public.system_security_settings FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Only super_admin can update security settings" ON public.system_security_settings;
CREATE POLICY "Only super_admin can update security settings"
  ON public.system_security_settings FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role::text = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role::text = 'super_admin'
    )
  );

-- Allow Super Admin full profile management (insert/update/delete)
DROP POLICY IF EXISTS "Super admin can manage all profiles" ON public.profiles;
CREATE POLICY "Super admin can manage all profiles"
  ON public.profiles FOR ALL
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

-- Allow authenticated admins to view active admins list for multi-sig display
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role::text IN ('admin', 'super_admin')
    )
  );

-- 4. Multi-Admin Approvals Table (Vault / Safe Box Security)
CREATE TABLE IF NOT EXISTS public.multi_admin_approvals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  action_type TEXT NOT NULL,
  target_table TEXT NOT NULL DEFAULT 'documents',
  target_id UUID,
  target_label TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  reason TEXT,
  initiated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  initiated_by_email TEXT,
  initiated_by_name TEXT,
  required_admin_ids UUID[] NOT NULL DEFAULT '{}'::uuid[],
  approved_by_ids UUID[] NOT NULL DEFAULT '{}'::uuid[],
  approvals_log JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'executed', 'rejected', 'cancelled')),
  executed_at TIMESTAMPTZ,
  execution_result TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.multi_admin_approvals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins and super_admin can view multi_admin_approvals" ON public.multi_admin_approvals;
CREATE POLICY "Admins and super_admin can view multi_admin_approvals"
  ON public.multi_admin_approvals FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role::text IN ('admin', 'super_admin') AND COALESCE(is_active, true) = true
    )
  );

DROP POLICY IF EXISTS "Admins and super_admin can create multi_admin_approvals" ON public.multi_admin_approvals;
CREATE POLICY "Admins and super_admin can create multi_admin_approvals"
  ON public.multi_admin_approvals FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
        AND COALESCE(is_active, true) = true
        AND (
          role::text = 'super_admin'
          OR (
            role::text = 'admin'
            AND COALESCE((SELECT admins_actions_enabled FROM public.system_security_settings WHERE id = 1), true) = true
          )
        )
    )
  );

DROP POLICY IF EXISTS "Super admin can update multi_admin_approvals" ON public.multi_admin_approvals;
CREATE POLICY "Super admin can update multi_admin_approvals"
  ON public.multi_admin_approvals FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role::text = 'super_admin'
    )
  );

-- 5. RPC: approve_multi_sig_action
-- Every active admin in profiles (role = 'admin' AND is_active = true) must approve before execution.
-- Super Admin may also force-execute directly at any time.
CREATE OR REPLACE FUNCTION public.approve_multi_sig_action(
  p_approval_id UUID,
  p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_caller_profile RECORD;
  v_switch_enabled BOOLEAN;
  v_req RECORD;
  v_active_admin_ids UUID[];
  v_new_approved UUID[];
  v_new_log JSONB;
  v_all_approved BOOLEAN := false;
  v_exec_msg TEXT := '';
  v_doc_status TEXT;
  v_doc_exec_status TEXT;
  v_completion_date DATE;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, email, full_name, role::text AS role, COALESCE(is_active, true) AS is_active
  INTO v_caller_profile
  FROM public.profiles
  WHERE id = v_caller_id;

  IF NOT FOUND OR NOT v_caller_profile.is_active OR v_caller_profile.role NOT IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Only active admins or super_admin can approve multi-signature actions';
  END IF;

  SELECT COALESCE(admins_actions_enabled, true)
  INTO v_switch_enabled
  FROM public.system_security_settings
  WHERE id = 1;

  IF v_caller_profile.role <> 'super_admin' AND NOT COALESCE(v_switch_enabled, true) THEN
    RAISE EXCEPTION 'Master Security Switch is disabled by Super Admin. Admin actions are locked.';
  END IF;

  SELECT *
  INTO v_req
  FROM public.multi_admin_approvals
  WHERE id = p_approval_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Approval request not found';
  END IF;

  IF v_req.status <> 'pending' THEN
    RETURN jsonb_build_object(
      'success', false,
      'status', v_req.status,
      'message', 'Request is no longer pending'
    );
  END IF;

  -- Gather ALL currently active registered admins
  SELECT COALESCE(ARRAY_AGG(id ORDER BY created_at), '{}'::uuid[])
  INTO v_active_admin_ids
  FROM public.profiles
  WHERE role::text = 'admin' AND COALESCE(is_active, true) = true;

  -- Append caller approval if not already recorded
  v_new_approved := COALESCE(v_req.approved_by_ids, '{}'::uuid[]);
  IF NOT (v_caller_id = ANY(v_new_approved)) THEN
    v_new_approved := array_append(v_new_approved, v_caller_id);
    v_new_log := COALESCE(v_req.approvals_log, '[]'::jsonb) || jsonb_build_array(
      jsonb_build_object(
        'admin_id', v_caller_id,
        'admin_email', v_caller_profile.email,
        'admin_name', COALESCE(v_caller_profile.full_name, v_caller_profile.email),
        'role', v_caller_profile.role,
        'approved_at', NOW(),
        'note', COALESCE(p_note, '')
      )
    );
  ELSE
    v_new_log := COALESCE(v_req.approvals_log, '[]'::jsonb);
  END IF;

  -- Check if ALL active admins have approved, OR caller is super_admin
  IF v_caller_profile.role = 'super_admin' THEN
    v_all_approved := true;
  ELSIF array_length(v_active_admin_ids, 1) IS NOT NULL AND array_length(v_active_admin_ids, 1) > 0 THEN
    v_all_approved := (v_active_admin_ids <@ v_new_approved);
  ELSE
    v_all_approved := false;
  END IF;

  IF v_all_approved THEN
    -- Execute the protected action atomically
    IF v_req.action_type = 'delete_document' AND v_req.target_id IS NOT NULL THEN
      DELETE FROM public.documents WHERE id = v_req.target_id;
      v_exec_msg := 'Document deleted after full multi-admin approval';
    ELSIF v_req.action_type IN ('update_document_status', 'verify_approve_document', 'flag_for_minister', 'clock_pause', 'clock_resume', 'resolve_flag') AND v_req.target_id IS NOT NULL THEN
      v_doc_status := COALESCE(v_req.payload->>'status', 'in_progress');
      v_doc_exec_status := COALESCE(v_req.payload->>'execution_status', v_doc_status);
      v_completion_date := NULLIF(v_req.payload->>'completion_date', '')::date;

      UPDATE public.documents
      SET
        status = v_doc_status,
        execution_status = v_doc_exec_status,
        current_stage = COALESCE(NULLIF(v_req.payload->>'current_stage', ''), current_stage),
        delay_reason = COALESCE(NULLIF(v_req.payload->>'delay_reason', ''), delay_reason),
        completion_date = COALESCE(v_completion_date, completion_date),
        updated_at = NOW()
      WHERE id = v_req.target_id;

      IF NULLIF(v_req.payload->>'routing_type', '') IS NOT NULL THEN
        INSERT INTO public.document_routing (
          document_id,
          step_order,
          from_entity,
          to_entity,
          routing_type,
          instruction_note,
          delay_reason,
          digital_signature,
          created_by
        )
        VALUES (
          v_req.target_id,
          COALESCE((SELECT MAX(step_order) + 1 FROM public.document_routing WHERE document_id = v_req.target_id), 1),
          COALESCE(v_req.payload->>'from_entity', '—'),
          COALESCE(v_req.payload->>'to_entity', '—'),
          v_req.payload->>'routing_type',
          COALESCE(v_req.payload->>'instruction_note', v_req.reason),
          NULLIF(v_req.payload->>'delay_reason', ''),
          COALESCE(v_caller_profile.full_name, v_caller_profile.email) || ' (Multi-Admin Approved)',
          v_caller_id
        );
      END IF;

      v_exec_msg := 'Document status/action executed after full multi-admin approval';
    ELSIF v_req.action_type = 'critical_document_edit' AND v_req.target_id IS NOT NULL THEN
      UPDATE public.documents
      SET
        subject = COALESCE(NULLIF(v_req.payload->>'subject', ''), subject),
        minister_directive = COALESCE(NULLIF(v_req.payload->>'minister_directive', ''), minister_directive),
        due_date = COALESCE(NULLIF(v_req.payload->>'due_date', '')::date, due_date),
        sender_receiver = COALESCE(NULLIF(v_req.payload->>'sender_receiver', ''), sender_receiver),
        updated_at = NOW()
      WHERE id = v_req.target_id;
      v_exec_msg := 'Critical document fields updated after full multi-admin approval';
    ELSE
      v_exec_msg := 'Multi-admin approval completed';
    END IF;

    UPDATE public.multi_admin_approvals
    SET
      required_admin_ids = v_active_admin_ids,
      approved_by_ids = v_new_approved,
      approvals_log = v_new_log,
      status = 'executed',
      executed_at = NOW(),
      execution_result = v_exec_msg,
      updated_at = NOW()
    WHERE id = p_approval_id;

    INSERT INTO public.security_audit_logs (actor_id, actor_email, action, target_table, target_id, details)
    VALUES (
      v_caller_id,
      v_caller_profile.email,
      'MULTI_SIG_EXECUTED',
      v_req.target_table,
      COALESCE(v_req.target_id::text, p_approval_id::text),
      v_req.action_type || ' — ' || v_exec_msg
    );
  ELSE
    UPDATE public.multi_admin_approvals
    SET
      required_admin_ids = v_active_admin_ids,
      approved_by_ids = v_new_approved,
      approvals_log = v_new_log,
      updated_at = NOW()
    WHERE id = p_approval_id;

    INSERT INTO public.security_audit_logs (actor_id, actor_email, action, target_table, target_id, details)
    VALUES (
      v_caller_id,
      v_caller_profile.email,
      'MULTI_SIG_SIGNED',
      'multi_admin_approvals',
      p_approval_id::text,
      'Admin approved pending vault action (' || COALESCE(array_length(v_new_approved, 1), 0) || '/' || COALESCE(array_length(v_active_admin_ids, 1), 0) || ')'
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'executed', v_all_approved,
    'status', CASE WHEN v_all_approved THEN 'executed' ELSE 'pending' END,
    'approved_count', COALESCE(array_length(v_new_approved, 1), 0),
    'required_count', COALESCE(array_length(v_active_admin_ids, 1), 0),
    'message', v_exec_msg
  );
END;
$$;

-- 6. RPC: reject_multi_sig_action
CREATE OR REPLACE FUNCTION public.reject_multi_sig_action(
  p_approval_id UUID,
  p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_caller_profile RECORD;
  v_switch_enabled BOOLEAN;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, email, full_name, role::text AS role, COALESCE(is_active, true) AS is_active
  INTO v_caller_profile
  FROM public.profiles
  WHERE id = v_caller_id;

  IF NOT FOUND OR NOT v_caller_profile.is_active OR v_caller_profile.role NOT IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT COALESCE(admins_actions_enabled, true) INTO v_switch_enabled
  FROM public.system_security_settings WHERE id = 1;

  IF v_caller_profile.role <> 'super_admin' AND NOT COALESCE(v_switch_enabled, true) THEN
    RAISE EXCEPTION 'Master Security Switch is disabled by Super Admin.';
  END IF;

  UPDATE public.multi_admin_approvals
  SET
    status = 'rejected',
    execution_result = COALESCE(NULLIF(p_note, ''), 'Rejected by ' || COALESCE(v_caller_profile.full_name, v_caller_profile.email)),
    updated_at = NOW()
  WHERE id = p_approval_id AND status = 'pending';

  RETURN jsonb_build_object('success', true, 'status', 'rejected');
END;
$$;

-- 7. RPC: admin_delete_user (Super Admin only)
CREATE OR REPLACE FUNCTION public.admin_delete_user(target_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_role TEXT;
  v_target_role TEXT;
BEGIN
  SELECT role::text INTO v_caller_role FROM public.profiles WHERE id = auth.uid();
  IF v_caller_role <> 'super_admin' THEN
    RAISE EXCEPTION 'Only super_admin can delete users';
  END IF;

  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot delete your own super_admin account';
  END IF;

  SELECT role::text INTO v_target_role FROM public.profiles WHERE id = target_user_id;
  IF v_target_role = 'super_admin' THEN
    RAISE EXCEPTION 'Protected super_admin account cannot be deleted';
  END IF;

  DELETE FROM public.profiles WHERE id = target_user_id;
  DELETE FROM auth.users WHERE id = target_user_id;

  RETURN jsonb_build_object('success', true);
END;
$$;
