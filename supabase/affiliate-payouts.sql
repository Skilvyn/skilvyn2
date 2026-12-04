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
