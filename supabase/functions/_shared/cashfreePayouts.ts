// Cashfree Payouts client (UPI VPA only). Server-side only: never import this from the browser.
//
// Endpoints (Cashfree Payouts, API version 2024-01-01):
//   POST {upiBase}/payout/validatePayout        validate a VPA, returns a single-use transfer_token
//   POST {upiBase}/payout/transfers             process a validated payout (transfer_mode "upi")
//   GET  {transfersBase}/transfers?transfer_id= status lookup (trusted source for success)
//
// Known gaps to confirm in the Cashfree sandbox before go-live (see the setup guide):
//   - Exact success/error body shapes beyond the fields read below.
//   - Format of x-webhook-timestamp (handled in payouts.ts without assuming a format).

import {
  CASHFREE_PAYOUT_API_VERSION,
  type CashfreePayoutConfig,
  paiseToRupeesString,
} from './payouts.ts';

export class CashfreeApiError extends Error {
  status: number;
  code: string | null;
  constructor(status: number, code: string | null, message: string) {
    super(message);
    this.name = 'CashfreeApiError';
    this.status = status;
    this.code = code;
  }
}

export class CashfreeNetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CashfreeNetworkError';
  }
}

export interface UpiValidation {
  transfer_token: string;
  account_status: string; // VALID | INVALID
  name_at_bank?: string | null;
  vpa?: string | null;
}

export interface TransferResult {
  transfer_id?: string;
  cf_transfer_id?: string | null;
  status?: string | null;
  status_code?: string | null;
  status_description?: string | null;
  transfer_utr?: string | null;
}

const REQUEST_TIMEOUT_MS = 15000;

async function call(
  config: CashfreePayoutConfig,
  method: 'GET' | 'POST',
  url: string,
  body?: unknown
): Promise<{ status: number; data: any }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': config.clientId,
        'x-client-secret': config.clientSecret,
        'x-api-version': CASHFREE_PAYOUT_API_VERSION,
        'x-request-id': crypto.randomUUID(),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { message: 'Non-JSON response from Cashfree' };
    }
    return { status: res.status, data };
  } catch (e) {
    // Timeouts and connection failures: the outcome at Cashfree is unknown.
    throw new CashfreeNetworkError(e instanceof Error ? e.message : 'Cashfree request failed');
  } finally {
    clearTimeout(timer);
  }
}

function assertOk(status: number, data: any): void {
  if (status >= 200 && status < 300) return;
  const code = typeof data?.code === 'string' ? data.code : typeof data?.error_code === 'string' ? data.error_code : null;
  const message = typeof data?.message === 'string' ? data.message : `Cashfree returned HTTP ${status}`;
  throw new CashfreeApiError(status, code, message);
}

/** Validates a UPI VPA before any money moves. Returns the single-use transfer_token. */
export async function validateUpi(
  config: CashfreePayoutConfig,
  transferId: string,
  vpa: string
): Promise<UpiValidation> {
  const { status, data } = await call(config, 'POST', `${config.upiBase}/payout/validatePayout`, {
    transfer_id: transferId,
    vpa,
  });
  assertOk(status, data);
  return {
    transfer_token: String(data?.transfer_token ?? ''),
    account_status: String(data?.account_status ?? 'INVALID'),
    name_at_bank: typeof data?.name_at_bank === 'string' ? data.name_at_bank : null,
    vpa: typeof data?.vpa === 'string' ? data.vpa : null,
  };
}

/** Processes a validated payout. The response is NOT treated as final; callers confirm via lookup. */
export async function processValidatedUpiTransfer(
  config: CashfreePayoutConfig,
  args: { transferId: string; amountPaise: number; transferToken: string; remarks?: string }
): Promise<TransferResult> {
  const { status, data } = await call(config, 'POST', `${config.upiBase}/payout/transfers`, {
    transfer_amount: paiseToRupeesString(args.amountPaise),
    transfer_id: args.transferId,
    transfer_mode: 'upi',
    transfer_token: args.transferToken,
    transfer_remarks: (args.remarks || 'Skilvyn affiliate withdrawal').slice(0, 50),
  });
  assertOk(status, data);
  return pickTransfer(data);
}

/**
 * Status lookup by our transfer_id. Returns null when Cashfree has no such transfer (HTTP 404),
 * which tells the caller the transfer was never created.
 */
export async function getTransferStatus(config: CashfreePayoutConfig, transferId: string): Promise<TransferResult | null> {
  const url = `${config.transfersBase}/transfers?transfer_id=${encodeURIComponent(transferId)}`;
  const { status, data } = await call(config, 'GET', url);
  if (status === 404) return null;
  assertOk(status, data);
  return pickTransfer(data);
}

function pickTransfer(data: any): TransferResult {
  return {
    transfer_id: typeof data?.transfer_id === 'string' ? data.transfer_id : undefined,
    cf_transfer_id: data?.cf_transfer_id != null ? String(data.cf_transfer_id) : null,
    status: typeof data?.status === 'string' ? data.status : null,
    status_code: typeof data?.status_code === 'string' ? data.status_code : null,
    status_description: typeof data?.status_description === 'string' ? data.status_description : null,
    transfer_utr: typeof data?.transfer_utr === 'string' ? data.transfer_utr : null,
  };
}
