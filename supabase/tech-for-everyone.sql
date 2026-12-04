-- ============================================================
-- TECH FOR EVERYONE — schema, RLS, seeds
-- Run in Supabase SQL Editor after base profiles table exists.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Extend role enum if it is a Postgres enum named user_role
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    BEGIN
      ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'online_student';
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'affiliate';
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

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

-- Meet invites are handled manually by the team (no Google Calendar automation).
DROP TRIGGER IF EXISTS trg_batch_meet_invite ON online_students;
DROP FUNCTION IF EXISTS notify_batch_meet_invite();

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

DROP POLICY IF EXISTS orders_insert_own ON orders;
CREATE POLICY orders_insert_own ON orders
  FOR INSERT WITH CHECK (
    online_student_id = current_online_student_id()
  );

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
