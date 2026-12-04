// Administrator endpoint for affiliate payouts. Admin/super_admin only (checked on every request).
// POST { action, ...fields }. Fields are whitelisted per action (no mass assignment).
//
//   overview                     settings, recent payouts (masked UPI), reconciliation, suspended partners
//   update_settings              { payouts_enabled?, min_withdrawal_paise?, max_withdrawal_paise? }
//   set_suspension               { affiliate_id, suspended, reason? }
//   adjust_wallet                { affiliate_id, amount_paise, reason }   (auditable ledger entry)
//   reconcile                    run the ledger reconciliation
//   sync_payout                  { payout_id }   ask Cashfree for the current status
//   resolve_unsent               { payout_id, reason }   only when Cashfree confirms no transfer exists
//
// Payout statuses are never set directly: they only change through the state machine.
import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient, userClient } from '../_shared/supabase.ts';
import { maskUpi, payoutErrorCode, payoutErrorMessage, resolvePayoutConfig } from '../_shared/payouts.ts';
import { getTransferStatus, processValidatedUpiTransfer, validateUpi } from '../_shared/cashfreePayouts.ts';
import { syncPayout } from '../_shared/payoutFlow.ts';
import { createPayoutStore } from '../_shared/payoutStore.ts';

const MIN_FLOOR_PAISE = 100; // ₹1, the database also enforces this

function intOrNull(v: unknown): number | null {
  return typeof v === 'number' && Number.isSafeInteger(v) ? v : null;
}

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

    const admin = adminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('id, role, is_active')
      .eq('id', user.id)
      .maybeSingle();
    if (!profile || !profile.is_active || !['admin', 'super_admin'].includes(String(profile.role))) {
      return jsonResponse({ error: 'Administrator privileges required' }, 403);
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) ?? {};
    } catch {
      return jsonResponse({ error: 'Invalid request body.' }, 400);
    }
    const action = typeof body.action === 'string' ? body.action : '';
    const cfg = resolvePayoutConfig((name) => Deno.env.get(name));

    const audit = (act: string, entityType: string, entityId: string, details: Record<string, unknown>) =>
      admin.from('financial_audit_log').insert({
        actor_profile_id: profile.id,
        action: act,
        entity_type: entityType,
        entity_id: entityId,
        details,
      });

    if (action === 'overview') {
      const [settings, payouts, recon, suspended, allAffiliates] = await Promise.all([
        admin.from('affiliate_payout_settings').select('*').eq('id', 1).maybeSingle(),
        admin
          .from('payout_requests')
          .select('id, affiliate_id, amount_paise, status, cashfree_transfer_id, cf_utr, cf_status, cf_status_code, status_description, failure_reason, review_required, legacy_unverified, payee_vpa, created_at, updated_at, completed_at')
          .order('created_at', { ascending: false })
          .limit(200),
        admin.rpc('reconcile_affiliate_wallets'),
        admin
          .from('affiliates')
          .select('id, full_name, referral_code, payout_suspended, payout_suspended_reason, wallet_balance_paise')
          .order('created_at', { ascending: false })
          .limit(300),
      ]);
      if (settings.error) throw settings.error;
      if (payouts.error) throw payouts.error;
      if (allAffiliates.error) throw allAffiliates.error;

      const affIds = [...new Set((payouts.data ?? []).map((p) => p.affiliate_id))];
      const { data: affs } = affIds.length
        ? await admin.from('affiliates').select('id, full_name, referral_code').in('id', affIds)
        : { data: [] as Array<{ id: string; full_name: string; referral_code: string }> };
      const nameById = new Map<string, { full_name: string | null; referral_code: string | null }>();
      for (const a of affs ?? []) nameById.set(a.id, a);

      return jsonResponse({
        cashfree: {
          configured: cfg.ok === true,
          environment: cfg.ok === true ? cfg.config.env : null,
          message: cfg.ok === false ? cfg.message : null,
        },
        settings: settings.data,
        payouts: (payouts.data ?? []).map((p) => {
          const a = nameById.get(p.affiliate_id);
          const { payee_vpa, ...rest } = p;
          return {
            ...rest,
            affiliate_name: a?.full_name ?? null,
            referral_code: a?.referral_code ?? null,
            payee_masked: maskUpi(payee_vpa),
          };
        }),
        reconciliation: recon.error ? { error: recon.error.message } : recon.data,
        suspended_affiliates: (allAffiliates.data ?? [])
          .filter((a) => a.payout_suspended)
          .map((a) => ({ id: a.id, full_name: a.full_name, payout_suspended_reason: a.payout_suspended_reason })),
        affiliates: allAffiliates.data ?? [],
      });
    }

    if (action === 'update_settings') {
      const patch: Record<string, unknown> = {};
      if (typeof body.payouts_enabled === 'boolean') patch.payouts_enabled = body.payouts_enabled;
      if (body.min_withdrawal_paise !== undefined) {
        const v = intOrNull(body.min_withdrawal_paise);
        if (v === null || v < MIN_FLOOR_PAISE) return jsonResponse({ error: 'Minimum withdrawal must be at least ₹1.' }, 400);
        patch.min_withdrawal_paise = v;
      }
      if (body.max_withdrawal_paise !== undefined) {
        const v = intOrNull(body.max_withdrawal_paise);
        if (v === null || v < MIN_FLOOR_PAISE) return jsonResponse({ error: 'Maximum withdrawal must be at least ₹1.' }, 400);
        patch.max_withdrawal_paise = v;
      }
      if (Object.keys(patch).length === 0) return jsonResponse({ error: 'Nothing to update.' }, 400);

      if (patch.payouts_enabled === true && cfg.ok === false) {
        return jsonResponse({ error: cfg.message, code: cfg.code }, 409);
      }
      if (patch.payouts_enabled === true && cfg.ok === true && cfg.config.env === 'production') {
        // Enabling live payouts is an explicit, audited decision.
        if (body.confirm_production !== true) {
          return jsonResponse({ error: 'Confirm enabling LIVE payouts (confirm_production: true).', code: 'CONFIRM_REQUIRED' }, 409);
        }
      }

      const { error } = await admin
        .from('affiliate_payout_settings')
        .update({ ...patch, updated_at: new Date().toISOString(), updated_by: profile.id })
        .eq('id', 1);
      if (error) return jsonResponse({ error: error.message }, 400); // DB checks (min/max ordering)
      await audit('affiliate_payout_settings_updated', 'affiliate_payout_settings', '1', patch);
      return jsonResponse({ ok: true });
    }

    if (action === 'set_suspension') {
      const affiliateId = typeof body.affiliate_id === 'string' ? body.affiliate_id : '';
      const suspended = body.suspended === true;
      const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : '';
      if (!affiliateId) return jsonResponse({ error: 'affiliate_id is required.' }, 400);
      if (suspended && reason.length < 5) return jsonResponse({ error: 'Give a reason (at least 5 characters).' }, 400);
      const { error } = await admin
        .from('affiliates')
        .update({
          payout_suspended: suspended,
          payout_suspended_reason: suspended ? reason : null,
          payout_suspended_at: suspended ? new Date().toISOString() : null,
        })
        .eq('id', affiliateId);
      if (error) return jsonResponse({ error: error.message }, 400);
      await audit(suspended ? 'affiliate_payouts_suspended' : 'affiliate_payouts_restored', 'affiliate', affiliateId, { reason });
      return jsonResponse({ ok: true });
    }

    if (action === 'adjust_wallet') {
      const affiliateId = typeof body.affiliate_id === 'string' ? body.affiliate_id : '';
      const amount = intOrNull(body.amount_paise);
      const reason = typeof body.reason === 'string' ? body.reason : '';
      if (!affiliateId || amount === null || amount === 0) {
        return jsonResponse({ error: 'affiliate_id and a non-zero amount_paise are required.' }, 400);
      }
      const { data, error } = await admin.rpc('admin_adjust_affiliate_wallet', {
        p_affiliate_id: affiliateId,
        p_amount_paise: amount,
        p_reason: reason,
        p_actor: profile.id,
      });
      if (error) return jsonResponse({ error: error.message }, 400);
      return jsonResponse({ ok: true, ...(data as object) });
    }

    if (action === 'reconcile') {
      const { data, error } = await admin.rpc('reconcile_affiliate_wallets');
      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse({ issues: data ?? [] });
    }

    if (action === 'sync_payout' || action === 'resolve_unsent') {
      if (cfg.ok === false) return jsonResponse({ error: cfg.message, code: cfg.code }, 503);
      const payoutId = typeof body.payout_id === 'string' ? body.payout_id : '';
      if (!payoutId) return jsonResponse({ error: 'payout_id is required.' }, 400);
      const { data: payout, error } = await admin
        .from('payout_requests')
        .select('id, affiliate_id, status, cashfree_transfer_id')
        .eq('id', payoutId)
        .maybeSingle();
      if (error) throw error;
      if (!payout) return jsonResponse({ error: 'Payout not found.' }, 404);

      const deps = {
        store: createPayoutStore(),
        gateway: {
          validateUpi: (tid: string, vpa: string) => validateUpi(cfg.config, tid, vpa),
          processValidatedUpiTransfer: (args: { transferId: string; amountPaise: number; transferToken: string }) =>
            processValidatedUpiTransfer(cfg.config, args),
          getTransferStatus: (tid: string) => getTransferStatus(cfg.config, tid),
        },
      };

      if (action === 'sync_payout') {
        const result = await syncPayout(deps, payout, 'admin_sync');
        await audit('payout_status_synced', 'payout_request', payoutId, { result });
        return jsonResponse({ ok: true, ...result });
      }

      // resolve_unsent: only if Cashfree has no record of this transfer at all.
      const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : '';
      if (reason.length < 10) return jsonResponse({ error: 'Give a reason (at least 10 characters).' }, 400);
      if (!['requested', 'processing'].includes(payout.status)) {
        return jsonResponse({ error: 'Only unresolved payouts can be resolved.' }, 409);
      }
      const looked = payout.cashfree_transfer_id ? await getTransferStatus(cfg.config, payout.cashfree_transfer_id) : null;
      if (looked) {
        return jsonResponse({ error: 'Cashfree has a record of this transfer. Use sync instead.' }, 409);
      }
      const result = await deps.store.applyStatus({
        payoutId,
        target: 'failed',
        source: 'admin_sync',
        eventKey: `admin_unsent:${payoutId}`,
        failureReason: `admin_resolved: ${reason}`,
        description: 'Confirmed not sent to the bank by an administrator.',
      });
      await audit('payout_resolved_unsent', 'payout_request', payoutId, { reason, result });
      return jsonResponse({ ok: true, ...result });
    }

    return jsonResponse({ error: 'Unknown action.' }, 400);
  } catch (e) {
    const code = payoutErrorCode(e instanceof Error ? e.message : '');
    if (code) return jsonResponse({ error: payoutErrorMessage(code, 'Request refused.'), code }, 400);
    console.error('admin-payouts failed', e instanceof Error ? e.name : 'unknown');
    return jsonResponse({ error: 'Request failed. Please try again.' }, 500);
  }
});
