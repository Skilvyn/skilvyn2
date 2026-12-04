// POST /functions/v1/request-payout  { amount_paise: number }
// The payee UPI is never taken from the client: it is the verified UPI stored on the affiliate.
import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient, userClient } from '../_shared/supabase.ts';
import { resolvePayoutConfig, newTransferId, payoutErrorCode, payoutErrorMessage, normalizeUpi } from '../_shared/payouts.ts';
import { getTransferStatus, processValidatedUpiTransfer, validateUpi } from '../_shared/cashfreePayouts.ts';
import { runWithdrawal } from '../_shared/payoutFlow.ts';
import { createPayoutStore } from '../_shared/payoutStore.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflightResponse(req);
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return jsonResponse({ error: 'Unauthorized' }, 401);

    const {
      data: { user },
      error: userErr,
    } = await userClient(authHeader).auth.getUser();
    if (userErr || !user) return jsonResponse({ error: 'Unauthorized' }, 401);

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: 'Invalid request body.' }, 400);
    }
    const amountRaw = (body as { amount_paise?: unknown })?.amount_paise;
    const amountPaise = typeof amountRaw === 'number' ? amountRaw : Number.NaN;
    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
      return jsonResponse({ error: 'Enter an amount greater than zero.', code: 'PAYOUT_INVALID_AMOUNT' }, 400);
    }

    // Configuration is checked before anything is reserved.
    const cfg = resolvePayoutConfig((name) => Deno.env.get(name));
    if (cfg.ok === false) {
      return jsonResponse({ error: cfg.message, code: cfg.code }, 503);
    }

    const admin = adminClient();
    const { data: aff, error: affErr } = await admin
      .from('affiliates')
      .select('id, is_active, upi_id, upi_verified_vpa, upi_verified_at')
      .eq('profile_id', user.id)
      .maybeSingle();
    if (affErr) throw affErr;
    if (!aff || !aff.is_active) return jsonResponse({ error: 'Affiliate account not found.' }, 404);

    const verifiedVpa = normalizeUpi(aff.upi_verified_vpa);
    if (!aff.upi_verified_at || !verifiedVpa || normalizeUpi(aff.upi_id) !== verifiedVpa) {
      return jsonResponse(
        { error: 'Verify your UPI ID before withdrawing.', code: 'PAYOUT_UPI_NOT_VERIFIED' },
        400
      );
    }

    const transferId = newTransferId('pw');
    const gateway = {
      validateUpi: (tid: string, vpa: string) => validateUpi(cfg.config, tid, vpa),
      processValidatedUpiTransfer: (args: { transferId: string; amountPaise: number; transferToken: string }) =>
        processValidatedUpiTransfer(cfg.config, args),
      getTransferStatus: (tid: string) => getTransferStatus(cfg.config, tid),
    };

    try {
      const outcome = await runWithdrawal(
        { store: createPayoutStore(), gateway },
        { affiliateId: aff.id, amountPaise, payeeVpa: verifiedVpa, transferId }
      );
      return jsonResponse({
        payout_request_id: outcome.payoutId,
        status: outcome.status,
        message: outcome.message,
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      const code = payoutErrorCode(message);
      if (code) {
        const status = code === 'PAYOUT_RATE_LIMITED' || code === 'PAYOUT_IN_PROGRESS' ? 429 : 400;
        return jsonResponse({ error: payoutErrorMessage(code, 'Withdrawal not allowed.'), code }, status);
      }
      throw e;
    }
  } catch (e) {
    // Never return internal details or secrets to the browser.
    console.error('request-payout failed', e instanceof Error ? e.name : 'unknown');
    return jsonResponse({ error: 'Withdrawal could not be completed. Please try again.', code: 'PAYOUT_INTERNAL' }, 500);
  }
});
