import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient } from '../_shared/supabase.ts';
import { sendEmail } from '../_shared/email.ts';
import { hashOtp } from '../_shared/otp.ts';
import { readJsonBody, requireAuthenticatedUser } from '../_shared/security.ts';

const ALLOWED_PURPOSES = ['meet_gmail', 'account_email'];
const RESEND_COOLDOWN_SECONDS = 45;
const HOURLY_OTP_LIMIT = 6;
const OTP_TTL_MINUTES = 10;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflightResponse(req);
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, req);

  const parsed = await readJsonBody(req, 8_192);
  if (parsed.ok === false) return jsonResponse({ error: parsed.error }, parsed.status, req);

  const admin = adminClient();
  const auth = await requireAuthenticatedUser(req, admin, {
    allowedRoles: ['online_student', 'affiliate'],
    enforceStudentSession: true,
  });
  if (auth.ok === false) {
    return jsonResponse({ error: auth.error, code: auth.code }, auth.status, req);
  }

  const { user } = auth.ctx;

  try {
    const body = parsed.data;
    const purpose = typeof body.purpose === 'string' ? body.purpose : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

    if (!ALLOWED_PURPOSES.includes(purpose)) {
      return jsonResponse({ error: 'Invalid purpose.' }, 400, req);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return jsonResponse({ error: 'Enter a valid email address.' }, 400, req);
    }

    if (purpose === 'meet_gmail') {
      const { data: student } = await admin
        .from('online_students')
        .select('id')
        .eq('profile_id', user.id)
        .maybeSingle();
      if (!student) return jsonResponse({ error: 'Student profile missing.' }, 403, req);
    } else {
      // account_email: the new address must not already belong to another account.
      const { data: taken } = await admin.rpc('auth_lookup_user_by_email', { p_email: email });
      const row = (Array.isArray(taken) ? taken[0] : taken) as { id?: string } | null;
      if (row?.id && row.id !== user.id) {
        return jsonResponse({ error: 'This email address cannot be used for your account.' }, 400, req);
      }
    }

    // Hourly cap + short resend cooldown
    const rl = await admin.rpc('check_rate_limit', {
      p_bucket: `otp_send:${user.id}:${purpose}`,
      p_limit: HOURLY_OTP_LIMIT,
      p_window_seconds: 3600,
    });
    if (!(rl.data as { allowed?: boolean })?.allowed) {
      return jsonResponse(
        { error: 'Too many verification code requests. Please try again later.' },
        429,
        req
      );
    }

    const { data: last } = await admin
      .from('email_otps')
      .select('created_at')
      .eq('user_id', user.id)
      .eq('purpose', purpose)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (last) {
      const elapsed = (Date.now() - new Date(last.created_at).getTime()) / 1000;
      if (elapsed < RESEND_COOLDOWN_SECONDS) {
        const wait = Math.ceil(RESEND_COOLDOWN_SECONDS - elapsed);
        return jsonResponse(
          { error: `Please wait ${wait}s before requesting another code.` },
          429,
          req
        );
      }
    }

    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    const code = String(buf[0] % 1000000).padStart(6, '0');
    const codeHash = await hashOtp(user.id, purpose, email, code);

    const { error: insertError } = await admin.from('email_otps').insert({
      user_id: user.id,
      purpose,
      email,
      code_hash: codeHash,
      expires_at: new Date(Date.now() + OTP_TTL_MINUTES * 60_000).toISOString(),
    });
    if (insertError) throw insertError;

    const mail = await sendEmail({
      to: email,
      template: 'email_otp',
      subject: `${code} is your Skilvyn verification code`,
      html: `<p>Your Skilvyn verification code is:</p>
        <p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p>
        <p>It expires in ${OTP_TTL_MINUTES} minutes. If you did not request this, you can ignore this email.</p>`,
      payload: { purpose },
    });
    if (mail.skipped) {
      return jsonResponse(
        { error: 'Email service is not configured yet. Please contact support.' },
        503,
        req
      );
    }

    return jsonResponse({ ok: true, expires_in_minutes: OTP_TTL_MINUTES }, 200, req);
  } catch (e) {
    console.error('send-email-otp error:', e instanceof Error ? e.message : 'unknown');
    return jsonResponse({ error: 'Could not send verification code.' }, 500, req);
  }
});
