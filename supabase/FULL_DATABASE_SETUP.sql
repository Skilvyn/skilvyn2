-- ═════════════════════════════════════════════════════════════════════════════
-- SKILVYN — COMPLETE DATABASE (A to Z, from scratch)
-- Paste this WHOLE file into: Supabase Dashboard → SQL Editor → New query → Run
--
-- What it creates
--   1  Base schema   : roles, profiles, schools, grades/classes/sections, school students,
--                      curriculum, student progress, fees, helper functions, RLS
--   2  School portal : login resolver + read-only school policies
--   3  TechSphere    : course settings, 8 domains, batches, notes, recorded lectures,
--                      online students, affiliates, orders, progress, doubts, email log, storage
--   4  Payments      : GST/gateway accounting, commissions, referrals, refunds,
--                      immutable accounting ledger, audit log, settlement RPCs
--   5  Student OTP   : signup details, email_otps, Meet-Gmail guard
--   6  Affiliate     : terms, wallet guards, locked money RPCs, payout detail checks
--   7  Payouts       : Cashfree UPI payout ledger, state machine, webhooks log, admin settings
--   8  Contact form  : contact_inquiries
--   9  Security      : RBAC, single active device, QR pass, audit log (security-hardening.sql)
--   10 Auth email    : auth_lookup_user_by_email for the Gmail-SMTP edge functions
--   +  Checks        : result table at the bottom (read it after Run)
--
-- Use on a NEW / EMPTY Supabase project. Nothing is dropped. Most statements are
-- idempotent, so re-running after a partial failure is safe.
-- Do NOT run the older separate files (tech-for-everyone.sql, payment-distribution-system.sql,
-- affiliate-portal.sql, affiliate-payouts.sql, ...) after this: everything is already in here.
--
-- After it succeeds
--   a) Authentication → Providers → Email: turn OFF "Confirm email" (signup collects details only,
--      no email OTP) and turn OFF "Secure email change". Enable Google if you use Google sign-in.
--   b) Create your admin user (Authentication → Users → Add user), then run the
--      "ADMIN BOOTSTRAP" snippet at the very bottom of this file.
--   c) This file contains NO demo or sample data. If an older database ever had demo/test
--      accounts, run supabase/production-cleanup.sql once.
--   d) Deploy the edge functions and set secrets: see supabase/TECH_FOR_EVERYONE_SETUP.md.
--
-- Parts 3-8 are the repo's migration files (kept separately for upgrading an existing database).
-- For a fresh install this single file is all you need.
-- ═════════════════════════════════════════════════════════════════════════════


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ PART 1  — BASE SCHEMA                                                   ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ─── 1.1 Roles ──────────────────────────────────────────────────────────────
-- super_admin / admin : Skilvyn staff
-- school              : school portal login (read-only view of own school)
-- student             : school-enrolled student portal login
-- online_student      : Tech for Everyone (TechSphere) paid course student
-- affiliate           : partner / referral earner
DO $$
BEGIN
  CREATE TYPE user_role AS ENUM (
    'super_admin', 'admin', 'academic_admin', 'instructor', 'student', 'school', 'online_student', 'affiliate'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- If the enum already existed from an older install, make sure every value is present.
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'super_admin';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'admin';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'student';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'school';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'online_student';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'affiliate';

-- ─── 1.2 Utility: updated_at trigger ────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ─── 1.3 Schools & users ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS schools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE,
  logo_url text,
  primary_color text,
  secondary_color text,
  welcome_message text,
  academic_year text,
  contact_email text,
  contact_phone text,
  address text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- One profile per Supabase auth user. Every portal reads its role from here.
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'student',
  full_name text,
  email text,
  avatar_url text,
  phone text,
  is_active boolean NOT NULL DEFAULT true,
  school_id uuid REFERENCES schools(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_school ON profiles(school_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(lower(email));

DROP TRIGGER IF EXISTS trg_schools_updated_at ON schools;
CREATE TRIGGER trg_schools_updated_at
  BEFORE UPDATE ON schools FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─── 1.4 School structure & school students ─────────────────────────────────
CREATE TABLE IF NOT EXISTS grades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grade_id uuid NOT NULL REFERENCES grades(id) ON DELETE CASCADE,
  name text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid UNIQUE REFERENCES profiles(id) ON DELETE SET NULL,
  school_id uuid NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  grade_id uuid REFERENCES grades(id) ON DELETE SET NULL,
  class_id uuid REFERENCES classes(id) ON DELETE SET NULL,
  section_id uuid REFERENCES sections(id) ON DELETE SET NULL,
  admission_number text,
  roll_number text,
  parent_name text,
  parent_email text,
  parent_phone text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS students_school_admission_uidx
  ON students (school_id, lower(admission_number)) WHERE admission_number IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS students_school_roll_uidx
  ON students (school_id, lower(roll_number)) WHERE roll_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_students_school ON students(school_id);
CREATE INDEX IF NOT EXISTS idx_students_grade ON students(grade_id);
CREATE INDEX IF NOT EXISTS idx_students_class ON students(class_id);
CREATE INDEX IF NOT EXISTS idx_students_section ON students(section_id);
CREATE INDEX IF NOT EXISTS idx_grades_school ON grades(school_id);
CREATE INDEX IF NOT EXISTS idx_classes_grade ON classes(grade_id);
CREATE INDEX IF NOT EXISTS idx_sections_class ON sections(class_id);

DROP TRIGGER IF EXISTS trg_students_updated_at ON students;
CREATE TRIGGER trg_students_updated_at
  BEFORE UPDATE ON students FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─── 1.5 Curriculum (managed by Skilvyn staff, read by portals) ─────────────
CREATE TABLE IF NOT EXISTS programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  difficulty text,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'scheduled', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid REFERENCES programs(id) ON DELETE SET NULL,
  name text NOT NULL,
  description text,
  icon text,
  difficulty text,
  display_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'scheduled', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  difficulty text,
  duration_minutes integer,
  display_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'scheduled', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  instructions text,
  difficulty text,
  subject_id uuid REFERENCES subjects(id) ON DELETE SET NULL,
  due_date timestamptz,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'scheduled', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  assessment_type text NOT NULL DEFAULT 'quiz',
  subject_id uuid REFERENCES subjects(id) ON DELETE SET NULL,
  max_score numeric(8,2),
  passing_score numeric(8,2),
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'scheduled', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  resource_type text NOT NULL DEFAULT 'Notes',
  url text,
  subject_id uuid REFERENCES subjects(id) ON DELETE SET NULL,
  module_id uuid REFERENCES modules(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'scheduled', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  icon text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS learning_paths (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'scheduled', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS learning_path_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learning_path_id uuid NOT NULL REFERENCES learning_paths(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  display_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS learning_path_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learning_path_stage_id uuid NOT NULL REFERENCES learning_path_stages(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  display_order integer NOT NULL DEFAULT 0,
  UNIQUE (learning_path_stage_id, module_id)
);

CREATE INDEX IF NOT EXISTS idx_subjects_program ON subjects(program_id);
CREATE INDEX IF NOT EXISTS idx_modules_subject ON modules(subject_id);
CREATE INDEX IF NOT EXISTS idx_projects_subject ON projects(subject_id);
CREATE INDEX IF NOT EXISTS idx_assessments_subject ON assessments(subject_id);
CREATE INDEX IF NOT EXISTS idx_resources_subject ON resources(subject_id);
CREATE INDEX IF NOT EXISTS idx_resources_module ON resources(module_id);
CREATE INDEX IF NOT EXISTS idx_lp_stages_path ON learning_path_stages(learning_path_id);

-- ─── 1.6 Per-student progress ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS student_progress (
  student_id uuid PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
  overall_progress numeric(5,2) NOT NULL DEFAULT 0 CHECK (overall_progress BETWEEN 0 AND 100),
  modules_progress numeric(5,2) NOT NULL DEFAULT 0 CHECK (modules_progress BETWEEN 0 AND 100),
  projects_progress numeric(5,2) NOT NULL DEFAULT 0 CHECK (projects_progress BETWEEN 0 AND 100),
  assessments_progress numeric(5,2) NOT NULL DEFAULT 0 CHECK (assessments_progress BETWEEN 0 AND 100),
  skills_progress numeric(5,2) NOT NULL DEFAULT 0 CHECK (skills_progress BETWEEN 0 AND 100),
  participation_progress numeric(5,2) NOT NULL DEFAULT 0 CHECK (participation_progress BETWEEN 0 AND 100),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS student_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'not_started',
  progress numeric(5,2) NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  started_at timestamptz,
  completed_at timestamptz,
  UNIQUE (student_id, module_id)
);

CREATE TABLE IF NOT EXISTS student_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'assigned',
  progress numeric(5,2) NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  submitted_at timestamptz,
  completed_at timestamptz,
  score numeric(8,2),
  UNIQUE (project_id, student_id)
);

CREATE TABLE IF NOT EXISTS student_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  score numeric(8,2),
  max_score numeric(8,2),
  percentage numeric(5,2),
  feedback text,
  completed_at timestamptz
);

CREATE TABLE IF NOT EXISTS student_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  skill_id uuid NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  progress numeric(5,2) NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  level text,
  UNIQUE (student_id, skill_id)
);

CREATE TABLE IF NOT EXISTS student_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  earned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  activity_type text NOT NULL,
  title text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  feedback_text text NOT NULL,
  focus_areas jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS student_learning_paths (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  learning_path_id uuid NOT NULL REFERENCES learning_paths(id) ON DELETE CASCADE,
  current_stage_id uuid REFERENCES learning_path_stages(id) ON DELETE SET NULL,
  progress numeric(5,2) NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  status text NOT NULL DEFAULT 'active',
  started_at timestamptz,
  completed_at timestamptz,
  UNIQUE (student_id, learning_path_id)
);

CREATE INDEX IF NOT EXISTS idx_student_modules_student ON student_modules(student_id);
CREATE INDEX IF NOT EXISTS idx_student_projects_student ON student_projects(student_id);
CREATE INDEX IF NOT EXISTS idx_student_assessments_student ON student_assessments(student_id);
CREATE INDEX IF NOT EXISTS idx_student_skills_student ON student_skills(student_id);
CREATE INDEX IF NOT EXISTS idx_student_achievements_student ON student_achievements(student_id);
CREATE INDEX IF NOT EXISTS idx_activities_student ON activities(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_student ON feedback(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_student_lp_student ON student_learning_paths(student_id);

-- ─── 1.7 School fees (read-only for students) ───────────────────────────────
CREATE TABLE IF NOT EXISTS fee_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'INR',
  billing_interval text NOT NULL DEFAULT 'monthly',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS student_fee_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  fee_plan_id uuid NOT NULL REFERENCES fee_plans(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'active',
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subscription_id uuid REFERENCES student_fee_subscriptions(id) ON DELETE SET NULL,
  invoice_number text NOT NULL UNIQUE,
  billing_month date,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'INR',
  due_date date,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  invoice_id uuid REFERENCES invoices(id) ON DELETE SET NULL,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'INR',
  status text NOT NULL DEFAULT 'pending',
  method text,
  paid_at timestamptz,
  transaction_id text,
  gateway text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fee_subs_student ON student_fee_subscriptions(student_id);
CREATE INDEX IF NOT EXISTS idx_invoices_student ON invoices(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_student ON payments(student_id);

-- ─── 1.8 Helper functions (used by RLS) ─────────────────────────────────────
-- SECURITY DEFINER + fixed search_path so policies can look at profiles without recursion.
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role::text = 'super_admin' AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION is_student()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role::text = 'student' AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION is_school()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role::text = 'school' AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION current_school_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT school_id FROM profiles
  WHERE id = auth.uid() AND role::text = 'school' AND is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION current_student_id()
RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id FROM students s
  JOIN profiles p ON p.id = s.profile_id
  WHERE s.profile_id = auth.uid() AND p.is_active = true AND s.is_active = true
  LIMIT 1;
$$;

-- ─── 1.9 Guards: users must never promote themselves ────────────────────────
-- Direct REST calls run as "authenticated"; edge functions (service role) and the
-- SQL editor are not affected.
CREATE OR REPLACE FUNCTION guard_profile_protected_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'authenticated' THEN
    RETURN NEW;
  END IF;
  IF is_super_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- Self sign-up may only create TechSphere student / affiliate profiles.
    IF NEW.role::text NOT IN ('online_student', 'affiliate') THEN
      RAISE EXCEPTION 'This account type cannot be created from the website.';
    END IF;
    NEW.is_active := true;
    NEW.school_id := NULL;
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Profile id cannot be changed.';
  END IF;
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Role cannot be changed.';
  END IF;
  -- Silently keep admin-managed fields (so an upsert from the app never fails).
  NEW.is_active := OLD.is_active;
  NEW.school_id := OLD.school_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_columns ON profiles;
CREATE TRIGGER trg_guard_profile_columns
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION guard_profile_protected_columns();

-- ─── 1.10 Row Level Security ────────────────────────────────────────────────
-- Every table has RLS enabled. A table with no matching policy is not readable.
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'schools', 'profiles', 'grades', 'classes', 'sections', 'students',
    'programs', 'subjects', 'modules', 'projects', 'assessments', 'resources',
    'skills', 'achievements', 'learning_paths', 'learning_path_stages', 'learning_path_modules',
    'student_progress', 'student_modules', 'student_projects', 'student_assessments',
    'student_skills', 'student_achievements', 'activities', 'feedback', 'student_learning_paths',
    'fee_plans', 'student_fee_subscriptions', 'invoices', 'payments'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    -- Skilvyn super admins can manage everything.
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', 'admin_all_' || t, t);
    EXECUTE format(
      'CREATE POLICY %I ON %I FOR ALL TO authenticated USING (is_super_admin()) WITH CHECK (is_super_admin())',
      'admin_all_' || t, t
    );
  END LOOP;
END $$;

-- profiles: own row only (sign-up creates it, the guard above limits the role)
DROP POLICY IF EXISTS profiles_select_own ON profiles;
CREATE POLICY profiles_select_own ON profiles
  FOR SELECT TO authenticated USING (id = auth.uid());

DROP POLICY IF EXISTS profiles_insert_own ON profiles;
CREATE POLICY profiles_insert_own ON profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid() AND role::text IN ('online_student', 'affiliate'));

DROP POLICY IF EXISTS profiles_update_own ON profiles;
CREATE POLICY profiles_update_own ON profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- School-enrolled student: sees only their own records.
DROP POLICY IF EXISTS student_read_own_record ON students;
CREATE POLICY student_read_own_record ON students
  FOR SELECT TO authenticated USING (profile_id = auth.uid());

DROP POLICY IF EXISTS student_read_own_school ON schools;
CREATE POLICY student_read_own_school ON schools
  FOR SELECT TO authenticated
  USING (id IN (SELECT school_id FROM students WHERE profile_id = auth.uid()));

DROP POLICY IF EXISTS student_read_own_grade ON grades;
CREATE POLICY student_read_own_grade ON grades
  FOR SELECT TO authenticated
  USING (id IN (SELECT grade_id FROM students WHERE profile_id = auth.uid()));

DROP POLICY IF EXISTS student_read_own_class ON classes;
CREATE POLICY student_read_own_class ON classes
  FOR SELECT TO authenticated
  USING (id IN (SELECT class_id FROM students WHERE profile_id = auth.uid()));

DROP POLICY IF EXISTS student_read_own_section ON sections;
CREATE POLICY student_read_own_section ON sections
  FOR SELECT TO authenticated
  USING (id IN (SELECT section_id FROM students WHERE profile_id = auth.uid()));

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'student_progress', 'student_modules', 'student_projects', 'student_assessments',
    'student_skills', 'student_achievements', 'activities', 'feedback',
    'student_learning_paths', 'student_fee_subscriptions', 'invoices', 'payments'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', 'student_read_own_' || t, t);
    EXECUTE format(
      'CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (student_id = current_student_id())',
      'student_read_own_' || t, t
    );
  END LOOP;
END $$;

-- Published curriculum is readable by any signed-in portal user.
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['programs', 'subjects', 'modules', 'projects', 'assessments', 'resources', 'learning_paths'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', 'read_published_' || t, t);
    EXECUTE format(
      'CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (status = ''published'')',
      'read_published_' || t, t
    );
  END LOOP;
END $$;

-- Reference data: any signed-in school portal user (not TechSphere users / affiliates).
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['skills', 'achievements', 'learning_path_stages', 'learning_path_modules'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', 'portal_read_' || t, t);
    EXECUTE format(
      'CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (is_school() OR is_student())',
      'portal_read_' || t, t
    );
  END LOOP;
END $$;

DROP POLICY IF EXISTS read_active_fee_plans ON fee_plans;
CREATE POLICY read_active_fee_plans ON fee_plans
  FOR SELECT TO authenticated
  USING (is_active = true AND (is_student() OR is_school()));


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ PART 2  — SCHOOL & STUDENT PORTAL                                       ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

-- Pre-auth login resolver: turns "school code" / "roll number" into the login email.
-- SECURITY DEFINER because the caller is not signed in yet.
CREATE OR REPLACE FUNCTION resolve_login_email(p_identifier text, p_portal text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
BEGIN
  IF p_identifier IS NULL OR trim(p_identifier) = '' THEN
    RETURN NULL;
  END IF;

  IF position('@' IN p_identifier) > 0 THEN
    RETURN lower(trim(p_identifier));
  END IF;

  IF p_portal = 'student' THEN
    SELECT p.email INTO v_email
    FROM students s
    JOIN profiles p ON p.id = s.profile_id
    WHERE lower(s.admission_number) = lower(trim(p_identifier))
       OR lower(s.roll_number) = lower(trim(p_identifier))
    LIMIT 1;
    RETURN lower(v_email);
  END IF;

  IF p_portal = 'school' THEN
    SELECT p.email INTO v_email
    FROM profiles p
    JOIN schools sc ON sc.id = p.school_id
    WHERE p.role::text = 'school'
      AND (lower(sc.code) = lower(trim(p_identifier)) OR lower(p.email) = lower(trim(p_identifier)))
    LIMIT 1;
    RETURN lower(v_email);
  END IF;

  RETURN NULL;
END;
$$;

GRANT EXECUTE ON FUNCTION resolve_login_email(text, text) TO anon, authenticated;

-- A school login can read (never write) its own school's data.
DROP POLICY IF EXISTS school_read_own_school ON schools;
CREATE POLICY school_read_own_school ON schools
  FOR SELECT TO authenticated USING (id = current_school_id());

DROP POLICY IF EXISTS school_read_grades ON grades;
CREATE POLICY school_read_grades ON grades
  FOR SELECT TO authenticated USING (school_id = current_school_id());

DROP POLICY IF EXISTS school_read_classes ON classes;
CREATE POLICY school_read_classes ON classes
  FOR SELECT TO authenticated
  USING (grade_id IN (SELECT id FROM grades WHERE school_id = current_school_id()));

DROP POLICY IF EXISTS school_read_sections ON sections;
CREATE POLICY school_read_sections ON sections
  FOR SELECT TO authenticated
  USING (class_id IN (
    SELECT c.id FROM classes c
    JOIN grades g ON g.id = c.grade_id
    WHERE g.school_id = current_school_id()
  ));

DROP POLICY IF EXISTS school_read_students ON students;
CREATE POLICY school_read_students ON students
  FOR SELECT TO authenticated USING (school_id = current_school_id());

DROP POLICY IF EXISTS school_read_student_profiles ON profiles;
CREATE POLICY school_read_student_profiles ON profiles
  FOR SELECT TO authenticated
  USING (id IN (
    SELECT profile_id FROM students
    WHERE school_id = current_school_id() AND profile_id IS NOT NULL
  ));

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'student_progress', 'student_modules', 'student_projects', 'student_assessments',
    'student_skills', 'student_achievements', 'activities', 'feedback'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', 'school_read_' || t, t);
    EXECUTE format(
      'CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (student_id IN (SELECT id FROM students WHERE school_id = current_school_id()))',
      'school_read_' || t, t
    );
  END LOOP;
END $$;


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ PART 3  — TECH FOR EVERYONE (TECHSPHERE) COURSE                         ║
-- ║ tech-for-everyone.sql                                                    ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

-- ============================================================
-- TECH FOR EVERYONE — schema, RLS, seeds
-- Run in Supabase SQL Editor after base profiles table exists.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- (role enum is created in Part 1)

-- If profiles.role is text, ensure check allows new roles (no-op if enum)
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS phone text;

-- ------------------------------------------------------------
-- COURSE SETTINGS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS course_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_slug text UNIQUE NOT NULL DEFAULT 'tech-for-everyone',
  course_title text NOT NULL DEFAULT 'Skilvyn TechSphere — Tech for Everyone',
  course_price_paise integer NOT NULL DEFAULT 79900,
  company_net_paise integer NOT NULL DEFAULT 50000,
  target_company_net_paise integer NOT NULL DEFAULT 50000,
  affiliate_commission_paise integer NOT NULL DEFAULT 15000,
  gst_rate numeric(6,5) NOT NULL DEFAULT 0.18000,
  gateway_fee_rate numeric(6,5) NOT NULL DEFAULT 0.01950,
  gateway_gst_rate numeric(6,5) NOT NULL DEFAULT 0.18000,
  pg_fee_rate numeric(6,5) NOT NULL DEFAULT 0.02301,
  currency text NOT NULL DEFAULT 'INR',
  is_published boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO course_settings (course_slug)
VALUES ('tech-for-everyone')
ON CONFLICT (course_slug) DO NOTHING;

-- ------------------------------------------------------------
-- DOMAINS (8 learning domains)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS course_domains (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  display_order integer NOT NULL,
  name text NOT NULL,
  duration_days integer NOT NULL,
  description text,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_course_domains_order
  ON course_domains (display_order);

INSERT INTO course_domains (display_order, name, duration_days, description)
VALUES
  (1, 'Digital Foundations & Computer Essentials', 3, 'Core computer literacy and digital basics.'),
  (2, 'Hardware, Electronics & IoT', 4, 'Hardware, electronics fundamentals and IoT.'),
  (3, 'Office Automation & Productivity', 4, 'Office tools and productivity workflows.'),
  (4, 'Artificial Intelligence & Automation', 3, 'AI concepts and practical automation.'),
  (5, 'Cybersecurity & Ethical Hacking', 5, 'Security mindset and ethical hacking intro.'),
  (6, 'Networking & Internet Technology', 3, 'Networks, internet and connectivity.'),
  (7, 'Programming, Web Development & Databases', 5, 'Coding, web and databases.'),
  (8, 'Digital Life, Career & Capstone', 3, 'Career readiness and capstone project.')
ON CONFLICT (display_order) DO NOTHING;

-- ------------------------------------------------------------
-- COURSE DAYS / MATERIALS (batch-wise: each batch owns its own day notes)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS course_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_id uuid NOT NULL REFERENCES course_domains(id) ON DELETE CASCADE,
  day_number integer NOT NULL,
  title text NOT NULL,
  material_name text,
  material_url text,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- RECORDED LECTURES (batch-wise + module-wise: one module owns many lectures per batch)
-- ------------------------------------------------------------
-- One module (course_domains row) owns MANY lectures. A lecture is normally tied to a
-- learning day (day_number); live-session replays may have domain_id = NULL.
CREATE TABLE IF NOT EXISTS recorded_lectures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_id uuid REFERENCES course_domains(id) ON DELETE SET NULL,
  day_number integer,
  title text NOT NULL,
  description text,
  duration_label text,
  video_url text NOT NULL,
  thumbnail_url text,
  recorded_on date,
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Upgrade path for databases created before lectures were grouped by module/day.
ALTER TABLE recorded_lectures ADD COLUMN IF NOT EXISTS day_number integer;
ALTER TABLE recorded_lectures ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE recorded_lectures ADD COLUMN IF NOT EXISTS duration_label text;
CREATE INDEX IF NOT EXISTS recorded_lectures_module_order_idx
  ON recorded_lectures (domain_id, sort_order);

-- ------------------------------------------------------------
-- BATCHES (max 100 students per batch, allotted from DB)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_number integer,
  name text NOT NULL,
  meet_link text,
  meet_event_id text,
  schedule_text text DEFAULT 'Mon–Sat · 7:00 PM – 8:30 PM IST',
  start_date date,
  capacity integer DEFAULT 100,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE batches ADD COLUMN IF NOT EXISTS batch_number integer;
ALTER TABLE batches ADD COLUMN IF NOT EXISTS schedule_text text DEFAULT 'Mon–Sat · 7:00 PM – 8:30 PM IST';
ALTER TABLE batches ALTER COLUMN capacity SET DEFAULT 100;

-- Batch-wise scoping for notes (course_days) and recorded lectures (recorded_lectures).
-- NULL batch_id rows act as optional shared/global fallback; batch-specific rows have batch_id set.
ALTER TABLE course_days ADD COLUMN IF NOT EXISTS batch_id uuid REFERENCES batches(id) ON DELETE CASCADE;
ALTER TABLE course_days DROP CONSTRAINT IF EXISTS course_days_day_number_key;
CREATE UNIQUE INDEX IF NOT EXISTS course_days_batch_day_uidx
  ON course_days (batch_id, day_number) WHERE batch_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS course_days_global_day_uidx
  ON course_days (day_number) WHERE batch_id IS NULL;
CREATE INDEX IF NOT EXISTS course_days_batch_idx ON course_days (batch_id, day_number);

ALTER TABLE recorded_lectures ADD COLUMN IF NOT EXISTS batch_id uuid REFERENCES batches(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS recorded_lectures_batch_module_idx
  ON recorded_lectures (batch_id, domain_id, sort_order);

-- ------------------------------------------------------------
-- ONLINE STUDENTS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS online_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  photo_url text,
  phone text,
  enrolled_gmail text,
  private_token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  batch_id uuid REFERENCES batches(id) ON DELETE SET NULL,
  progress_pct numeric(5,2) NOT NULL DEFAULT 0,
  is_paid boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_online_students_batch ON online_students(batch_id);
CREATE INDEX IF NOT EXISTS idx_online_students_token ON online_students(private_token);

-- ------------------------------------------------------------
-- AFFILIATES
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS affiliates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  referral_code text NOT NULL UNIQUE,
  referral_slug text NOT NULL UNIQUE,
  full_name text,
  phone text,
  photo_url text,
  bank_account_name text,
  bank_account_number text,
  bank_ifsc text,
  upi_id text,
  kyc_status text NOT NULL DEFAULT 'pending',
  is_active boolean NOT NULL DEFAULT true,
  wallet_balance_paise integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT affiliates_wallet_nonneg CHECK (wallet_balance_paise >= 0)
);

CREATE INDEX IF NOT EXISTS idx_affiliates_code ON affiliates(referral_code);
CREATE INDEX IF NOT EXISTS idx_affiliates_slug ON affiliates(referral_slug);

-- ------------------------------------------------------------
-- ORDERS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  online_student_id uuid NOT NULL REFERENCES online_students(id) ON DELETE CASCADE,
  amount_paise integer NOT NULL,
  company_net_paise integer NOT NULL,
  affiliate_commission_paise integer NOT NULL DEFAULT 0,
  promo_code text,
  affiliate_id uuid REFERENCES affiliates(id) ON DELETE SET NULL,
  cashfree_order_id text UNIQUE,
  cashfree_payment_id text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_orders_student ON orders(online_student_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

-- ------------------------------------------------------------
-- AFFILIATE LEDGER + PAYOUTS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS affiliate_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id uuid NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  payout_request_id uuid,
  entry_type text NOT NULL, -- credit | debit
  amount_paise integer NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payout_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id uuid NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  amount_paise integer NOT NULL,
  cashfree_transfer_id text,
  status text NOT NULL DEFAULT 'pending',
  failure_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE affiliate_ledger
  DROP CONSTRAINT IF EXISTS affiliate_ledger_payout_request_id_fkey;
ALTER TABLE affiliate_ledger
  ADD CONSTRAINT affiliate_ledger_payout_request_id_fkey
  FOREIGN KEY (payout_request_id) REFERENCES payout_requests(id) ON DELETE SET NULL;

-- ------------------------------------------------------------
-- STUDENT PROGRESS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS student_progress_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  online_student_id uuid NOT NULL REFERENCES online_students(id) ON DELETE CASCADE,
  item_type text NOT NULL, -- day | lecture
  item_id uuid NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (online_student_id, item_type, item_id)
);

-- ------------------------------------------------------------
-- STUDENT DOUBTS (resolved on WhatsApp)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS student_doubts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  online_student_id uuid NOT NULL REFERENCES online_students(id) ON DELETE CASCADE,
  domain_name text NOT NULL,
  topic text NOT NULL,
  question text NOT NULL,
  whatsapp_number text NOT NULL,
  status text NOT NULL DEFAULT 'pending_whatsapp',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_doubts_student ON student_doubts(online_student_id);

-- ------------------------------------------------------------
-- EMAIL LOG
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS email_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient text NOT NULL,
  template text NOT NULL,
  payload jsonb,
  status text NOT NULL DEFAULT 'sent',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------
-- HELPERS
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION current_profile_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role::text FROM profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION is_online_student()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role::text = 'online_student' AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION is_affiliate()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role::text = 'affiliate' AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION current_online_student_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM online_students WHERE profile_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION current_affiliate_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM affiliates WHERE profile_id = auth.uid() LIMIT 1;
$$;

-- Recalc progress when items change
CREATE OR REPLACE FUNCTION refresh_online_student_progress()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sid uuid;
  s_batch_id uuid;
  done_count integer;
  total_count integer;
BEGIN
  sid := COALESCE(NEW.online_student_id, OLD.online_student_id);
  SELECT batch_id INTO s_batch_id FROM online_students WHERE id = sid;
  SELECT COUNT(*) INTO done_count FROM student_progress_items WHERE online_student_id = sid;
  SELECT (
    (SELECT COUNT(*) FROM course_days
     WHERE is_published = true AND (batch_id = s_batch_id OR batch_id IS NULL)) +
    (SELECT COUNT(*) FROM recorded_lectures
     WHERE is_published = true AND (batch_id = s_batch_id OR batch_id IS NULL))
  ) INTO total_count;
  IF total_count = 0 THEN
    UPDATE online_students SET progress_pct = 0, updated_at = now() WHERE id = sid;
  ELSE
    UPDATE online_students
    SET progress_pct = ROUND((done_count::numeric / total_count::numeric) * 100, 2),
        updated_at = now()
    WHERE id = sid;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_refresh_progress ON student_progress_items;
CREATE TRIGGER trg_refresh_progress
AFTER INSERT OR DELETE ON student_progress_items
FOR EACH ROW EXECUTE FUNCTION refresh_online_student_progress();

-- Class / Meet invite emails are MANUAL only: the automatic trigger is disabled.
-- (notify_batch_meet_invite() is removed; Meet invites are handled manually.)
DROP TRIGGER IF EXISTS trg_batch_meet_invite ON online_students;

-- ------------------------------------------------------------
-- STORAGE buckets (run once; ignore if exists)
-- ------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('lecture-thumbnails', 'lecture-thumbnails', true)
ON CONFLICT (id) DO NOTHING;

-- ------------------------------------------------------------
-- RLS
-- ------------------------------------------------------------
ALTER TABLE course_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE recorded_lectures ENABLE ROW LEVEL SECURITY;
ALTER TABLE batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE online_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliates ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE payout_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_progress_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_doubts ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_log ENABLE ROW LEVEL SECURITY;

-- Public marketing reads
DROP POLICY IF EXISTS course_settings_public_read ON course_settings;
CREATE POLICY course_settings_public_read ON course_settings
  FOR SELECT USING (is_published = true);

DROP POLICY IF EXISTS course_domains_public_read ON course_domains;
CREATE POLICY course_domains_public_read ON course_domains
  FOR SELECT USING (is_published = true);

DROP POLICY IF EXISTS course_days_paid_read ON course_days;
CREATE POLICY course_days_paid_read ON course_days
  FOR SELECT USING (
    is_published = true AND EXISTS (
      SELECT 1 FROM online_students os
      WHERE os.profile_id = auth.uid()
        AND os.is_paid = true
        AND (course_days.batch_id = os.batch_id OR course_days.batch_id IS NULL)
    )
  );

DROP POLICY IF EXISTS lectures_paid_read ON recorded_lectures;
CREATE POLICY lectures_paid_read ON recorded_lectures
  FOR SELECT USING (
    is_published = true AND EXISTS (
      SELECT 1 FROM online_students os
      WHERE os.profile_id = auth.uid()
        AND os.is_paid = true
        AND (recorded_lectures.batch_id = os.batch_id OR recorded_lectures.batch_id IS NULL)
    )
  );

-- Public can read domains for marketing; days/lectures gated above.
-- Also allow public domain list already.

DROP POLICY IF EXISTS batches_student_read ON batches;
CREATE POLICY batches_student_read ON batches
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM online_students os
      WHERE os.profile_id = auth.uid() AND os.batch_id = batches.id
    )
  );

DROP POLICY IF EXISTS online_students_own ON online_students;
CREATE POLICY online_students_own ON online_students
  FOR ALL USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

-- A student may edit their own profile fields, but never payment / batch / identity fields.
CREATE OR REPLACE FUNCTION guard_online_student_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'authenticated' THEN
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
     OR NEW.profile_id IS DISTINCT FROM OLD.profile_id THEN
    RAISE EXCEPTION 'This field is managed by Skilvyn and cannot be edited.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_online_student_columns ON online_students;
CREATE TRIGGER trg_guard_online_student_columns
  BEFORE INSERT OR UPDATE ON online_students
  FOR EACH ROW EXECUTE FUNCTION guard_online_student_columns();

DROP POLICY IF EXISTS affiliates_own ON affiliates;
CREATE POLICY affiliates_own ON affiliates
  FOR ALL USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

-- Affiliates: owners only (promo lookup via RPC below — no public bank data)
DROP POLICY IF EXISTS affiliates_public_code ON affiliates;

CREATE OR REPLACE FUNCTION lookup_affiliate_promo(p_code text)
RETURNS TABLE (id uuid, referral_code text, referral_slug text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT a.id, a.referral_code, a.referral_slug
  FROM affiliates a
  WHERE a.is_active = true
    AND upper(a.referral_code) = upper(trim(p_code))
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION lookup_affiliate_slug(p_slug text)
RETURNS TABLE (id uuid, referral_code text, referral_slug text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT a.id, a.referral_code, a.referral_slug
  FROM affiliates a
  WHERE a.is_active = true
    AND lower(a.referral_slug) = lower(trim(p_slug))
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION lookup_affiliate_promo(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION lookup_affiliate_slug(text) TO anon, authenticated;

DROP POLICY IF EXISTS orders_own_student ON orders;
CREATE POLICY orders_own_student ON orders
  FOR SELECT USING (
    online_student_id = current_online_student_id()
  );

-- Orders are created ONLY by the create-order edge function (service role).
-- Browsers must never insert orders (a student could otherwise create a "paid" order).
DROP POLICY IF EXISTS orders_insert_own ON orders;

DROP POLICY IF EXISTS ledger_own ON affiliate_ledger;
CREATE POLICY ledger_own ON affiliate_ledger
  FOR SELECT USING (affiliate_id = current_affiliate_id());

DROP POLICY IF EXISTS payouts_own ON payout_requests;
CREATE POLICY payouts_own ON payout_requests
  FOR SELECT USING (affiliate_id = current_affiliate_id());

DROP POLICY IF EXISTS progress_own ON student_progress_items;
CREATE POLICY progress_own ON student_progress_items
  FOR ALL USING (online_student_id = current_online_student_id())
  WITH CHECK (online_student_id = current_online_student_id());

DROP POLICY IF EXISTS doubts_own ON student_doubts;
CREATE POLICY doubts_own ON student_doubts
  FOR ALL USING (online_student_id = current_online_student_id())
  WITH CHECK (online_student_id = current_online_student_id());

-- Storage policies
DROP POLICY IF EXISTS avatars_upload_own ON storage.objects;
CREATE POLICY avatars_upload_own ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS avatars_update_own ON storage.objects;
CREATE POLICY avatars_update_own ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS avatars_public_read ON storage.objects;
CREATE POLICY avatars_public_read ON storage.objects
  FOR SELECT USING (bucket_id IN ('avatars', 'lecture-thumbnails'));


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ PART 4  — PAYMENT DISTRIBUTION, GST, COMMISSIONS, REFUNDS               ║
-- ║ payment-distribution-system.sql                                          ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

-- ============================================================
-- SKILVYN TECHSPHERE — PAYMENT DISTRIBUTION, GST ACCOUNTING,
-- AFFILIATE COMMISSIONS, REFUNDS & RECONCILIATION
-- Safe to run multiple times (idempotent migration).
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ------------------------------------------------------------
-- 1. ADMIN-CONFIGURABLE COURSE PRICING & FINANCIAL ASSUMPTIONS
-- ------------------------------------------------------------
ALTER TABLE course_settings
  ALTER COLUMN course_price_paise SET DEFAULT 79900;

ALTER TABLE course_settings
  ADD COLUMN IF NOT EXISTS gst_rate numeric(6,5) NOT NULL DEFAULT 0.18000,
  ADD COLUMN IF NOT EXISTS gateway_fee_rate numeric(6,5) NOT NULL DEFAULT 0.01950,
  ADD COLUMN IF NOT EXISTS gateway_gst_rate numeric(6,5) NOT NULL DEFAULT 0.18000,
  ADD COLUMN IF NOT EXISTS target_company_net_paise integer NOT NULL DEFAULT 50000,
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'INR';

-- Upgrade default TechSphere course price from 66900 to 79900 if still at legacy seed value
UPDATE course_settings
SET
  course_title = 'Skilvyn TechSphere — Tech for Everyone',
  course_price_paise = 79900,
  company_net_paise = 50000,
  target_company_net_paise = 50000,
  affiliate_commission_paise = 15000,
  gst_rate = 0.18000,
  gateway_fee_rate = 0.01950,
  gateway_gst_rate = 0.18000,
  pg_fee_rate = 0.02301,
  currency = 'INR',
  updated_at = now()
WHERE course_slug = 'tech-for-everyone'
  AND course_price_paise = 66900;

-- ------------------------------------------------------------
-- 2. EXPAND ORDERS WITH SEPARATED ACCOUNTING & RECONCILIATION FIELDS
-- ------------------------------------------------------------
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS course_slug text NOT NULL DEFAULT 'tech-for-everyone',
  ADD COLUMN IF NOT EXISTS batch_id uuid REFERENCES batches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS amount_before_gst_paise integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS gst_amount_paise integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS gst_rate numeric(6,5) NOT NULL DEFAULT 0.18000,
  ADD COLUMN IF NOT EXISTS gateway_fee_paise integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS gateway_fee_gst_paise integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_gateway_charges_paise integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS gateway_fee_rate numeric(6,5) NOT NULL DEFAULT 0.01950,
  ADD COLUMN IF NOT EXISTS gateway_gst_rate numeric(6,5) NOT NULL DEFAULT 0.18000,
  ADD COLUMN IF NOT EXISTS actual_gateway_fee_paise integer,
  ADD COLUMN IF NOT EXISTS actual_gateway_gst_paise integer,
  ADD COLUMN IF NOT EXISTS reconciliation_status text NOT NULL DEFAULT 'estimated',
  ADD COLUMN IF NOT EXISTS settlement_id text,
  ADD COLUMN IF NOT EXISTS settled_at timestamptz,
  ADD COLUMN IF NOT EXISTS refunded_amount_paise integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS verified_via text;

CREATE INDEX IF NOT EXISTS idx_orders_course_paid ON orders(course_slug, status, paid_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_batch ON orders(batch_id);
CREATE INDEX IF NOT EXISTS idx_orders_affiliate ON orders(affiliate_id);

-- ------------------------------------------------------------
-- 3. AFFILIATE COMMISSIONS (1-TO-1 PER VERIFIED ENROLLMENT)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS affiliate_commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id uuid NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  referred_student_id uuid NOT NULL REFERENCES online_students(id) ON DELETE CASCADE,
  order_id uuid NOT NULL UNIQUE REFERENCES orders(id) ON DELETE RESTRICT,
  course_slug text NOT NULL DEFAULT 'tech-for-everyone',
  payment_id text,
  commission_amount_paise integer NOT NULL CHECK (commission_amount_paise >= 0),
  status text NOT NULL DEFAULT 'approved'
    CHECK (status IN ('pending', 'approved', 'paid', 'reversed')),
  payout_request_id uuid REFERENCES payout_requests(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz,
  paid_at timestamptz,
  reversed_at timestamptz,
  reversal_reason text
);

-- Prevent duplicate active commissions for the same student + course
CREATE UNIQUE INDEX IF NOT EXISTS idx_affiliate_commissions_student_course_active
  ON affiliate_commissions (referred_student_id, course_slug)
  WHERE status <> 'reversed';

CREATE INDEX IF NOT EXISTS idx_affiliate_commissions_affiliate
  ON affiliate_commissions (affiliate_id, created_at DESC);

-- ------------------------------------------------------------
-- 4. AFFILIATE REFERRAL VISITS (REAL CONVERSION RATE TRACKING)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS affiliate_referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id uuid NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  referral_code text NOT NULL,
  visitor_token text NOT NULL,
  referred_student_id uuid REFERENCES online_students(id) ON DELETE SET NULL,
  converted_order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  converted_at timestamptz,
  UNIQUE (affiliate_id, visitor_token)
);

CREATE INDEX IF NOT EXISTS idx_affiliate_referrals_aff
  ON affiliate_referrals (affiliate_id, created_at DESC);

-- ------------------------------------------------------------
-- 5. PAYMENT REFUNDS (FULL & PARTIAL)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payment_refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  cashfree_refund_id text UNIQUE,
  refund_type text NOT NULL CHECK (refund_type IN ('full', 'partial')),
  refund_amount_paise integer NOT NULL CHECK (refund_amount_paise > 0),
  gst_reversed_paise integer NOT NULL DEFAULT 0,
  commission_reversed_paise integer NOT NULL DEFAULT 0,
  skilvyn_net_adjustment_paise integer NOT NULL DEFAULT 0,
  reason text,
  status text NOT NULL DEFAULT 'processed'
    CHECK (status IN ('pending', 'processed', 'failed')),
  initiated_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_payment_refunds_order ON payment_refunds(order_id);

-- ------------------------------------------------------------
-- 6. IMMUTABLE FINANCIAL ACCOUNTING LEDGER
--    Never UPDATE or DELETE entries; record reversals/adjustments as new rows.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS financial_accounting_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES orders(id) ON DELETE RESTRICT,
  refund_id uuid REFERENCES payment_refunds(id) ON DELETE RESTRICT,
  entry_category text NOT NULL CHECK (entry_category IN (
    'gross_revenue',
    'gst_liability',
    'gateway_fee',
    'gateway_fee_gst',
    'affiliate_commission',
    'skilvyn_net',
    'refund_revenue',
    'refund_gst',
    'refund_commission_reversal',
    'fee_reconciliation_adjustment'
  )),
  amount_paise integer NOT NULL, -- signed: positive for credits/revenue/liability recorded, negative for reversals
  currency text NOT NULL DEFAULT 'INR',
  description text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_accounting_order ON financial_accounting_entries(order_id);
CREATE INDEX IF NOT EXISTS idx_accounting_cat_date ON financial_accounting_entries(entry_category, created_at DESC);

-- Enforce immutability at database trigger level
CREATE OR REPLACE FUNCTION prevent_accounting_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'financial_accounting_entries is immutable; insert an adjustment entry instead.';
END;
$$;

DROP TRIGGER IF EXISTS trg_accounting_immutable_update ON financial_accounting_entries;
CREATE TRIGGER trg_accounting_immutable_update
  BEFORE UPDATE OR DELETE ON financial_accounting_entries
  FOR EACH ROW EXECUTE FUNCTION prevent_accounting_mutation();

-- ------------------------------------------------------------
-- 7. FINANCIAL AUDIT LOG (APPEND-ONLY)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS financial_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_profile_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_financial_audit_date ON financial_audit_log(created_at DESC);

-- ------------------------------------------------------------
-- 8. ADMIN HELPER & ATOMIC SETTLEMENT / REFUND / RECONCILIATION RPCS
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION is_skilvyn_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND role::text IN ('admin', 'super_admin')
      AND is_active = true
  );
$$;

-- Public safe RPC to record a referral landing visit for real conversion rate
CREATE OR REPLACE FUNCTION track_affiliate_referral_click(
  p_slug text,
  p_visitor_token text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  aff_rec record;
BEGIN
  IF p_slug IS NULL OR trim(p_slug) = '' OR p_visitor_token IS NULL OR trim(p_visitor_token) = '' THEN
    RETURN;
  END IF;

  SELECT id, referral_code INTO aff_rec
  FROM affiliates
  WHERE is_active = true AND lower(referral_slug) = lower(trim(p_slug))
  LIMIT 1;

  IF aff_rec.id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO affiliate_referrals (affiliate_id, referral_code, visitor_token)
  VALUES (aff_rec.id, aff_rec.referral_code, trim(p_visitor_token))
  ON CONFLICT (affiliate_id, visitor_token) DO NOTHING;
END;
$$;

-- Atomic, idempotent order settlement (called ONLY from verified server webhook / verify-payment)
CREATE OR REPLACE FUNCTION settle_verified_order(
  p_order_id uuid,
  p_payment_id text,
  p_verified_via text DEFAULT 'webhook'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ord orders%ROWTYPE;
  stud online_students%ROWTYPE;
  existing_paid_count integer;
  comm_inserted uuid;
BEGIN
  SELECT * INTO ord FROM orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('settled', false, 'reason', 'order_not_found');
  END IF;

  -- Idempotency guard: already paid / refunded
  IF ord.status IN ('paid', 'partially_refunded', 'refunded') THEN
    RETURN jsonb_build_object('settled', false, 'already_paid', true, 'order_id', ord.id);
  END IF;

  SELECT * INTO stud FROM online_students WHERE id = ord.online_student_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('settled', false, 'reason', 'student_not_found');
  END IF;

  -- Duplicate enrollment guard for same student & course
  SELECT COUNT(*) INTO existing_paid_count
  FROM orders
  WHERE online_student_id = ord.online_student_id
    AND course_slug = ord.course_slug
    AND status IN ('paid', 'partially_refunded')
    AND id <> ord.id;

  IF existing_paid_count > 0 THEN
    UPDATE orders
    SET status = 'duplicate_blocked', cashfree_payment_id = COALESCE(p_payment_id, cashfree_payment_id)
    WHERE id = ord.id;

    INSERT INTO financial_audit_log (action, entity_type, entity_id, details)
    VALUES ('duplicate_enrollment_blocked', 'order', ord.id::text, jsonb_build_object(
      'student_id', ord.online_student_id, 'payment_id', p_payment_id
    ));
    RETURN jsonb_build_object('settled', false, 'duplicate_enrollment', true);
  END IF;

  -- 1. Confirm order & snapshot student batch
  UPDATE orders
  SET
    status = 'paid',
    cashfree_payment_id = COALESCE(p_payment_id, cashfree_payment_id),
    batch_id = COALESCE(batch_id, stud.batch_id),
    verified_via = p_verified_via,
    paid_at = now()
  WHERE id = ord.id;

  -- 2. Activate student enrollment
  UPDATE online_students
  SET is_paid = true, updated_at = now()
  WHERE id = ord.online_student_id;

  -- 3. Record separated immutable accounting entries
  INSERT INTO financial_accounting_entries (order_id, entry_category, amount_paise, currency, description, metadata)
  VALUES
    (ord.id, 'gross_revenue', ord.amount_paise, ord.currency, 'Verified customer payment (GST-inclusive)', jsonb_build_object('payment_id', p_payment_id, 'verified_via', p_verified_via)),
    (ord.id, 'gst_liability', ord.gst_amount_paise, ord.currency, 'GST tax liability included in selling price', jsonb_build_object('gst_rate', ord.gst_rate)),
    (ord.id, 'gateway_fee', ord.gateway_fee_paise, ord.currency, 'Cashfree payment gateway base fee', jsonb_build_object('gateway_fee_rate', ord.gateway_fee_rate)),
    (ord.id, 'gateway_fee_gst', ord.gateway_fee_gst_paise, ord.currency, 'GST on Cashfree payment gateway fee', jsonb_build_object('gateway_gst_rate', ord.gateway_gst_rate)),
    (ord.id, 'skilvyn_net', ord.company_net_paise, ord.currency, 'Skilvyn net retained earning', jsonb_build_object('affiliate_applied', ord.affiliate_id IS NOT NULL));

  IF ord.affiliate_id IS NOT NULL AND ord.affiliate_commission_paise > 0 THEN
    INSERT INTO financial_accounting_entries (order_id, entry_category, amount_paise, currency, description, metadata)
    VALUES (
      ord.id,
      'affiliate_commission',
      ord.affiliate_commission_paise,
      ord.currency,
      'Fixed affiliate referral commission',
      jsonb_build_object('affiliate_id', ord.affiliate_id, 'promo_code', ord.promo_code)
    );

    -- 4. Insert single unique affiliate commission record (prevents duplicates)
    INSERT INTO affiliate_commissions (
      affiliate_id,
      referred_student_id,
      order_id,
      course_slug,
      payment_id,
      commission_amount_paise,
      status,
      approved_at
    )
    VALUES (
      ord.affiliate_id,
      ord.online_student_id,
      ord.id,
      ord.course_slug,
      p_payment_id,
      ord.affiliate_commission_paise,
      'approved',
      now()
    )
    ON CONFLICT (order_id) DO NOTHING
    RETURNING id INTO comm_inserted;

    IF comm_inserted IS NOT NULL THEN
      -- Atomic wallet credit (no lost updates)
      UPDATE affiliates
      SET wallet_balance_paise = wallet_balance_paise + ord.affiliate_commission_paise,
          updated_at = now()
      WHERE id = ord.affiliate_id;

      INSERT INTO affiliate_ledger (affiliate_id, order_id, entry_type, amount_paise, note)
      VALUES (
        ord.affiliate_id,
        ord.id,
        'credit',
        ord.affiliate_commission_paise,
        'Commission for verified enrollment (' || COALESCE(ord.promo_code, 'referral') || ')'
      );

      -- Mark matching referral visit as converted (or insert conversion row)
      INSERT INTO affiliate_referrals (
        affiliate_id, referral_code, visitor_token, referred_student_id, converted_order_id, converted_at
      )
      VALUES (
        ord.affiliate_id,
        COALESCE(ord.promo_code, 'REF'),
        'order_' || ord.id::text,
        ord.online_student_id,
        ord.id,
        now()
      )
      ON CONFLICT (affiliate_id, visitor_token) DO NOTHING;
    END IF;
  END IF;

  -- 5. Audit trail
  INSERT INTO financial_audit_log (action, entity_type, entity_id, details)
  VALUES ('order_settled', 'order', ord.id::text, jsonb_build_object(
    'payment_id', p_payment_id,
    'verified_via', p_verified_via,
    'gross_paise', ord.amount_paise,
    'gst_paise', ord.gst_amount_paise,
    'gateway_charges_paise', ord.total_gateway_charges_paise,
    'affiliate_commission_paise', ord.affiliate_commission_paise,
    'skilvyn_net_paise', ord.company_net_paise
  ));

  RETURN jsonb_build_object('settled', true, 'order_id', ord.id, 'student_id', ord.online_student_id);
END;
$$;

-- Atomic Refund Processing + Commission Reversal + Immutable Offsetting Entries
CREATE OR REPLACE FUNCTION process_order_refund(
  p_order_id uuid,
  p_refund_amount_paise integer,
  p_cashfree_refund_id text,
  p_reason text DEFAULT NULL,
  p_reverse_commission boolean DEFAULT true,
  p_actor_profile_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ord orders%ROWTYPE;
  remaining_refundable integer;
  is_full boolean;
  gst_reversed integer;
  comm_rec affiliate_commissions%ROWTYPE;
  comm_reversed integer := 0;
  skilvyn_adj integer;
  new_refund_id uuid;
  new_total_refunded integer;
BEGIN
  SELECT * INTO ord FROM orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF ord.status NOT IN ('paid', 'partially_refunded') THEN
    RAISE EXCEPTION 'Only paid orders can be refunded (current status: %)', ord.status;
  END IF;

  remaining_refundable := ord.amount_paise - ord.refunded_amount_paise;
  IF p_refund_amount_paise <= 0 OR p_refund_amount_paise > remaining_refundable THEN
    RAISE EXCEPTION 'Refund amount exceeds refundable balance (% paise)', remaining_refundable;
  END IF;

  new_total_refunded := ord.refunded_amount_paise + p_refund_amount_paise;
  is_full := (new_total_refunded >= ord.amount_paise);

  -- Proportional GST reversal for partial or full refund
  gst_reversed := ROUND((p_refund_amount_paise::numeric * ord.gst_rate) / (1 + ord.gst_rate))::integer;

  -- Reverse eligible affiliate commission (full reversal on full refund or explicit reversal)
  IF p_reverse_commission AND ord.affiliate_id IS NOT NULL THEN
    SELECT * INTO comm_rec
    FROM affiliate_commissions
    WHERE order_id = ord.id AND status IN ('pending', 'approved')
    FOR UPDATE;

    IF FOUND THEN
      comm_reversed := comm_rec.commission_amount_paise;
      UPDATE affiliate_commissions
      SET status = 'reversed',
          reversed_at = now(),
          reversal_reason = COALESCE(p_reason, 'Order refunded')
      WHERE id = comm_rec.id;

      UPDATE affiliates
      SET wallet_balance_paise = GREATEST(0, wallet_balance_paise - comm_reversed),
          updated_at = now()
      WHERE id = comm_rec.affiliate_id;

      INSERT INTO affiliate_ledger (affiliate_id, order_id, entry_type, amount_paise, note)
      VALUES (
        comm_rec.affiliate_id,
        ord.id,
        'debit',
        comm_reversed,
        'Commission reversed due to refund: ' || COALESCE(p_reason, 'Refund processed')
      );
    END IF;
  END IF;

  -- Net adjustment to Skilvyn earnings (gateway charges are typically non-refundable by Cashfree)
  skilvyn_adj := -(p_refund_amount_paise - gst_reversed - comm_reversed);

  INSERT INTO payment_refunds (
    order_id, cashfree_refund_id, refund_type, refund_amount_paise,
    gst_reversed_paise, commission_reversed_paise, skilvyn_net_adjustment_paise,
    reason, status, initiated_by, processed_at
  )
  VALUES (
    ord.id,
    p_cashfree_refund_id,
    CASE WHEN is_full THEN 'full' ELSE 'partial' END,
    p_refund_amount_paise,
    gst_reversed,
    comm_reversed,
    skilvyn_adj,
    p_reason,
    'processed',
    p_actor_profile_id,
    now()
  )
  RETURNING id INTO new_refund_id;

  UPDATE orders
  SET
    refunded_amount_paise = new_total_refunded,
    status = CASE WHEN is_full THEN 'refunded' ELSE 'partially_refunded' END
  WHERE id = ord.id;

  -- On full refund, revoke active paid enrollment flag
  IF is_full THEN
    UPDATE online_students
    SET is_paid = false, updated_at = now()
    WHERE id = ord.online_student_id;
  END IF;

  -- Immutable offsetting accounting entries
  INSERT INTO financial_accounting_entries (order_id, refund_id, entry_category, amount_paise, currency, description)
  VALUES
    (ord.id, new_refund_id, 'refund_revenue', -p_refund_amount_paise, ord.currency, 'Customer refund issued'),
    (ord.id, new_refund_id, 'refund_gst', -gst_reversed, ord.currency, 'GST tax liability reversed on refund'),
    (ord.id, new_refund_id, 'skilvyn_net', skilvyn_adj, ord.currency, 'Skilvyn net adjustment for refund');

  IF comm_reversed > 0 THEN
    INSERT INTO financial_accounting_entries (order_id, refund_id, entry_category, amount_paise, currency, description)
    VALUES (ord.id, new_refund_id, 'refund_commission_reversal', -comm_reversed, ord.currency, 'Affiliate commission reversed on refund');
  END IF;

  INSERT INTO financial_audit_log (actor_profile_id, action, entity_type, entity_id, details)
  VALUES (p_actor_profile_id, 'refund_processed', 'payment_refund', new_refund_id::text, jsonb_build_object(
    'order_id', ord.id,
    'refund_type', CASE WHEN is_full THEN 'full' ELSE 'partial' END,
    'refund_amount_paise', p_refund_amount_paise,
    'gst_reversed_paise', gst_reversed,
    'commission_reversed_paise', comm_reversed,
    'reason', p_reason
  ));

  RETURN jsonb_build_object(
    'refund_id', new_refund_id,
    'status', CASE WHEN is_full THEN 'refunded' ELSE 'partially_refunded' END,
    'gst_reversed_paise', gst_reversed,
    'commission_reversed_paise', comm_reversed
  );
END;
$$;

-- Reconcile actual Cashfree gateway charges & settlement record
CREATE OR REPLACE FUNCTION reconcile_order_settlement(
  p_order_id uuid,
  p_actual_gateway_fee_paise integer,
  p_actual_gateway_gst_paise integer,
  p_settlement_id text,
  p_settled_at timestamptz DEFAULT now(),
  p_actor_profile_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ord orders%ROWTYPE;
  est_total integer;
  actual_total integer;
  diff_paise integer;
BEGIN
  SELECT * INTO ord FROM orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  est_total := ord.total_gateway_charges_paise;
  actual_total := p_actual_gateway_fee_paise + p_actual_gateway_gst_paise;
  diff_paise := est_total - actual_total; -- positive means Skilvyn kept more than estimated

  UPDATE orders
  SET
    actual_gateway_fee_paise = p_actual_gateway_fee_paise,
    actual_gateway_gst_paise = p_actual_gateway_gst_paise,
    settlement_id = p_settlement_id,
    settled_at = p_settled_at,
    reconciliation_status = CASE WHEN diff_paise = 0 THEN 'reconciled' ELSE 'reconciled' END
  WHERE id = ord.id;

  IF diff_paise <> 0 THEN
    INSERT INTO financial_accounting_entries (order_id, entry_category, amount_paise, currency, description, metadata)
    VALUES (
      ord.id,
      'fee_reconciliation_adjustment',
      diff_paise,
      ord.currency,
      'Settlement variance between estimated and actual Cashfree gateway charges',
      jsonb_build_object('estimated_paise', est_total, 'actual_paise', actual_total, 'settlement_id', p_settlement_id)
    );
  END IF;

  INSERT INTO financial_audit_log (actor_profile_id, action, entity_type, entity_id, details)
  VALUES (p_actor_profile_id, 'settlement_reconciled', 'order', ord.id::text, jsonb_build_object(
    'settlement_id', p_settlement_id,
    'actual_gateway_fee_paise', p_actual_gateway_fee_paise,
    'actual_gateway_gst_paise', p_actual_gateway_gst_paise,
    'variance_paise', diff_paise
  ));

  RETURN jsonb_build_object('reconciled', true, 'variance_paise', diff_paise);
END;
$$;

-- ------------------------------------------------------------
-- 9. ROW LEVEL SECURITY (STRICT ISOLATION + ADMIN REPORTING)
-- ------------------------------------------------------------
ALTER TABLE affiliate_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_accounting_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_audit_log ENABLE ROW LEVEL SECURITY;

-- Affiliate sees ONLY their own commissions and referrals (never another affiliate's)
DROP POLICY IF EXISTS affiliate_commissions_own ON affiliate_commissions;
CREATE POLICY affiliate_commissions_own ON affiliate_commissions
  FOR SELECT USING (affiliate_id = current_affiliate_id() OR is_skilvyn_admin());

DROP POLICY IF EXISTS affiliate_referrals_own ON affiliate_referrals;
CREATE POLICY affiliate_referrals_own ON affiliate_referrals
  FOR SELECT USING (affiliate_id = current_affiliate_id() OR is_skilvyn_admin());

-- Admin full read access across financial tables & pricing configuration
DROP POLICY IF EXISTS course_settings_admin_write ON course_settings;
CREATE POLICY course_settings_admin_write ON course_settings
  FOR UPDATE USING (is_skilvyn_admin()) WITH CHECK (is_skilvyn_admin());

DROP POLICY IF EXISTS orders_admin_read ON orders;
CREATE POLICY orders_admin_read ON orders
  FOR SELECT USING (is_skilvyn_admin());

DROP POLICY IF EXISTS affiliates_admin_read ON affiliates;
CREATE POLICY affiliates_admin_read ON affiliates
  FOR SELECT USING (is_skilvyn_admin());

DROP POLICY IF EXISTS batches_admin_read ON batches;
CREATE POLICY batches_admin_read ON batches
  FOR SELECT USING (is_skilvyn_admin());

DROP POLICY IF EXISTS payout_requests_admin_read ON payout_requests;
CREATE POLICY payout_requests_admin_read ON payout_requests
  FOR SELECT USING (is_skilvyn_admin());

DROP POLICY IF EXISTS payment_refunds_admin_read ON payment_refunds;
CREATE POLICY payment_refunds_admin_read ON payment_refunds
  FOR SELECT USING (is_skilvyn_admin());

DROP POLICY IF EXISTS accounting_entries_admin_read ON financial_accounting_entries;
CREATE POLICY accounting_entries_admin_read ON financial_accounting_entries
  FOR SELECT USING (is_skilvyn_admin());

DROP POLICY IF EXISTS financial_audit_admin_read ON financial_audit_log;
CREATE POLICY financial_audit_admin_read ON financial_audit_log
  FOR SELECT USING (is_skilvyn_admin());

DROP POLICY IF EXISTS financial_audit_admin_insert ON financial_audit_log;
CREATE POLICY financial_audit_admin_insert ON financial_audit_log
  FOR INSERT WITH CHECK (is_skilvyn_admin());


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ PART 5  — STUDENT SIGNUP DETAILS & EMAIL OTP                            ║
-- ║ student-signup-otp.sql                                                   ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

-- Student signup details, email OTP for Meet Gmail, and manual-only class emails.
-- Safe to run multiple times (idempotent).

-- ─── 1. Extra signup details on online_students ─────────────────────────────
ALTER TABLE online_students ADD COLUMN IF NOT EXISTS occupation_type text;
ALTER TABLE online_students ADD COLUMN IF NOT EXISTS institute_name text;
ALTER TABLE online_students ADD COLUMN IF NOT EXISTS guardian_relation text;
ALTER TABLE online_students ADD COLUMN IF NOT EXISTS guardian_name text;
ALTER TABLE online_students ADD COLUMN IF NOT EXISTS guardian_phone text;

ALTER TABLE online_students DROP CONSTRAINT IF EXISTS online_students_occupation_type_check;
ALTER TABLE online_students
  ADD CONSTRAINT online_students_occupation_type_check
  CHECK (
    occupation_type IS NULL
    OR occupation_type IN (
      'college_student',
      'school_student',
      'working_professional',
      'entrepreneur'
    )
  );

ALTER TABLE online_students DROP CONSTRAINT IF EXISTS online_students_guardian_relation_check;
ALTER TABLE online_students
  ADD CONSTRAINT online_students_guardian_relation_check
  CHECK (guardian_relation IS NULL OR guardian_relation IN ('father', 'mother'));

-- ─── 2. Email OTP storage (used by send-email-otp / verify-email-otp) ───────
-- Only the service role (edge functions) can touch this table: RLS is on and
-- there are intentionally no policies.
CREATE TABLE IF NOT EXISTS email_otps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  purpose text NOT NULL,
  email text NOT NULL,
  code_hash text NOT NULL,
  attempts int NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS email_otps_lookup_idx
  ON email_otps (user_id, purpose, created_at DESC);

ALTER TABLE email_otps ENABLE ROW LEVEL SECURITY;

-- ─── 3. Meet Gmail can only change through OTP verification ────────────────
-- The verify-email-otp edge function runs as service_role and may change it;
-- a logged-in student calling the REST API directly may not.
CREATE OR REPLACE FUNCTION guard_enrolled_gmail_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.enrolled_gmail IS DISTINCT FROM OLD.enrolled_gmail
     AND coalesce(auth.role(), '') = 'authenticated' THEN
    RAISE EXCEPTION 'Meet Gmail must be changed using email verification.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_enrolled_gmail ON online_students;
CREATE TRIGGER trg_guard_enrolled_gmail
  BEFORE UPDATE ON online_students
  FOR EACH ROW
  EXECUTE FUNCTION guard_enrolled_gmail_change();

-- ─── 4. Class / Meet invite emails are manual only ──────────────────────────
-- Remove the DB trigger that called sync-batch-meet-invite automatically.
DROP TRIGGER IF EXISTS trg_batch_meet_invite ON online_students;


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ PART 6  — AFFILIATE PORTAL HARDENING                                    ║
-- ║ affiliate-portal.sql                                                     ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

-- Skilvyn TechSphere Affiliate / Partner portal hardening.
-- Safe to run multiple times (idempotent).
-- Run AFTER tech-for-everyone.sql and payment-distribution-system.sql.

-- ─── 1. Terms acceptance record ─────────────────────────────────────────────
ALTER TABLE affiliates ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz;
ALTER TABLE affiliates ADD COLUMN IF NOT EXISTS terms_version text;

-- ─── 2. Wallet & status can never be edited from the browser ────────────────
-- affiliates_own is a FOR ALL policy, so without this a partner could simply
-- run  update affiliates set wallet_balance_paise = 999999  from the console.
-- Only the service role (edge functions / settlement RPC) may move money.
CREATE OR REPLACE FUNCTION guard_affiliate_protected_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'authenticated' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.wallet_balance_paise := 0;
    NEW.is_active := true;
    NEW.kyc_status := 'pending';
    RETURN NEW;
  END IF;

  IF NEW.wallet_balance_paise IS DISTINCT FROM OLD.wallet_balance_paise
     OR NEW.is_active IS DISTINCT FROM OLD.is_active
     OR NEW.kyc_status IS DISTINCT FROM OLD.kyc_status
     OR NEW.referral_code IS DISTINCT FROM OLD.referral_code
     OR NEW.referral_slug IS DISTINCT FROM OLD.referral_slug
     OR NEW.profile_id IS DISTINCT FROM OLD.profile_id THEN
    RAISE EXCEPTION 'This field is managed by Skilvyn and cannot be edited.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_affiliate_columns ON affiliates;
CREATE TRIGGER trg_guard_affiliate_columns
  BEFORE INSERT OR UPDATE ON affiliates
  FOR EACH ROW
  EXECUTE FUNCTION guard_affiliate_protected_columns();

-- ─── 3. (wallet movement now goes through the ledger functions in Part 7) ───

-- ─── 4. Money-moving RPCs must not be callable by logged-in users ───────────
-- These are SECURITY DEFINER and Postgres grants EXECUTE to PUBLIC by default,
-- which would let any user mark their own order as paid or credit a wallet.
-- The edge functions use the service role, which keeps working.
DO $$
BEGIN
  REVOKE ALL ON FUNCTION settle_verified_order(uuid, text, text) FROM PUBLIC, anon, authenticated;
  GRANT EXECUTE ON FUNCTION settle_verified_order(uuid, text, text) TO service_role;
EXCEPTION WHEN undefined_function THEN NULL;
END $$;

DO $$
BEGIN
  REVOKE ALL ON FUNCTION process_order_refund(uuid, integer, text, text, boolean, uuid)
    FROM PUBLIC, anon, authenticated;
  GRANT EXECUTE ON FUNCTION process_order_refund(uuid, integer, text, text, boolean, uuid)
    TO service_role;
EXCEPTION WHEN undefined_function THEN NULL;
END $$;

DO $$
BEGIN
  REVOKE ALL ON FUNCTION reconcile_order_settlement(uuid, integer, integer, text, timestamptz, uuid)
    FROM PUBLIC, anon, authenticated;
  GRANT EXECUTE ON FUNCTION reconcile_order_settlement(uuid, integer, integer, text, timestamptz, uuid)
    TO service_role;
EXCEPTION WHEN undefined_function THEN NULL;
END $$;

-- ─── 5. Payout detail format checks (NOT VALID = existing rows untouched) ───
ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_ifsc_format;
ALTER TABLE affiliates
  ADD CONSTRAINT affiliates_ifsc_format
  CHECK (bank_ifsc IS NULL OR bank_ifsc ~ '^[A-Z]{4}0[A-Z0-9]{6}$') NOT VALID;

ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_account_number_format;
ALTER TABLE affiliates
  ADD CONSTRAINT affiliates_account_number_format
  CHECK (bank_account_number IS NULL OR bank_account_number ~ '^[0-9]{9,18}$') NOT VALID;

ALTER TABLE affiliates DROP CONSTRAINT IF EXISTS affiliates_upi_format;
ALTER TABLE affiliates
  ADD CONSTRAINT affiliates_upi_format
  CHECK (upi_id IS NULL OR upi_id ~ '^[A-Za-z0-9._-]{2,255}@[A-Za-z]{2,64}$') NOT VALID;


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ PART 7  — CASHFREE UPI PAYOUTS (LEDGER, STATE MACHINE)                  ║
-- ║ affiliate-payouts.sql                                                    ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

-- ============================================================
-- SKILVYN TECHSPHERE — AFFILIATE PAYOUTS (CASHFREE PAYOUTS, UPI ONLY)
--
-- Run order: tech-for-everyone.sql → payment-distribution-system.sql
--            → affiliate-portal.sql → affiliate-payouts.sql
--
-- What this migration does
--   1. Payout settings (kill switch, min/max per request). Payouts are OFF by default.
--   2. Verified-UPI and suspension columns on affiliates.
--   3. Append-only wallet ledger (affiliate_wallet_ledger). Every rupee movement is a
--      ledger row. Buckets: earned, available, reserved, paid, receivable.
--      Invariant on every row: earned = available + reserved + paid - receivable.
--   4. Payout state machine (requested → processing → success | failed | reversed)
--      implemented ONLY in apply_affiliate_payout_status(); payout rows are immutable
--      otherwise and can never be deleted.
--   5. Commission credit / reversal triggers so the existing settlement and refund
--      RPCs feed the ledger automatically.
--   6. Reconciliation + one-time legacy import (see section 10).
--
-- Safe to re-run: all DDL is IF NOT EXISTS / OR REPLACE; the legacy import is guarded.
-- ============================================================

-- ─── 1. Payout settings (single row) ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS affiliate_payout_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  payouts_enabled boolean NOT NULL DEFAULT false,
  min_withdrawal_paise integer NOT NULL DEFAULT 10000 CHECK (min_withdrawal_paise >= 100),
  max_withdrawal_paise integer NOT NULL DEFAULT 5000000 CHECK (max_withdrawal_paise >= min_withdrawal_paise),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES profiles(id) ON DELETE SET NULL
);

INSERT INTO affiliate_payout_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- ─── 2. Affiliate payout destination + suspension columns ───────────────────
ALTER TABLE affiliates
  ADD COLUMN IF NOT EXISTS upi_verified_vpa text,
  ADD COLUMN IF NOT EXISTS upi_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS upi_verified_name_masked text,
  ADD COLUMN IF NOT EXISTS upi_validation_ref text,
  ADD COLUMN IF NOT EXISTS payout_suspended boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS payout_suspended_reason text,
  ADD COLUMN IF NOT EXISTS payout_suspended_at timestamptz;

-- ─── 3. Payout request columns (state machine + Cashfree references) ────────
ALTER TABLE payout_requests
  ADD COLUMN IF NOT EXISTS payee_vpa text,
  ADD COLUMN IF NOT EXISTS cf_transfer_id text,          -- Cashfree internal id (cf_transfer_id)
  ADD COLUMN IF NOT EXISTS cf_utr text,                  -- bank reference once assigned
  ADD COLUMN IF NOT EXISTS cf_status text,
  ADD COLUMN IF NOT EXISTS cf_status_code text,
  ADD COLUMN IF NOT EXISTS status_description text,      -- safe, Cashfree-provided text
  ADD COLUMN IF NOT EXISTS submitted_at timestamptz,
  ADD COLUMN IF NOT EXISTS completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS failed_at timestamptz,
  ADD COLUMN IF NOT EXISTS reversed_at timestamptz,
  ADD COLUMN IF NOT EXISTS legacy_status text,           -- status before the 2026-12 migration
  ADD COLUMN IF NOT EXISTS legacy_unverified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS review_required boolean NOT NULL DEFAULT false;
-- NOTE: payout_requests.cashfree_transfer_id holds OUR merchant transfer_id (kept under its
-- historical name). cf_transfer_id holds Cashfree's own id.

ALTER TABLE payout_requests ALTER COLUMN status SET DEFAULT 'requested';

CREATE UNIQUE INDEX IF NOT EXISTS payout_requests_transfer_id_uq
  ON payout_requests (cashfree_transfer_id) WHERE cashfree_transfer_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS payout_requests_affiliate_status_idx
  ON payout_requests (affiliate_id, status, created_at DESC);

-- ─── 4. Legacy wallet snapshot (audit evidence, written once) ───────────────
CREATE TABLE IF NOT EXISTS affiliate_wallet_legacy_snapshot (
  affiliate_id uuid PRIMARY KEY REFERENCES affiliates(id) ON DELETE RESTRICT,
  legacy_wallet_balance_paise integer NOT NULL,
  captured_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO affiliate_wallet_legacy_snapshot (affiliate_id, legacy_wallet_balance_paise)
SELECT id, wallet_balance_paise FROM affiliates
ON CONFLICT (affiliate_id) DO NOTHING;

-- ─── 5. Append-only wallet ledger ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS affiliate_wallet_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id uuid NOT NULL REFERENCES affiliates(id) ON DELETE RESTRICT,
  entry_type text NOT NULL CHECK (entry_type IN (
    'commission_credited',
    'commission_reversed',
    'payout_reserved',
    'payout_released',
    'payout_paid',
    'payout_reversed',
    'admin_adjustment'
  )),
  idempotency_key text NOT NULL UNIQUE,
  earned_delta_paise integer NOT NULL DEFAULT 0,
  available_delta_paise integer NOT NULL DEFAULT 0,
  reserved_delta_paise integer NOT NULL DEFAULT 0,
  paid_delta_paise integer NOT NULL DEFAULT 0,
  receivable_delta_paise integer NOT NULL DEFAULT 0,  -- amount the partner owes back (refund after withdrawal)
  commission_id uuid REFERENCES affiliate_commissions(id) ON DELETE RESTRICT,
  order_id uuid REFERENCES orders(id) ON DELETE RESTRICT,
  payout_request_id uuid REFERENCES payout_requests(id) ON DELETE RESTRICT,
  actor_profile_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  note text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT affiliate_wallet_ledger_balanced CHECK (
    earned_delta_paise = available_delta_paise + reserved_delta_paise + paid_delta_paise - receivable_delta_paise
  ),
  CONSTRAINT affiliate_wallet_ledger_nonzero CHECK (
    earned_delta_paise <> 0 OR available_delta_paise <> 0 OR reserved_delta_paise <> 0
    OR paid_delta_paise <> 0 OR receivable_delta_paise <> 0
  )
);

CREATE INDEX IF NOT EXISTS affiliate_wallet_ledger_affiliate_idx
  ON affiliate_wallet_ledger (affiliate_id, created_at DESC);

-- Payout state-change audit trail (one row per observed Cashfree status or admin action)
CREATE TABLE IF NOT EXISTS payout_status_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payout_request_id uuid NOT NULL REFERENCES payout_requests(id) ON DELETE RESTRICT,
  source text NOT NULL CHECK (source IN ('submission', 'status_lookup', 'webhook', 'sweeper', 'admin_sync')),
  event_key text UNIQUE,                 -- webhook dedupe key (replay / duplicate protection)
  observed_status text,
  observed_status_code text,
  previous_status text NOT NULL,
  new_status text NOT NULL,
  outcome text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS payout_status_events_payout_idx
  ON payout_status_events (payout_request_id, created_at);

-- Append-only guards
CREATE OR REPLACE FUNCTION forbid_ledger_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION '% is append-only. Insert a compensating entry instead.', TG_TABLE_NAME;
END;
$$;

DROP TRIGGER IF EXISTS trg_affiliate_wallet_ledger_immutable ON affiliate_wallet_ledger;
CREATE TRIGGER trg_affiliate_wallet_ledger_immutable
  BEFORE UPDATE OR DELETE ON affiliate_wallet_ledger
  FOR EACH ROW EXECUTE FUNCTION forbid_ledger_mutation();

DROP TRIGGER IF EXISTS trg_payout_status_events_immutable ON payout_status_events;
CREATE TRIGGER trg_payout_status_events_immutable
  BEFORE UPDATE OR DELETE ON payout_status_events
  FOR EACH ROW EXECUTE FUNCTION forbid_ledger_mutation();

-- Payout rows change only through apply_affiliate_payout_status() (sets a transaction-local
-- flag). Nobody can delete a payout record.
CREATE OR REPLACE FUNCTION guard_payout_requests()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Payout records cannot be deleted (audit trail).';
  END IF;
  IF current_setting('skilvyn.payout_transition', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'Payout records change only through the payout state machine.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_payout_requests ON payout_requests;
CREATE TRIGGER trg_guard_payout_requests
  BEFORE UPDATE OR DELETE ON payout_requests
  FOR EACH ROW EXECUTE FUNCTION guard_payout_requests();

-- ─── 6. Ledger helpers ──────────────────────────────────────────────────────

-- Bucket totals for one affiliate (derived only from the ledger).
CREATE OR REPLACE FUNCTION affiliate_ledger_buckets(p_affiliate_id uuid)
RETURNS TABLE (
  earned_paise bigint,
  available_paise bigint,
  reserved_paise bigint,
  paid_paise bigint,
  receivable_paise bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COALESCE(SUM(earned_delta_paise), 0),
    COALESCE(SUM(available_delta_paise), 0),
    COALESCE(SUM(reserved_delta_paise), 0),
    COALESCE(SUM(paid_delta_paise), 0),
    COALESCE(SUM(receivable_delta_paise), 0)
  FROM affiliate_wallet_ledger
  WHERE affiliate_id = p_affiliate_id;
$$;

-- Single write path for the ledger. Locks the affiliate row, rejects unbalanced entries,
-- rejects anything that would drive a bucket negative, and keeps the cached
-- affiliates.wallet_balance_paise equal to the ledger's available bucket.
CREATE OR REPLACE FUNCTION post_affiliate_ledger_entry(
  p_affiliate_id uuid,
  p_entry_type text,
  p_idempotency_key text,
  p_earned integer,
  p_available integer,
  p_reserved integer,
  p_paid integer,
  p_receivable integer,
  p_note text,
  p_commission_id uuid DEFAULT NULL,
  p_order_id uuid DEFAULT NULL,
  p_payout_request_id uuid DEFAULT NULL,
  p_actor uuid DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  b record;
BEGIN
  -- Serialise all money movement per affiliate.
  PERFORM 1 FROM affiliates WHERE id = p_affiliate_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'affiliate_not_found';
  END IF;

  -- Idempotent: the same business event is recorded once.
  IF EXISTS (SELECT 1 FROM affiliate_wallet_ledger WHERE idempotency_key = p_idempotency_key) THEN
    RETURN false;
  END IF;

  IF p_earned <> p_available + p_reserved + p_paid - p_receivable THEN
    RAISE EXCEPTION 'ledger_entry_unbalanced for %', p_idempotency_key;
  END IF;

  INSERT INTO affiliate_wallet_ledger (
    affiliate_id, entry_type, idempotency_key,
    earned_delta_paise, available_delta_paise, reserved_delta_paise, paid_delta_paise, receivable_delta_paise,
    commission_id, order_id, payout_request_id, actor_profile_id, note, metadata
  ) VALUES (
    p_affiliate_id, p_entry_type, p_idempotency_key,
    p_earned, p_available, p_reserved, p_paid, p_receivable,
    p_commission_id, p_order_id, p_payout_request_id, p_actor, p_note, COALESCE(p_metadata, '{}'::jsonb)
  );

  SELECT * INTO b FROM affiliate_ledger_buckets(p_affiliate_id);
  IF b.available_paise < 0 OR b.reserved_paise < 0 OR b.paid_paise < 0 OR b.receivable_paise < 0 THEN
    RAISE EXCEPTION 'insufficient_balance: ledger bucket would go negative';
  END IF;

  UPDATE affiliates
  SET wallet_balance_paise = b.available_paise::integer,
      updated_at = now()
  WHERE id = p_affiliate_id;

  RETURN true;
END;
$$;

-- Commission credited to the wallet. Any outstanding receivable is settled first.
CREATE OR REPLACE FUNCTION affiliate_post_commission_credit(
  p_commission_id uuid,
  p_affiliate_id uuid,
  p_amount integer,
  p_order_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  b record;
  v_offset integer;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RETURN;
  END IF;

  SELECT * INTO b FROM affiliate_ledger_buckets(p_affiliate_id);
  v_offset := LEAST(GREATEST(b.receivable_paise, 0), p_amount)::integer;

  PERFORM post_affiliate_ledger_entry(
    p_affiliate_id, 'commission_credited', 'commission_credited:' || p_commission_id,
    p_amount, p_amount - v_offset, 0, 0, -v_offset,
    'Commission for verified enrolment',
    p_commission_id, p_order_id, NULL, NULL, '{}'::jsonb
  );
END;
$$;

-- Commission reversed (refund). Takes from available; any shortfall (partner already
-- withdrew) becomes a receivable that future commissions settle.
CREATE OR REPLACE FUNCTION affiliate_post_commission_reversal(
  p_commission_id uuid,
  p_affiliate_id uuid,
  p_amount integer,
  p_order_id uuid,
  p_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  b record;
  v_take integer;
  v_short integer;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RETURN;
  END IF;

  SELECT * INTO b FROM affiliate_ledger_buckets(p_affiliate_id);
  v_take := LEAST(GREATEST(b.available_paise, 0), p_amount)::integer;
  v_short := p_amount - v_take;

  PERFORM post_affiliate_ledger_entry(
    p_affiliate_id, 'commission_reversed', 'commission_reversed:' || p_commission_id,
    -p_amount, -v_take, 0, 0, v_short,
    'Commission reversed: ' || COALESCE(p_reason, 'order refunded'),
    p_commission_id, p_order_id, NULL, NULL, jsonb_build_object('shortfall_paise', v_short)
  );
END;
$$;

-- Commission rows → ledger. Covers settle_verified_order inserts and refund reversals
-- without changing those functions.
CREATE OR REPLACE FUNCTION trg_affiliate_commission_ledger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status IN ('approved', 'paid') THEN
      PERFORM affiliate_post_commission_credit(NEW.id, NEW.affiliate_id, NEW.commission_amount_paise, NEW.order_id);
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.status = 'reversed' AND NEW.status <> 'reversed' THEN
    RAISE EXCEPTION 'A reversed commission cannot be reactivated (commission %).', NEW.id;
  END IF;

  IF NEW.status IN ('approved', 'paid') AND OLD.status NOT IN ('approved', 'paid') THEN
    PERFORM affiliate_post_commission_credit(NEW.id, NEW.affiliate_id, NEW.commission_amount_paise, NEW.order_id);
  ELSIF NEW.status = 'reversed' AND OLD.status IN ('approved', 'paid') THEN
    PERFORM affiliate_post_commission_reversal(
      NEW.id, NEW.affiliate_id, OLD.commission_amount_paise, NEW.order_id, NEW.reversal_reason
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_affiliate_commission_ledger ON affiliate_commissions;
CREATE TRIGGER trg_affiliate_commission_ledger
  AFTER INSERT OR UPDATE OF status ON affiliate_commissions
  FOR EACH ROW EXECUTE FUNCTION trg_affiliate_commission_ledger();

-- ─── 7. Payout state machine ────────────────────────────────────────────────

-- Atomic withdrawal request: eligibility + minimum + duplicate + rate limit + balance
-- check and reservation happen in ONE transaction under the affiliate row lock.
CREATE OR REPLACE FUNCTION request_affiliate_payout(
  p_affiliate_id uuid,
  p_amount_paise integer,
  p_transfer_id text,
  p_payee_vpa text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  aff affiliates%ROWTYPE;
  s affiliate_payout_settings%ROWTYPE;
  b record;
  v_recent integer;
  v_payout_id uuid;
BEGIN
  SELECT * INTO aff FROM affiliates WHERE id = p_affiliate_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYOUT_NOT_ALLOWED: partner account not found';
  END IF;

  SELECT * INTO s FROM affiliate_payout_settings WHERE id = 1;

  IF NOT s.payouts_enabled THEN
    RAISE EXCEPTION 'PAYOUT_DISABLED: Withdrawals are not enabled yet.';
  END IF;
  IF NOT aff.is_active THEN
    RAISE EXCEPTION 'PAYOUT_NOT_ALLOWED: partner account is inactive.';
  END IF;
  IF aff.payout_suspended THEN
    RAISE EXCEPTION 'PAYOUT_SUSPENDED: withdrawals are paused on this account. Contact support.';
  END IF;
  IF aff.upi_verified_at IS NULL OR aff.upi_verified_vpa IS NULL
     OR aff.upi_id IS NULL OR aff.upi_verified_vpa <> aff.upi_id
     OR p_payee_vpa IS DISTINCT FROM aff.upi_verified_vpa THEN
    RAISE EXCEPTION 'PAYOUT_UPI_NOT_VERIFIED: verify your UPI ID before withdrawing.';
  END IF;
  IF p_amount_paise IS NULL OR p_amount_paise <= 0 THEN
    RAISE EXCEPTION 'PAYOUT_INVALID_AMOUNT: enter an amount greater than zero.';
  END IF;
  IF p_amount_paise < s.min_withdrawal_paise THEN
    RAISE EXCEPTION 'PAYOUT_BELOW_MINIMUM: minimum withdrawal is ₹%.', (s.min_withdrawal_paise / 100);
  END IF;
  IF p_amount_paise > s.max_withdrawal_paise THEN
    RAISE EXCEPTION 'PAYOUT_ABOVE_MAXIMUM: maximum per withdrawal is ₹%.', (s.max_withdrawal_paise / 100);
  END IF;

  IF EXISTS (
    SELECT 1 FROM payout_requests
    WHERE affiliate_id = p_affiliate_id AND status IN ('requested', 'processing')
  ) THEN
    RAISE EXCEPTION 'PAYOUT_IN_PROGRESS: a withdrawal is already being processed.';
  END IF;

  SELECT COUNT(*) INTO v_recent
  FROM payout_requests
  WHERE affiliate_id = p_affiliate_id AND created_at > now() - interval '1 hour';
  IF v_recent >= 3 THEN
    RAISE EXCEPTION 'PAYOUT_RATE_LIMITED: too many withdrawal requests. Try again later.';
  END IF;

  SELECT * INTO b FROM affiliate_ledger_buckets(p_affiliate_id);
  IF p_amount_paise > b.available_paise THEN
    RAISE EXCEPTION 'PAYOUT_INSUFFICIENT_BALANCE: amount is more than your available balance.';
  END IF;

  INSERT INTO payout_requests (affiliate_id, amount_paise, cashfree_transfer_id, payee_vpa, status)
  VALUES (p_affiliate_id, p_amount_paise, p_transfer_id, p_payee_vpa, 'requested')
  RETURNING id INTO v_payout_id;

  PERFORM post_affiliate_ledger_entry(
    p_affiliate_id, 'payout_reserved', 'payout_reserved:' || v_payout_id,
    0, -p_amount_paise, p_amount_paise, 0, 0,
    'Withdrawal requested — amount reserved until the transfer is confirmed',
    NULL, NULL, v_payout_id, NULL, '{}'::jsonb
  );

  RETURN v_payout_id;
END;
$$;

-- The ONLY way a payout changes status. Locks affiliate → payout, dedupes by event_key,
-- moves money between buckets exactly once per transition, records every observation.
--
-- Transitions:
--   requested/processing → processing              (no money movement)
--   requested/processing → success                 (reserved → paid)
--   requested/processing → failed                  (reserved → available)
--   requested/processing → reversed                (reserved → paid → available, audited)
--   success              → reversed                (paid → available)
--   anything else                                  → recorded, flagged for review if it
--                                                    would move money a second time
CREATE OR REPLACE FUNCTION apply_affiliate_payout_status(
  p_payout_id uuid,
  p_target text,
  p_source text,
  p_event_key text DEFAULT NULL,
  p_cf_transfer_id text DEFAULT NULL,
  p_cf_utr text DEFAULT NULL,
  p_cf_status text DEFAULT NULL,
  p_cf_status_code text DEFAULT NULL,
  p_status_description text DEFAULT NULL,
  p_failure_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_aff uuid;
  pr payout_requests%ROWTYPE;
  v_new text;
  v_outcome text := 'no_change';
  v_review boolean := false;
  v_review_reason text := NULL;
BEGIN
  IF p_target NOT IN ('processing', 'success', 'failed', 'reversed') THEN
    RAISE EXCEPTION 'invalid_payout_target: %', p_target;
  END IF;

  SELECT affiliate_id INTO v_aff FROM payout_requests WHERE id = p_payout_id;
  IF v_aff IS NULL THEN
    RAISE EXCEPTION 'payout_not_found';
  END IF;

  -- Lock order: affiliate, then payout (same as post_affiliate_ledger_entry).
  PERFORM 1 FROM affiliates WHERE id = v_aff FOR UPDATE;
  SELECT * INTO pr FROM payout_requests WHERE id = p_payout_id FOR UPDATE;

  -- Idempotent webhook / replay protection (checked AFTER locking so concurrent duplicates serialise).
  IF p_event_key IS NOT NULL AND EXISTS (SELECT 1 FROM payout_status_events WHERE event_key = p_event_key) THEN
    RETURN jsonb_build_object('outcome', 'duplicate', 'status', pr.status);
  END IF;

  v_new := pr.status;

  IF pr.status IN ('requested', 'processing') THEN
    IF p_target = 'processing' THEN
      v_new := 'processing';
    ELSIF p_target = 'success' THEN
      PERFORM post_affiliate_ledger_entry(
        v_aff, 'payout_paid', 'payout_paid:' || pr.id,
        0, 0, -pr.amount_paise, pr.amount_paise, 0,
        'Withdrawal confirmed by Cashfree', NULL, NULL, pr.id, NULL, '{}'::jsonb
      );
      v_new := 'success';
    ELSIF p_target = 'failed' THEN
      PERFORM post_affiliate_ledger_entry(
        v_aff, 'payout_released', 'payout_released:' || pr.id,
        0, pr.amount_paise, -pr.amount_paise, 0, 0,
        'Withdrawal failed — amount returned to your available balance', NULL, NULL, pr.id, NULL, '{}'::jsonb
      );
      v_new := 'failed';
    ELSIF p_target = 'reversed' THEN
      PERFORM post_affiliate_ledger_entry(
        v_aff, 'payout_paid', 'payout_paid:' || pr.id,
        0, 0, -pr.amount_paise, pr.amount_paise, 0,
        'Withdrawal confirmed by Cashfree', NULL, NULL, pr.id, NULL, '{}'::jsonb
      );
      PERFORM post_affiliate_ledger_entry(
        v_aff, 'payout_reversed', 'payout_reversed:' || pr.id,
        0, pr.amount_paise, 0, -pr.amount_paise, 0,
        'Withdrawal reversed by the bank — amount returned to your available balance', NULL, NULL, pr.id, NULL, '{}'::jsonb
      );
      v_new := 'reversed';
    END IF;

  ELSIF pr.status = 'success' THEN
    IF p_target = 'reversed' THEN
      PERFORM post_affiliate_ledger_entry(
        v_aff, 'payout_reversed', 'payout_reversed:' || pr.id,
        0, pr.amount_paise, 0, -pr.amount_paise, 0,
        'Withdrawal reversed by the bank — amount returned to your available balance', NULL, NULL, pr.id, NULL, '{}'::jsonb
      );
      v_new := 'reversed';
    ELSIF p_target = 'failed' THEN
      v_review := true;
      v_review_reason := 'Cashfree reported failure after the transfer was confirmed as successful.';
    END IF;

  ELSIF pr.status = 'failed' THEN
    IF p_target IN ('success', 'reversed') THEN
      v_review := true;
      v_review_reason := 'Cashfree reported money movement after the payout was marked failed and released.';
    END IF;

  ELSIF pr.status = 'reversed' THEN
    IF p_target IN ('success', 'failed') THEN
      v_review := true;
      v_review_reason := 'Late ' || p_target || ' status received after the payout was reversed.';
    END IF;
  END IF;

  -- Record the observation (append-only) and update the payout row.
  PERFORM set_config('skilvyn.payout_transition', 'on', true);

  UPDATE payout_requests
  SET status = v_new,
      cf_transfer_id = COALESCE(p_cf_transfer_id, cf_transfer_id),
      cf_utr = COALESCE(p_cf_utr, cf_utr),
      cf_status = COALESCE(p_cf_status, cf_status),
      cf_status_code = COALESCE(p_cf_status_code, cf_status_code),
      status_description = COALESCE(p_status_description, status_description),
      failure_reason = CASE WHEN v_new = 'failed' THEN COALESCE(p_failure_reason, failure_reason) ELSE failure_reason END,
      submitted_at = CASE WHEN v_new = 'processing' AND submitted_at IS NULL THEN now() ELSE submitted_at END,
      completed_at = CASE WHEN v_new = 'success' AND completed_at IS NULL THEN now() ELSE completed_at END,
      failed_at = CASE WHEN v_new = 'failed' AND failed_at IS NULL THEN now() ELSE failed_at END,
      reversed_at = CASE WHEN v_new = 'reversed' AND reversed_at IS NULL THEN now() ELSE reversed_at END,
      review_required = review_required OR v_review,
      updated_at = now()
  WHERE id = pr.id;

  IF v_review THEN
    v_outcome := 'conflict_review';
    INSERT INTO financial_audit_log (action, entity_type, entity_id, details)
    VALUES ('payout_conflict_review', 'payout_request', pr.id::text, jsonb_build_object(
      'previous_status', pr.status, 'observed_target', p_target, 'source', p_source, 'reason', v_review_reason
    ));
  ELSIF v_new IS DISTINCT FROM pr.status THEN
    v_outcome := 'applied';
  END IF;

  INSERT INTO payout_status_events (
    payout_request_id, source, event_key, observed_status, observed_status_code,
    previous_status, new_status, outcome, detail
  ) VALUES (
    pr.id, p_source, p_event_key, p_cf_status, p_cf_status_code,
    pr.status, v_new, v_outcome,
    jsonb_build_object('target', p_target, 'utr', p_cf_utr, 'review_reason', v_review_reason)
  );

  RETURN jsonb_build_object('outcome', v_outcome, 'status', v_new, 'previous_status', pr.status);
END;
$$;

-- The pre-ledger helper from affiliate-portal.sql wrote wallet_balance_paise directly and would
-- bypass the ledger. Remove it; all wallet movement now goes through the ledger functions below.
DROP FUNCTION IF EXISTS adjust_affiliate_wallet(uuid, integer);

-- Manual adjustment by an administrator. Always a new, attributed ledger row.
CREATE OR REPLACE FUNCTION admin_adjust_affiliate_wallet(
  p_affiliate_id uuid,
  p_amount_paise integer,
  p_reason text,
  p_actor uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_key text := 'admin_adjustment:' || gen_random_uuid()::text;
  v_balance bigint;
BEGIN
  IF p_amount_paise IS NULL OR p_amount_paise = 0 THEN
    RAISE EXCEPTION 'Adjustment amount must be non-zero.';
  END IF;
  IF length(trim(coalesce(p_reason, ''))) < 10 THEN
    RAISE EXCEPTION 'A reason of at least 10 characters is required.';
  END IF;

  PERFORM post_affiliate_ledger_entry(
    p_affiliate_id, 'admin_adjustment', v_key,
    p_amount_paise, p_amount_paise, 0, 0, 0,
    'Manual adjustment: ' || left(trim(p_reason), 200),
    NULL, NULL, NULL, p_actor, jsonb_build_object('reason', trim(p_reason))
  );

  SELECT available_paise INTO v_balance FROM affiliate_ledger_buckets(p_affiliate_id);

  INSERT INTO financial_audit_log (actor_profile_id, action, entity_type, entity_id, details)
  VALUES (p_actor, 'affiliate_wallet_adjusted', 'affiliate', p_affiliate_id::text, jsonb_build_object(
    'amount_paise', p_amount_paise, 'reason', trim(p_reason), 'available_after_paise', v_balance
  ));

  RETURN jsonb_build_object('available_paise', v_balance);
END;
$$;

-- Reconciliation: returns every inconsistency found (empty result = healthy).
CREATE OR REPLACE FUNCTION reconcile_affiliate_wallets()
RETURNS TABLE (
  out_affiliate_id uuid,
  out_issue text,
  out_expected_paise bigint,
  out_actual_paise bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  a record;
  b record;
  v_reserved bigint;
  v_paid bigint;
BEGIN
  FOR a IN SELECT id, wallet_balance_paise FROM affiliates LOOP
    SELECT * INTO b FROM affiliate_ledger_buckets(a.id);

    IF b.earned_paise <> b.available_paise + b.reserved_paise + b.paid_paise - b.receivable_paise THEN
      RETURN QUERY SELECT a.id, 'ledger_unbalanced'::text, b.earned_paise,
        (b.available_paise + b.reserved_paise + b.paid_paise - b.receivable_paise);
    END IF;

    IF a.wallet_balance_paise <> b.available_paise THEN
      RETURN QUERY SELECT a.id, 'wallet_cache_mismatch'::text, b.available_paise, a.wallet_balance_paise::bigint;
    END IF;

    SELECT COALESCE(SUM(pr.amount_paise), 0) INTO v_reserved
    FROM payout_requests pr WHERE pr.affiliate_id = a.id AND pr.status IN ('requested', 'processing');
    IF v_reserved <> b.reserved_paise THEN
      RETURN QUERY SELECT a.id, 'reserved_mismatch'::text, v_reserved, b.reserved_paise;
    END IF;

    SELECT COALESCE(SUM(pr.amount_paise), 0) INTO v_paid
    FROM payout_requests pr WHERE pr.affiliate_id = a.id AND pr.status = 'success';
    IF v_paid <> b.paid_paise THEN
      RETURN QUERY SELECT a.id, 'paid_mismatch'::text, v_paid, b.paid_paise;
    END IF;

    IF b.receivable_paise > 0 THEN
      RETURN QUERY SELECT a.id, 'receivable_outstanding'::text, 0::bigint, b.receivable_paise;
    END IF;

    IF EXISTS (SELECT 1 FROM payout_requests pr WHERE pr.affiliate_id = a.id AND pr.review_required) THEN
      RETURN QUERY SELECT a.id, 'payout_review_required'::text, 0::bigint, 0::bigint;
    END IF;
  END LOOP;
END;
$$;

-- Partner-facing balances (scoped to auth.uid() — no affiliate id parameter, so no IDOR).
CREATE OR REPLACE FUNCTION my_affiliate_wallet()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  aff uuid := current_affiliate_id();
  b record;
  v_pending bigint;
BEGIN
  IF aff IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT * INTO b FROM affiliate_ledger_buckets(aff);
  SELECT COALESCE(SUM(commission_amount_paise), 0) INTO v_pending
  FROM affiliate_commissions WHERE affiliate_id = aff AND status = 'pending';

  RETURN jsonb_build_object(
    'earned_paise', b.earned_paise,
    'available_paise', b.available_paise,
    'reserved_paise', b.reserved_paise,
    'paid_paise', b.paid_paise,
    'receivable_paise', b.receivable_paise,
    'pending_paise', v_pending
  );
END;
$$;

-- Public payout settings for partners (no secrets, no provider details).
CREATE OR REPLACE FUNCTION get_affiliate_payout_config()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'payouts_enabled', payouts_enabled,
    'min_withdrawal_paise', min_withdrawal_paise,
    'max_withdrawal_paise', max_withdrawal_paise
  )
  FROM affiliate_payout_settings WHERE id = 1;
$$;

-- ─── 8. Affiliate row guards ────────────────────────────────────────────────

-- Changing the payout UPI always clears verification (any role).
-- The verification path sets upi_verified_at in the same update, so it is not cleared.
CREATE OR REPLACE FUNCTION trg_affiliate_upi_reset()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.upi_id IS DISTINCT FROM OLD.upi_id
     AND NEW.upi_verified_at IS NOT DISTINCT FROM OLD.upi_verified_at THEN
    NEW.upi_verified_vpa := NULL;
    NEW.upi_verified_at := NULL;
    NEW.upi_verified_name_masked := NULL;
    NEW.upi_validation_ref := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_affiliate_upi_reset ON affiliates;
CREATE TRIGGER trg_affiliate_upi_reset
  BEFORE UPDATE ON affiliates
  FOR EACH ROW EXECUTE FUNCTION trg_affiliate_upi_reset();

-- Keep the cached wallet column equal to the ledger, whatever statement touched it.
CREATE OR REPLACE FUNCTION trg_affiliate_wallet_cache()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  b record;
BEGIN
  SELECT * INTO b FROM affiliate_ledger_buckets(NEW.id);
  NEW.wallet_balance_paise := b.available_paise::integer;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_affiliate_wallet_cache ON affiliates;
CREATE TRIGGER trg_affiliate_wallet_cache
  BEFORE INSERT OR UPDATE ON affiliates
  FOR EACH ROW EXECUTE FUNCTION trg_affiliate_wallet_cache();

-- Replace the earlier guard so the new payout columns are also protected from the browser.
CREATE OR REPLACE FUNCTION guard_affiliate_protected_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'authenticated' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.wallet_balance_paise := 0;
    NEW.is_active := true;
    NEW.kyc_status := 'pending';
    NEW.payout_suspended := false;
    NEW.payout_suspended_reason := NULL;
    NEW.payout_suspended_at := NULL;
    NEW.upi_verified_vpa := NULL;
    NEW.upi_verified_at := NULL;
    NEW.upi_verified_name_masked := NULL;
    NEW.upi_validation_ref := NULL;
    RETURN NEW;
  END IF;

  -- The payout UPI can only change through the verified flow (edge function, service role).
  IF NEW.upi_id IS DISTINCT FROM OLD.upi_id THEN
    RAISE EXCEPTION 'Verify your UPI ID to change it.';
  END IF;

  IF NEW.wallet_balance_paise IS DISTINCT FROM OLD.wallet_balance_paise
    OR NEW.is_active IS DISTINCT FROM OLD.is_active
    OR NEW.kyc_status IS DISTINCT FROM OLD.kyc_status
    OR NEW.referral_code IS DISTINCT FROM OLD.referral_code
    OR NEW.referral_slug IS DISTINCT FROM OLD.referral_slug
    OR NEW.profile_id IS DISTINCT FROM OLD.profile_id
    OR NEW.payout_suspended IS DISTINCT FROM OLD.payout_suspended
    OR NEW.payout_suspended_reason IS DISTINCT FROM OLD.payout_suspended_reason
    OR NEW.payout_suspended_at IS DISTINCT FROM OLD.payout_suspended_at
    OR NEW.upi_verified_vpa IS DISTINCT FROM OLD.upi_verified_vpa
    OR NEW.upi_verified_at IS DISTINCT FROM OLD.upi_verified_at
    OR NEW.upi_verified_name_masked IS DISTINCT FROM OLD.upi_verified_name_masked
    OR NEW.upi_validation_ref IS DISTINCT FROM OLD.upi_validation_ref THEN
    RAISE EXCEPTION 'This field is managed by Skilvyn and cannot be edited.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_affiliate_columns ON affiliates;
CREATE TRIGGER trg_guard_affiliate_columns
  BEFORE INSERT OR UPDATE ON affiliates
  FOR EACH ROW EXECUTE FUNCTION guard_affiliate_protected_columns();

-- ─── 9. Row level security ──────────────────────────────────────────────────
ALTER TABLE affiliate_payout_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_wallet_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE payout_status_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_wallet_legacy_snapshot ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS payout_settings_admin_read ON affiliate_payout_settings;
CREATE POLICY payout_settings_admin_read ON affiliate_payout_settings
  FOR SELECT USING (is_skilvyn_admin());

DROP POLICY IF EXISTS ledger_own_read ON affiliate_wallet_ledger;
CREATE POLICY ledger_own_read ON affiliate_wallet_ledger
  FOR SELECT USING (affiliate_id = current_affiliate_id() OR is_skilvyn_admin());

DROP POLICY IF EXISTS payout_status_events_admin_read ON payout_status_events;
CREATE POLICY payout_status_events_admin_read ON payout_status_events
  FOR SELECT USING (is_skilvyn_admin());

DROP POLICY IF EXISTS legacy_snapshot_admin_read ON affiliate_wallet_legacy_snapshot;
CREATE POLICY legacy_snapshot_admin_read ON affiliate_wallet_legacy_snapshot
  FOR SELECT USING (is_skilvyn_admin());

-- No INSERT/UPDATE/DELETE for browser roles on money tables. Writes come from the
-- service role (edge functions) through the SECURITY DEFINER functions above.
REVOKE INSERT, UPDATE, DELETE ON affiliate_payout_settings FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON affiliate_wallet_ledger FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON payout_status_events FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON affiliate_wallet_legacy_snapshot FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON payout_requests FROM anon, authenticated;

-- Internal functions: never callable by browser roles.
REVOKE ALL ON FUNCTION affiliate_ledger_buckets(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION post_affiliate_ledger_entry(uuid, text, text, integer, integer, integer, integer, integer, text, uuid, uuid, uuid, uuid, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION affiliate_post_commission_credit(uuid, uuid, integer, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION affiliate_post_commission_reversal(uuid, uuid, integer, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION request_affiliate_payout(uuid, integer, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION apply_affiliate_payout_status(uuid, text, text, text, text, text, text, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION admin_adjust_affiliate_wallet(uuid, integer, text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION reconcile_affiliate_wallets() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION affiliate_ledger_buckets(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION post_affiliate_ledger_entry(uuid, text, text, integer, integer, integer, integer, integer, text, uuid, uuid, uuid, uuid, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION affiliate_post_commission_credit(uuid, uuid, integer, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION affiliate_post_commission_reversal(uuid, uuid, integer, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION request_affiliate_payout(uuid, integer, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION apply_affiliate_payout_status(uuid, text, text, text, text, text, text, text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION admin_adjust_affiliate_wallet(uuid, integer, text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION reconcile_affiliate_wallets() TO service_role;

-- Partner-callable (scoped to the caller)
REVOKE ALL ON FUNCTION my_affiliate_wallet() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION get_affiliate_payout_config() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION my_affiliate_wallet() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION get_affiliate_payout_config() TO authenticated, service_role;

-- Trigger functions are not callable directly.
REVOKE ALL ON FUNCTION trg_affiliate_commission_ledger() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION trg_affiliate_wallet_cache() FROM PUBLIC, anon, authenticated;

-- ─── 10. One-time legacy import (guarded) ───────────────────────────────────
-- Before this migration:
--   • payout_requests were marked 'success' right after the (unverified) API call.
--   • wallet_balance_paise was debited on request and restored on failure.
--   • commissions were credited on settlement; FIFO marking set some to 'paid'.
-- Import rules (nothing is deleted; every change is recorded):
--   a. Legacy 'failed' payouts stay failed: their money was already restored.
--   b. Every other legacy payout becomes 'processing' with legacy_unverified = true and its
--      amount reserved, because the debit already happened. The status sync job checks
--      Cashfree and moves each one to success / failed / reversed.
--   c. Non-reversed commissions are credited to the ledger.
--   d. Any remaining difference between the legacy wallet balance and the ledger is written
--      as one attributed 'admin_adjustment' per affiliate, and listed in financial_audit_log
--      for review. The legacy balance is what partners currently see, so it is preserved.
DO $$
DECLARE
  r record;
  b record;
  v_legacy integer;
  v_diff bigint;
  v_take integer;
  v_short integer;
  v_migrated integer := 0;
  v_credits integer := 0;
  v_corrections integer := 0;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payout_requests_status_v2') THEN
    RAISE NOTICE 'affiliate-payouts: legacy import already applied, skipping.';
    RETURN;
  END IF;

  PERFORM set_config('skilvyn.payout_transition', 'on', true);

  -- Unknown legacy statuses are kept for audit
  UPDATE payout_requests SET legacy_status = status WHERE legacy_status IS NULL;

  -- Suspicious rows: payouts without our merchant transfer id were never real transfers
  -- (no id was ever sent to Cashfree). Reported here, not deleted.
  FOR r IN SELECT id, amount_paise, status FROM payout_requests WHERE cashfree_transfer_id IS NULL LOOP
    RAISE NOTICE 'affiliate-payouts: payout % (₹%, %) has no transfer reference — review manually.',
      r.id, r.amount_paise / 100, r.status;
  END LOOP;

  -- c. Credit non-reversed commissions
  FOR r IN
    SELECT id, affiliate_id, commission_amount_paise, order_id
    FROM affiliate_commissions
    WHERE status IN ('approved', 'paid')
    ORDER BY created_at
  LOOP
    PERFORM affiliate_post_commission_credit(r.id, r.affiliate_id, r.commission_amount_paise, r.order_id);
    v_credits := v_credits + 1;
  END LOOP;

  -- a + b. Legacy payouts
  FOR r IN SELECT * FROM payout_requests WHERE status <> 'failed' ORDER BY created_at LOOP
    UPDATE payout_requests
    SET status = 'processing',
        legacy_unverified = true,
        submitted_at = COALESCE(submitted_at, created_at),
        updated_at = now()
    WHERE id = r.id;

    INSERT INTO affiliate_wallet_ledger (
      affiliate_id, entry_type, idempotency_key,
      earned_delta_paise, available_delta_paise, reserved_delta_paise, paid_delta_paise, receivable_delta_paise,
      payout_request_id, note, metadata
    ) VALUES (
      r.affiliate_id, 'payout_reserved', 'payout_reserved:' || r.id,
      0, -r.amount_paise, r.amount_paise, 0, 0,
      r.id,
      'Imported withdrawal — held until Cashfree confirms the final status',
      jsonb_build_object('legacy_status', r.status)
    )
    ON CONFLICT (idempotency_key) DO NOTHING;
    v_migrated := v_migrated + 1;
  END LOOP;

  -- d. Reconcile each affiliate to the legacy balance the partner currently sees
  FOR r IN SELECT id FROM affiliates LOOP
    SELECT legacy_wallet_balance_paise INTO v_legacy
    FROM affiliate_wallet_legacy_snapshot WHERE affiliate_id = r.id;
    IF v_legacy IS NULL THEN
      CONTINUE;
    END IF;

    SELECT * INTO b FROM affiliate_ledger_buckets(r.id);
    v_diff := v_legacy - b.available_paise;
    IF v_diff = 0 THEN
      CONTINUE;
    END IF;

    IF v_diff > 0 THEN
      INSERT INTO affiliate_wallet_ledger (
        affiliate_id, entry_type, idempotency_key,
        earned_delta_paise, available_delta_paise, note, metadata
      ) VALUES (
        r.id, 'admin_adjustment', 'legacy_reconcile:' || r.id,
        v_diff, v_diff,
        'Legacy balance reconciliation (migration) — review in financial_audit_log',
        jsonb_build_object('legacy_wallet_paise', v_legacy, 'ledger_before_paise', b.available_paise)
      );
    ELSE
      v_take := LEAST(GREATEST(b.available_paise, 0), -v_diff)::integer;
      v_short := (-v_diff)::integer - v_take;
      INSERT INTO affiliate_wallet_ledger (
        affiliate_id, entry_type, idempotency_key,
        earned_delta_paise, available_delta_paise, receivable_delta_paise, note, metadata
      ) VALUES (
        r.id, 'admin_adjustment', 'legacy_reconcile:' || r.id,
        -(v_take + v_short), -v_take, v_short,
        'Legacy balance reconciliation (migration) — review in financial_audit_log',
        jsonb_build_object('legacy_wallet_paise', v_legacy, 'ledger_before_paise', b.available_paise)
      );
    END IF;

    INSERT INTO financial_audit_log (action, entity_type, entity_id, details)
    VALUES ('legacy_wallet_reconciled', 'affiliate', r.id::text, jsonb_build_object(
      'legacy_wallet_paise', v_legacy,
      'ledger_available_before_paise', b.available_paise,
      'correction_paise', v_diff
    ));
    v_corrections := v_corrections + 1;
  END LOOP;

  -- Keep cached wallet column in sync with the ledger
  UPDATE affiliates SET updated_at = now();

  ALTER TABLE payout_requests
    ADD CONSTRAINT payout_requests_status_v2
    CHECK (status IN ('requested', 'processing', 'success', 'failed', 'reversed'));

  RAISE NOTICE 'affiliate-payouts: credited % commissions, migrated % payouts, corrected % affiliate balances.',
    v_credits, v_migrated, v_corrections;
END;
$$;

-- ─── 11. Rate limiting for UPI verification attempts ────────────────────────
-- Each call to the affiliate-upi function (which calls Cashfree) records an attempt first.
-- More than 5 attempts in an hour per affiliate are refused.
CREATE TABLE IF NOT EXISTS affiliate_upi_attempts (
  id bigserial PRIMARY KEY,
  affiliate_id uuid NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS affiliate_upi_attempts_idx ON affiliate_upi_attempts (affiliate_id, created_at);
ALTER TABLE affiliate_upi_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON affiliate_upi_attempts FROM anon, authenticated;

CREATE OR REPLACE FUNCTION record_affiliate_upi_attempt(p_affiliate_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_recent integer;
BEGIN
  PERFORM 1 FROM affiliates WHERE id = p_affiliate_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYOUT_NOT_ALLOWED: partner account not found';
  END IF;
  SELECT COUNT(*) INTO v_recent FROM affiliate_upi_attempts
  WHERE affiliate_id = p_affiliate_id AND created_at > now() - interval '1 hour';
  IF v_recent >= 5 THEN
    RAISE EXCEPTION 'PAYOUT_RATE_LIMITED: too many UPI verification attempts. Try again later.';
  END IF;
  INSERT INTO affiliate_upi_attempts (affiliate_id) VALUES (p_affiliate_id);
END;
$$;

REVOKE ALL ON FUNCTION record_affiliate_upi_attempt(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION record_affiliate_upi_attempt(uuid) TO service_role;


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ PART 8  — CONTACT INQUIRIES                                             ║
-- ║ contact-inquiries.sql                                                    ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

-- ============================================================
-- CONTACT INQUIRIES — public form submissions
-- Run in Supabase SQL Editor (after main schema)
-- ============================================================

CREATE TABLE IF NOT EXISTS contact_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  source text NOT NULL,
  inquiry_type text,

  name text,
  email text NOT NULL,
  phone text,
  role text,
  organization text,
  cohort text,
  target_grades text,
  message text,

  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'new',

  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contact_inquiries_source
  ON contact_inquiries(source);

CREATE INDEX IF NOT EXISTS idx_contact_inquiries_status
  ON contact_inquiries(status);

CREATE INDEX IF NOT EXISTS idx_contact_inquiries_created_at
  ON contact_inquiries(created_at DESC);

ALTER TABLE contact_inquiries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS public_insert_contact_inquiries ON contact_inquiries;
CREATE POLICY public_insert_contact_inquiries
ON contact_inquiries
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS super_admin_contact_inquiries_all ON contact_inquiries;
CREATE POLICY super_admin_contact_inquiries_all
ON contact_inquiries
FOR ALL
USING (is_super_admin())
WITH CHECK (is_super_admin());


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ PART 9  — MASTER SECURITY HARDENING (RBAC, SINGLE-DEVICE, QR PASS, AUDIT)║
-- ║ security-hardening.sql                                                   ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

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

-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ PART 9 — CHECKS (read the result table after Run)                        ║
-- ╚══════════════════════════════════════════════════════════════════════════╝
SELECT item, value FROM (
  SELECT 1 AS ord, 'public tables' AS item,
         (SELECT count(*) FROM pg_tables WHERE schemaname = 'public')::text AS value
  UNION ALL
  SELECT 2, 'public tables WITHOUT row level security (must be 0)',
         (SELECT count(*) FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity)::text
  UNION ALL
  SELECT 3, 'RLS policies',
         (SELECT count(*) FROM pg_policies WHERE schemaname = 'public')::text
  UNION ALL
  SELECT 4, 'public functions',
         (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public')::text
  UNION ALL
  SELECT 5, 'course domains seeded (must be 8)',
         (SELECT count(*) FROM course_domains)::text
  UNION ALL
  SELECT 6, 'course settings rows (must be 1)',
         (SELECT count(*) FROM course_settings)::text
  UNION ALL
  SELECT 7, 'payouts enabled (must be false until sandbox test passes)',
         (SELECT payouts_enabled::text FROM affiliate_payout_settings WHERE id = 1)
  UNION ALL
  SELECT 8, 'storage buckets (avatars, lecture-thumbnails)',
         (SELECT count(*) FROM storage.buckets WHERE id IN ('avatars', 'lecture-thumbnails'))::text
) c ORDER BY ord;

-- ─────────────────────────────────────────────────────────────────────────────
-- ADMIN BOOTSTRAP  (run ONCE, separately, after you create the admin auth user)
--   1. Authentication → Users → Add user → your admin email + password → tick "Auto Confirm User".
--   2. Replace the email below, remove the leading "-- " from each line, and run it.
-- ─────────────────────────────────────────────────────────────────────────────
-- INSERT INTO profiles (id, email, full_name, role, is_active)
-- SELECT id, email, 'Skilvyn Admin', 'super_admin', true
-- FROM auth.users
-- WHERE lower(email) = lower('admin@yourdomain.com')
-- ON CONFLICT (id) DO UPDATE SET role = 'super_admin', is_active = true;


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║ gmail-auth-email.sql                                                     ║
-- ╚══════════════════════════════════════════════════════════════════════════╝
-- ═══════════════════════════════════════════════════════════════════════════
-- Gmail-only auth emails (no Supabase built-in mailer)
-- Run once in Supabase SQL Editor. Safe to re-run.
-- ═══════════════════════════════════════════════════════════════════════════

-- Lets the `auth-email` Edge Function (service_role only) find an auth user by
-- email without paginating the whole user list. Never callable by anon/authenticated.
CREATE OR REPLACE FUNCTION public.auth_lookup_user_by_email(p_email text)
RETURNS TABLE (id uuid, email_confirmed boolean)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT u.id, (u.email_confirmed_at IS NOT NULL)
  FROM auth.users u
  WHERE lower(u.email) = lower(p_email)
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.auth_lookup_user_by_email(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.auth_lookup_user_by_email(text) TO service_role;

-- Faster OTP lookups by email + purpose.
CREATE INDEX IF NOT EXISTS email_otps_email_purpose_created_idx
  ON public.email_otps (email, purpose, created_at DESC);
