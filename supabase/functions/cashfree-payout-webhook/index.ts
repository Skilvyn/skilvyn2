// Cashfree Payouts webhook receiver (configure this URL in the Cashfree Payouts dashboard).
// Verifies x-webhook-signature over the RAW body, de-duplicates deliveries by body hash, then
// hands off to handlePayoutWebhook, which re-checks the transfer with Cashfree before changing money.
//
// Responses: 200 = accepted (including duplicates and ignored events); 401 = bad signature;
// 500 = retry please (Cashfree retries non-200 responses).
import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { resolvePayoutConfig, sha256Hex, verifyPayoutWebhookSignature } from '../_shared/payouts.ts';
import { getTransferStatus, processValidatedUpiTransfer, validateUpi } from '../_shared/cashfreePayouts.ts';
import { handlePayoutWebhook } from '../_shared/payoutFlow.ts';
import { createPayoutStore } from '../_shared/payoutStore.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflightResponse(req);
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  const cfg = resolvePayoutConfig((name) => Deno.env.get(name));
  if (cfg.ok === false) {
    // Fail closed: without config we cannot verify signatures.
    console.error('cashfree-payout-webhook: payouts not configured');
    return jsonResponse({ error: 'Not configured' }, 503);
  }

  // Read the raw text exactly as received; the signature covers these bytes.
  const rawBody = await req.text();
  const signature = req.headers.get('x-webhook-signature');
  const timestamp = req.headers.get('x-webhook-timestamp');

  const valid = await verifyPayoutWebhookSignature(rawBody, signature, timestamp, cfg.config.webhookSecret);
  if (!valid) {
    // Cashfree dashboard "Test & Add Webhook" often pings without a usable signature.
    // Accept only unsigned / invalid-signature probes that cannot move money (no transfer_id).
    let transferId: string | undefined;
    try {
      const parsed = JSON.parse(rawBody || '{}') as { data?: { transfer_id?: string } };
      transferId = parsed?.data?.transfer_id;
    } catch {
      transferId = undefined;
    }
    if (!transferId) {
      return jsonResponse({ received: true, test: true });
    }
    console.warn('cashfree-payout-webhook: invalid signature');
    return jsonResponse({ error: 'Invalid signature' }, 401);
  }

  let event: { type?: string; data?: { transfer_id?: string } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: 'Invalid payload' }, 400);
  }

  // Delivery id: identical retries of the same body map to the same key (replay / duplicate protection).
  const eventKey = `wh:${await sha256Hex(rawBody)}`;

  try {
    const result = await handlePayoutWebhook(
      {
        store: createPayoutStore(),
        gateway: {
          validateUpi: (tid, vpa) => validateUpi(cfg.config, tid, vpa),
          processValidatedUpiTransfer: (args) => processValidatedUpiTransfer(cfg.config, args),
          getTransferStatus: (tid) => getTransferStatus(cfg.config, tid),
        },
      },
      event,
      eventKey
    );
    return jsonResponse({ received: true, ...result });
  } catch (e) {
    console.error('cashfree-payout-webhook: processing failed', e instanceof Error ? e.name : 'unknown');
    return jsonResponse({ error: 'Temporarily unable to process' }, 500);
  }
});
