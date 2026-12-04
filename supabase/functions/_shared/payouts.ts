// Pure helpers for Cashfree UPI payouts. No I/O here so these can be unit tested.

export type PayoutEnv = 'sandbox' | 'production';

export interface CashfreePayoutConfig {
  env: PayoutEnv;
  clientId: string;
  clientSecret: string;
  /** Secret used to verify payout webhooks (falls back to the client secret, per Cashfree docs). */
  webhookSecret: string;
  /** Standard Transfers API (status lookup). */
  transfersBase: string;
  /** UPI validation + process-validated-payout endpoints. */
  upiBase: string;
}

export type PayoutConfigResult =
  | { ok: true; config: CashfreePayoutConfig }
  | { ok: false; code: 'PAYOUTS_NOT_CONFIGURED'; message: string };

/** Cashfree Payouts API version used for every call (x-api-version header). */
export const CASHFREE_PAYOUT_API_VERSION = '2024-01-01';

const HOSTS: Record<PayoutEnv, { transfersBase: string; upiBase: string }> = {
  sandbox: {
    transfersBase: 'https://sandbox.cashfree.com/payout',
    upiBase: 'https://payout-gamma.cashfree.com',
  },
  production: {
    transfersBase: 'https://api.cashfree.com/payout',
    upiBase: 'https://payout-api.cashfree.com',
  },
};

/**
 * Reads payout configuration from env values. CASHFREE_PAYOUT_ENV must be set explicitly
 * ("sandbox" or "production"); there is deliberately no default, so a missing value can never
 * send money to production by accident.
 */
export function resolvePayoutConfig(env: (name: string) => string | undefined): PayoutConfigResult {
  const notConfigured = (message: string): PayoutConfigResult => ({
    ok: false,
    code: 'PAYOUTS_NOT_CONFIGURED',
    message,
  });

  const rawEnv = (env('CASHFREE_PAYOUT_ENV') || '').trim().toLowerCase();
  if (rawEnv !== 'sandbox' && rawEnv !== 'production') {
    return notConfigured('Cashfree Payouts is not configured: set CASHFREE_PAYOUT_ENV to sandbox or production.');
  }
  const clientId = (env('CASHFREE_PAYOUT_CLIENT_ID') || '').trim();
  const clientSecret = (env('CASHFREE_PAYOUT_CLIENT_SECRET') || '').trim();
  if (!clientId || !clientSecret) {
    return notConfigured('Cashfree Payouts credentials are missing on the server.');
  }
  const webhookSecret = (env('CASHFREE_PAYOUT_WEBHOOK_SECRET') || '').trim() || clientSecret;

  const hosts = HOSTS[rawEnv as PayoutEnv];
  return {
    ok: true,
    config: {
      env: rawEnv as PayoutEnv,
      clientId,
      clientSecret,
      webhookSecret,
      transfersBase: hosts.transfersBase,
      upiBase: hosts.upiBase,
    },
  };
}

// ─── UPI handling ───────────────────────────────────────────────────────────

const UPI_PATTERN = /^[a-z0-9._-]{2,255}@[a-z]{2,64}$/;

/** Returns the normalised (lower-case, trimmed) VPA, or null when the format is invalid. */
export function normalizeUpi(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const value = raw.trim().toLowerCase();
  if (!value || value.length > 320) return null;
  return UPI_PATTERN.test(value) ? value : null;
}

/** "riya.verma@okaxis" -> "ri*****@okaxis". Never show the full handle in the UI. */
export function maskUpi(vpa: string | null | undefined): string | null {
  if (!vpa) return null;
  const at = vpa.lastIndexOf('@');
  if (at <= 0) return '***';
  const local = vpa.slice(0, at);
  const domain = vpa.slice(at);
  const visible = local.length > 2 ? local.slice(0, 2) : local.slice(0, 1);
  return `${visible}${'*'.repeat(Math.max(3, local.length - visible.length))}${domain}`;
}

/** "RIYA VERMA" -> "R**** V****". Used for the name Cashfree returns for the account holder. */
export function maskName(name: string | null | undefined): string | null {
  if (!name) return null;
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  return words.map((w) => `${w[0].toUpperCase()}****`).join(' ');
}

/** Cashfree amounts are rupees with two decimals, sent as a string. */
export function paiseToRupeesString(paise: number): string {
  if (!Number.isInteger(paise) || paise <= 0) {
    throw new Error('Amount must be a positive whole number of paise.');
  }
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  return `${rupees}.${String(rest).padStart(2, '0')}`;
}

/** Transfer ids: letters, digits and underscore only, max 40 characters (Cashfree requirement). */
export function newTransferId(prefix: 'pw' | 'vf'): string {
  const hex = crypto.randomUUID().replace(/-/g, '');
  return `${prefix}_${hex}`; // 3 + 32 = 35 characters
}

export function isValidTransferId(id: string): boolean {
  return /^[A-Za-z0-9_]{1,40}$/.test(id);
}

// ─── Status mapping ─────────────────────────────────────────────────────────

export type PayoutTarget = 'processing' | 'success' | 'failed' | 'reversed';

/**
 * Maps a Cashfree transfer status to our payout target.
 * Only SUCCESS + COMPLETED is treated as money delivered. Unknown or in-flight statuses map to
 * 'processing', so the reservation is never released by mistake.
 */
export function mapTransferStatus(status: string | null | undefined, statusCode?: string | null): PayoutTarget {
  const s = (status || '').toUpperCase();
  const code = (statusCode || '').toUpperCase();
  if (s === 'SUCCESS') return code === 'COMPLETED' ? 'success' : 'processing';
  if (s === 'REVERSED') return 'reversed';
  if (s === 'FAILED' || s === 'REJECTED' || s === 'MANUALLY_REJECTED') return 'failed';
  return 'processing';
}

/** Webhook event type -> the status we would expect from it (the status is always re-checked). */
export function mapWebhookEventType(type: string | null | undefined): PayoutTarget | 'ignore' {
  switch ((type || '').toUpperCase()) {
    case 'TRANSFER_ACKNOWLEDGED':
      return 'processing';
    case 'TRANSFER_SUCCESS':
      return 'success';
    case 'TRANSFER_FAILED':
    case 'TRANSFER_REJECTED':
      return 'failed';
    case 'TRANSFER_REVERSED':
      return 'reversed';
    default:
      return 'ignore'; // BENEFICIARY_INCIDENT, LOW_BALANCE_ALERT, CREDIT_CONFIRMATION, BULK_*
  }
}

// ─── Webhook signature ──────────────────────────────────────────────────────

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Cashfree Payouts webhook: x-webhook-signature = base64(HMAC-SHA256(x-webhook-timestamp + rawBody, secret)).
 * The raw request body must be used exactly as received.
 */
export async function verifyPayoutWebhookSignature(
  rawBody: string,
  signature: string | null,
  timestamp: string | null,
  secret: string
): Promise<boolean> {
  if (!signature || !timestamp || !secret) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signed = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(timestamp + rawBody)));
  let binary = '';
  for (const byte of signed) binary += String.fromCharCode(byte);
  return constantTimeEqual(btoa(binary), signature.trim());
}

/** Stable id for a webhook delivery: identical retries hash to the same key. */
export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// ─── Error mapping for database RPC messages ────────────────────────────────

/** Extracts a machine code such as PAYOUT_IN_PROGRESS from a Postgres error message. */
export function payoutErrorCode(message: string): string | null {
  const match = /(PAYOUT_[A-Z_]+)/.exec(message || '');
  return match ? match[1] : null;
}

/** Safe, user-facing text for a payout error code. */
export function payoutErrorMessage(code: string | null, fallback: string): string {
  switch (code) {
    case 'PAYOUT_DISABLED':
      return 'Withdrawals are not enabled yet.';
    case 'PAYOUT_SUSPENDED':
      return 'Withdrawals are paused on this account. Contact support.';
    case 'PAYOUT_UPI_NOT_VERIFIED':
      return 'Verify your UPI ID before withdrawing.';
    case 'PAYOUT_INVALID_AMOUNT':
      return 'Enter an amount greater than zero.';
    case 'PAYOUT_BELOW_MINIMUM':
      return 'The amount is below the minimum withdrawal.';
    case 'PAYOUT_ABOVE_MAXIMUM':
      return 'The amount is above the maximum withdrawal.';
    case 'PAYOUT_IN_PROGRESS':
      return 'A withdrawal is already being processed. Wait for it to finish.';
    case 'PAYOUT_RATE_LIMITED':
      return 'Too many withdrawal requests. Try again later.';
    case 'PAYOUT_INSUFFICIENT_BALANCE':
      return 'The amount is more than your available balance.';
    case 'PAYOUT_NOT_ALLOWED':
      return 'Withdrawals are not available for this account.';
    default:
      return fallback;
  }
}
