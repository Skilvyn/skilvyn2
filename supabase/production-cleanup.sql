-- ═════════════════════════════════════════════════════════════════════════════
-- SKILVYN — PRODUCTION CLEANUP (one-time, for a database that ever had demo/test data)
-- Paste into Supabase Dashboard → SQL Editor → Run.
--
-- Removes the old demo / sample / test accounts and rows that earlier versions of the
-- repo used. It matches ONLY these exact identifiers (nothing else is touched):
--   demo.student@skilvyn.com, unpaid.student@skilvyn.com, partner.demo@skilvyn.com,
--   school@abc.edu, aarav@abc.edu, siya@abc.edu, kabir@abc.edu,
--   no-otp-check-20261204@skilvyn.com (signup smoke-test user),
--   batch named 'Demo Batch', school with contact_email 'school@abc.edu'.
--
-- Real users are never matched. Each step is isolated: if a step cannot run (for
-- example the object does not exist, or a financial record protects the row), it
-- prints a NOTICE and the script continues. Read the NOTICE lines after Run.
-- Safe to re-run.
-- ═════════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  v_emails text[] := ARRAY[
    'demo.student@skilvyn.com',
    'unpaid.student@skilvyn.com',
    'partner.demo@skilvyn.com',
    'school@abc.edu',
    'aarav@abc.edu',
    'siya@abc.edu',
    'kabir@abc.edu',
    'no-otp-check-20261204@skilvyn.com'
  ];
  v_ids uuid[];
  v_n int;
BEGIN
  SELECT coalesce(array_agg(id), ARRAY[]::uuid[]) INTO v_ids
  FROM auth.users WHERE lower(email) = ANY (v_emails);

  -- 1) leftover OTP codes for those addresses
  BEGIN
    DELETE FROM public.email_otps WHERE lower(email) = ANY (v_emails);
    GET DIAGNOSTICS v_n = ROW_COUNT;
    RAISE NOTICE 'email_otps removed: %', v_n;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'email_otps skipped: %', SQLERRM;
  END;

  -- 2) sessions / device locks for those users
  BEGIN
    DELETE FROM public.user_sessions WHERE user_id = ANY (v_ids);
    GET DIAGNOSTICS v_n = ROW_COUNT;
    RAISE NOTICE 'user_sessions removed: %', v_n;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'user_sessions skipped: %', SQLERRM;
  END;

  -- 3) demo school (cascades to grades / classes / sections / school students)
  BEGIN
    DELETE FROM public.schools WHERE lower(contact_email) = 'school@abc.edu';
    GET DIAGNOSTICS v_n = ROW_COUNT;
    RAISE NOTICE 'demo schools removed: %', v_n;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'demo school skipped: %', SQLERRM;
  END;

  -- 4) demo / test auth users (profiles, online_students, affiliates cascade from here)
  BEGIN
    DELETE FROM auth.users WHERE id = ANY (v_ids);
    GET DIAGNOSTICS v_n = ROW_COUNT;
    RAISE NOTICE 'demo/test auth users removed: %', v_n;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'auth users skipped (a financial record may reference them): %', SQLERRM;
  END;

  -- 5) demo batch (only if nobody is allotted to it)
  BEGIN
    DELETE FROM public.batches b
    WHERE b.name = 'Demo Batch'
      AND NOT EXISTS (SELECT 1 FROM public.online_students s WHERE s.batch_id = b.id);
    GET DIAGNOSTICS v_n = ROW_COUNT;
    RAISE NOTICE 'Demo Batch removed: %', v_n;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Demo Batch skipped: %', SQLERRM;
  END;
END $$;

-- Verification: every count below should be 0.
SELECT
  (SELECT count(*) FROM auth.users WHERE lower(email) IN (
     'demo.student@skilvyn.com','unpaid.student@skilvyn.com','partner.demo@skilvyn.com',
     'school@abc.edu','aarav@abc.edu','siya@abc.edu','kabir@abc.edu',
     'no-otp-check-20261204@skilvyn.com')) AS demo_users_left,
  (SELECT count(*) FROM public.batches WHERE name = 'Demo Batch')            AS demo_batches_left,
  (SELECT count(*) FROM public.schools WHERE lower(contact_email) = 'school@abc.edu') AS demo_schools_left;
