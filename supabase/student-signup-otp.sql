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

-- ─── 4. Meet invites are handled manually (no automation) ───────────────────
DROP TRIGGER IF EXISTS trg_batch_meet_invite ON online_students;
DROP FUNCTION IF EXISTS notify_batch_meet_invite();
