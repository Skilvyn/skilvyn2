import { supabase } from '../lib/supabase';
import {
  clearActiveSessionToken,
  getActiveSessionToken,
  sessionHeaders,
  setActiveSessionToken,
} from '../lib/security';

export interface ActiveSessionMeta {
  id: string;
  device_label: string | null;
  browser: string | null;
  os: string | null;
  is_active: boolean;
  is_current: boolean;
  created_at: string;
  last_active_at: string;
  expires_at: string;
  revoked_at: string | null;
  revoked_reason: string | null;
}

export interface EnrollmentPassInfo {
  student_name: string;
  student_id: string;
  course_name: string;
  batch_name: string;
  enrolled_on: string;
  enrollment_status: 'active' | 'inactive';
  pass_status: string;
  pass_code?: string;
}

async function parseFnError(error: unknown): Promise<{ message: string; code?: string; status?: number }> {
  let message = error instanceof Error ? error.message : 'Request failed.';
  let code: string | undefined;
  let status: number | undefined;
  const ctx = (error as { context?: Response })?.context;
  if (ctx && typeof ctx.json === 'function') {
    status = ctx.status;
    try {
      const body = (await ctx.json()) as { error?: string; code?: string };
      if (body?.error) message = body.error;
      if (body?.code) code = body.code;
    } catch {
      // ignore non-JSON error body
    }
  }
  return { message, code, status };
}

async function invokeAuthSession<T>(body: Record<string, unknown>, includeSession = true): Promise<T> {
  const { data, error } = await supabase.functions.invoke('auth-session', {
    body,
    headers: includeSession ? sessionHeaders() : undefined,
  });
  if (error) {
    const parsed = await parseFnError(error);
    const err = new Error(parsed.message) as Error & { code?: string; status?: number };
    err.code = parsed.code;
    err.status = parsed.status;
    throw err;
  }
  return data as T;
}

/** Checks server-side login rate limit / temporary lockout before calling Supabase Auth. */
export async function preLoginCheck(email: string): Promise<{ allowed: boolean; error?: string }> {
  try {
    const data = await invokeAuthSession<{ allowed: boolean; error?: string }>(
      { action: 'pre_login_check', email: email.trim().toLowerCase() },
      false
    );
    return data;
  } catch (e) {
    const err = e as Error & { status?: number };
    if (err.status === 429) {
      return { allowed: false, error: err.message };
    }
    // Fail open only if edge function is temporarily unreachable so auth isn't hard-bricked in local dev
    return { allowed: true };
  }
}

export async function recordLoginFailure(email: string): Promise<void> {
  await invokeAuthSession({ action: 'record_login_failure', email: email.trim().toLowerCase() }, false).catch(
    () => undefined
  );
}

/**
 * Atomically creates a server-side session for this device.
 * For students, any previously active device session is revoked immediately on the server.
 */
export async function registerDeviceSession(): Promise<{
  session_id: string;
  device_label: string;
  revoked_prior_sessions: number;
} | null> {
  try {
    const res = await invokeAuthSession<{
      session_id: string;
      session_token: string;
      device_label: string;
      revoked_prior_sessions: number;
    }>({ action: 'register' }, false);
    if (res.session_token) {
      setActiveSessionToken(res.session_token);
    }
    return {
      session_id: res.session_id,
      device_label: res.device_label,
      revoked_prior_sessions: res.revoked_prior_sessions,
    };
  } catch {
    return null;
  }
}

export async function validateDeviceSession(): Promise<{
  valid: boolean;
  reason?: string;
}> {
  const token = getActiveSessionToken();
  if (!token) return { valid: false, reason: 'missing_session' };
  try {
    return await invokeAuthSession<{ valid: boolean; reason?: string }>(
      { action: 'validate', session_token: token },
      true
    );
  } catch (e) {
    const err = e as Error & { status?: number };
    if (err.status === 401) return { valid: false, reason: 'revoked' };
    // Transient network error: do not falsely sign out
    return { valid: true };
  }
}

export async function listMySessions(): Promise<ActiveSessionMeta[]> {
  const res = await invokeAuthSession<{ sessions: ActiveSessionMeta[] }>({ action: 'list' }, true);
  return res.sessions ?? [];
}

export async function revokeCurrentSession(): Promise<void> {
  try {
    await invokeAuthSession({ action: 'revoke' }, true);
  } catch {
    // proceed with local sign-out
  } finally {
    clearActiveSessionToken();
  }
}

export async function logoutAllMyDevices(): Promise<void> {
  try {
    await invokeAuthSession({ action: 'revoke_all' }, true);
  } finally {
    clearActiveSessionToken();
  }
}

// ─── Enrollment Pass (separate hashed verification token, never private_token) ──

export async function fetchMyPassStatus(): Promise<{
  is_paid: boolean;
  active_pass: { id: string; pass_code: string; status: string; issued_at: string } | null;
}> {
  const { data, error } = await supabase.functions.invoke('enrollment-pass', {
    body: { action: 'status' },
    headers: sessionHeaders(),
  });
  if (error) {
    const parsed = await parseFnError(error);
    throw new Error(parsed.message);
  }
  return data;
}

export async function issueOrRegeneratePass(
  action: 'issue' | 'regenerate'
): Promise<{ pass_id: string; verification_token: string; pass_code: string; issued_at: string }> {
  const { data, error } = await supabase.functions.invoke('enrollment-pass', {
    body: { action },
    headers: sessionHeaders(),
  });
  if (error) {
    const parsed = await parseFnError(error);
    throw new Error(parsed.message);
  }
  return data;
}

export async function verifyPublicEnrollmentPass(
  token: string,
  signal?: AbortSignal
): Promise<EnrollmentPassInfo> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl) throw new Error('Verification service is not configured.');

  const res = await fetch(
    `${supabaseUrl}/functions/v1/enrollment-pass?token=${encodeURIComponent(token)}`,
    {
      method: 'GET',
      headers: anonKey
        ? { apikey: anonKey, Authorization: `Bearer ${anonKey}` }
        : undefined,
      signal,
    }
  );
  const body = (await res.json().catch(() => ({}))) as {
    valid?: boolean;
    pass?: EnrollmentPassInfo;
    error?: string;
  };
  if (!res.ok || !body.valid || !body.pass) {
    throw new Error(
      body.error || 'This enrollment pass is invalid, revoked, or has expired.'
    );
  }
  return body.pass;
}

// ─── Protected Course Media Access (short-lived signed URLs) ────────────────

export async function requestAuthorizedMediaUrl(
  kind: 'lecture' | 'material',
  itemId: string
): Promise<{ url: string; signed: boolean; expires_in_seconds: number | null }> {
  const { data, error } = await supabase.functions.invoke('media-access', {
    body: { kind, item_id: itemId },
    headers: sessionHeaders(),
  });
  if (error) {
    const parsed = await parseFnError(error);
    throw new Error(parsed.message);
  }
  return data;
}

// ─── DPDP Data Deletion Request ─────────────────────────────────────────────

export async function submitDataDeletionRequest(reason: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Please sign in to submit a request.');
  const { error } = await supabase.from('data_deletion_requests').insert({
    user_id: user.id,
    reason: reason.trim().slice(0, 500),
    status: 'pending',
  });
  if (error) throw error;
}
