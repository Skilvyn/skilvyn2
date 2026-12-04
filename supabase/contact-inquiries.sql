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
