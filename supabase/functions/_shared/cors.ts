// Centralized CORS + security headers for Supabase Edge Functions.
// Restricts Access-Control-Allow-Origin to configured origins (ALLOWED_ORIGINS / APP_URL).

const BASE_ALLOWED_HEADERS =
  'authorization, x-client-info, apikey, content-type, x-skilvyn-session, x-webhook-signature, x-webhook-timestamp';

function parseAllowedOrigins(): string[] {
  const out = new Set<string>();
  const rawList = (typeof Deno !== 'undefined' ? Deno.env.get('ALLOWED_ORIGINS') : '') || '';
  const appUrl = (typeof Deno !== 'undefined' ? Deno.env.get('APP_URL') : '') || '';

  for (const entry of [...rawList.split(','), appUrl]) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    try {
      out.add(new URL(trimmed).origin);
    } catch {
      // Ignore malformed origin config
    }
  }

  // Allow local dev origin only when no production APP_URL is configured or APP_URL itself is localhost
  if (out.size === 0 || [...out].some((o) => o.includes('localhost') || o.includes('127.0.0.1'))) {
    // Vite falls back to 3001/5174 when 3000/5173 are busy, so allow those too.
    for (const dev of [3000, 3001, 5173, 5174]) {
      out.add(`http://localhost:${dev}`);
      out.add(`http://127.0.0.1:${dev}`);
    }
  }
  return [...out];
}

export function resolveAllowedOrigin(
  requestOrigin: string | null,
  allowedOrigins: string[]
): string | null {
  if (!requestOrigin) return null;
  let normalized: string;
  try {
    normalized = new URL(requestOrigin).origin;
  } catch {
    return null;
  }
  return allowedOrigins.includes(normalized) ? normalized : null;
}

export function getCorsHeaders(req?: Request): Record<string, string> {
  const allowed = parseAllowedOrigins();
  const reqOrigin = req?.headers.get('origin') ?? null;
  const matched = resolveAllowedOrigin(reqOrigin, allowed);

  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': BASE_ALLOWED_HEADERS,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
  };

  if (matched) {
    headers['Access-Control-Allow-Origin'] = matched;
  } else if (!reqOrigin && allowed.length > 0) {
    headers['Access-Control-Allow-Origin'] = allowed[0];
  }
  return headers;
}

// Backwards-compatible static headers object for legacy callers (falls back to first configured origin)
export const corsHeaders: Record<string, string> = getCorsHeaders();

export function preflightResponse(req: Request): Response {
  return new Response('ok', { status: 200, headers: getCorsHeaders(req) });
}

export function jsonResponse(
  body: unknown,
  status = 200,
  req?: Request,
  extraHeaders?: Record<string, string>
): Response {
  const requestId =
    req?.headers.get('x-request-id') || crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...getCorsHeaders(req),
      'Content-Type': 'application/json; charset=utf-8',
      'X-Request-Id': requestId,
      ...(extraHeaders ?? {}),
    },
  });
}
