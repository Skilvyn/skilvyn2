-- ============================================================
-- SKILVYN — SAMPLE DATA (matches "supabase sql editor code" schema)
-- ============================================================
-- RUN ORDER (Supabase SQL Editor — each step = separate Run click):
--   A) supabase/00-add-school-enum.sql   ← RUN THIS FIRST if you get enum error
--   B) THIS FILE (sample-data.sql)
--
-- If starting fresh: run "supabase sql editor code" once, then A, then B.
-- To update names/fees/passwords: edit SECTION 2, re-run B only.
-- ============================================================

-- ============================================================
-- SECTION 1 — APP EXTENSIONS (not in base schema, required by portal)
-- Requires 'school' enum from 00-add-school-enum.sql (run that first).
-- ============================================================

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS school_id uuid REFERENCES schools(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_school ON profiles(school_id);

CREATE OR REPLACE FUNCTION is_school()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role::text = 'school' AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION current_school_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT school_id FROM profiles
  WHERE id = auth.uid() AND role::text = 'school' AND is_active = true LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION resolve_login_email(p_identifier text, p_portal text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_email text;
BEGIN
  IF p_identifier IS NULL OR trim(p_identifier) = '' THEN RETURN NULL; END IF;
  IF position('@' IN p_identifier) > 0 THEN RETURN lower(trim(p_identifier)); END IF;
  IF p_portal = 'student' THEN
    SELECT p.email INTO v_email FROM students s
    JOIN profiles p ON p.id = s.profile_id
    WHERE lower(s.admission_number) = lower(trim(p_identifier))
       OR lower(s.roll_number) = lower(trim(p_identifier))
    LIMIT 1;
    RETURN lower(v_email);
  END IF;
  IF p_portal = 'school' THEN
    SELECT p.email INTO v_email FROM profiles p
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

-- School RLS (read-only, own school scope)
DROP POLICY IF EXISTS school_read_own_profile ON profiles;
CREATE POLICY school_read_own_profile ON profiles FOR SELECT USING (id = auth.uid());

DROP POLICY IF EXISTS school_read_own_school ON schools;
CREATE POLICY school_read_own_school ON schools FOR SELECT USING (id = current_school_id());

DROP POLICY IF EXISTS school_read_grades ON grades;
CREATE POLICY school_read_grades ON grades FOR SELECT USING (school_id = current_school_id());

DROP POLICY IF EXISTS school_read_classes ON classes;
CREATE POLICY school_read_classes ON classes FOR SELECT
USING (grade_id IN (SELECT id FROM grades WHERE school_id = current_school_id()));

DROP POLICY IF EXISTS school_read_sections ON sections;
CREATE POLICY school_read_sections ON sections FOR SELECT
USING (class_id IN (
  SELECT c.id FROM classes c JOIN grades g ON g.id = c.grade_id WHERE g.school_id = current_school_id()
));

DROP POLICY IF EXISTS school_read_students ON students;
CREATE POLICY school_read_students ON students FOR SELECT USING (school_id = current_school_id());

DROP POLICY IF EXISTS school_read_student_profiles ON profiles;
CREATE POLICY school_read_student_profiles ON profiles FOR SELECT
USING (id IN (SELECT profile_id FROM students WHERE school_id = current_school_id() AND profile_id IS NOT NULL));

DROP POLICY IF EXISTS school_read_student_progress ON student_progress;
CREATE POLICY school_read_student_progress ON student_progress FOR SELECT
USING (student_id IN (SELECT id FROM students WHERE school_id = current_school_id()));

DROP POLICY IF EXISTS school_read_student_modules ON student_modules;
CREATE POLICY school_read_student_modules ON student_modules FOR SELECT
USING (student_id IN (SELECT id FROM students WHERE school_id = current_school_id()));

DROP POLICY IF EXISTS school_read_student_projects ON student_projects;
CREATE POLICY school_read_student_projects ON student_projects FOR SELECT
USING (student_id IN (SELECT id FROM students WHERE school_id = current_school_id()));

DROP POLICY IF EXISTS school_read_student_assessments ON student_assessments;
CREATE POLICY school_read_student_assessments ON student_assessments FOR SELECT
USING (student_id IN (SELECT id FROM students WHERE school_id = current_school_id()));

DROP POLICY IF EXISTS school_read_student_skills ON student_skills;
CREATE POLICY school_read_student_skills ON student_skills FOR SELECT
USING (student_id IN (SELECT id FROM students WHERE school_id = current_school_id()));

DROP POLICY IF EXISTS school_read_student_achievements ON student_achievements;
CREATE POLICY school_read_student_achievements ON student_achievements FOR SELECT
USING (student_id IN (SELECT id FROM students WHERE school_id = current_school_id()));

DROP POLICY IF EXISTS school_read_activities ON activities;
CREATE POLICY school_read_activities ON activities FOR SELECT
USING (student_id IN (SELECT id FROM students WHERE school_id = current_school_id()));

DROP POLICY IF EXISTS school_read_feedback ON feedback;
CREATE POLICY school_read_feedback ON feedback FOR SELECT
USING (student_id IN (SELECT id FROM students WHERE school_id = current_school_id()));

DROP POLICY IF EXISTS school_read_published_subjects ON subjects;
CREATE POLICY school_read_published_subjects ON subjects FOR SELECT
USING (status = 'published' OR is_super_admin());

DROP POLICY IF EXISTS school_read_published_modules ON modules;
CREATE POLICY school_read_published_modules ON modules FOR SELECT
USING (status = 'published' OR is_super_admin());

DROP POLICY IF EXISTS school_read_published_projects ON projects;
CREATE POLICY school_read_published_projects ON projects FOR SELECT
USING (status = 'published' OR is_super_admin());

DROP POLICY IF EXISTS school_read_published_assessments ON assessments;
CREATE POLICY school_read_published_assessments ON assessments FOR SELECT
USING (status = 'published' OR is_super_admin());

DROP POLICY IF EXISTS school_read_published_resources ON resources;
CREATE POLICY school_read_published_resources ON resources FOR SELECT
USING (status = 'published' OR is_super_admin());

DROP POLICY IF EXISTS school_read_skills ON skills;
CREATE POLICY school_read_skills ON skills FOR SELECT
USING (is_super_admin() OR is_school() OR is_student());

DROP POLICY IF EXISTS school_read_achievements ON achievements;
CREATE POLICY school_read_achievements ON achievements FOR SELECT
USING (is_super_admin() OR is_school() OR is_student());

DROP POLICY IF EXISTS student_read_own_subscriptions ON student_fee_subscriptions;
CREATE POLICY student_read_own_subscriptions ON student_fee_subscriptions FOR SELECT
USING (student_id IN (SELECT id FROM students WHERE profile_id = auth.uid()));

-- ============================================================
-- SECTION 2 — EDIT THESE VALUES, THEN RUN ENTIRE FILE
-- ============================================================
-- School login:  school code OR email  |  Password = v_school_password
-- Student login: roll number OR email |  Password = v_student_password
-- Admin shares credentials via WhatsApp. No sign-up on the website.

-- Preflight: enum "school" must exist (add it in a SEPARATE query first)
DO $preflight$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'user_role'
      AND e.enumlabel = 'school'
  ) THEN
    RAISE EXCEPTION E'Enum "school" missing.\n\nSTEP 1: Open supabase/00-add-school-enum.sql\nSTEP 2: Click Run on that file alone\nSTEP 3: Confirm "school" appears in the result table\nSTEP 4: Run this file again';
  END IF;
END $preflight$;

DO $$
DECLARE
  -- ---- EDIT HERE ----
  v_school_name           text := 'ABC Public School';
  v_school_code           text := 'school-abc';
  v_academic_year         text := '2026–27';
  v_monthly_fee           numeric := 5000;
  v_school_email          text := 'school@abc.edu';
  v_school_password       text := 'School@123';

  v_student1_name         text := 'Aarav Sharma';
  v_student1_roll         text := '017';
  v_student1_email        text := 'aarav@abc.edu';
  v_student2_name         text := 'Siya Verma';
  v_student2_roll         text := '018';
  v_student2_email        text := 'siya@abc.edu';
  v_student3_name         text := 'Kabir Singh';
  v_student3_roll         text := '019';
  v_student3_email        text := 'kabir@abc.edu';
  v_student_password      text := 'Student@123';
  -- ---- END EDIT ----

  -- Fixed sample UUIDs (do not change unless resetting everything)
  v_school_id             uuid := 'a0000001-0001-4001-8001-000000000001';
  v_school_user_id        uuid := 'a0000001-0001-4001-8001-000000000101';
  v_grade_id              uuid := 'a0000001-0001-4001-8001-000000000201';
  v_class_id              uuid := 'a0000001-0001-4001-8001-000000000202';
  v_section_a_id          uuid := 'a0000001-0001-4001-8001-000000000203';
  v_section_b_id          uuid := 'a0000001-0001-4001-8001-000000000204';
  v_student1_user_id      uuid := 'a0000001-0001-4001-8001-000000000301';
  v_student1_id           uuid := 'a0000001-0001-4001-8001-000000000302';
  v_student2_user_id      uuid := 'a0000001-0001-4001-8001-000000000303';
  v_student2_id           uuid := 'a0000001-0001-4001-8001-000000000304';
  v_student3_user_id      uuid := 'a0000001-0001-4001-8001-000000000305';
  v_student3_id           uuid := 'a0000001-0001-4001-8001-000000000306';
  v_program_id            uuid := 'a0000001-0001-4001-8001-000000000401';
  v_subject_ai_id         uuid := 'a0000001-0001-4001-8001-000000000402';
  v_subject_robotics_id   uuid := 'a0000001-0001-4001-8001-000000000403';
  v_subject_prog_id       uuid := 'a0000001-0001-4001-8001-000000000404';
  v_module_ai1_id         uuid := 'a0000001-0001-4001-8001-000000000501';
  v_module_ai2_id         uuid := 'a0000001-0001-4001-8001-000000000502';
  v_module_rob1_id        uuid := 'a0000001-0001-4001-8001-000000000503';
  v_module_prog1_id       uuid := 'a0000001-0001-4001-8001-000000000504';
  v_project1_id           uuid := 'a0000001-0001-4001-8001-000000000601';
  v_project2_id           uuid := 'a0000001-0001-4001-8001-000000000602';
  v_assessment1_id        uuid := 'a0000001-0001-4001-8001-000000000701';
  v_skill1_id             uuid := 'a0000001-0001-4001-8001-000000000801';
  v_skill2_id             uuid := 'a0000001-0001-4001-8001-000000000802';
  v_achievement1_id       uuid := 'a0000001-0001-4001-8001-000000000901';
  v_achievement2_id       uuid := 'a0000001-0001-4001-8001-000000000902';
  v_resource1_id          uuid := 'a0000001-0001-4001-8001-000000001001';
  v_resource2_id          uuid := 'a0000001-0001-4001-8001-000000001002';
  v_fee_plan_id           uuid := 'a0000001-0001-4001-8001-000000001101';
  v_subscription1_id      uuid := 'a0000001-0001-4001-8001-000000001201';
  v_invoice_pending_id    uuid := 'a0000001-0001-4001-8001-000000001301';
  v_invoice_paid_id       uuid := 'a0000001-0001-4001-8001-000000001302';
  v_learning_path_id      uuid := 'a0000001-0001-4001-8001-000000001401';
  v_lp_stage1_id          uuid := 'a0000001-0001-4001-8001-000000001402';
  v_lp_stage2_id          uuid := 'a0000001-0001-4001-8001-000000001403';

BEGIN
  -- ============================================================
  -- CLEANUP (sample IDs only — safe to re-run)
  -- ============================================================
  DELETE FROM payments WHERE student_id IN (v_student1_id, v_student2_id, v_student3_id);
  DELETE FROM invoices WHERE student_id IN (v_student1_id, v_student2_id, v_student3_id);
  DELETE FROM student_fee_subscriptions WHERE student_id IN (v_student1_id, v_student2_id, v_student3_id);
  DELETE FROM activities WHERE student_id IN (v_student1_id, v_student2_id, v_student3_id);
  DELETE FROM feedback WHERE student_id IN (v_student1_id, v_student2_id, v_student3_id);
  DELETE FROM student_achievements WHERE student_id IN (v_student1_id, v_student2_id, v_student3_id);
  DELETE FROM student_assessments WHERE student_id IN (v_student1_id, v_student2_id, v_student3_id);
  DELETE FROM student_projects WHERE student_id IN (v_student1_id, v_student2_id, v_student3_id);
  DELETE FROM student_skills WHERE student_id IN (v_student1_id, v_student2_id, v_student3_id);
  DELETE FROM student_modules WHERE student_id IN (v_student1_id, v_student2_id, v_student3_id);
  DELETE FROM student_progress WHERE student_id IN (v_student1_id, v_student2_id, v_student3_id);
  DELETE FROM student_learning_paths WHERE student_id IN (v_student1_id, v_student2_id, v_student3_id);
  DELETE FROM students WHERE id IN (v_student1_id, v_student2_id, v_student3_id);
  DELETE FROM resources WHERE id IN (v_resource1_id, v_resource2_id);
  DELETE FROM assessments WHERE id = v_assessment1_id;
  DELETE FROM projects WHERE id IN (v_project1_id, v_project2_id);
  DELETE FROM modules WHERE id IN (v_module_ai1_id, v_module_ai2_id, v_module_rob1_id, v_module_prog1_id);
  DELETE FROM subjects WHERE id IN (v_subject_ai_id, v_subject_robotics_id, v_subject_prog_id);
  DELETE FROM programs WHERE id = v_program_id;
  DELETE FROM achievements WHERE id IN (v_achievement1_id, v_achievement2_id);
  DELETE FROM skills WHERE id IN (v_skill1_id, v_skill2_id);
  DELETE FROM learning_path_modules WHERE learning_path_stage_id IN (v_lp_stage1_id, v_lp_stage2_id);
  DELETE FROM learning_path_stages WHERE learning_path_id = v_learning_path_id;
  DELETE FROM learning_paths WHERE id = v_learning_path_id;
  DELETE FROM fee_plans WHERE id = v_fee_plan_id;
  DELETE FROM sections WHERE id IN (v_section_a_id, v_section_b_id);
  DELETE FROM classes WHERE id = v_class_id;
  DELETE FROM grades WHERE id = v_grade_id;
  DELETE FROM profiles WHERE id IN (v_school_user_id, v_student1_user_id, v_student2_user_id, v_student3_user_id);
  DELETE FROM schools WHERE id = v_school_id;
  DELETE FROM auth.identities WHERE user_id IN (v_school_user_id, v_student1_user_id, v_student2_user_id, v_student3_user_id);
  DELETE FROM auth.users WHERE id IN (v_school_user_id, v_student1_user_id, v_student2_user_id, v_student3_user_id);

  -- ============================================================
  -- AUTH USERS (login passwords)
  -- ============================================================

  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, email_change,
    email_change_token_new, recovery_token
  ) VALUES
  (
    '00000000-0000-0000-0000-000000000000', v_school_user_id,
    'authenticated', 'authenticated', v_school_email,
    crypt(v_school_password, gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}', '{}',
    now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000', v_student1_user_id,
    'authenticated', 'authenticated', v_student1_email,
    crypt(v_student_password, gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}', '{}',
    now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000', v_student2_user_id,
    'authenticated', 'authenticated', v_student2_email,
    crypt(v_student_password, gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}', '{}',
    now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000', v_student3_user_id,
    'authenticated', 'authenticated', v_student3_email,
    crypt(v_student_password, gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}', '{}',
    now(), now(), '', '', '', ''
  );

  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES
  (v_school_user_id, v_school_user_id, jsonb_build_object('sub', v_school_user_id::text, 'email', v_school_email), 'email', v_school_user_id::text, now(), now(), now()),
  (v_student1_user_id, v_student1_user_id, jsonb_build_object('sub', v_student1_user_id::text, 'email', v_student1_email), 'email', v_student1_user_id::text, now(), now(), now()),
  (v_student2_user_id, v_student2_user_id, jsonb_build_object('sub', v_student2_user_id::text, 'email', v_student2_email), 'email', v_student2_user_id::text, now(), now(), now()),
  (v_student3_user_id, v_student3_user_id, jsonb_build_object('sub', v_student3_user_id::text, 'email', v_student3_email), 'email', v_student3_user_id::text, now(), now(), now());

  -- ============================================================
  -- PROFILES + SCHOOL + STUDENTS
  -- ============================================================

  INSERT INTO schools (id, name, code, academic_year, contact_email, is_active)
  VALUES (v_school_id, v_school_name, v_school_code, v_academic_year, v_school_email, true);

  INSERT INTO profiles (id, role, full_name, email, school_id, is_active)
  VALUES
  (v_school_user_id, 'school', v_school_name || ' Admin', v_school_email, v_school_id, true),
  (v_student1_user_id, 'student', v_student1_name, v_student1_email, null, true),
  (v_student2_user_id, 'student', v_student2_name, v_student2_email, null, true),
  (v_student3_user_id, 'student', v_student3_name, v_student3_email, null, true);

  INSERT INTO grades (id, school_id, name, display_order) VALUES (v_grade_id, v_school_id, 'VIII', 1);
  INSERT INTO classes (id, grade_id, name, display_order) VALUES (v_class_id, v_grade_id, 'VIII', 1);
  INSERT INTO sections (id, class_id, name) VALUES
  (v_section_a_id, v_class_id, 'A'),
  (v_section_b_id, v_class_id, 'B');

  INSERT INTO students (
    id, profile_id, school_id, grade_id, class_id, section_id,
    admission_number, roll_number, parent_name, parent_email, parent_phone, is_active
  ) VALUES
  (v_student1_id, v_student1_user_id, v_school_id, v_grade_id, v_class_id, v_section_a_id, 'ADM-001', v_student1_roll, 'Raj Sharma', 'parent1@abc.edu', '9876543210', true),
  (v_student2_id, v_student2_user_id, v_school_id, v_grade_id, v_class_id, v_section_a_id, 'ADM-002', v_student2_roll, 'Priya Verma', 'parent2@abc.edu', '9876543211', true),
  (v_student3_id, v_student3_user_id, v_school_id, v_grade_id, v_class_id, v_section_b_id, 'ADM-003', v_student3_roll, 'Amit Singh', 'parent3@abc.edu', '9876543212', true);

  -- ============================================================
  -- ACADEMIC CONTENT
  -- ============================================================

  INSERT INTO programs (id, name, description, difficulty, status)
  VALUES (v_program_id, 'Skilvyn STEM Program', 'Future skills for grades 6–12', 'Intermediate', 'published');

  INSERT INTO subjects (id, program_id, name, description, icon, difficulty, display_order, status) VALUES
  (v_subject_ai_id, v_program_id, 'Artificial Intelligence', 'AI fundamentals and applications', 'Brain', 'Intermediate', 1, 'published'),
  (v_subject_robotics_id, v_program_id, 'Robotics', 'Build and program robots', 'Cpu', 'Intermediate', 2, 'published'),
  (v_subject_prog_id, v_program_id, 'Programming', 'Python and problem solving', 'Code', 'Beginner', 3, 'published');

  INSERT INTO modules (id, subject_id, name, description, duration_minutes, display_order, status) VALUES
  (v_module_ai1_id, v_subject_ai_id, 'Introduction to AI', 'What is AI and how it works', 120, 1, 'published'),
  (v_module_ai2_id, v_subject_ai_id, 'Machine Learning Basics', 'Supervised learning intro', 180, 2, 'published'),
  (v_module_rob1_id, v_subject_robotics_id, 'Robot Anatomy', 'Sensors, actuators, controllers', 120, 1, 'published'),
  (v_module_prog1_id, v_subject_prog_id, 'Python Basics', 'Variables, loops, functions', 150, 1, 'published');

  INSERT INTO projects (id, title, description, difficulty, subject_id, due_date, status) VALUES
  (v_project1_id, 'Smart Home Security System', 'IoT prototype with sensors', 'Intermediate', v_subject_ai_id, now() + interval '30 days', 'published'),
  (v_project2_id, 'Autonomous Robot', 'Line-following robot build', 'Advanced', v_subject_robotics_id, now() + interval '45 days', 'published');

  INSERT INTO assessments (id, title, assessment_type, subject_id, max_score, passing_score, status) VALUES
  (v_assessment1_id, 'Cybersecurity Basics Quiz', 'quiz', v_subject_prog_id, 100, 50, 'published');

  INSERT INTO skills (id, name, category, description) VALUES
  (v_skill1_id, 'Python Programming', 'technical', 'Core coding skills'),
  (v_skill2_id, 'Critical Thinking', 'core', 'Problem decomposition');

  INSERT INTO achievements (id, title, description, icon) VALUES
  (v_achievement1_id, 'Python Pro', 'Completed Python Basics with distinction', 'Code'),
  (v_achievement2_id, 'AI Explorer', 'Completed AI Fundamentals module', 'Brain');

  INSERT INTO resources (id, title, resource_type, subject_id, status) VALUES
  (v_resource1_id, 'Python Basics - Notes', 'Notes', v_subject_prog_id, 'published'),
  (v_resource2_id, 'AI Fundamentals - Study Material', 'Study Material', v_subject_ai_id, 'published');

  INSERT INTO learning_paths (id, name, description, status) VALUES
  (v_learning_path_id, 'STEM Foundation Path', 'Core STEM journey', 'published');

  INSERT INTO learning_path_stages (id, learning_path_id, name, display_order) VALUES
  (v_lp_stage1_id, v_learning_path_id, 'Foundation', 1),
  (v_lp_stage2_id, v_learning_path_id, 'Programming Basics', 2);

  INSERT INTO learning_path_modules (learning_path_stage_id, module_id, display_order) VALUES
  (v_lp_stage1_id, v_module_prog1_id, 1),
  (v_lp_stage2_id, v_module_ai1_id, 1);

  -- ============================================================
  -- STUDENT PROGRESS (Aarav = main demo student)
  -- ============================================================

  INSERT INTO student_progress (student_id, overall_progress, modules_progress, projects_progress, assessments_progress, skills_progress, participation_progress) VALUES
  (v_student1_id, 68, 72, 65, 81, 58, 70),
  (v_student2_id, 82, 85, 78, 88, 75, 80),
  (v_student3_id, 51, 45, 40, 55, 48, 50);

  INSERT INTO student_modules (student_id, module_id, status, progress, completed_at) VALUES
  (v_student1_id, v_module_ai1_id, 'completed', 100, now() - interval '10 days'),
  (v_student1_id, v_module_ai2_id, 'in_progress', 65, null),
  (v_student1_id, v_module_rob1_id, 'completed', 100, now() - interval '5 days'),
  (v_student1_id, v_module_prog1_id, 'in_progress', 78, null),
  (v_student2_id, v_module_ai1_id, 'completed', 100, now() - interval '8 days'),
  (v_student2_id, v_module_prog1_id, 'completed', 100, now() - interval '3 days'),
  (v_student3_id, v_module_prog1_id, 'in_progress', 45, null);

  INSERT INTO student_projects (project_id, student_id, status, progress, completed_at) VALUES
  (v_project1_id, v_student1_id, 'completed', 100, now() - interval '15 days'),
  (v_project2_id, v_student1_id, 'in_progress', 72, null),
  (v_project1_id, v_student2_id, 'completed', 100, now() - interval '10 days'),
  (v_project2_id, v_student3_id, 'assigned', 20, null);

  INSERT INTO student_assessments (assessment_id, student_id, score, max_score, percentage, completed_at) VALUES
  (v_assessment1_id, v_student1_id, 82, 100, 82, now() - interval '7 days'),
  (v_assessment1_id, v_student2_id, 90, 100, 90, now() - interval '5 days');

  INSERT INTO student_skills (student_id, skill_id, progress, level) VALUES
  (v_student1_id, v_skill1_id, 78, 'intermediate'),
  (v_student1_id, v_skill2_id, 65, 'beginner'),
  (v_student2_id, v_skill1_id, 88, 'advanced');

  INSERT INTO student_achievements (student_id, achievement_id) VALUES
  (v_student1_id, v_achievement1_id),
  (v_student1_id, v_achievement2_id),
  (v_student2_id, v_achievement2_id);

  INSERT INTO feedback (student_id, feedback_text, focus_areas) VALUES
  (v_student1_id, 'Strong progress in AI and programming. Focus on completing the robotics project on time.', '["Robotics project deadline","Practice presentations"]'::jsonb);

  INSERT INTO activities (student_id, activity_type, title, description) VALUES
  (v_student1_id, 'assessment', 'Cybersecurity assessment completed', '82%'),
  (v_student1_id, 'module', 'AI module: Machine Learning started', null),
  (v_student1_id, 'project', 'Robotics project evaluated', '72%'),
  (v_student2_id, 'achievement', 'Earned AI Explorer badge', null),
  (v_student3_id, 'module', 'Python Basics in progress', '45%');

  INSERT INTO student_learning_paths (student_id, learning_path_id, current_stage_id, progress, status, started_at) VALUES
  (v_student1_id, v_learning_path_id, v_lp_stage2_id, 55, 'active', now() - interval '30 days');

  -- ============================================================
  -- FEES / INVOICES / PAYMENTS
  -- ============================================================

  INSERT INTO fee_plans (id, name, description, amount, currency, billing_interval, is_active) VALUES
  (v_fee_plan_id, 'Monthly Learning Fee', 'Skilvyn monthly subscription', v_monthly_fee, 'INR', 'monthly', true);

  INSERT INTO student_fee_subscriptions (id, student_id, fee_plan_id, status) VALUES
  (v_subscription1_id, v_student1_id, v_fee_plan_id, 'active');

  INSERT INTO invoices (id, student_id, subscription_id, invoice_number, billing_month, amount, currency, due_date, status) VALUES
  (v_invoice_pending_id, v_student1_id, v_subscription1_id, 'INV-2026-00124', date_trunc('month', now())::date, v_monthly_fee, 'INR', (date_trunc('month', now()) + interval '14 days')::date, 'pending'),
  (v_invoice_paid_id, v_student1_id, v_subscription1_id, 'INV-2026-00098', (date_trunc('month', now()) - interval '1 month')::date, v_monthly_fee, 'INR', (date_trunc('month', now()) - interval '1 month' + interval '14 days')::date, 'paid');

  INSERT INTO payments (student_id, invoice_id, amount, currency, status, method, paid_at, transaction_id, gateway) VALUES
  (v_student1_id, v_invoice_paid_id, v_monthly_fee, 'INR', 'paid', 'upi', now() - interval '25 days', 'TXN-SAMPLE-00098', 'manual');

END $$;

-- ============================================================
-- LOGIN CREDENTIALS (after running above)
-- ============================================================
--
-- SCHOOL PORTAL
--   Login ID : school-abc   (or email school@abc.edu)
--   Password : School@123
--
-- STUDENT PORTAL (examples)
--   Aarav  → Roll 017  or  aarav@abc.edu   | Password: Student@123
--   Siya   → Roll 018  or  siya@abc.edu    | Password: Student@123
--   Kabir  → Roll 019  or  kabir@abc.edu    | Password: Student@123
--
-- Admin shares these via WhatsApp. No sign-up on the website.
-- Edit SECTION 2 variables and re-run entire file to update the website.
-- ============================================================