// Database adapter for payoutFlow.ts. Uses the service-role client; all money movement happens in
// SQL functions (request_affiliate_payout, apply_affiliate_payout_status).
import { adminClient } from './supabase.ts';
import type { PayoutRow, PayoutStore, StatusSource } from './payoutFlow.ts';
import type { PayoutTarget } from './payouts.ts';

export function createPayoutStore(): PayoutStore {
  const admin = adminClient();

  return {
    async requestPayout({ affiliateId, amountPaise, transferId, payeeVpa }) {
      const { data, error } = await admin.rpc('request_affiliate_payout', {
        p_affiliate_id: affiliateId,
        p_amount_paise: amountPaise,
        p_transfer_id: transferId,
        p_payee_vpa: payeeVpa,
      });
      if (error) throw new Error(error.message);
      return String(data);
    },

    async applyStatus(args) {
      const { data, error } = await admin.rpc('apply_affiliate_payout_status', {
        p_payout_id: args.payoutId,
        p_target: args.target as PayoutTarget,
        p_source: args.source as StatusSource,
        p_event_key: args.eventKey,
        p_cf_transfer_id: args.cfTransferId ?? null,
        p_cf_utr: args.cfUtr ?? null,
        p_cf_status: args.cfStatus ?? null,
        p_cf_status_code: args.cfStatusCode ?? null,
        p_status_description: args.description ?? null,
        p_failure_reason: args.failureReason ?? null,
      });
      if (error) throw new Error(error.message);
      const row = (data ?? {}) as { outcome?: string; status?: string };
      return { outcome: row.outcome ?? 'unknown', status: row.status ?? 'unknown' };
    },

    async findPayoutByTransferId(transferId) {
      const { data, error } = await admin
        .from('payout_requests')
        .select('id, affiliate_id, status, cashfree_transfer_id')
        .eq('cashfree_transfer_id', transferId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return (data as PayoutRow | null) ?? null;
    },
  };
}

/** Payouts still waiting for a final answer, oldest first. */
export async function listUnresolvedPayouts(limit = 50): Promise<PayoutRow[]> {
  const admin = adminClient();
  const cutoff = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { data, error } = await admin
    .from('payout_requests')
    .select('id, affiliate_id, status, cashfree_transfer_id')
    .in('status', ['requested', 'processing'])
    .lt('created_at', cutoff)
    .order('created_at', { ascending: true })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as PayoutRow[];
}
