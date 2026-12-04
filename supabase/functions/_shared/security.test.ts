/// <reference lib="deno.ns" />
import { assert, assertEquals, assertFalse } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { resolveAllowedOrigin } from './cors.ts';
import {
  escapeHtml,
  isValidUuid,
  isWebhookTimestampFresh,
  parseUserAgentSummary,
  randomTokenHex,
  readJsonBody,
  sha256Hex,
  timingSafeEqual,
  verifyCashfreeAmountMatches,
} from './security.ts';
import { verifyWebhookSignature } from './cashfree.ts';
import { hashOtp, safeEqual } from './otp.ts';

Deno.test('CORS: allows only exact configured origins', () => {
  const allowed = ['https://skilvyn.com', 'https://www.skilvyn.com'];
  assertEquals(resolveAllowedOrigin('https://skilvyn.com', allowed), 'https://skilvyn.com');
  assertEquals(resolveAllowedOrigin('https://www.skilvyn.com', allowed), 'https://www.skilvyn.com');
  assertEquals(resolveAllowedOrigin('https://evil-skilvyn.com', allowed), null);
  assertEquals(resolveAllowedOrigin('https://skilvyn.com.attacker.tld', allowed), null);
  assertEquals(resolveAllowedOrigin('http://skilvyn.com', allowed), null);
  assertEquals(resolveAllowedOrigin('javascript:alert(1)', allowed), null);
});

Deno.test('XSS: escapeHtml neutralizes script tags and attribute breakouts', () => {
  const malicious = `"><script>alert('xss')</script>&`;
  const escaped = escapeHtml(malicious);
  assertFalse(escaped.includes('<script>'));
  assertFalse(escaped.includes('"'));
  assertEquals(escaped, '&quot;&gt;&lt;script&gt;alert(&#39;xss&#39;)&lt;/script&gt;&amp;');
});

Deno.test('UUID validation rejects SQL injection payloads', () => {
  assert(isValidUuid('550e8400-e29b-41d4-a716-446655440000'));
  assertFalse(isValidUuid("550e8400-e29b-41d4-a716-446655440000' OR '1'='1"));
  assertFalse(isValidUuid('not-a-uuid'));
  assertFalse(isValidUuid(''));
});

Deno.test('Webhook replay protection: rejects stale and far-future timestamps', () => {
  const now = 1_750_000_000_000;
  // Fresh (30 seconds old, both seconds and milliseconds format)
  assert(isWebhookTimestampFresh(String(Math.floor((now - 30_000) / 1000)), now));
  assert(isWebhookTimestampFresh(String(now - 30_000), now));
  // Stale (6 minutes old -> rejected)
  assertFalse(isWebhookTimestampFresh(String(Math.floor((now - 6 * 60_000) / 1000)), now));
  // Far future (2 minutes ahead -> rejected)
  assertFalse(isWebhookTimestampFresh(String(now + 120_000), now));
  // Malformed
  assertFalse(isWebhookTimestampFresh('not-a-timestamp', now));
  assertFalse(isWebhookTimestampFresh('', now));
  assertFalse(isWebhookTimestampFresh(null, now));
});

Deno.test('Cashfree amount & currency cross-check catches tampered amounts', () => {
  assert(verifyCashfreeAmountMatches(799, 79900, 'INR', 'INR'));
  assert(verifyCashfreeAmountMatches('799.00', 79900, 'inr', 'INR'));
  assertFalse(verifyCashfreeAmountMatches(1, 79900, 'INR', 'INR'));
  assertFalse(verifyCashfreeAmountMatches(798.99, 79900, 'INR', 'INR'));
  assertFalse(verifyCashfreeAmountMatches(799, 79900, 'USD', 'INR'));
  assertFalse(verifyCashfreeAmountMatches(-799, 79900, 'INR', 'INR'));
  assertFalse(verifyCashfreeAmountMatches('NaN', 79900, 'INR', 'INR'));
});

Deno.test('Cashfree PG webhook signature: accepts valid fresh, rejects forged and replayed', async () => {
  const secret = 'test_pg_webhook_secret_12345';
  Deno.env.set('CASHFREE_WEBHOOK_SECRET', secret);

  const now = Date.now();
  const freshTs = String(Math.floor(now / 1000));
  const staleTs = String(Math.floor((now - 10 * 60_000) / 1000));
  const body = JSON.stringify({ type: 'PAYMENT_SUCCESS_WEBHOOK', data: { order: { order_id: 'tfe_123' } } });

  const sign = async (ts: string, raw: string) => {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(ts + raw));
    let bin = '';
    for (const b of new Uint8Array(sig)) bin += String.fromCharCode(b);
    return btoa(bin);
  };

  const validSig = await sign(freshTs, body);
  assert(await verifyWebhookSignature(body, validSig, freshTs, { nowMs: now }));

  // Tampered body
  assertFalse(await verifyWebhookSignature(body + ' ', validSig, freshTs, { nowMs: now }));

  // Forged signature
  assertFalse(await verifyWebhookSignature(body, 'forged_sig', freshTs, { nowMs: now }));

  // Replayed / stale timestamp (even with valid HMAC!)
  const staleSig = await sign(staleTs, body);
  assertFalse(await verifyWebhookSignature(body, staleSig, staleTs, { nowMs: now }));

  Deno.env.delete('CASHFREE_WEBHOOK_SECRET');
});

Deno.test('Request size limit rejects oversized payloads (413)', async () => {
  const big = JSON.stringify({ pad: 'a'.repeat(20_000) });
  const req = new Request('https://example.com/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: big,
  });
  const res = await readJsonBody(req, 4_096);
  assertFalse(res.ok);
  if (res.ok === false) assertEquals(res.status, 413);
});

Deno.test('Random tokens are 256-bit hex, unique, and hash deterministically', async () => {
  const t1 = randomTokenHex(32);
  const t2 = randomTokenHex(32);
  assertEquals(t1.length, 64);
  assertFalse(t1 === t2);
  const h1 = await sha256Hex(t1);
  assertEquals(h1.length, 64);
  assert(timingSafeEqual(h1, await sha256Hex(t1)));
  assertFalse(timingSafeEqual(h1, await sha256Hex(t2)));
});

Deno.test('OTP HMAC-SHA256 binds code to user, purpose, and email', async () => {
  Deno.env.set('OTP_HMAC_SECRET', 'otp_test_secret_abc');
  const h = await hashOtp('user-1', 'meet_gmail', 'Student@Gmail.com', '482910');
  assertEquals(h.length, 64);
  assert(safeEqual(h, await hashOtp('user-1', 'meet_gmail', 'student@gmail.com', '482910')));
  assertFalse(safeEqual(h, await hashOtp('user-2', 'meet_gmail', 'student@gmail.com', '482910')));
  assertFalse(safeEqual(h, await hashOtp('user-1', 'meet_gmail', 'other@gmail.com', '482910')));
  assertFalse(safeEqual(h, await hashOtp('user-1', 'meet_gmail', 'student@gmail.com', '000000')));
  Deno.env.delete('OTP_HMAC_SECRET');
});

Deno.test('User-Agent parser extracts readable device metadata', () => {
  const win = parseUserAgentSummary('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36');
  assertEquals(win.browser, 'Chrome');
  assertEquals(win.os, 'Windows');
  const ios = parseUserAgentSummary('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1');
  assertEquals(ios.browser, 'Safari');
  assertEquals(ios.os, 'iOS');
});
