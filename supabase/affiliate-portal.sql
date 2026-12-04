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

-- ─── 3. Atomic wallet movement (service role only) ──────────────────────────
-- Used by request-payout so two simultaneous withdrawals cannot overspend and
-- a rollback never overwrites a commission credited in the meantime.
CREATE OR REPLACE FUNCTION adjust_affiliate_wallet(
  p_affiliate_id uuid,
  p_delta_paise integer
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_balance integer;
BEGIN
  UPDATE affiliates
  SET wallet_balance_paise = wallet_balance_paise + p_delta_paise,
      updated_at = now()
  WHERE id = p_affiliate_id
    AND wallet_balance_paise + p_delta_paise >= 0
  RETURNING wallet_balance_paise INTO new_balance;

  IF new_balance IS NULL THEN
    RAISE EXCEPTION 'Insufficient wallet balance';
  END IF;
  RETURN new_balance;
END;
$$;

REVOKE ALL ON FUNCTION adjust_affiliate_wallet(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION adjust_affiliate_wallet(uuid, integer) TO service_role;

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
