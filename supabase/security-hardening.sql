-- ============================================================================
-- SKILVYN — MASTER SECURITY HARDENING MIGRATION
-- Safe to run in Supabase SQL Editor on top of the existing Skilvyn database.
-- Idempotent: safe to re-run without dropping existing data.
--
-- Adds:
--   1. RBAC roles (instructor, academic_admin) + instructor_batches + guards
--   2. Single-Active-Device session registry (user_sessions) + atomic RPCs
--   3. Enrollment Pass verification tokens (hashed SHA-256, revocable, public RPC)
--   4. Payment webhook idempotency log (payment_webhook_events) + online_students guard
--   5. Sliding-window API & Auth rate limiter (api_rate_limits) + login lockouts
--   6. Tamper-resistant security audit log (security_audit_logs)
--   7. Minor privacy / DPDP consent & deletion workflow (data_deletion_requests)
--   8. Storage bucket hardening (avatars: 2 MB max, JPEG/PNG/WebP only)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ────────────────────────────────────────────────────────────────────────────
-- 1. RBAC ROLES, INSTRUCTOR ASSIGNMENTS & PRIVILEGE ESCALATION GUARDS
-- ────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    BEGIN
      ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'admin';
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'instructor';
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'academic_admin';
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

-- Role helper functions (SECURITY DEFINER + fixed search_path to avoid RLS recursion)
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role::text = 'super_admin' AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION is_academic_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND role::text IN ('academic_admin', 'admin', 'super_admin')
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION is_instructor()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role::text = 'instructor' AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION is_skilvyn_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND role::text IN ('admin', 'super_admin')
      AND is_active = true
  );
$$;

-- Instructor-to-Batch assignments: instructors can ONLY access assigned batches/students
CREATE TABLE IF NOT EXISTS instructor_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instructor_profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  batch_id uuid NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (instructor_profile_id, batch_id)
);

CREATE INDEX IF NOT EXISTS idx_instructor_batches_profile
  ON instructor_batches (instructor_profile_id);
CREATE INDEX IF NOT EXISTS idx_instructor_batches_batch
  ON instructor_batches (batch_id);

ALTER TABLE instructor_batches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS instructor_batches_self_read ON instructor_batches;
CREATE POLICY instructor_batches_self_read ON instructor_batches
  FOR SELECT TO authenticated
  USING (instructor_profile_id = auth.uid() OR is_academic_admin());

DROP POLICY IF EXISTS instructor_batches_admin_write ON instructor_batches;
CREATE POLICY instructor_batches_admin_write ON instructor_batches
  FOR ALL TO authenticated
  USING (is_academic_admin())
  WITH CHECK (is_academic_admin());

CREATE OR REPLACE FUNCTION is_assigned_instructor_for_batch(p_batch_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p_batch_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM instructor_batches ib
    JOIN profiles p ON p.id = ib.instructor_profile_id
    WHERE ib.instructor_profile_id = auth.uid()
      AND ib.batch_id = p_batch_id
      AND p.role::text = 'instructor'
      AND p.is_active = true
  );
$$;

-- Scoped RLS for instructors & academic admins on TechSphere academic tables
DROP POLICY IF EXISTS batches_staff_read ON batches;
CREATE POLICY batches_staff_read ON batches
  FOR SELECT TO authenticated
  USING (is_academic_admin() OR is_assigned_instructor_for_batch(id));

DROP POLICY IF EXISTS batches_academic_admin_write ON batches;
CREATE POLICY batches_academic_admin_write ON batches
  FOR ALL TO authenticated
  USING (is_academic_admin())
  WITH CHECK (is_academic_admin());

DROP POLICY IF EXISTS online_students_staff_read ON online_students;
CREATE POLICY online_students_staff_read ON online_students
  FOR SELECT TO authenticated
  USING (is_academic_admin() OR is_assigned_instructor_for_batch(batch_id));

DROP POLICY IF EXISTS course_days_staff_read ON course_days;
CREATE POLICY course_days_staff_read ON course_days
  FOR SELECT TO authenticated
  USING (
    is_academic_admin()
    OR (is_instructor() AND (batch_id IS NULL OR is_assigned_instructor_for_batch(batch_id)))
  );

DROP POLICY IF EXISTS course_days_academic_admin_write ON course_days;
CREATE POLICY course_days_academic_admin_write ON course_days
  FOR ALL TO authenticated
  USING (is_academic_admin())
  WITH CHECK (is_academic_admin());

DROP POLICY IF EXISTS recorded_lectures_staff_read ON recorded_lectures;
CREATE POLICY recorded_lectures_staff_read ON recorded_lectures
  FOR SELECT TO authenticated
  USING (
    is_academic_admin()
    OR (is_instructor() AND (batch_id IS NULL OR is_assigned_instructor_for_batch(batch_id)))
  );

DROP POLICY IF EXISTS recorded_lectures_academic_admin_write ON recorded_lectures;
CREATE POLICY recorded_lectures_academic_admin_write ON recorded_lectures
  FOR ALL TO authenticated
  USING (is_academic_admin())
  WITH CHECK (is_academic_admin());

DROP POLICY IF EXISTS student_doubts_staff_read ON student_doubts;
CREATE POLICY student_doubts_staff_read ON student_doubts
  FOR SELECT TO authenticated
  USING (
    is_academic_admin()
    OR EXISTS (
      SELECT 1 FROM online_students os
      WHERE os.id = student_doubts.online_student_id
        AND is_assigned_instructor_for_batch(os.batch_id)
    )
  );

-- Guard profiles against self-escalation (never trust frontend role updates)
CREATE OR REPLACE FUNCTION guard_profile_protected_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'authenticated' THEN
    RETURN NEW;
  END IF;
  IF is_super_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.role::text NOT IN ('online_student', 'affiliate') THEN
      RAISE EXCEPTION 'This account type cannot be created from the website.';
    END IF;
    NEW.is_active := true;
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'school_id'
    ) THEN
      NEW.school_id := NULL;
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Profile id cannot be changed.';
  END IF;
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Role cannot be changed.';
  END IF;
  NEW.is_active := OLD.is_active;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'school_id'
  ) THEN
    NEW.school_id := OLD.school_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_columns ON profiles;
CREATE TRIGGER trg_guard_profile_columns
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION guard_profile_protected_columns();

-- Guard online_students so students can NEVER mark themselves paid or swap batches/tokens
CREATE OR REPLACE FUNCTION guard_online_student_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'authenticated' THEN
    RETURN NEW;
  END IF;
  IF is_academic_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.is_paid := false;
    NEW.batch_id := NULL;
    NEW.progress_pct := 0;
    RETURN NEW;
  END IF;

  IF NEW.is_paid IS DISTINCT FROM OLD.is_paid
     OR NEW.batch_id IS DISTINCT FROM OLD.batch_id
     OR NEW.private_token IS DISTINCT FROM OLD.private_token
     OR NEW.profile_id IS DISTINCT FROM OLD.profile_id
     OR NEW.progress_pct IS DISTINCT FROM OLD.progress_pct THEN
    RAISE EXCEPTION 'This field is managed by Skilvyn and cannot be edited.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_online_student_columns ON online_students;
CREATE TRIGGER trg_guard_online_student_columns
  BEFORE INSERT OR UPDATE ON online_students
  FOR EACH ROW EXECUTE FUNCTION guard_online_student_columns();

-- Drop unsafe browser-side order insertion policy (orders MUST come from create-order edge function)
DROP POLICY IF EXISTS orders_insert_own ON orders;

-- ────────────────────────────────────────────────────────────────────────────
-- 2. TAMPER-RESISTANT SECURITY AUDIT LOGS
-- ────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS security_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  severity text NOT NULL DEFAULT 'info'
    CHECK (severity IN ('info', 'warning', 'high', 'critical')),
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role text,
  target_type text,
  target_id text,
  request_id text,
  ip_hash text,
  user_agent text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sec_audit_created
  ON security_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sec_audit_event
  ON security_audit_logs (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sec_audit_actor
  ON security_audit_logs (actor_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sec_audit_severity
  ON security_audit_logs (severity, created_at DESC);

CREATE OR REPLACE FUNCTION prevent_security_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'security_audit_logs is append-only and cannot be modified or deleted.';
END;
$$;

DROP TRIGGER IF EXISTS trg_security_audit_immutable ON security_audit_logs;
CREATE TRIGGER trg_security_audit_immutable
  BEFORE UPDATE OR DELETE ON security_audit_logs
  FOR EACH ROW EXECUTE FUNCTION prevent_security_audit_mutation();

ALTER TABLE security_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS security_audit_admin_read ON security_audit_logs;
CREATE POLICY security_audit_admin_read ON security_audit_logs
  FOR SELECT TO authenticated
  USING (is_skilvyn_admin());

-- No INSERT/UPDATE/DELETE policies for authenticated/anon; only service_role writes logs.

CREATE OR REPLACE FUNCTION log_security_event(
  p_event_type text,
  p_severity text DEFAULT 'info',
  p_actor_user_id uuid DEFAULT NULL,
  p_actor_role text DEFAULT NULL,
  p_target_type text DEFAULT NULL,
  p_target_id text DEFAULT NULL,
  p_request_id text DEFAULT NULL,
  p_ip_hash text DEFAULT NULL,
  p_user_agent text DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
BEGIN
  INSERT INTO security_audit_logs (
    event_type, severity, actor_user_id, actor_role,
    target_type, target_id, request_id, ip_hash, user_agent, metadata
  )
  VALUES (
    left(coalesce(p_event_type, 'unknown'), 100),
    CASE WHEN p_severity IN ('info', 'warning', 'high', 'critical') THEN p_severity ELSE 'info' END,
    p_actor_user_id,
    left(p_actor_role, 40),
    left(p_target_type, 60),
    left(p_target_id, 120),
    left(p_request_id, 64),
    left(p_ip_hash, 64),
    left(p_user_agent, 300),
    coalesce(p_metadata, '{}'::jsonb)
  )
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION log_security_event(text, text, uuid, text, text, text, text, text, text, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION log_security_event(text, text, uuid, text, text, text, text, text, text, jsonb)
  TO service_role;

-- ────────────────────────────────────────────────────────────────────────────
-- 3. SINGLE ACTIVE DEVICE SESSION REGISTRY (ATOMIC DATABASE ENFORCEMENT)
-- ────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_snapshot text NOT NULL,
  -- SHA-256 hex digest of the opaque random session token; raw token is never stored.
  session_token_hash text NOT NULL UNIQUE,
  device_label text,
  browser text,
  os text,
  ip_hash text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_active_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  revoked_reason text,
  replaced_by_session_id uuid REFERENCES user_sessions(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_active
  ON user_sessions (user_id, is_active, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token_hash
  ON user_sessions (session_token_hash);

-- Enforce at most ONE active session per student at the database index level as an extra safety net!
CREATE UNIQUE INDEX IF NOT EXISTS uq_one_active_student_session
  ON user_sessions (user_id)
  WHERE is_active = true AND role_snapshot IN ('online_student', 'student');

ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;

-- Users can view their own session metadata (never the hash via edge function; RLS allows read of own rows)
DROP POLICY IF EXISTS user_sessions_own_read ON user_sessions;
CREATE POLICY user_sessions_own_read ON user_sessions
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR is_academic_admin());

-- All mutations go through service_role RPCs below (no direct client INSERT/UPDATE/DELETE).

-- Atomic session creation: locks the user's profile row to eliminate concurrent login races.
-- For students ('online_student', 'student'), immediately revokes any existing active session.
CREATE OR REPLACE FUNCTION create_user_session(
  p_user_id uuid,
  p_token_hash text,
  p_device_label text DEFAULT NULL,
  p_browser text DEFAULT NULL,
  p_os text DEFAULT NULL,
  p_ip_hash text DEFAULT NULL,
  p_ttl_hours integer DEFAULT 24
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
  v_active boolean;
  v_new_id uuid := gen_random_uuid();
  v_revoked_count integer := 0;
  v_expires timestamptz := now() + make_interval(hours => GREATEST(1, LEAST(coalesce(p_ttl_hours, 24), 168)));
BEGIN
  -- Serialize concurrent logins for the same user
  SELECT role::text, is_active INTO v_role, v_active
  FROM profiles
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND OR NOT v_active THEN
    RAISE EXCEPTION 'ACCOUNT_INACTIVE';
  END IF;

  IF p_token_hash IS NULL OR length(p_token_hash) < 32 THEN
    RAISE EXCEPTION 'INVALID_SESSION_TOKEN';
  END IF;

  -- Enforce Single Active Device policy for student accounts
  IF v_role IN ('online_student', 'student') THEN
    UPDATE user_sessions
    SET is_active = false,
        revoked_at = now(),
        revoked_reason = 'replaced_by_new_device',
        replaced_by_session_id = NULL
    WHERE user_id = p_user_id
      AND is_active = true;
    GET DIAGNOSTICS v_revoked_count = ROW_COUNT;
  END IF;

  INSERT INTO user_sessions (
    id, user_id, role_snapshot, session_token_hash,
    device_label, browser, os, ip_hash, is_active, expires_at
  )
  VALUES (
    v_new_id, p_user_id, v_role, p_token_hash,
    left(p_device_label, 120), left(p_browser, 60), left(p_os, 60),
    left(p_ip_hash, 64), true, v_expires
  );

  IF v_revoked_count > 0 THEN
    UPDATE user_sessions
    SET replaced_by_session_id = v_new_id
    WHERE user_id = p_user_id
      AND revoked_reason = 'replaced_by_new_device'
      AND replaced_by_session_id IS NULL
      AND id <> v_new_id;
  END IF;

  RETURN jsonb_build_object(
    'session_id', v_new_id,
    'role', v_role,
    'expires_at', v_expires,
    'revoked_prior_sessions', v_revoked_count
  );
END;
$$;

-- Validate an active session token hash and touch last_active_at
CREATE OR REPLACE FUNCTION validate_user_session(
  p_user_id uuid,
  p_token_hash text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row user_sessions%ROWTYPE;
BEGIN
  IF p_user_id IS NULL OR p_token_hash IS NULL OR length(p_token_hash) < 32 THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'missing_session');
  END IF;

  SELECT * INTO v_row
  FROM user_sessions
  WHERE user_id = p_user_id AND session_token_hash = p_token_hash
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'not_found');
  END IF;

  IF NOT v_row.is_active THEN
    RETURN jsonb_build_object(
      'valid', false,
      'reason', coalesce(v_row.revoked_reason, 'revoked'),
      'revoked_at', v_row.revoked_at
    );
  END IF;

  IF v_row.expires_at <= now() THEN
    UPDATE user_sessions
    SET is_active = false, revoked_at = now(), revoked_reason = 'expired'
    WHERE id = v_row.id AND is_active = true;
    RETURN jsonb_build_object('valid', false, 'reason', 'expired');
  END IF;

  -- Throttle last_active_at updates to once per 30 seconds to reduce write load
  IF v_row.last_active_at < now() - interval '30 seconds' THEN
    UPDATE user_sessions SET last_active_at = now() WHERE id = v_row.id;
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'session_id', v_row.id,
    'expires_at', v_row.expires_at,
    'device_label', v_row.device_label
  );
END;
$$;

CREATE OR REPLACE FUNCTION revoke_user_session(
  p_session_id uuid,
  p_reason text DEFAULT 'user_logout'
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  UPDATE user_sessions
  SET is_active = false,
      revoked_at = now(),
      revoked_reason = left(coalesce(p_reason, 'revoked'), 80)
  WHERE id = p_session_id AND is_active = true;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count > 0;
END;
$$;

CREATE OR REPLACE FUNCTION revoke_all_user_sessions(
  p_user_id uuid,
  p_reason text DEFAULT 'logout_all_devices'
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  UPDATE user_sessions
  SET is_active = false,
      revoked_at = now(),
      revoked_reason = left(coalesce(p_reason, 'logout_all_devices'), 80)
  WHERE user_id = p_user_id AND is_active = true;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION create_user_session(uuid, text, text, text, text, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION validate_user_session(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION revoke_user_session(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION revoke_all_user_sessions(uuid, text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION create_user_session(uuid, text, text, text, text, text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION validate_user_session(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION revoke_user_session(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION revoke_all_user_sessions(uuid, text) TO service_role;

-- ────────────────────────────────────────────────────────────────────────────
-- 4. ENROLLMENT PASS & QR VERIFICATION TOKENS (HASHED, REVOCABLE, MINIMAL PII)
-- ────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS enrollment_passes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  online_student_id uuid NOT NULL REFERENCES online_students(id) ON DELETE CASCADE,
  -- SHA-256 hex digest of the random verification token (never private_token!)
  token_hash text NOT NULL UNIQUE,
  -- Safe short display hint (first 6 chars of token uppercase, NOT enough to verify)
  pass_code text NOT NULL,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'revoked', 'expired')),
  issued_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  revoked_reason text
);

CREATE INDEX IF NOT EXISTS idx_enrollment_passes_student
  ON enrollment_passes (online_student_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS uq_enrollment_passes_active_student
  ON enrollment_passes (online_student_id)
  WHERE status = 'active';

ALTER TABLE enrollment_passes ENABLE ROW LEVEL SECURITY;

-- Students and staff can view pass metadata (never raw tokens, which are not stored anyway)
DROP POLICY IF EXISTS enrollment_passes_read ON enrollment_passes;
CREATE POLICY enrollment_passes_read ON enrollment_passes
  FOR SELECT TO authenticated
  USING (online_student_id = current_online_student_id() OR is_academic_admin());

-- Issue/rotate an enrollment pass atomically: revokes any previous active pass for that student
CREATE OR REPLACE FUNCTION issue_enrollment_pass(
  p_online_student_id uuid,
  p_token_hash text,
  p_pass_code text,
  p_actor_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_paid boolean;
  v_id uuid;
BEGIN
  SELECT is_paid INTO v_paid
  FROM online_students
  WHERE id = p_online_student_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'STUDENT_NOT_FOUND';
  END IF;
  IF NOT v_paid THEN
    RAISE EXCEPTION 'ENROLLMENT_NOT_PAID';
  END IF;
  IF p_token_hash IS NULL OR length(p_token_hash) <> 64 THEN
    RAISE EXCEPTION 'INVALID_TOKEN_HASH';
  END IF;

  UPDATE enrollment_passes
  SET status = 'revoked',
      revoked_at = now(),
      revoked_by = p_actor_id,
      revoked_reason = 'regenerated'
  WHERE online_student_id = p_online_student_id
    AND status = 'active';

  INSERT INTO enrollment_passes (online_student_id, token_hash, pass_code, status)
  VALUES (p_online_student_id, p_token_hash, left(upper(p_pass_code), 16), 'active')
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- Server-side verification by token hash: returns ONLY minimal public pass fields (no email/phone/payment/private_token)
CREATE OR REPLACE FUNCTION verify_enrollment_pass_hash(p_token_hash text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pass enrollment_passes%ROWTYPE;
  v_student online_students%ROWTYPE;
  v_name text;
  v_batch_name text;
  v_batch_num integer;
  v_course_title text;
BEGIN
  IF p_token_hash IS NULL OR length(p_token_hash) <> 64 THEN
    RETURN jsonb_build_object('valid', false);
  END IF;

  SELECT * INTO v_pass
  FROM enrollment_passes
  WHERE token_hash = p_token_hash
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false);
  END IF;

  IF v_pass.status <> 'active' OR (v_pass.expires_at IS NOT NULL AND v_pass.expires_at <= now()) THEN
    RETURN jsonb_build_object('valid', false, 'pass_status', v_pass.status);
  END IF;

  SELECT * INTO v_student
  FROM online_students
  WHERE id = v_pass.online_student_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false);
  END IF;

  SELECT full_name INTO v_name FROM profiles WHERE id = v_student.profile_id;
  IF v_student.batch_id IS NOT NULL THEN
    SELECT name, batch_number INTO v_batch_name, v_batch_num FROM batches WHERE id = v_student.batch_id;
  END IF;
  SELECT course_title INTO v_course_title
  FROM course_settings WHERE course_slug = 'tech-for-everyone' LIMIT 1;

  RETURN jsonb_build_object(
    'valid', true,
    'pass_status', 'valid',
    'pass_code', v_pass.pass_code,
    'student_name', coalesce(nullif(trim(v_name), ''), 'Enrolled Student'),
    'student_id', 'SKV-' || upper(substr(replace(v_student.id::text, '-', ''), 1, 8)),
    'course_name', coalesce(v_course_title, 'Skilvyn TechSphere — Tech for Everyone'),
    'batch_name', CASE
      WHEN v_batch_name IS NOT NULL THEN
        'Batch #' || lpad(coalesce(v_batch_num, 1)::text, 2, '0') || ' — ' || v_batch_name
      ELSE 'Allotment Pending'
    END,
    'enrolled_on', v_student.created_at,
    'enrollment_status', CASE WHEN v_student.is_paid THEN 'active' ELSE 'inactive' END
  );
END;
$$;

REVOKE ALL ON FUNCTION issue_enrollment_pass(uuid, text, text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION verify_enrollment_pass_hash(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION issue_enrollment_pass(uuid, text, text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION verify_enrollment_pass_hash(text) TO service_role;

-- ────────────────────────────────────────────────────────────────────────────
-- 5. PAYMENT WEBHOOK IDEMPOTENCY & SLIDING-WINDOW RATE LIMITER
-- ────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS payment_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL DEFAULT 'cashfree_pg',
  event_key text NOT NULL UNIQUE,
  event_type text,
  order_ref text,
  processed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE payment_webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS payment_webhook_events_admin_read ON payment_webhook_events;
CREATE POLICY payment_webhook_events_admin_read ON payment_webhook_events
  FOR SELECT TO authenticated
  USING (is_skilvyn_admin());

-- Sliding-window rate limit counter (service_role only)
CREATE TABLE IF NOT EXISTS api_rate_limits (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  bucket text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_api_rate_limits_bucket_time
  ON api_rate_limits (bucket, created_at DESC);

ALTER TABLE api_rate_limits ENABLE ROW LEVEL SECURITY;

-- Atomically checks & records a rate-limit hit; prunes stale entries for that bucket.
CREATE OR REPLACE FUNCTION check_rate_limit(
  p_bucket text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cutoff timestamptz := now() - make_interval(secs => GREATEST(1, p_window_seconds));
  v_count integer;
  v_oldest timestamptz;
  v_retry integer := 0;
BEGIN
  -- Serialize per bucket using transaction-scoped advisory lock
  PERFORM pg_advisory_xact_lock(hashtext('rl:' || coalesce(p_bucket, '')));

  DELETE FROM api_rate_limits
  WHERE bucket = p_bucket AND created_at < v_cutoff;

  SELECT count(*), min(created_at)
  INTO v_count, v_oldest
  FROM api_rate_limits
  WHERE bucket = p_bucket AND created_at >= v_cutoff;

  IF v_count >= p_limit THEN
    v_retry := GREATEST(1, ceil(extract(epoch FROM (v_oldest + make_interval(secs => p_window_seconds) - now())))::integer);
    RETURN jsonb_build_object(
      'allowed', false,
      'remaining', 0,
      'retry_after_seconds', v_retry,
      'current_count', v_count
    );
  END IF;

  INSERT INTO api_rate_limits (bucket) VALUES (p_bucket);

  RETURN jsonb_build_object(
    'allowed', true,
    'remaining', GREATEST(0, p_limit - v_count - 1),
    'retry_after_seconds', 0,
    'current_count', v_count + 1
  );
END;
$$;

-- Read-only peek (for login lockout check before incrementing)
CREATE OR REPLACE FUNCTION peek_rate_limit(
  p_bucket text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cutoff timestamptz := now() - make_interval(secs => GREATEST(1, p_window_seconds));
  v_count integer;
  v_oldest timestamptz;
  v_retry integer := 0;
BEGIN
  SELECT count(*), min(created_at)
  INTO v_count, v_oldest
  FROM api_rate_limits
  WHERE bucket = p_bucket AND created_at >= v_cutoff;

  IF v_count >= p_limit THEN
    v_retry := GREATEST(1, ceil(extract(epoch FROM (v_oldest + make_interval(secs => p_window_seconds) - now())))::integer);
    RETURN jsonb_build_object('allowed', false, 'retry_after_seconds', v_retry, 'current_count', v_count);
  END IF;

  RETURN jsonb_build_object('allowed', true, 'retry_after_seconds', 0, 'current_count', v_count);
END;
$$;

CREATE OR REPLACE FUNCTION clear_rate_limit(p_bucket text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM api_rate_limits WHERE bucket = p_bucket;
END;
$$;

REVOKE ALL ON FUNCTION check_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION peek_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION clear_rate_limit(text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION check_rate_limit(text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION peek_rate_limit(text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION clear_rate_limit(text) TO service_role;

-- ────────────────────────────────────────────────────────────────────────────
-- 6. PRIVILEGED ROLE CHANGE RPC (SUPER_ADMIN ONLY + AUDITED)
-- ────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION admin_change_user_role(
  p_target_user_id uuid,
  p_new_role text,
  p_actor_user_id uuid,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_role text;
  v_old_role text;
BEGIN
  SELECT role::text INTO v_actor_role
  FROM profiles WHERE id = p_actor_user_id AND is_active = true;

  IF v_actor_role IS DISTINCT FROM 'super_admin' THEN
    RAISE EXCEPTION 'FORBIDDEN_SUPER_ADMIN_REQUIRED';
  END IF;

  IF p_target_user_id = p_actor_user_id THEN
    RAISE EXCEPTION 'CANNOT_CHANGE_OWN_ROLE';
  END IF;

  IF p_new_role NOT IN ('student', 'online_student', 'affiliate', 'school', 'instructor', 'academic_admin', 'admin', 'super_admin') THEN
    RAISE EXCEPTION 'INVALID_ROLE';
  END IF;

  IF p_reason IS NULL OR length(trim(p_reason)) < 10 THEN
    RAISE EXCEPTION 'REASON_REQUIRED';
  END IF;

  SELECT role::text INTO v_old_role
  FROM profiles WHERE id = p_target_user_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  UPDATE profiles
  SET role = p_new_role::user_role, updated_at = now()
  WHERE id = p_target_user_id;

  -- Revoke all existing sessions so the user must re-authenticate with the new role
  PERFORM revoke_all_user_sessions(p_target_user_id, 'role_changed');

  PERFORM log_security_event(
    'role_changed', 'high', p_actor_user_id, v_actor_role,
    'profile', p_target_user_id::text, NULL, NULL, NULL,
    jsonb_build_object('old_role', v_old_role, 'new_role', p_new_role, 'reason', trim(p_reason))
  );

  RETURN jsonb_build_object('ok', true, 'old_role', v_old_role, 'new_role', p_new_role);
END;
$$;

REVOKE ALL ON FUNCTION admin_change_user_role(uuid, text, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION admin_change_user_role(uuid, text, uuid, text) TO service_role;

-- ────────────────────────────────────────────────────────────────────────────
-- 7. STUDENT PRIVACY, GUARDIAN CONSENT & DATA DELETION WORKFLOW (DPDP)
-- ────────────────────────────────────────────────────────────────────────────

ALTER TABLE online_students
  ADD COLUMN IF NOT EXISTS guardian_consent_recorded_at timestamptz,
  ADD COLUMN IF NOT EXISTS privacy_policy_version text;

CREATE TABLE IF NOT EXISTS data_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_review', 'completed', 'rejected')),
  reviewed_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_data_deletion_user ON data_deletion_requests (user_id, created_at DESC);
ALTER TABLE data_deletion_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS data_deletion_own_read ON data_deletion_requests;
CREATE POLICY data_deletion_own_read ON data_deletion_requests
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR is_skilvyn_admin());

DROP POLICY IF EXISTS data_deletion_own_insert ON data_deletion_requests;
CREATE POLICY data_deletion_own_insert ON data_deletion_requests
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pending');

DROP POLICY IF EXISTS data_deletion_admin_update ON data_deletion_requests;
CREATE POLICY data_deletion_admin_update ON data_deletion_requests
  FOR UPDATE TO authenticated
  USING (is_skilvyn_admin())
  WITH CHECK (is_skilvyn_admin());

-- ────────────────────────────────────────────────────────────────────────────
-- 8. STORAGE HARDENING (AVATAR SIZE & MIME RESTRICTIONS + OWN-FILE DELETE)
-- ────────────────────────────────────────────────────────────────────────────

DO $$
BEGIN
  -- Supabase storage.buckets includes file_size_limit & allowed_mime_types in production
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'storage' AND table_name = 'buckets' AND column_name = 'file_size_limit'
  ) THEN
    UPDATE storage.buckets
    SET file_size_limit = 2097152, -- 2 MB
        allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
    WHERE id = 'avatars';
  END IF;
END $$;

DROP POLICY IF EXISTS avatars_delete_own ON storage.objects;
CREATE POLICY avatars_delete_own ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
