import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient } from '../_shared/supabase.ts';
import { hashOtp, safeEqual } from '../_shared/otp.ts';
import { sendEmail } from '../_shared/email.ts';
import {
  logSecurityAudit,
  readJsonBody,
  requireAuthenticatedUser,
} from '../_shared/security.ts';

const MAX_ATTEMPTS = 5;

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

  const { user, profile } = auth.ctx;

  try {
    const body = parsed.data;
    const purpose = typeof body.purpose === 'string' ? body.purpose : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const code = typeof body.code === 'string' ? body.code.replace(/\D/g, '') : '';

    if (purpose !== 'meet_gmail' && purpose !== 'account_email') return jsonResponse({ error: 'Invalid purpose.' }, 400, req);
    if (!email || code.length !== 6) {
      return jsonResponse({ error: 'Enter the 6-digit code.' }, 400, req);
    }

    const { data: otp } = await admin
      .from('email_otps')
      .select('*')
      .eq('user_id', user.id)
      .eq('purpose', purpose)
      .eq('email', email)
      .is('consumed_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!otp) {
      return jsonResponse({ error: 'No active code. Please request a new one.' }, 400, req);
    }
    if (new Date(otp.expires_at).getTime() < Date.now()) {
      return jsonResponse({ error: 'This code has expired. Request a new one.' }, 400, req);
    }
    if (otp.attempts >= MAX_ATTEMPTS) {
      return jsonResponse(
        { error: 'Too many wrong attempts. Request a new code.' },
        429,
        req
      );
    }

    const expected = await hashOtp(user.id, purpose, email, code);
    if (!safeEqual(expected, otp.code_hash)) {
      await admin
        .from('email_otps')
        .update({ attempts: otp.attempts + 1 })
        .eq('id', otp.id);
      return jsonResponse({ error: 'Incorrect code. Please try again.' }, 400, req);
    }

    await admin
      .from('email_otps')
      .update({ consumed_at: new Date().toISOString() })
      .eq('id', otp.id);

    if (purpose === 'meet_gmail') {
      const { error: updateError } = await admin
        .from('online_students')
        .update({ enrolled_gmail: email })
        .eq('profile_id', user.id);
      if (updateError) throw updateError;

      await logSecurityAudit(admin, {
        eventType: 'meet_gmail_verified_and_updated',
        severity: 'info',
        actorUserId: user.id,
        actorRole: profile.role,
        targetType: 'online_student',
        targetId: user.id,
        req,
      });
    } else {
      // account_email: change the login email (no Supabase mailer involved).
      const oldEmail = (user.email || profile.email || '').toLowerCase();
      const { error: authUpdateError } = await admin.auth.admin.updateUserById(user.id, {
        email,
        email_confirm: true,
      });
      if (authUpdateError) {
        return jsonResponse(
          { error: 'This email address cannot be used for your account.' },
          400,
          req
        );
      }
      await admin.from('profiles').update({ email }).eq('id', user.id);

      await logSecurityAudit(admin, {
        eventType: 'account_email_changed',
        severity: 'warning',
        actorUserId: user.id,
        actorRole: profile.role,
        targetType: 'auth_user',
        targetId: user.id,
        req,
      });

      // Tell the previous address so a hijacked session can't silently change the email.
      if (oldEmail && oldEmail !== email) {
        try {
          await sendEmail({
            to: oldEmail,
            subject: 'Your Skilvyn account email was changed',
            template: 'account_email_changed',
            html: '<p>The email address on your Skilvyn account was just changed. If this was not you, contact support immediately.</p>',
          });
        } catch {
          // Notification is best-effort.
        }
      }
    }
    return jsonResponse({ ok: true, email }, 200, req);
  } catch (e) {
    console.error('verify-email-otp error:', e instanceof Error ? e.message : 'unknown');
    return jsonResponse({ error: 'Verification failed.' }, 500, req);
  }
});
