// Partner-side payout API. The browser never talks to Cashfree: it calls Supabase RPCs (read-only
// balances) and Edge Functions (withdraw / UPI verification). Money rules live on the server.
import { supabase } from '../lib/supabase';
import type { AffiliateLedgerRow, PayoutRequest } from '../lib/course.types';

export interface PayoutConfig {
  payouts_enabled: boolean;
  min_withdrawal_paise: number;
  max_withdrawal_paise: number;
}

/** Buckets derived from the ledger (never edited directly). All paise. */
export interface WalletBuckets {
  earned_paise: number;
  available_paise: number;
  reserved_paise: number;
  paid_paise: number;
  receivable_paise: number;
  pending_paise: number;
}

export interface UpiView {
  upi_masked: string | null;
  verified: boolean;
  verified_at: string | null;
  verified_name_masked: string | null;
  payouts_configured: boolean;
  message?: string;
}

export interface WithdrawalResult {
  payout_request_id: string;
  status: string;
  message: string;
}

export class PayoutApiError extends Error {
  code: string | null;
  constructor(message: string, code: string | null) {
    super(message);
    this.name = 'PayoutApiError';
    this.code = code;
  }
}

/** supabase-js hides the response body on non-2xx; read the JSON error our functions return. */
async function toApiError(error: unknown, fallback: string): Promise<PayoutApiError> {
  const context = (error as { context?: Response } | null)?.context;
  if (context && typeof context.json === 'function') {
    try {
      const body = (await context.json()) as { error?: string; code?: string };
      return new PayoutApiError(body.error || fallback, body.code ?? null);
    } catch {
      // fall through
    }
  }
  return new PayoutApiError(error instanceof Error ? error.message : fallback, null);
}

export async function fetchPayoutConfig(): Promise<PayoutConfig> {
  const { data, error } = await supabase.rpc('get_affiliate_payout_config');
  if (error) throw error;
  const row = (data ?? {}) as Partial<PayoutConfig>;
  return {
    payouts_enabled: row.payouts_enabled === true,
    min_withdrawal_paise: Number(row.min_withdrawal_paise ?? 10000),
    max_withdrawal_paise: Number(row.max_withdrawal_paise ?? 5000000),
  };
}

export async function fetchMyWallet(): Promise<WalletBuckets | null> {
  const { data, error } = await supabase.rpc('my_affiliate_wallet');
  if (error) throw error;
  if (!data) return null;
  const w = data as Record<string, number>;
  return {
    earned_paise: Number(w.earned_paise ?? 0),
    available_paise: Number(w.available_paise ?? 0),
    reserved_paise: Number(w.reserved_paise ?? 0),
    paid_paise: Number(w.paid_paise ?? 0),
    receivable_paise: Number(w.receivable_paise ?? 0),
    pending_paise: Number(w.pending_paise ?? 0),
  };
}

export async function fetchMyPayouts(affiliateId: string): Promise<PayoutRequest[]> {
  const { data, error } = await supabase
    .from('payout_requests')
    .select(
      'id, affiliate_id, amount_paise, cashfree_transfer_id, cf_utr, cf_status, cf_status_code, status_description, payee_vpa, status, failure_reason, submitted_at, completed_at, failed_at, reversed_at, created_at, updated_at'
    )
    .eq('affiliate_id', affiliateId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as PayoutRequest[];
}

export async function fetchMyLedger(affiliateId: string): Promise<AffiliateLedgerRow[]> {
  const { data, error } = await supabase
    .from('affiliate_wallet_ledger')
    .select('*')
    .eq('affiliate_id', affiliateId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as AffiliateLedgerRow[];
}

/** Withdraw. Only the amount is sent; the server pays the verified UPI and checks every rule. */
export async function requestWithdrawal(amountPaise: number): Promise<WithdrawalResult> {
  const { data, error } = await supabase.functions.invoke('request-payout', {
    body: { amount_paise: amountPaise },
  });
  if (error) throw await toApiError(error, 'Withdrawal could not be completed.');
  return data as WithdrawalResult;
}

export async function fetchUpiView(): Promise<UpiView> {
  const { data, error } = await supabase.functions.invoke('affiliate-upi', { method: 'GET' });
  if (error) throw await toApiError(error, 'Unable to load payout UPI.');
  return data as UpiView;
}

export async function saveUpi(upiId: string): Promise<UpiView> {
  const { data, error } = await supabase.functions.invoke('affiliate-upi', {
    body: { upi_id: upiId },
  });
  if (error) throw await toApiError(error, 'UPI ID could not be saved.');
  return data as UpiView;
}

/** Status text shown to the partner for each payout state. */
export function payoutStatusLabel(status: string): string {
  switch (status) {
    case 'requested':
      return 'Submitted';
    case 'processing':
      return 'Processing';
    case 'success':
      return 'Transferred';
    case 'failed':
      return 'Failed';
    case 'reversed':
      return 'Reversed';
    default:
      return status;
  }
}

export function payoutStatusMessage(status: string): string {
  switch (status) {
    case 'requested':
      return 'Submitted. We are confirming the status with the bank.';
    case 'processing':
      return 'Processing. The transfer is with the bank.';
    case 'success':
      return 'Transferred to your UPI ID.';
    case 'failed':
      return 'Failed. The amount has been returned to your available balance.';
    case 'reversed':
      return 'Reversed by the bank. The amount has been returned to your available balance.';
    default:
      return '';
  }
}

/** Shows only the first characters of a VPA, e.g. "ri********@okaxis". */
export function maskVpaForDisplay(vpa: string | null | undefined): string {
  if (!vpa) return '—';
  const at = vpa.lastIndexOf('@');
  if (at <= 0) return '***';
  const local = vpa.slice(0, at);
  const visible = local.length > 2 ? local.slice(0, 2) : local.slice(0, 1);
  return `${visible}${'*'.repeat(Math.max(3, local.length - visible.length))}${vpa.slice(at)}`;
}

/** Human label and sign for a ledger row, based on what changed in the wallet. */
export function ledgerRowDisplay(row: AffiliateLedgerRow): { label: string; amountPaise: number; tone: 'in' | 'out' | 'neutral' } {
  const available = row.available_delta_paise;
  switch (row.entry_type) {
    case 'commission_credited':
      return { label: 'Commission credited', amountPaise: row.earned_delta_paise, tone: 'in' };
    case 'commission_reversed':
      return {
        label: 'Commission reversed (order refunded)',
        amountPaise: available !== 0 ? available : row.earned_delta_paise,
        tone: 'out',
      };
    case 'payout_reserved':
      return { label: 'Withdrawal requested (held until confirmed)', amountPaise: -row.reserved_delta_paise, tone: 'out' };
    case 'payout_released':
      return { label: 'Withdrawal failed, balance restored', amountPaise: available, tone: 'in' };
    case 'payout_paid':
      return { label: 'Withdrawal transferred to your UPI', amountPaise: row.paid_delta_paise, tone: 'neutral' };
    case 'payout_reversed':
      return { label: 'Withdrawal reversed, balance restored', amountPaise: available, tone: 'in' };
    case 'admin_adjustment':
      return {
        label: row.note || 'Adjustment by Skilvyn',
        amountPaise: available !== 0 ? available : row.earned_delta_paise,
        tone: (available !== 0 ? available : row.earned_delta_paise) >= 0 ? 'in' : 'out',
      };
    default:
      return { label: row.note || row.entry_type, amountPaise: available, tone: 'neutral' };
  }
}
