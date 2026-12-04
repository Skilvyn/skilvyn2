// Shared server-side security primitives: auth/RBAC middleware, active-session checks,
// request size limits, HTML escaping, webhook replay window checks, and audit logging.
import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { userClient } from './supabase.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(v: unknown): v is string {
  return typeof v === 'string' && UUID_RE.test(v.trim());
}

/** Escapes HTML special characters before interpolating user data into email templates. */
export function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function randomTokenHex(numBytes = 32): string {
  const buf = new Uint8Array(numBytes);
  crypto.getRandomValues(buf);
  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Validates that a Cashfree webhook timestamp is within an acceptable replay window.
 * Accepts both Unix seconds (10 digits) and Unix milliseconds (13 digits).
 * Defaults: reject timestamps older than 5 minutes or more than 60s in the future.
 */
export function isWebhookTimestampFresh(
  rawTimestamp: string | null | undefined,
  nowMs = Date.now(),
  maxPastMs = 5 * 60 * 1000,
  maxFutureMs = 60 * 1000
): boolean {
  if (!rawTimestamp) return false;
  const trimmed = rawTimestamp.trim();
  if (!/^\d{10,13}$/.test(trimmed)) return false;
  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric)) return false;
  const tsMs = trimmed.length <= 10 ? numeric * 1000 : numeric;
  const delta = nowMs - tsMs;
  return delta <= maxPastMs && delta >= -maxFutureMs;
}

/** Cross-checks Cashfree's reported order amount (rupees) & currency against our DB order (paise). */
export function verifyCashfreeAmountMatches(
  cfOrderAmountRupees: unknown,
  expectedPaise: number,
  cfCurrency: unknown,
  expectedCurrency: string
): boolean {
  const amtNum = Number(cfOrderAmountRupees);
  if (!Number.isFinite(amtNum) || amtNum <= 0) return false;
  const reportedPaise = Math.round(amtNum * 100);
  const currMatch =
    String(cfCurrency || 'INR').trim().toUpperCase() ===
    String(expectedCurrency || 'INR').trim().toUpperCase();
  return reportedPaise === expectedPaise && currMatch;
}

export function parseUserAgentSummary(ua: string | null): {
  browser: string;
  os: string;
  deviceLabel: string;
} {
  const raw = (ua || '').slice(0, 300);
  let browser = 'Browser';
  if (/Edg\//i.test(raw)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(raw)) browser = 'Opera';
  else if (/Chrome\//i.test(raw) && !/Chromium/i.test(raw)) browser = 'Chrome';
  else if (/Firefox\//i.test(raw)) browser = 'Firefox';
  else if (/Safari\//i.test(raw) && !/Chrome/i.test(raw)) browser = 'Safari';

  let os = 'Unknown OS';
  if (/Windows/i.test(raw)) os = 'Windows';
  else if (/iPhone|iPad|iPod/i.test(raw)) os = 'iOS';
  else if (/Android/i.test(raw)) os = 'Android';
  else if (/Mac OS X|Macintosh/i.test(raw)) os = 'macOS';
  else if (/Linux/i.test(raw)) os = 'Linux';

  return { browser, os, deviceLabel: `${browser} on ${os}` };
}

export function extractClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for') || '';
  const first = forwarded.split(',')[0]?.trim();
  return first || req.headers.get('cf-connecting-ip') || req.headers.get('x-real-ip') || 'unknown';
}

export async function hashClientIp(req: Request): Promise<string> {
  const ip = extractClientIp(req);
  const salt = (typeof Deno !== 'undefined' ? Deno.env.get('SUPABASE_URL') : '') || 'skilvyn';
  return sha256Hex(`${salt}:ip:${ip}`);
}

/** Reads and parses a JSON request body with a strict byte-size cap to prevent payload DoS. */
export async function readJsonBody(
  req: Request,
  maxBytes = 65_536
): Promise<
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; status: number; error: string }
> {
  const contentLength = Number(req.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return { ok: false, status: 413, error: 'Request payload is too large.' };
  }
  const text = await req.text();
  if (new TextEncoder().encode(text).length > maxBytes) {
    return { ok: false, status: 413, error: 'Request payload is too large.' };
  }
  if (!text.trim()) return { ok: true, data: {} };
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'Invalid request body.' };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON request body.' };
  }
}

/** Exact, timing-safe check for an internal service-role bearer token. */
export function isServiceRoleBearer(req: Request): boolean {
  const serviceKey = (typeof Deno !== 'undefined' ? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') : '') || '';
  if (!serviceKey) return false;
  const auth = req.headers.get('Authorization') || '';
  const prefix = 'Bearer ';
  if (!auth.startsWith(prefix)) return false;
  const token = auth.slice(prefix.length).trim();
  return token.length > 0 && timingSafeEqual(token, serviceKey);
}

export async function logSecurityAudit(
  admin: SupabaseClient,
  params: {
    eventType: string;
    severity?: 'info' | 'warning' | 'high' | 'critical';
    actorUserId?: string | null;
    actorRole?: string | null;
    targetType?: string | null;
    targetId?: string | null;
    req?: Request;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  try {
    const ipHash = params.req ? await hashClientIp(params.req) : null;
    const ua = params.req ? (params.req.headers.get('user-agent') || '').slice(0, 300) : null;
    const requestId = params.req?.headers.get('x-request-id') || null;
    await admin.rpc('log_security_event', {
      p_event_type: params.eventType,
      p_severity: params.severity ?? 'info',
      p_actor_user_id: params.actorUserId ?? null,
      p_actor_role: params.actorRole ?? null,
      p_target_type: params.targetType ?? null,
      p_target_id: params.targetId ?? null,
      p_request_id: requestId,
      p_ip_hash: ipHash,
      p_user_agent: ua,
      p_metadata: params.metadata ?? {},
    });
  } catch {
    // Audit logging must not leak internal errors or crash caller responses.
  }
}

export interface AuthContext {
  user: { id: string; email?: string | null; email_confirmed_at?: string | null };
  profile: {
    id: string;
    role: string;
    is_active: boolean;
    email: string | null;
    full_name: string | null;
  };
}

export type AuthCheckResult =
  | { ok: true; ctx: AuthContext }
  | { ok: false; status: number; error: string; code?: string };

/**
 * Authenticates the caller via Supabase Auth, verifies active profile + RBAC role,
 * optionally verifies email confirmation, and enforces the Single Active Device policy
 * when a student sends their session token (or when strictly required).
 */
export async function requireAuthenticatedUser(
  req: Request,
  admin: SupabaseClient,
  opts?: {
    allowedRoles?: string[];
    requireEmailVerified?: boolean;
    /** When true, students MUST present a valid active x-skilvyn-session token. */
    enforceStudentSession?: boolean;
  }
): Promise<AuthCheckResult> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Authentication required.' };
  }

  const {
    data: { user },
    error: userError,
  } = await userClient(authHeader).auth.getUser();

  if (userError || !user) {
    return { ok: false, status: 401, error: 'Session is invalid or expired.' };
  }

  if (opts?.requireEmailVerified && !user.email_confirmed_at) {
    return {
      ok: false,
      status: 403,
      error: 'Please verify your email address before continuing.',
      code: 'EMAIL_NOT_VERIFIED',
    };
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('id, role, is_active, email, full_name')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile || !profile.is_active) {
    await logSecurityAudit(admin, {
      eventType: 'unauthorized_inactive_account',
      severity: 'warning',
      actorUserId: user.id,
      req,
    });
    return { ok: false, status: 403, error: 'Account is inactive or unavailable.' };
  }

  const role = String(profile.role);
  if (opts?.allowedRoles && !opts.allowedRoles.includes(role)) {
    await logSecurityAudit(admin, {
      eventType: 'unauthorized_role_access',
      severity: 'warning',
      actorUserId: user.id,
      actorRole: role,
      req,
      metadata: { required_roles: opts.allowedRoles, path: new URL(req.url).pathname },
    });
    return { ok: false, status: 403, error: 'You do not have permission to perform this action.' };
  }

  // Enforce Single Active Device session for student roles when header is present or required
  if (
    (opts?.enforceStudentSession || req.headers.has('x-skilvyn-session')) &&
    (role === 'online_student' || role === 'student')
  ) {
    const rawSessionToken = (req.headers.get('x-skilvyn-session') || '').trim();
    if (!rawSessionToken) {
      return {
        ok: false,
        status: 401,
        error: 'Your session has expired. Please sign in again.',
        code: 'SESSION_MISSING',
      };
    }
    const tokenHash = await sha256Hex(rawSessionToken);
    const { data: validation, error: valErr } = await admin.rpc('validate_user_session', {
      p_user_id: user.id,
      p_token_hash: tokenHash,
    });
    if (valErr || !validation || !(validation as { valid?: boolean }).valid) {
      const reason = String((validation as { reason?: string })?.reason || 'revoked');
      const isReplaced = reason === 'replaced_by_new_device';
      return {
        ok: false,
        status: 401,
        error: isReplaced
          ? 'Your account was signed in on another device. Please sign in again.'
          : 'Your session is no longer active. Please sign in again.',
        code: isReplaced ? 'SESSION_REPLACED' : 'SESSION_REVOKED',
      };
    }
  }

  return {
    ok: true,
    ctx: {
      user: { id: user.id, email: user.email, email_confirmed_at: user.email_confirmed_at },
      profile: {
        id: profile.id,
        role,
        is_active: Boolean(profile.is_active),
        email: profile.email ?? null,
        full_name: profile.full_name ?? null,
      },
    },
  };
}
