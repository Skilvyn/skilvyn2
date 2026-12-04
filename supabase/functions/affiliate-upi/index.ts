// Payout UPI management for the signed-in affiliate.
//   GET  -> masked view of the current UPI and its verification state (no full handle, no account name)
//   POST { upi_id } -> validates the format, verifies the VPA with Cashfree, then stores it.
// Writes use the service role because the browser cannot edit verification columns.
import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient, userClient } from '../_shared/supabase.ts';
import {
  maskName,
  maskUpi,
  newTransferId,
  normalizeUpi,
  payoutErrorCode,
  payoutErrorMessage,
  resolvePayoutConfig,
} from '../_shared/payouts.ts';
import { CashfreeApiError, CashfreeNetworkError, validateUpi } from '../_shared/cashfreePayouts.ts';

interface AffiliateRow {
  id: string;
  is_active: boolean;
  upi_id: string | null;
  upi_verified_vpa: string | null;
  upi_verified_at: string | null;
  upi_verified_name_masked: string | null;
}

function view(aff: AffiliateRow, cfgReady: boolean) {
  const verified =
    Boolean(aff.upi_verified_at) &&
    Boolean(aff.upi_id) &&
    normalizeUpi(aff.upi_verified_vpa) === normalizeUpi(aff.upi_id);
  return {
    upi_masked: maskUpi(aff.upi_id),
    verified,
    verified_at: verified ? aff.upi_verified_at : null,
    verified_name_masked: verified ? aff.upi_verified_name_masked : null,
    payouts_configured: cfgReady,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflightResponse(req);

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return jsonResponse({ error: 'Unauthorized' }, 401);
    const {
      data: { user },
      error: userErr,
    } = await userClient(authHeader).auth.getUser();
    if (userErr || !user) return jsonResponse({ error: 'Unauthorized' }, 401);

    const admin = adminClient();
    const { data: aff, error: affErr } = await admin
      .from('affiliates')
      .select('id, is_active, upi_id, upi_verified_vpa, upi_verified_at, upi_verified_name_masked')
      .eq('profile_id', user.id)
      .maybeSingle();
    if (affErr) throw affErr;
    if (!aff || !aff.is_active) return jsonResponse({ error: 'Affiliate account not found.' }, 404);
    const current = aff as AffiliateRow;
    const cfg = resolvePayoutConfig((name) => Deno.env.get(name));

    if (req.method === 'GET') {
      return jsonResponse(view(current, cfg.ok));
    }
    if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: 'Invalid request body.' }, 400);
    }
    const upi = normalizeUpi((body as { upi_id?: unknown })?.upi_id);
    if (!upi) {
      return jsonResponse({ error: 'Enter a valid UPI ID, for example name@bank.' }, 400);
    }

    // Same handle already verified: nothing to do.
    if (view(current, cfg.ok).verified && normalizeUpi(current.upi_id) === upi) {
      return jsonResponse({ ...view(current, cfg.ok), message: 'This UPI ID is already verified.' });
    }

    // Rate limit (database) before calling Cashfree.
    const { error: attemptErr } = await admin.rpc('record_affiliate_upi_attempt', { p_affiliate_id: current.id });
    if (attemptErr) {
      const code = payoutErrorCode(attemptErr.message);
      return jsonResponse(
        { error: payoutErrorMessage(code, 'Too many attempts. Try again later.'), code: code ?? 'PAYOUT_RATE_LIMITED' },
        429
      );
    }

    // Payouts not configured: save the handle as UNVERIFIED so the partner sees it, but no withdrawal can run.
    if (cfg.ok === false) {
      await admin
        .from('affiliates')
        .update({ upi_id: upi, updated_at: new Date().toISOString() })
        .eq('id', current.id);
      return jsonResponse({
        ...view({ ...current, upi_id: upi, upi_verified_at: null, upi_verified_vpa: null, upi_verified_name_masked: null }, false),
        message: 'UPI ID saved. Verification will complete once payouts are switched on.',
      });
    }

    const validationRef = newTransferId('vf');
    let validation;
    try {
      validation = await validateUpi(cfg.config, validationRef, upi);
    } catch (e) {
      if (e instanceof CashfreeApiError && e.status === 422) {
        // Payouts not activated at Cashfree yet: save as unverified.
        await admin
          .from('affiliates')
          .update({ upi_id: upi, updated_at: new Date().toISOString() })
          .eq('id', current.id);
        return jsonResponse({
          ...view({ ...current, upi_id: upi, upi_verified_at: null, upi_verified_vpa: null, upi_verified_name_masked: null }, false),
          message: 'UPI ID saved. Verification will complete once Cashfree Payouts is activated.',
        });
      }
      if (e instanceof CashfreeApiError && e.status >= 400 && e.status < 500) {
        return jsonResponse({ error: 'Cashfree could not verify this UPI ID. Check it and try again.' }, 422);
      }
      if (e instanceof CashfreeNetworkError || e instanceof CashfreeApiError) {
        return jsonResponse({ error: 'UPI verification is unavailable right now. Please try again shortly.' }, 503);
      }
      throw e;
    }

    if (validation.account_status !== 'VALID') {
      return jsonResponse({ error: 'Cashfree could not verify this UPI ID. Check it and try again.' }, 422);
    }

    const verifiedAt = new Date().toISOString();
    const { error: updErr } = await admin
      .from('affiliates')
      .update({
        upi_id: upi,
        upi_verified_vpa: upi,
        upi_verified_at: verifiedAt,
        upi_verified_name_masked: maskName(validation.name_at_bank),
        upi_validation_ref: validationRef,
        updated_at: verifiedAt,
      })
      .eq('id', current.id);
    if (updErr) throw updErr;

    const { data: refreshed } = await admin
      .from('affiliates')
      .select('id, is_active, upi_id, upi_verified_vpa, upi_verified_at, upi_verified_name_masked')
      .eq('id', current.id)
      .maybeSingle();
    return jsonResponse({
      ...view((refreshed ?? current) as AffiliateRow, true),
      message: 'UPI ID verified.',
    });
  } catch (e) {
    console.error('affiliate-upi failed', e instanceof Error ? e.name : 'unknown');
    return jsonResponse({ error: 'UPI could not be saved. Please try again.' }, 500);
  }
});
