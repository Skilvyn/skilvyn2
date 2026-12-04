import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { sessionHeaders } from '../lib/security';
import { preLoginCheck, recordLoginFailure } from './sessionService';
import type { OnlineRole, StudentSignupDetails } from '../lib/course.types';
import {
  ensureAffiliateRow,
  ensureOnlineStudentRow,
} from './courseService';

export interface OnlineProfile {
  id: string;
  role: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  phone: string | null;
  is_active: boolean;
}

export async function fetchOnlineProfile(
  userId: string
): Promise<OnlineProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, role, full_name, email, avatar_url, phone, is_active')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data as OnlineProfile | null;
}

/**
 * Creates the profile + student/affiliate rows from the sign-up details that
 * were stored in auth user metadata. This runs once the user has a real
 * session, because RLS needs auth.uid() to be set.
 */
const inflightAccountRows = new Map<string, Promise<boolean>>();

function createAccountRows(user: User): Promise<boolean> {
  // verifyOtp triggers onAuthStateChange (which also provisions rows), so share
  // one in-flight run per user to avoid duplicate inserts.
  const existing = inflightAccountRows.get(user.id);
  if (existing) return existing;
  const run = createAccountRowsOnce(user).finally(() => {
    inflightAccountRows.delete(user.id);
  });
  inflightAccountRows.set(user.id, run);
  return run;
}

const OAUTH_ROLE_KEY = 'skilvyn_oauth_role';

function readPendingOAuthRole(): OnlineRole | null {
  if (typeof window === 'undefined') return null;
  const fromUrl = new URLSearchParams(window.location.search).get('oauth_role');
  const stored = window.sessionStorage.getItem(OAUTH_ROLE_KEY);
  const role = fromUrl || stored;
  return role === 'online_student' || role === 'affiliate' ? role : null;
}

function clearPendingOAuthRole() {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(OAUTH_ROLE_KEY);
  const url = new URL(window.location.href);
  if (!url.searchParams.has('oauth_role')) return;
  url.searchParams.delete('oauth_role');
  const next = `${url.pathname}${url.search}${url.hash}`;
  window.history.replaceState({}, '', next);
}

async function createAccountRowsOnce(user: User): Promise<boolean> {
  const meta = (user.user_metadata || {}) as Record<string, string | undefined>;
  let role = meta.role as OnlineRole | undefined;
  if (role !== 'online_student' && role !== 'affiliate') {
    const pending = readPendingOAuthRole();
    if (!pending) return false;
    role = pending;
  }

  const email = (user.email || '').toLowerCase();
  const fullName =
    (meta.full_name || meta.name || '').trim() || email.split('@')[0] || 'Student';
  const phone = meta.phone || null;
  const avatar = meta.avatar_url || meta.picture || null;

  if (meta.role !== role || !meta.full_name) {
    await supabase.auth
      .updateUser({ data: { role, full_name: fullName } })
      .catch(() => undefined);
  }

  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      id: user.id,
      email,
      full_name: fullName,
      role,
      phone,
      avatar_url: avatar,
      is_active: true,
    },
    { onConflict: 'id' }
  );
  if (profileError) throw profileError;

  if (role === 'online_student') {
    await ensureOnlineStudentRow(user.id, {
      phone: phone ?? undefined,
      occupation_type: meta.occupation_type ?? null,
      institute_name: meta.institute_name ?? null,
      guardian_relation: meta.guardian_relation ?? null,
      guardian_name: meta.guardian_name ?? null,
      guardian_phone: meta.guardian_phone ?? null,
    });
  } else {
    await ensureAffiliateRow(user.id, fullName, {
      phone,
      terms_accepted_at: meta.terms_accepted_at ?? null,
      terms_version: meta.terms_version ?? null,
    });
  }
  clearPendingOAuthRole();
  return true;
}

/** Sends the browser to Google. The account is created when Google redirects back. */
export async function signInWithGoogle(role: OnlineRole) {
  if (typeof window === 'undefined') throw new Error('Google sign-in is only available in the browser.');
  window.sessionStorage.setItem(OAUTH_ROLE_KEY, role);
  const redirectTo = `${window.location.origin}${window.location.pathname}?oauth_role=${role}`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) {
    window.sessionStorage.removeItem(OAUTH_ROLE_KEY);
    if (/provider is not enabled|unsupported provider|validation_failed/i.test(error.message)) {
      throw new Error(
        'Google sign-in is not switched on in Supabase yet. Enable the Google provider, then try again.'
      );
    }
    throw error;
  }
}

/** Reads an OAuth failure that Supabase sent back on the redirect URL, then removes it. */
export function consumeOAuthError(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('error_description') || params.get('error');
  if (!raw) return null;
  params.delete('error');
  params.delete('error_description');
  params.delete('error_code');
  const next = `${window.location.pathname}${params.toString() ? `?${params}` : ''}${window.location.hash}`;
  window.history.replaceState({}, '', next);
  return decodeURIComponent(raw.replace(/\+/g, ' '));
}

/** Called when a verified user has no profile row yet. */
export async function ensureAccountForCurrentUser(): Promise<boolean> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return false;
  return createAccountRows(data.user);
}

export interface SignUpResult {
  needsEmailOtp: false;
  email: string;
}

const CONFIRM_EMAIL_MSG =
  'Supabase is still requiring an email code. Turn off "Confirm email" under Authentication → Providers → Email, then create the account again.';

export async function signUpOnline(params: {
  email: string;
  password: string;
  fullName: string;
  role: OnlineRole;
  phone?: string;
  student?: StudentSignupDetails;
  /** Version label of the Terms the user accepted (stored with a timestamp). */
  termsVersion?: string;
}): Promise<SignUpResult> {
  const { password, fullName, role, phone, student, termsVersion } = params;
  const email = params.email.trim().toLowerCase();

  // No email code. The account is created from the form details and signed in immediately.
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        role,
        phone: phone ?? '',
        ...(termsVersion
          ? { terms_accepted_at: new Date().toISOString(), terms_version: termsVersion }
          : {}),
        ...(student
          ? {
              occupation_type: student.occupationType,
              institute_name: student.instituteName,
              guardian_relation: student.guardianRelation,
              guardian_name: student.guardianName,
              guardian_phone: student.guardianPhone,
            }
          : {}),
      },
    },
  });
  if (error) {
    if (/already registered|already exists/i.test(error.message)) {
      throw new Error('An account with this email already exists. Please sign in.');
    }
    if (/rate limit|confirmation email|error sending/i.test(error.message)) {
      throw new Error(CONFIRM_EMAIL_MSG);
    }
    throw error;
  }
  if (!data.user) throw new Error('Could not create the account. Please try again.');
  if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('An account with this email already exists. Please sign in.');
  }

  let user = data.user;
  if (!data.session) {
    const signedIn = await supabase.auth.signInWithPassword({ email, password });
    if (signedIn.error || !signedIn.data.user) {
      if (signedIn.error && /email not confirmed/i.test(signedIn.error.message)) {
        throw new Error(CONFIRM_EMAIL_MSG);
      }
      throw new Error(signedIn.error?.message || 'Account created, but sign-in failed. Please sign in.');
    }
    user = signedIn.data.user;
  }

  await createAccountRows(user);
  return { needsEmailOtp: false, email };
}

export async function signInOnline(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  const limit = await preLoginCheck(normalized);
  if (!limit.allowed) {
    throw new Error(
      limit.error || 'Too many failed attempts. Please wait a few minutes and try again.'
    );
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalized,
    password,
  });
  if (error) {
    await recordLoginFailure(normalized);
    if (/email not confirmed/i.test(error.message)) {
      throw new Error(CONFIRM_EMAIL_MSG);
    }
    throw new Error('Invalid email or password. Please check your credentials and try again.');
  }
  return data;
}

export async function signOutOnline() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function updatePasswordOnline(newPassword: string) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function requestPasswordResetOnline(email: string) {
  // Reset email is sent by our Edge Function via Gmail SMTP. The response is the
  // same whether or not the account exists (no account enumeration).
  await invokeAuthEmail('password_reset_request', {
    email: email.trim().toLowerCase(),
  });
}
// ─── Email change (account email) ───────────────────────────────────────────

/** Sends a 6-digit code (via Gmail SMTP) to the NEW address. The email only changes after verify. */
export async function requestAccountEmailChange(newEmail: string) {
  await invokeOtpFunction('send-email-otp', {
    purpose: 'account_email',
    email: newEmail.trim().toLowerCase(),
  });
}

export async function verifyAccountEmailChange(newEmail: string, token: string) {
  await invokeOtpFunction('verify-email-otp', {
    purpose: 'account_email',
    email: newEmail.trim().toLowerCase(),
    code: token.replace(/\D/g, ''),
  });
  // Pull the updated email into the local session (best effort).
  await supabase.auth.refreshSession().catch(() => undefined);
}
// ─── Email change (Google Meet Gmail) ───────────────────────────────────────

async function invokeEdge(
  name: string,
  body: Record<string, unknown>,
  headers?: Record<string, string>
) {
  const { data, error } = await supabase.functions.invoke(name, {
    body,
    ...(headers ? { headers } : {}),
  });
  if (error) {
    let message = error.message;
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      const parsed = await ctx.json().catch(() => null);
      if (parsed && typeof parsed.error === 'string') message = parsed.error;
      else if (parsed && typeof parsed.message === 'string') message = parsed.message;
    }
    if (/not found|failed to send a request/i.test(message)) {
      message =
        'Auth email function is not deployed on Supabase yet. Deploy auth-email, then try again.';
    }
    throw new Error(message);
  }
  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String((data as { error: unknown }).error));
  }
  return data;
}

/** Public (pre-login) auth emails sent through Gmail SMTP by the `auth-email` function. */
function invokeAuthEmail(
  action: 'signup_start' | 'signup_verify' | 'signup_resend' | 'password_reset_request',
  body: Record<string, unknown>
) {
  return invokeEdge('auth-email', { action, ...body });
}

function invokeOtpFunction(
  name: 'send-email-otp' | 'verify-email-otp',
  body: Record<string, unknown>
) {
  return invokeEdge(name, body, sessionHeaders());
}

export async function sendMeetGmailOtp(email: string) {
  await invokeOtpFunction('send-email-otp', {
    purpose: 'meet_gmail',
    email: email.trim().toLowerCase(),
  });
}

export async function verifyMeetGmailOtp(email: string, code: string) {
  await invokeOtpFunction('verify-email-otp', {
    purpose: 'meet_gmail',
    email: email.trim().toLowerCase(),
    code: code.replace(/\D/g, ''),
  });
}
