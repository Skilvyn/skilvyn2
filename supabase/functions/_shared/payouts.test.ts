/// <reference lib="deno.ns" />
// Unit tests for pure payout helpers. Run: deno test supabase/functions/_shared/payouts.test.ts
import { assert, assertEquals, assertFalse, assertThrows } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  maskName,
  maskUpi,
  mapTransferStatus,
  mapWebhookEventType,
  newTransferId,
  isValidTransferId,
  normalizeUpi,
  paiseToRupeesString,
  payoutErrorCode,
  resolvePayoutConfig,
  sha256Hex,
  verifyPayoutWebhookSignature,
} from './payouts.ts';

const env = (values: Record<string, string>) => (name: string) => values[name];

Deno.test('config: sandbox resolves sandbox hosts', () => {
  const r = resolvePayoutConfig(
    env({ CASHFREE_PAYOUT_ENV: 'sandbox', CASHFREE_PAYOUT_CLIENT_ID: 'id', CASHFREE_PAYOUT_CLIENT_SECRET: 'sec' })
  );
  assert(r.ok);
  assertEquals(r.config.transfersBase, 'https://sandbox.cashfree.com/payout');
  assertEquals(r.config.upiBase, 'https://payout-gamma.cashfree.com');
  assertEquals(r.config.webhookSecret, 'sec', 'webhook secret falls back to client secret');
});

Deno.test('config: production resolves production hosts and separate webhook secret', () => {
  const r = resolvePayoutConfig(
    env({
      CASHFREE_PAYOUT_ENV: 'PRODUCTION',
      CASHFREE_PAYOUT_CLIENT_ID: 'id',
      CASHFREE_PAYOUT_CLIENT_SECRET: 'sec',
      CASHFREE_PAYOUT_WEBHOOK_SECRET: 'hook',
    })
  );
  assert(r.ok);
  assertEquals(r.config.env, 'production');
  assertEquals(r.config.transfersBase, 'https://api.cashfree.com/payout');
  assertEquals(r.config.upiBase, 'https://payout-api.cashfree.com');
  assertEquals(r.config.webhookSecret, 'hook');
});

Deno.test('config: missing or unknown CASHFREE_PAYOUT_ENV never defaults to production', () => {
  for (const value of [undefined, '', 'live', 'prod']) {
    const r = resolvePayoutConfig(
      env({ CASHFREE_PAYOUT_ENV: value ?? '', CASHFREE_PAYOUT_CLIENT_ID: 'id', CASHFREE_PAYOUT_CLIENT_SECRET: 'sec' })
    );
    assertFalse(r.ok);
    assertEquals(r.code, 'PAYOUTS_NOT_CONFIGURED');
  }
});

Deno.test('config: missing credentials report not configured without leaking values', () => {
  const r = resolvePayoutConfig(env({ CASHFREE_PAYOUT_ENV: 'sandbox', CASHFREE_PAYOUT_CLIENT_ID: 'id' }));
  assertFalse(r.ok);
  assertFalse(JSON.stringify(r).includes('id"'), 'message must not echo credentials');
});

Deno.test('UPI: format validation and normalisation', () => {
  assertEquals(normalizeUpi('  Riya.Verma@OkAxis '), 'riya.verma@okaxis');
  assertEquals(normalizeUpi('a@upi'), null, 'local part needs 2+ characters');
  assertEquals(normalizeUpi('riya@'), null);
  assertEquals(normalizeUpi('riya@@bank'), null);
  assertEquals(normalizeUpi('riya bank@upi'), null);
  assertEquals(normalizeUpi('riya@upi1'), null, 'domain letters only');
  assertEquals(normalizeUpi(''), null);
  assertEquals(normalizeUpi(null), null);
  assertEquals(normalizeUpi(12345), null);
  assertEquals(normalizeUpi('x'.repeat(256) + '@upi'), null, 'local part max 255');
  assertEquals(normalizeUpi('ab' + '@' + 'x'.repeat(64)) !== null, true, 'domain max 64');
});

Deno.test('UPI: masking never reveals the full handle', () => {
  assertEquals(maskUpi('riya.verma@okaxis'), 'ri********@okaxis');
  assertEquals(maskUpi('ab@upi'), 'a***@upi');
  assertEquals(maskUpi(null), null);
  assertEquals(maskName('Riya Verma'), 'R**** V****');
  assertEquals(maskName('  '), null);
});

Deno.test('amounts: paise to rupee string and zero/negative rejected', () => {
  assertEquals(paiseToRupeesString(10000), '100.00');
  assertEquals(paiseToRupeesString(12345), '123.45');
  assertEquals(paiseToRupeesString(5), '0.05');
  assertThrows(() => paiseToRupeesString(0));
  assertThrows(() => paiseToRupeesString(-500));
  assertThrows(() => paiseToRupeesString(12.5));
});

Deno.test('transfer ids: charset, length, uniqueness', () => {
  const a = newTransferId('pw');
  const b = newTransferId('pw');
  assert(isValidTransferId(a));
  assert(a.length <= 40);
  assert(a !== b);
  assertFalse(isValidTransferId('has-dash'));
  assertFalse(isValidTransferId('x'.repeat(41)));
});

Deno.test('status mapping: only SUCCESS + COMPLETED counts as delivered', () => {
  assertEquals(mapTransferStatus('SUCCESS', 'COMPLETED'), 'success');
  assertEquals(mapTransferStatus('SUCCESS', 'SENT_TO_BANK'), 'processing', 'success without COMPLETED is not final');
  assertEquals(mapTransferStatus('PENDING', null), 'processing');
  assertEquals(mapTransferStatus('QUEUED', null), 'processing');
  assertEquals(mapTransferStatus('RECEIVED', null), 'processing');
  assertEquals(mapTransferStatus('FAILED', 'BENE_BANK_DECLINED'), 'failed');
  assertEquals(mapTransferStatus('REJECTED', null), 'failed');
  assertEquals(mapTransferStatus('MANUALLY_REJECTED', null), 'failed');
  assertEquals(mapTransferStatus('REVERSED', null), 'reversed');
  assertEquals(mapTransferStatus('SOMETHING_NEW', null), 'processing', 'unknown never releases money');
  assertEquals(mapTransferStatus(undefined, undefined), 'processing');
});

Deno.test('webhook event types map to expected targets', () => {
  assertEquals(mapWebhookEventType('TRANSFER_SUCCESS'), 'success');
  assertEquals(mapWebhookEventType('TRANSFER_FAILED'), 'failed');
  assertEquals(mapWebhookEventType('TRANSFER_REJECTED'), 'failed');
  assertEquals(mapWebhookEventType('TRANSFER_REVERSED'), 'reversed');
  assertEquals(mapWebhookEventType('TRANSFER_ACKNOWLEDGED'), 'processing');
  assertEquals(mapWebhookEventType('LOW_BALANCE_ALERT'), 'ignore');
  assertEquals(mapWebhookEventType('BENEFICIARY_INCIDENT'), 'ignore');
});

Deno.test('webhook signature: valid signature over timestamp + raw body is accepted', async () => {
  const secret = 'test-secret';
  const body = '{"type":"TRANSFER_SUCCESS","data":{"transfer_id":"pw_1"}}';
  const timestamp = '1733300000';
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(timestamp + body)));
  const b64 = btoa(String.fromCharCode(...sig));
  assert(await verifyPayoutWebhookSignature(body, b64, timestamp, secret));
});

Deno.test('webhook signature: tampered body, wrong secret, missing headers are rejected', async () => {
  const secret = 'test-secret';
  const body = '{"type":"TRANSFER_SUCCESS"}';
  const timestamp = '1733300000';
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(timestamp + body)));
  const b64 = btoa(String.fromCharCode(...sig));

  assertFalse(await verifyPayoutWebhookSignature(body + ' ', b64, timestamp, secret), 'tampered body');
  assertFalse(await verifyPayoutWebhookSignature(body, b64, '1733300001', secret), 'changed timestamp');
  assertFalse(await verifyPayoutWebhookSignature(body, b64, timestamp, 'other-secret'), 'wrong secret');
  assertFalse(await verifyPayoutWebhookSignature(body, null, timestamp, secret), 'missing signature');
  assertFalse(await verifyPayoutWebhookSignature(body, b64, null, secret), 'missing timestamp');
  assertFalse(await verifyPayoutWebhookSignature(body, 'AAAA', timestamp, secret), 'garbage signature');
});

Deno.test('webhook: body hash is stable for identical retries', async () => {
  const body = '{"type":"TRANSFER_SUCCESS","data":{"transfer_id":"pw_1"}}';
  assertEquals(await sha256Hex(body), await sha256Hex(body));
  assert((await sha256Hex(body)) !== (await sha256Hex(body + ' ')));
});

Deno.test('db errors: PAYOUT_* codes are extracted', () => {
  assertEquals(payoutErrorCode('PAYOUT_IN_PROGRESS: a withdrawal is already being processed.'), 'PAYOUT_IN_PROGRESS');
  assertEquals(payoutErrorCode('something else'), null);
});
