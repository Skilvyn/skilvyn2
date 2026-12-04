import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient } from '../_shared/supabase.ts';
import {
  escapeHtml,
  hashClientIp,
  isValidUuid,
  logSecurityAudit,
  parseUserAgentSummary,
  randomTokenHex,
  readJsonBody,
  requireAuthenticatedUser,
  sha256Hex,
} from '../_shared/security.ts';
import { sendEmail } from '../_shared/email.ts';

// Single Active Device Session Manager + Login Brute-Force Protection
// Actions:
//   - pre_login_check (public, rate-limited): checks progressive lockout for email+IP
//   - record_login_failure (public, rate-limited): records failed login attempt + logs event
//   - register (authenticated): atomically registers new session; for students, revokes prior device immediately
//   - validate (authenticated): verifies active session token + updates last_active_at
//   - list (authenticated): returns user's active & recent sessions (no token hashes)
//   - revoke (authenticated): revokes a specific session owned by the user
//   - revoke_all (authenticated): logs out from all devices (revokes DB sessions + Supabase refresh tokens)

const LOGIN_EMAIL_LIMIT = 5;
const LOGIN_EMAIL_WINDOW_SEC = 15 * 60; // 15-minute lockout window after 5 failed attempts
const LOGIN_IP_LIMIT = 20;
const LOGIN_IP_WINDOW_SEC = 15 * 60;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflightResponse(req);
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, req);

  const parsed = await readJsonBody(req, 16_384);
  if (parsed.ok === false) return jsonResponse({ error: parsed.error }, parsed.status, req);

  const body = parsed.data;
  const action = typeof body.action === 'string' ? body.action.trim() : '';
  const admin = adminClient();

  try {
    // ── 1. Public login brute-force / lockout check ─────────────────────────
    if (action === 'pre_login_check') {
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const ipHash = await hashClientIp(req);
      const emailHash = email ? await sha256Hex(`login:${email}`) : '';

      const ipCheck = await admin.rpc('peek_rate_limit', {
        p_bucket: `login_ip:${ipHash}`,
        p_limit: LOGIN_IP_LIMIT,
        p_window_seconds: LOGIN_IP_WINDOW_SEC,
      });
      const ipRes = (ipCheck.data ?? { allowed: true }) as { allowed: boolean; retry_after_seconds?: number };
      if (!ipRes.allowed) {
        return jsonResponse(
          {
            allowed: false,
            retry_after_seconds: ipRes.retry_after_seconds ?? 60,
            error: 'Too many sign-in attempts. Please wait a few minutes and try again.',
          },
          429,
          req
        );
      }

      if (emailHash) {
        const emailCheck = await admin.rpc('peek_rate_limit', {
          p_bucket: `login_email:${emailHash}`,
          p_limit: LOGIN_EMAIL_LIMIT,
          p_window_seconds: LOGIN_EMAIL_WINDOW_SEC,
        });
        const emRes = (emailCheck.data ?? { allowed: true }) as {
          allowed: boolean;
          retry_after_seconds?: number;
          current_count?: number;
        };
        if (!emRes.allowed) {
          await logSecurityAudit(admin, {
            eventType: 'login_lockout_blocked',
            severity: 'warning',
            req,
            metadata: { email_hash: emailHash.slice(0, 16), retry_after: emRes.retry_after_seconds },
          });
          return jsonResponse(
            {
              allowed: false,
              retry_after_seconds: emRes.retry_after_seconds ?? 300,
              error: 'Too many failed attempts. Your sign-in is temporarily paused for security.',
            },
            429,
            req
          );
        }
        return jsonResponse({ allowed: true, attempts: emRes.current_count ?? 0 }, 200, req);
      }

      return jsonResponse({ allowed: true }, 200, req);
    }

    // ── 2. Record failed login attempt (generic response, never leaks user existence) ──
    if (action === 'record_login_failure') {
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const ipHash = await hashClientIp(req);
      const emailHash = email ? await sha256Hex(`login:${email}`) : '';

      await admin.rpc('check_rate_limit', {
        p_bucket: `login_ip:${ipHash}`,
        p_limit: LOGIN_IP_LIMIT,
        p_window_seconds: LOGIN_IP_WINDOW_SEC,
      });

      let retryAfter = 0;
      if (emailHash) {
        const { data } = await admin.rpc('check_rate_limit', {
          p_bucket: `login_email:${emailHash}`,
          p_limit: LOGIN_EMAIL_LIMIT,
          p_window_seconds: LOGIN_EMAIL_WINDOW_SEC,
        });
        retryAfter = Number((data as { retry_after_seconds?: number })?.retry_after_seconds ?? 0);
      }

      await logSecurityAudit(admin, {
        eventType: 'login_failed',
        severity: retryAfter > 0 ? 'warning' : 'info',
        req,
        metadata: { email_hash: emailHash ? emailHash.slice(0, 16) : null, locked: retryAfter > 0 },
      });

      return jsonResponse({ recorded: true, retry_after_seconds: retryAfter }, 200, req);
    }

    // ── All remaining actions require a valid authenticated JWT ─────────────
    const auth = await requireAuthenticatedUser(req, admin, {
      enforceStudentSession: false,
    });
    if (auth.ok === false) {
      return jsonResponse({ error: auth.error, code: auth.code }, auth.status, req);
    }

    const { user, profile } = auth.ctx;

    // ── 3. Register new device session (atomic Single Active Device for students) ──
    if (action === 'register') {
      const ipHash = await hashClientIp(req);
      const ua = parseUserAgentSummary(req.headers.get('user-agent'));
      const rawSessionToken = randomTokenHex(32);
      const tokenHash = await sha256Hex(rawSessionToken);

      // Clear failed-login lockout counters on successful authentication
      if (user.email) {
        const emailHash = await sha256Hex(`login:${user.email.toLowerCase()}`);
        await admin.rpc('clear_rate_limit', { p_bucket: `login_email:${emailHash}` });
      }

      // Shorter TTL for admins (12h), standard 24h for students
      const ttlHours = ['super_admin', 'admin', 'academic_admin'].includes(profile.role) ? 12 : 24;

      const { data: created, error: createErr } = await admin.rpc('create_user_session', {
        p_user_id: user.id,
        p_token_hash: tokenHash,
        p_device_label: ua.deviceLabel,
        p_browser: ua.browser,
        p_os: ua.os,
        p_ip_hash: ipHash,
        p_ttl_hours: ttlHours,
      });
      if (createErr) throw createErr;

      const result = created as {
        session_id: string;
        expires_at: string;
        revoked_prior_sessions: number;
      };

      const replacedPrior = Number(result.revoked_prior_sessions ?? 0) > 0;

      // Also revoke prior Supabase refresh tokens on other devices for single-device student accounts
      if (replacedPrior && (profile.role === 'online_student' || profile.role === 'student')) {
        const authHeader = req.headers.get('Authorization') || '';
        const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
        if (jwt) {
          await admin.auth.admin.signOut(jwt, 'others').catch(() => null);
        }
      }

      await logSecurityAudit(admin, {
        eventType: replacedPrior ? 'new_device_login_replaced_prior' : 'session_created',
        severity: replacedPrior ? 'warning' : 'info',
        actorUserId: user.id,
        actorRole: profile.role,
        targetType: 'user_session',
        targetId: result.session_id,
        req,
        metadata: {
          device_label: ua.deviceLabel,
          revoked_prior_sessions: result.revoked_prior_sessions,
        },
      });

      // Notify user by email when a previous device session was signed out
      if (replacedPrior && profile.email) {
        const safeName = escapeHtml(profile.full_name || 'Student');
        const safeDevice = escapeHtml(ua.deviceLabel);
        await sendEmail({
          to: profile.email,
          template: 'security_new_device',
          subject: 'New device sign-in on your Skilvyn account',
          html: `<p>Hi ${safeName},</p>
            <p>Your Skilvyn account was just signed in on <strong>${safeDevice}</strong>.</p>
            <p>Because student accounts allow one active device at a time, your previous device session was automatically signed out.</p>
            <p>If this was not you, reset your password immediately and contact Skilvyn Support.</p>
            <p>— Skilvyn Security Team</p>`,
          payload: { session_id: result.session_id, device_label: ua.deviceLabel },
        }).catch(() => null);
      }

      return jsonResponse(
        {
          session_id: result.session_id,
          session_token: rawSessionToken,
          device_label: ua.deviceLabel,
          expires_at: result.expires_at,
          revoked_prior_sessions: result.revoked_prior_sessions,
        },
        200,
        req
      );
    }

    // ── 4. Validate active session ──────────────────────────────────────────
    if (action === 'validate') {
      const rawToken =
        (typeof body.session_token === 'string' && body.session_token.trim()) ||
        (req.headers.get('x-skilvyn-session') || '').trim();
      if (!rawToken) {
        return jsonResponse({ valid: false, reason: 'missing_session' }, 200, req);
      }
      const tokenHash = await sha256Hex(rawToken);
      const { data, error } = await admin.rpc('validate_user_session', {
        p_user_id: user.id,
        p_token_hash: tokenHash,
      });
      if (error) throw error;
      return jsonResponse(data, 200, req);
    }

    // ── 5. List own active & recent sessions (no token hashes exposed) ──────
    if (action === 'list') {
      const rawToken = (req.headers.get('x-skilvyn-session') || '').trim();
      const currentHash = rawToken ? await sha256Hex(rawToken) : '';

      const { data, error } = await admin
        .from('user_sessions')
        .select(
          'id, device_label, browser, os, is_active, created_at, last_active_at, expires_at, revoked_at, revoked_reason, session_token_hash'
        )
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      const sessions = (data ?? []).map((row) => {
        const { session_token_hash, ...safe } = row;
        return {
          ...safe,
          is_current: Boolean(currentHash && session_token_hash === currentHash),
        };
      });
      return jsonResponse({ sessions }, 200, req);
    }

    // ── 6. Revoke a specific session owned by the user ──────────────────────
    if (action === 'revoke') {
      const sessionId = typeof body.session_id === 'string' ? body.session_id.trim() : '';
      const rawToken = (req.headers.get('x-skilvyn-session') || '').trim();

      let targetId = isValidUuid(sessionId) ? sessionId : '';
      if (!targetId && rawToken) {
        const h = await sha256Hex(rawToken);
        const { data: found } = await admin
          .from('user_sessions')
          .select('id')
          .eq('user_id', user.id)
          .eq('session_token_hash', h)
          .maybeSingle();
        targetId = found?.id ?? '';
      }

      if (!targetId) {
        return jsonResponse({ ok: true, revoked: false }, 200, req);
      }

      // Verify ownership before revoking
      const { data: owned } = await admin
        .from('user_sessions')
        .select('id')
        .eq('id', targetId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (!owned) {
        return jsonResponse({ error: 'Session not found.' }, 404, req);
      }

      await admin.rpc('revoke_user_session', {
        p_session_id: targetId,
        p_reason: 'user_logout',
      });

      await logSecurityAudit(admin, {
        eventType: 'session_revoked',
        severity: 'info',
        actorUserId: user.id,
        actorRole: profile.role,
        targetType: 'user_session',
        targetId,
        req,
      });

      return jsonResponse({ ok: true, revoked: true }, 200, req);
    }

    // ── 7. Revoke all sessions (Logout from all devices) ────────────────────
    if (action === 'revoke_all') {
      const { data: count } = await admin.rpc('revoke_all_user_sessions', {
        p_user_id: user.id,
        p_reason: 'user_logout_all_devices',
      });

      const authHeader = req.headers.get('Authorization') || '';
      const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
      if (jwt) {
        await admin.auth.admin.signOut(jwt, 'global').catch(() => null);
      }

      await logSecurityAudit(admin, {
        eventType: 'session_revoked_all',
        severity: 'info',
        actorUserId: user.id,
        actorRole: profile.role,
        targetType: 'profile',
        targetId: user.id,
        req,
        metadata: { revoked_count: count ?? 0 },
      });

      return jsonResponse({ ok: true, revoked_count: count ?? 0 }, 200, req);
    }

    return jsonResponse({ error: 'Unsupported action.' }, 400, req);
  } catch (err) {
    console.error('auth-session error:', err instanceof Error ? err.message : 'unknown');
    return jsonResponse({ error: 'Unable to process session request.' }, 500, req);
  }
});
