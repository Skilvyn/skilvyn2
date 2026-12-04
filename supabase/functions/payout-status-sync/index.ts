// Resolves payouts that are still 'requested' or 'processing' by asking Cashfree directly.
// Callers: a scheduled job (Authorization: Bearer <service role key>) or an administrator.
// Body (optional): { payout_id?: string }
import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient, userClient } from '../_shared/supabase.ts';
import { resolvePayoutConfig } from '../_shared/payouts.ts';
import { getTransferStatus, processValidatedUpiTransfer, validateUpi } from '../_shared/cashfreePayouts.ts';
import { syncPayout } from '../_shared/payoutFlow.ts';
import { createPayoutStore, listUnresolvedPayouts } from '../_shared/payoutStore.ts';

async function isAuthorised(authHeader: string | null): Promise<boolean> {
  if (!authHeader) return false;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if (serviceKey && authHeader === `Bearer ${serviceKey}`) return true;

  const {
    data: { user },
  } = await userClient(authHeader).auth.getUser();
  if (!user) return false;
  const { data: profile } = await adminClient()
    .from('profiles')
    .select('role, is_active')
    .eq('id', user.id)
    .maybeSingle();
  return Boolean(profile?.is_active) && ['admin', 'super_admin'].includes(String(profile?.role));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflightResponse(req);
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  try {
    if (!(await isAuthorised(req.headers.get('Authorization')))) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const cfg = resolvePayoutConfig((name) => Deno.env.get(name));
    if (cfg.ok === false) return jsonResponse({ error: cfg.message, code: cfg.code }, 503);

    let payoutId: string | null = null;
    try {
      const body = await req.json();
      if (typeof body?.payout_id === 'string') payoutId = body.payout_id;
    } catch {
      // empty body is fine
    }

    const admin = adminClient();
    let payouts;
    if (payoutId) {
      const { data, error } = await admin
        .from('payout_requests')
        .select('id, affiliate_id, status, cashfree_transfer_id')
        .eq('id', payoutId)
        .maybeSingle();
      if (error) throw error;
      payouts = data ? [data] : [];
    } else {
      payouts = await listUnresolvedPayouts();
    }

    const deps = {
      store: createPayoutStore(),
      gateway: {
        validateUpi: (tid: string, vpa: string) => validateUpi(cfg.config, tid, vpa),
        processValidatedUpiTransfer: (args: { transferId: string; amountPaise: number; transferToken: string }) =>
          processValidatedUpiTransfer(cfg.config, args),
        getTransferStatus: (tid: string) => getTransferStatus(cfg.config, tid),
      },
    };

    const results: Array<{ payout_id: string; outcome: string; status: string }> = [];
    for (const payout of payouts) {
      try {
        const r = await syncPayout(deps, payout, payoutId ? 'admin_sync' : 'sweeper');
        results.push({ payout_id: payout.id, outcome: r.outcome, status: r.status });
      } catch (e) {
        console.error('payout-status-sync: item failed', e instanceof Error ? e.name : 'unknown');
        results.push({ payout_id: payout.id, outcome: 'lookup_failed', status: payout.status });
      }
    }

    return jsonResponse({ checked: results.length, results });
  } catch (e) {
    console.error('payout-status-sync failed', e instanceof Error ? e.name : 'unknown');
    return jsonResponse({ error: 'Status sync failed' }, 500);
  }
});
