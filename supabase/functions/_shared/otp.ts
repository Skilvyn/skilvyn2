// HMAC-SHA256 OTP hashing using a dedicated secret (falls back to service role key only if unset).
// Never stores raw OTPs in the database or logs.

export async function hashOtp(
  userId: string,
  purpose: string,
  email: string,
  code: string
): Promise<string> {
  const secret =
    Deno.env.get('OTP_HMAC_SECRET') ||
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ||
    '';
  if (!secret) throw new Error('OTP hashing secret is not configured');

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const message = `${userId}:${purpose}:${email.trim().toLowerCase()}:${code}`;
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
