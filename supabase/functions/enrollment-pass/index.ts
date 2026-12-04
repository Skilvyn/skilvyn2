import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient } from '../_shared/supabase.ts';
import {
  hashClientIp,
  logSecurityAudit,
  randomTokenHex,
  readJsonBody,
  requireAuthenticatedUser,
  sha256Hex,
} from '../_shared/security.ts';

// Official Enrollment Pass & QR Verification Endpoint
//
// Public verification (GET ?token=... or POST { action: 'verify', token }):
//   - Rate limited by IP hash (30 req / 5 min) to prevent brute-force guessing
//   - Hashes token with SHA-256 and checks enrollment_passes
//   - NEVER returns email, phone, payment details, internal UUIDs, or private_token
//   - Returns a generic failure response for invalid, expired, or revoked passes
//
// Authenticated student actions (POST):
//   - action: 'issue' | 'regenerate' — creates a cryptographically random verification token
//     (32 bytes hex, completely separate from private_token), stores ONLY its SHA-256 hash,
//     revokes any previous active pass, and returns the raw token to the authenticated owner.
//   - action: 'status' — returns pass metadata (pass_code, issued_at, status) without raw token.
//   - action: 'revoke' — revokes the student's active pass immediately.

const PUBLIC_VERIFY_LIMIT = 30;
const PUBLIC_VERIFY_WINDOW_SEC = 5 * 60;
const REGEN_LIMIT = 5;
const REGEN_WINDOW_SEC = 60 * 60;
const TOKEN_FORMAT_RE = /^[a-f0-9]{48,128}$/i;

async function handlePublicVerify(req: Request, rawToken: string) {
  const admin = adminClient();
  const ipHash = await hashClientIp(req);

  const rl = await admin.rpc('check_rate_limit', {
    p_bucket: `qr_verify:${ipHash}`,
    p_limit: PUBLIC_VERIFY_LIMIT,
    p_window_seconds: PUBLIC_VERIFY_WINDOW_SEC,
  });
  const rlData = (rl.data ?? { allowed: true }) as { allowed: boolean; retry_after_seconds?: number };
  if (!rlData.allowed) {
    await logSecurityAudit(admin, {
      eventType: 'qr_verify_rate_limited',
      severity: 'warning',
      req,
      metadata: { retry_after: rlData.retry_after_seconds },
    });
    return jsonResponse(
      { error: 'Too many verification requests. Please wait a moment and try again.' },
      429,
      req
    );
  }

  const token = rawToken.trim();
  if (!TOKEN_FORMAT_RE.test(token)) {
    await logSecurityAudit(admin, {
      eventType: 'qr_verify_failed',
      severity: 'info',
      req,
      metadata: { reason: 'malformed_token' },
    });
    return jsonResponse(
      { valid: false, error: 'This enrollment pass is invalid, revoked, or has expired.' },
      404,
      req
    );
  }

  const tokenHash = await sha256Hex(token);
  const { data, error } = await admin.rpc('verify_enrollment_pass_hash', {
    p_token_hash: tokenHash,
  });
  if (error) throw error;

  const result = (data ?? { valid: false }) as Record<string, unknown>;
  if (!result.valid) {
    await logSecurityAudit(admin, {
      eventType: 'qr_verify_failed',
      severity: 'info',
      req,
      metadata: { reason: result.pass_status ?? 'not_found' },
    });
    // Generic message so callers cannot distinguish nonexistent vs revoked tokens
    return jsonResponse(
      { valid: false, error: 'This enrollment pass is invalid, revoked, or has expired.' },
      404,
      req
    );
  }

  // Whitelist output fields strictly — defense in depth against accidental PII leakage
  return jsonResponse(
    {
      valid: true,
      pass: {
        student_name: result.student_name,
        student_id: result.student_id,
        course_name: result.course_name,
        batch_name: result.batch_name,
        enrolled_on: result.enrolled_on,
        enrollment_status: result.enrollment_status,
        pass_status: result.pass_status,
        pass_code: result.pass_code,
      },
    },
    200,
    req
  );
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflightResponse(req);

  try {
    // Public GET verification: /functions/v1/enrollment-pass?token=<hex>
    if (req.method === 'GET') {
      const url = new URL(req.url);
      const token = url.searchParams.get('token') || '';
      return await handlePublicVerify(req, token);
    }

    if (req.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed' }, 405, req);
    }

    const parsed = await readJsonBody(req, 16_384);
    if (parsed.ok === false) return jsonResponse({ error: parsed.error }, parsed.status, req);
    const body = parsed.data;
    const action = typeof body.action === 'string' ? body.action.trim() : '';

    // Public POST verification
    if (action === 'verify') {
      const token = typeof body.token === 'string' ? body.token : '';
      return await handlePublicVerify(req, token);
    }

    // Authenticated student pass management
    const admin = adminClient();
    const auth = await requireAuthenticatedUser(req, admin, {
      allowedRoles: ['online_student'],
      enforceStudentSession: true,
    });
    if (auth.ok === false) {
      return jsonResponse({ error: auth.error, code: auth.code }, auth.status, req);
    }

    const { user } = auth.ctx;
    const { data: student } = await admin
      .from('online_students')
      .select('id, is_paid')
      .eq('profile_id', user.id)
      .maybeSingle();

    if (!student) return jsonResponse({ error: 'Student account not found.' }, 404, req);

    if (action === 'status') {
      const { data: passRow } = await admin
        .from('enrollment_passes')
        .select('id, pass_code, status, issued_at, expires_at')
        .eq('online_student_id', student.id)
        .eq('status', 'active')
        .maybeSingle();

      return jsonResponse(
        {
          is_paid: Boolean(student.is_paid),
          active_pass: passRow ?? null,
        },
        200,
        req
      );
    }

    if (action === 'issue' || action === 'regenerate') {
      if (!student.is_paid) {
        return jsonResponse(
          { error: 'An enrollment pass is issued only after verified payment.' },
          403,
          req
        );
      }

      const rl = await admin.rpc('check_rate_limit', {
        p_bucket: `pass_issue:${user.id}`,
        p_limit: REGEN_LIMIT,
        p_window_seconds: REGEN_WINDOW_SEC,
      });
      if (!(rl.data as { allowed?: boolean })?.allowed) {
        return jsonResponse(
          { error: 'Too many pass regeneration requests. Try again later.' },
          429,
          req
        );
      }

      // Generate a fresh 256-bit cryptographically random token (never private_token)
      const rawToken = randomTokenHex(32);
      const tokenHash = await sha256Hex(rawToken);
      const passCode = `SKV-${rawToken.slice(0, 8).toUpperCase()}`;

      const { data: passId, error: issueErr } = await admin.rpc('issue_enrollment_pass', {
        p_online_student_id: student.id,
        p_token_hash: tokenHash,
        p_pass_code: passCode,
        p_actor_id: user.id,
      });
      if (issueErr) throw issueErr;

      await logSecurityAudit(admin, {
        eventType: action === 'regenerate' ? 'enrollment_pass_regenerated' : 'enrollment_pass_issued',
        severity: 'info',
        actorUserId: user.id,
        actorRole: 'online_student',
        targetType: 'enrollment_pass',
        targetId: String(passId),
        req,
        metadata: { pass_code: passCode },
      });

      return jsonResponse(
        {
          pass_id: passId,
          verification_token: rawToken,
          pass_code: passCode,
          issued_at: new Date().toISOString(),
        },
        200,
        req
      );
    }

    if (action === 'revoke') {
      await admin
        .from('enrollment_passes')
        .update({
          status: 'revoked',
          revoked_at: new Date().toISOString(),
          revoked_by: user.id,
          revoked_reason: 'revoked_by_student',
        })
        .eq('online_student_id', student.id)
        .eq('status', 'active');

      await logSecurityAudit(admin, {
        eventType: 'enrollment_pass_revoked',
        severity: 'info',
        actorUserId: user.id,
        actorRole: 'online_student',
        targetType: 'online_student',
        targetId: student.id,
        req,
      });

      return jsonResponse({ ok: true }, 200, req);
    }

    return jsonResponse({ error: 'Unsupported action.' }, 400, req);
  } catch (err) {
    console.error('enrollment-pass error:', err instanceof Error ? err.message : 'unknown');
    return jsonResponse({ error: 'Unable to process enrollment pass request.' }, 500, req);
  }
});
