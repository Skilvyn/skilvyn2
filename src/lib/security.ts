// Frontend security utilities: safe redirect/URL checks, avatar magic-byte validation,
// session-token headers for Single Active Device enforcement, and demo-mode gating.

const SESSION_TOKEN_KEY = 'skilvyn_active_session_v1';
let memorySessionToken: string | null = null;

/** Demo accounts are enabled ONLY in local dev or when explicitly opted in via env. */
export function isDemoAccountsAllowed(): boolean {
  const env = (import.meta as { env?: Record<string, unknown> }).env;
  return Boolean(env?.DEV || env?.VITE_ENABLE_DEMO_ACCOUNTS === 'true');
}

/**
 * Ensures post-login redirects can only target internal app paths.
 * Blocks protocol-relative ("//evil.com"), absolute ("https://..."), backslash, and control chars.
 */
export function sanitizeInternalPath(raw: unknown, fallback = '/student/dashboard'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed || !trimmed.startsWith('/')) return fallback;
  if (trimmed.startsWith('//') || trimmed.includes('\\') || /[\r\n\t\0]/.test(trimmed)) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, 'https://skilvyn.invalid');
    if (parsed.origin !== 'https://skilvyn.invalid') return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/** Allows only https:// URLs (blocks javascript:, data:, vbscript:, file:). */
export function isSafeExternalUrl(raw: unknown): boolean {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getActiveSessionToken(): string | null {
  if (memorySessionToken) return memorySessionToken;
  try {
    const stored = sessionStorage.getItem(SESSION_TOKEN_KEY);
    if (stored) {
      memorySessionToken = stored;
      return stored;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function setActiveSessionToken(token: string): void {
  memorySessionToken = token;
  try {
    sessionStorage.setItem(SESSION_TOKEN_KEY, token);
  } catch {
    // ignore storage errors
  }
}

export function clearActiveSessionToken(): void {
  memorySessionToken = null;
  try {
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function sessionHeaders(): Record<string, string> {
  const token = getActiveSessionToken();
  return token ? { 'x-skilvyn-session': token } : {};
}

// ─── File Upload Validation (MIME + Size + Magic Bytes) ─────────────────────

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_AVATAR_MIME: Record<string, 'jpg' | 'png' | 'webp'> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function matchesMagicBytes(bytes: Uint8Array, mime: string): boolean {
  if (bytes.length < 12) return false;
  if (mime === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mime === 'image/png') {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mime === 'image/webp') {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
}

/** Validates image MIME type, 2 MB size cap, and binary magic bytes before upload. */
export async function validateAvatarFile(
  file: File
): Promise<{ safeExt: 'jpg' | 'png' | 'webp'; mime: string }> {
  const safeExt = ALLOWED_AVATAR_MIME[file.type];
  if (!safeExt) {
    throw new Error('Only JPEG, PNG, or WebP images are allowed.');
  }
  if (file.size <= 0 || file.size > MAX_AVATAR_BYTES) {
    throw new Error('Image must be smaller than 2 MB.');
  }
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!matchesMagicBytes(head, file.type)) {
    throw new Error('File content does not match a valid JPEG, PNG, or WebP image.');
  }
  return { safeExt, mime: file.type };
}
