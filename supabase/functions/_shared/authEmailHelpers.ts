// Pure helpers for the Gmail-SMTP auth email flow (no Deno / network access).

export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_SECONDS = 45;

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

export function normalizeEmail(v: unknown): string {
  return typeof v === 'string' ? v.trim().toLowerCase() : '';
}

export function isValidEmail(v: string): boolean {
  return v.length <= 254 && EMAIL_RE.test(v);
}

export function isStrongPassword(p: unknown): p is string {
  return (
    typeof p === 'string' &&
    p.length >= 8 &&
    p.length <= 128 &&
    /[a-z]/.test(p) &&
    /[A-Z]/.test(p) &&
    /\d/.test(p)
  );
}

export function generateOtpCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return String(n).padStart(6, '0');
}

export function normalizeOtpInput(v: unknown): string {
  return typeof v === 'string' ? v.replace(/\D/g, '') : '';
}

const ROLES = new Set(['online_student', 'affiliate']);
const OCCUPATIONS = new Set([
  'college_student',
  'school_student',
  'working_professional',
  'entrepreneur',
]);
const GUARDIAN_RELATIONS = new Set(['father', 'mother']);

function str(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

export type SignupMetadataResult =
  | { ok: true; metadata: Record<string, string> }
  | { ok: false; error: string };

/** Validates client-supplied signup fields and returns the user_metadata to store. */
export function buildSignupMetadata(body: Record<string, unknown>): SignupMetadataResult {
  const fullName = str(body.full_name, 120);
  if (fullName.length < 2) return { ok: false, error: 'Enter your full name.' };

  const role = str(body.role, 40);
  if (!ROLES.has(role)) return { ok: false, error: 'Invalid account type.' };

  const phone = str(body.phone, 20);
  if (phone && !/^[0-9+\-\s]{7,20}$/.test(phone)) {
    return { ok: false, error: 'Enter a valid phone number.' };
  }

  const metadata: Record<string, string> = { full_name: fullName, role };
  if (phone) metadata.phone = phone;

  const termsVersion = str(body.terms_version, 40);
  if (termsVersion) {
    metadata.terms_version = termsVersion;
    metadata.terms_accepted_at = new Date().toISOString();
  }

  const student = body.student;
  if (student && typeof student === 'object' && !Array.isArray(student)) {
    const s = student as Record<string, unknown>;
    const occupation = str(s.occupation_type, 40);
    if (occupation) {
      if (!OCCUPATIONS.has(occupation)) return { ok: false, error: 'Invalid occupation.' };
      metadata.occupation_type = occupation;
    }
    const institute = str(s.institute_name, 200);
    if (institute) metadata.institute_name = institute;

    const relation = str(s.guardian_relation, 20);
    if (relation) {
      if (!GUARDIAN_RELATIONS.has(relation)) return { ok: false, error: 'Invalid guardian relation.' };
      metadata.guardian_relation = relation;
    }
    const gName = str(s.guardian_name, 120);
    if (gName) metadata.guardian_name = gName;
    const gPhone = str(s.guardian_phone, 20).replace(/\D/g, '').slice(-10);
    if (gPhone) {
      if (!/^[6-9]\d{9}$/.test(gPhone)) {
        return { ok: false, error: 'Enter a valid 10-digit guardian mobile number.' };
      }
      metadata.guardian_phone = gPhone;
    }
  }

  return { ok: true, metadata };
}
