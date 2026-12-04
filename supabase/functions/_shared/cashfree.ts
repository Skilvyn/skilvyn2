export function cashfreeBaseUrl() {
  const env = (Deno.env.get('CASHFREE_ENV') || 'sandbox').toLowerCase();
  return env === 'production'
    ? 'https://api.cashfree.com'
    : 'https://sandbox.cashfree.com';
}

export function cashfreeHeaders() {
  return {
    'Content-Type': 'application/json',
    'x-client-id': Deno.env.get('CASHFREE_APP_ID') || '',
    'x-client-secret': Deno.env.get('CASHFREE_SECRET') || '',
    'x-api-version': '2023-08-01',
  };
}

export async function createCashfreeOrder(payload: {
  order_id: string;
  order_amount: number;
  order_currency: string;
  customer_details: {
    customer_id: string;
    customer_email: string;
    customer_phone: string;
  };
  order_meta?: { return_url?: string; notify_url?: string };
}) {
  const res = await fetch(`${cashfreeBaseUrl()}/pg/orders`, {
    method: 'POST',
    headers: cashfreeHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Cashfree order creation failed');
  }
  return data as {
    order_id: string;
    payment_session_id: string;
    order_status: string;
  };
}

/** Server-side verification against Cashfree Orders API */
export async function fetchCashfreeOrder(cashfreeOrderId: string) {
  const res = await fetch(
    `${cashfreeBaseUrl()}/pg/orders/${encodeURIComponent(cashfreeOrderId)}`,
    {
      method: 'GET',
      headers: cashfreeHeaders(),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Unable to verify Cashfree order');
  }
  return data as {
    order_id: string;
    order_status: string;
    order_amount: number;
    order_currency: string;
  };
}

/** Server-side payment details fetch from Cashfree */
export async function fetchCashfreeOrderPayments(cashfreeOrderId: string) {
  const res = await fetch(
    `${cashfreeBaseUrl()}/pg/orders/${encodeURIComponent(cashfreeOrderId)}/payments`,
    {
      method: 'GET',
      headers: cashfreeHeaders(),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Unable to fetch Cashfree payments');
  }
  return (Array.isArray(data) ? data : []) as Array<{
    cf_payment_id?: string | number;
    payment_status?: string;
    payment_amount?: number;
    payment_time?: string;
  }>;
}

/** Initiate full or partial refund through Cashfree PG Refunds API */
export async function createCashfreeRefund(
  cashfreeOrderId: string,
  payload: {
    refund_amount: number;
    refund_id: string;
    refund_note?: string;
  }
) {
  const res = await fetch(
    `${cashfreeBaseUrl()}/pg/orders/${encodeURIComponent(cashfreeOrderId)}/refunds`,
    {
      method: 'POST',
      headers: cashfreeHeaders(),
      body: JSON.stringify(payload),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Cashfree refund request failed');
  }
  return data as {
    cf_refund_id?: string;
    refund_id?: string;
    refund_status?: string;
    refund_amount?: number;
  };
}

// Payouts (transfers) live in ./cashfreePayouts.ts. The PG helpers above are unchanged.

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Verifies Cashfree webhook HMAC-SHA256 signature (timestamp + rawBody).
 * Supports Cashfree v3 base64 signatures and hex fallback.
 * Fails closed whenever CASHFREE_WEBHOOK_SECRET is missing.
 */
export async function verifyWebhookSignature(
  rawBody: string,
  signature: string | null,
  timestamp: string | null,
  opts?: { checkFreshness?: boolean; nowMs?: number }
): Promise<boolean> {
  const secret =
    Deno.env.get('CASHFREE_WEBHOOK_SECRET') ||
    Deno.env.get('CASHFREE_SECRET');
  if (!secret || !signature || !timestamp) return false;

  // Replay protection: reject timestamps outside a 5-minute past / 1-minute future window
  if (opts?.checkFreshness !== false) {
    const trimmed = timestamp.trim();
    if (!/^\d{10,13}$/.test(trimmed)) return false;
    const numeric = Number(trimmed);
    const tsMs = trimmed.length <= 10 ? numeric * 1000 : numeric;
    const delta = (opts?.nowMs ?? Date.now()) - tsMs;
    if (delta > 5 * 60 * 1000 || delta < -60 * 1000) return false;
  }

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signed = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(timestamp + rawBody)
  );
  const bytes = new Uint8Array(signed);

  // Cashfree PG v3 standard: base64(HMAC-SHA256(timestamp + rawBody, secret))
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const expectedBase64 = btoa(binary);

  // Hex fallback
  const expectedHex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return (
    timingSafeEqual(expectedBase64, signature) ||
    timingSafeEqual(expectedHex, signature.toLowerCase())
  );
}
