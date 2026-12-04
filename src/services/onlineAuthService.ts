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
 * were stored in auth user metadata. This runs only once the user has a real
 * session (i.e. after the email OTP has been verified), because RLS needs
 * auth.uid() to be set.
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

async function createAccountRowsOnce(user: User): Promise<boolean> {
  const meta = (user.user_metadata || {}) as Record<string, string | undefined>;
  const role = meta.role as OnlineRole | undefined;
  if (role !== 'online_student' && role !== 'affiliate') return false;

  const email = (user.email || '').toLowerCase();
  const fullName = meta.full_name || email.split('@')[0] || 'Student';
  const phone = meta.phone || null;

  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      id: user.id,
      email,
      full_name: fullName,
      role,
      phone,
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
  return true;
}

/** Called when a verified user has no profile row yet. */
export async function ensureAccountForCurrentUser(): Promise<boolean> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return false;
  return createAccountRows(data.user);
}

export interface SignUpResult {
  /** True when the user must enter the emailed 6-digit code before signing in. */
  needsEmailOtp: boolean;
  email: string;
}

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
  if (error) throw error;
  if (!data.user) throw new Error('Signup failed.');

  // Avoid account enumeration: return the same OTP flow when identities is empty
  if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return { needsEmailOtp: true, email };
  }

  if (data.session) {
    // Email confirmation is disabled in Supabase: no OTP can be required.
    await createAccountRows(data.user);
    return { needsEmailOtp: false, email };
  }

  return { needsEmailOtp: true, email };
}

export async function verifySignupOtp(email: string, token: string) {
  const { data, error } = await supabase.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: token.replace(/\D/g, ''),
    type: 'signup',
  });
  if (error) throw error;
  if (!data.user) throw new Error('Verification failed. Please try again.');
  await createAccountRows(data.user);
  return data;
}

export async function resendSignupOtp(email: string) {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
  });
  if (error) throw error;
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
    // Preserve explicit email-confirmation hint only when needed for OTP handoff;
    // keep credential errors generic to prevent account enumeration.
    if (/email not confirmed/i.test(error.message)) {
      throw error;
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
  const redirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}/student/auth?recovery=1`
      : undefined;
  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    redirectTo ? { redirectTo } : undefined
  );
  // Suppress account-existence leaks; only surface rate-limit errors
  if (error && /rate limit|too many/i.test(error.message)) {
    throw new Error('Too many reset requests. Please wait a few minutes and try again.');
  }
}

// ─── Email change (account email) ───────────────────────────────────────────

/** Sends a 6-digit code to the NEW address. The email only changes after verify. */
export async function requestAccountEmailChange(newEmail: string) {
  const { error } = await supabase.auth.updateUser({
    email: newEmail.trim().toLowerCase(),
  });
  if (error) throw error;
}

export async function verifyAccountEmailChange(newEmail: string, token: string) {
  const email = newEmail.trim().toLowerCase();
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token: token.replace(/\D/g, ''),
    type: 'email_change',
  });
  if (error) throw error;
  if (data.user) {
    await supabase.from('profiles').update({ email }).eq('id', data.user.id);
  }
}

// ─── Email change (Google Meet Gmail) ───────────────────────────────────────

async function invokeOtpFunction(
  name: 'send-email-otp' | 'verify-email-otp',
  body: Record<string, unknown>
) {
  const { data, error } = await supabase.functions.invoke(name, {
    body,
    headers: sessionHeaders(),
  });
  if (error) {
    let message = error.message;
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      const parsed = await ctx.json().catch(() => null);
      if (parsed && typeof parsed.error === 'string') message = parsed.error;
    }
    throw new Error(message);
  }
  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String((data as { error: unknown }).error));
  }
  return data;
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
