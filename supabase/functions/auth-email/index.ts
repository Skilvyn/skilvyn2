// Public auth-email Edge Function.
//
// Sends every sign-up / password-reset email through OUR Gmail SMTP (`_shared/email.ts`),
// so Supabase's built-in mailer (and its tiny rate limit) is never used.
//
// Actions: signup_start, signup_verify, signup_resend, password_reset_request
//
// Security notes
//  - OTPs are random 6-digit codes, stored only as HMAC hashes, 10 min TTL, 5 attempts.
//  - Responses never reveal whether an email is already registered.
//  - Every action is rate limited per IP and per email via check_rate_limit().
//  - Supabase "Confirm email" must stay ON so unverified users cannot sign in.
import { preflightResponse, jsonResponse, getCorsHeaders } from '../_shared/cors.ts';
import { adminClient } from '../_shared/supabase.ts';
import { sendEmail } from '../_shared/email.ts';
import { hashOtp, safeEqual } from '../_shared/otp.ts';
import {
  escapeHtml,
  hashClientIp,
  logSecurityAudit,
  readJsonBody,
} from '../_shared/security.ts';
import {
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_SECONDS,
  OTP_TTL_MINUTES,
  buildSignupMetadata,
  generateOtpCode,
  isStrongPassword,
  isValidEmail,
  normalizeEmail,
  normalizeOtpInput,
} from '../_shared/authEmailHelpers.ts';

type Admin = ReturnType<typeof adminClient>;

const PURPOSE_SIGNUP = 'signup';

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function allowed(admin: Admin, bucket: string, limit: number, windowSeconds: number) {
  const { data } = await admin.rpc('check_rate_limit', {
    p_bucket: bucket,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  return Boolean((data as { allowed?: boolean } | null)?.allowed);
}

async function lookupUser(admin: Admin, email: string) {
  const { data, error } = await admin.rpc('auth_lookup_user_by_email', { p_email: email });
  if (error) throw new Error('lookup failed');
  const row = (Array.isArray(data) ? data[0] : data) as
    | { id: string; email_confirmed: boolean }
    | null
    | undefined;
  return row ? { id: row.id, confirmed: Boolean(row.email_confirmed) } : null;
}

/** Creates + emails a signup OTP. Returns 'cooldown' if one was sent very recently. */
async function sendSignupOtp(
  admin: Admin,
  userId: string,
  email: string,
  fullName: string
): Promise<'sent' | 'cooldown'> {
  const { data: last } = await admin
    .from('email_otps')
    .select('created_at')
    .eq('user_id', userId)
    .eq('purpose', PURPOSE_SIGNUP)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (
    last &&
    (Date.now() - new Date(last.created_at as string).getTime()) / 1000 <
      OTP_RESEND_COOLDOWN_SECONDS
  ) {
    return 'cooldown';
  }

  const code = generateOtpCode();
  const codeHash = await hashOtp(userId, PURPOSE_SIGNUP, email, code);
  const { error: insertError } = await admin.from('email_otps').insert({
    user_id: userId,
    purpose: PURPOSE_SIGNUP,
    email,
    code_hash: codeHash,
    expires_at: new Date(Date.now() + OTP_TTL_MINUTES * 60_000).toISOString(),
  });
  if (insertError) throw new Error('otp insert failed');

  const mail = await sendEmail({
    to: email,
    subject: `${code} is your Skilvyn verification code`,
    template: 'signup_otp',
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
      <h2>Verify your email</h2>
      <p>Hi ${escapeHtml(fullName || 'there')}, use this code to finish creating your Skilvyn account:</p>
      <p style="font-size:32px;font-weight:bold;letter-spacing:8px">${code}</p>
      <p>This code expires in ${OTP_TTL_MINUTES} minutes. If you didn't sign up, you can ignore this email.</p>
    </div>`,
  });
  if (mail.skipped) throw new HttpError(503, 'Email service is not configured yet.');
  return 'sent';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflightResponse(req);
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, req);

  const parsed = await readJsonBody(req, 16_384);
  if (parsed.ok === false) return jsonResponse({ error: parsed.error }, parsed.status, req);

  const admin = adminClient();
  const body = parsed.data;
  const action = typeof body.action === 'string' ? body.action : '';

  try {
    const ipHash = await hashClientIp(req);
    const email = normalizeEmail(body.email);
    if (!isValidEmail(email)) {
      return jsonResponse({ error: 'Enter a valid email address.' }, 400, req);
    }

    // ── signup_start ──────────────────────────────────────────────────────
    if (action === 'signup_start') {
      if (
        !(await allowed(admin, `signup:ip:${ipHash}`, 15, 3600)) ||
        !(await allowed(admin, `signup:email:${email}`, 6, 3600))
      ) {
        return jsonResponse({ error: 'Too many attempts. Please try again later.' }, 429, req);
      }
      if (!isStrongPassword(body.password)) {
        return jsonResponse(
          { error: 'Password must be 8+ characters with upper, lower case and a number.' },
          400,
          req
        );
      }
      const meta = buildSignupMetadata(body);
      if (meta.ok === false) return jsonResponse({ error: meta.error }, 400, req);
      const password = body.password;

      let existing = await lookupUser(admin, email);
      let userId: string | null = null;

      if (!existing) {
        const { data: created, error: createError } = await admin.auth.admin.createUser({
          email,
          password,
          email_confirm: false,
          user_metadata: meta.metadata,
        });
        if (createError || !created.user) {
          // Race with a parallel signup: fall through to the "exists" path.
          existing = await lookupUser(admin, email);
          if (!existing) {
            console.error('auth-email createUser failed:', createError?.message);
            return jsonResponse(
              { error: 'Could not create the account. Please try again.' },
              400,
              req
            );
          }
        } else {
          userId = created.user.id;
        }
      }

      if (existing && !existing.confirmed) {
        // Abandoned earlier attempt: let the email owner restart with the new details.
        const { error: updateError } = await admin.auth.admin.updateUserById(existing.id, {
          password,
          user_metadata: meta.metadata,
        });
        if (updateError) throw new Error('update failed');
        userId = existing.id;
      }

      // Already-verified accounts get the same response but no code (no enumeration).
      if (userId) {
        const result = await sendSignupOtp(admin, userId, email, meta.metadata.full_name);
        await logSecurityAudit(admin, {
          eventType: 'signup_otp_sent',
          actorUserId: userId,
          targetType: 'auth_user',
          targetId: userId,
          req,
          metadata: { result },
        });
      }
      return jsonResponse({ ok: true, expires_in_minutes: OTP_TTL_MINUTES }, 200, req);
    }

    // ── signup_resend ─────────────────────────────────────────────────────
    if (action === 'signup_resend') {
      if (
        !(await allowed(admin, `signup_resend:ip:${ipHash}`, 15, 3600)) ||
        !(await allowed(admin, `signup_resend:email:${email}`, 6, 3600))
      ) {
        return jsonResponse({ error: 'Too many attempts. Please try again later.' }, 429, req);
      }
      const existing = await lookupUser(admin, email);
      if (existing && !existing.confirmed) {
        const { data: u } = await admin.auth.admin.getUserById(existing.id);
        const fullName =
          ((u?.user?.user_metadata as Record<string, unknown> | undefined)?.full_name as string) ||
          '';
        await sendSignupOtp(admin, existing.id, email, fullName);
      }
      return jsonResponse({ ok: true, expires_in_minutes: OTP_TTL_MINUTES }, 200, req);
    }

    // ── signup_verify ─────────────────────────────────────────────────────
    if (action === 'signup_verify') {
      if (
        !(await allowed(admin, `signup_verify:ip:${ipHash}`, 40, 900)) ||
        !(await allowed(admin, `signup_verify:email:${email}`, 20, 900))
      ) {
        return jsonResponse({ error: 'Too many attempts. Please try again later.' }, 429, req);
      }
      const code = normalizeOtpInput(body.code);
      if (code.length !== 6) {
        return jsonResponse({ error: 'Enter the 6-digit code.' }, 400, req);
      }

      const { data: otp } = await admin
        .from('email_otps')
        .select('*')
        .eq('purpose', PURPOSE_SIGNUP)
        .eq('email', email)
        .is('consumed_at', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!otp || new Date(otp.expires_at as string).getTime() < Date.now()) {
        return jsonResponse(
          { error: 'Invalid or expired code. Request a new one.' },
          400,
          req
        );
      }
      if ((otp.attempts as number) >= OTP_MAX_ATTEMPTS) {
        return jsonResponse(
          { error: 'Too many wrong attempts. Request a new code.' },
          429,
          req
        );
      }

      const userId = otp.user_id as string;
      const expected = await hashOtp(userId, PURPOSE_SIGNUP, email, code);
      if (!safeEqual(expected, otp.code_hash as string)) {
        await admin
          .from('email_otps')
          .update({ attempts: (otp.attempts as number) + 1 })
          .eq('id', otp.id);
        return jsonResponse({ error: 'Incorrect code. Please try again.' }, 400, req);
      }

      await admin
        .from('email_otps')
        .update({ consumed_at: new Date().toISOString() })
        .eq('id', otp.id);

      const { error: confirmError } = await admin.auth.admin.updateUserById(userId, {
        email_confirm: true,
      });
      if (confirmError) throw new Error('confirm failed');

      // Single-use token the browser exchanges for a real session. No email is sent.
      const { data: link, error: linkError } = await admin.auth.admin.generateLink({
        type: 'magiclink',
        email,
      });
      const tokenHash = link?.properties?.hashed_token;
      if (linkError || !tokenHash) throw new Error('session token failed');

      await logSecurityAudit(admin, {
        eventType: 'signup_email_verified',
        actorUserId: userId,
        targetType: 'auth_user',
        targetId: userId,
        req,
      });
      return jsonResponse({ ok: true, token_hash: tokenHash }, 200, req);
    }

    // ── password_reset_request ────────────────────────────────────────────
    if (action === 'password_reset_request') {
      if (
        !(await allowed(admin, `pwreset:ip:${ipHash}`, 10, 3600)) ||
        !(await allowed(admin, `pwreset:email:${email}`, 5, 3600))
      ) {
        return jsonResponse(
          { error: 'Too many reset requests. Please wait a while and try again.' },
          429,
          req
        );
      }
      const existing = await lookupUser(admin, email);
      if (existing && existing.confirmed) {
        // Redirect target comes from the validated Origin allow-list, never from the client.
        const origin = getCorsHeaders(req)['Access-Control-Allow-Origin'];
        const redirectTo = origin ? `${origin}/student/auth?recovery=1` : undefined;

        const { data: link, error: linkError } = await admin.auth.admin.generateLink({
          type: 'recovery',
          email,
          options: redirectTo ? { redirectTo } : undefined,
        });
        const actionLink = link?.properties?.action_link;
        if (linkError || !actionLink) throw new Error('recovery link failed');

        const mail = await sendEmail({
          to: email,
          subject: 'Reset your Skilvyn password',
          template: 'password_reset',
          html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
            <h2>Reset your password</h2>
            <p>We received a request to reset your Skilvyn password.</p>
            <p><a href="${escapeHtml(actionLink)}" style="display:inline-block;background:#4f46e5;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">Choose a new password</a></p>
            <p>If you didn't request this, you can safely ignore this email.</p>
          </div>`,
        });
        if (mail.skipped) throw new HttpError(503, 'Email service is not configured yet.');
        await logSecurityAudit(admin, {
          eventType: 'password_reset_requested',
          actorUserId: existing.id,
          targetType: 'auth_user',
          targetId: existing.id,
          req,
        });
      }
      return jsonResponse({ ok: true }, 200, req);
    }

    return jsonResponse({ error: 'Unknown action.' }, 400, req);
  } catch (e) {
    if (e instanceof HttpError) return jsonResponse({ error: e.message }, e.status, req);
    console.error('auth-email error:', e instanceof Error ? e.message : 'unknown');
    return jsonResponse({ error: 'Something went wrong. Please try again.' }, 500, req);
  }
});
