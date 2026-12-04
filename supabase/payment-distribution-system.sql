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
