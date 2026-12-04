-- ============================================================
-- DEMO STUDENT SEED (Tech for Everyone)
-- ============================================================
-- Demo login:
--   Email:    demo.student@skilvyn.com
--   Password: Demo@12345
--
-- STEP 1: Supabase Dashboard > Authentication > Users > "Add user"
--         > "Create new user" with the email + password above,
--         and tick "Auto Confirm User".
-- STEP 2: Run this file in the SQL Editor (after tech-for-everyone.sql).
-- ============================================================

DO $$
DECLARE
  v_user_id uuid;
  v_batch_id uuid;
BEGIN
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = 'demo.student@skilvyn.com'
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Create the auth user demo.student@skilvyn.com first (Dashboard > Authentication > Users).';
  END IF;

  -- Profile with online student role
  INSERT INTO profiles (id, email, full_name, role, is_active)
  VALUES (v_user_id, 'demo.student@skilvyn.com', 'Demo Student', 'online_student', true)
  ON CONFLICT (id) DO UPDATE
    SET role = 'online_student',
        full_name = 'Demo Student',
        is_active = true;

  -- Demo batch (reuse if it already exists)
  SELECT id INTO v_batch_id FROM batches WHERE name = 'Demo Batch' LIMIT 1;
  IF v_batch_id IS NULL THEN
    INSERT INTO batches (name, meet_link, start_date, is_active)
    VALUES ('Demo Batch', 'https://meet.google.com/demo-batch-link', CURRENT_DATE, true)
    RETURNING id INTO v_batch_id;
  END IF;

  -- Online student row: paid, batch allotted, Gmail set
  INSERT INTO online_students (profile_id, phone, enrolled_gmail, batch_id, is_paid)
  VALUES (v_user_id, '9999999999', 'demo.student@gmail.com', v_batch_id, true)
  ON CONFLICT (profile_id) DO UPDATE
    SET is_paid = true,
        batch_id = v_batch_id,
        enrolled_gmail = 'demo.student@gmail.com',
        updated_at = now();
END $$;
