import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient } from '../_shared/supabase.ts';
import {
  isValidUuid,
  logSecurityAudit,
  readJsonBody,
  requireAuthenticatedUser,
} from '../_shared/security.ts';

// Authorization-controlled course media access (recorded videos & study materials).
// Enforces:
//   1. Authenticated user with verified active Single-Device Session (for students)
//   2. Paid enrollment + batch ownership (or assigned instructor / academic admin)
//   3. Issues short-lived signed URLs (300 seconds = 5 minutes) for Supabase Storage assets
//      so revoking a session limits continued playback to at most the remaining signed-URL window.

const SIGNED_URL_TTL_SECONDS = 300; // 5 minutes

function parseStorageRef(urlOrPath: string): { bucket: string; path: string } | null {
  // Format 1: storage://bucket/path/to/file.mp4
  if (urlOrPath.startsWith('storage://')) {
    const rest = urlOrPath.slice('storage://'.length);
    const slash = rest.indexOf('/');
    if (slash <= 0) return null;
    return { bucket: rest.slice(0, slash), path: rest.slice(slash + 1) };
  }
  return null;
}

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflightResponse(req);
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, req);

  const parsed = await readJsonBody(req, 8_192);
  if (parsed.ok === false) return jsonResponse({ error: parsed.error }, parsed.status, req);

  const admin = adminClient();
  const auth = await requireAuthenticatedUser(req, admin, {
    allowedRoles: ['online_student', 'instructor', 'academic_admin', 'admin', 'super_admin'],
    enforceStudentSession: true,
  });
  if (auth.ok === false) {
    return jsonResponse({ error: auth.error, code: auth.code }, auth.status, req);
  }

  const { user, profile } = auth.ctx;
  const kind = typeof parsed.data.kind === 'string' ? parsed.data.kind : '';
  const itemId = typeof parsed.data.item_id === 'string' ? parsed.data.item_id.trim() : '';

  if (!['lecture', 'material'].includes(kind) || !isValidUuid(itemId)) {
    return jsonResponse({ error: 'Valid kind (lecture|material) and item_id required.' }, 400, req);
  }

  try {
    // Load the requested resource
    let resourceBatchId: string | null = null;
    let rawUrl: string | null = null;

    if (kind === 'lecture') {
      const { data } = await admin
        .from('recorded_lectures')
        .select('id, batch_id, video_url, is_published')
        .eq('id', itemId)
        .maybeSingle();
      if (!data || !data.is_published) {
        return jsonResponse({ error: 'Lecture not found.' }, 404, req);
      }
      resourceBatchId = data.batch_id;
      rawUrl = data.video_url;
    } else {
      const { data } = await admin
        .from('course_days')
        .select('id, batch_id, material_url, is_published')
        .eq('id', itemId)
        .maybeSingle();
      if (!data || !data.is_published) {
        return jsonResponse({ error: 'Material not found.' }, 404, req);
      }
      resourceBatchId = data.batch_id;
      rawUrl = data.material_url;
    }

    if (!rawUrl) {
      return jsonResponse({ error: 'Resource URL is not available.' }, 404, req);
    }

    // Resource-level authorization check
    if (profile.role === 'online_student') {
      const { data: student } = await admin
        .from('online_students')
        .select('id, is_paid, batch_id')
        .eq('profile_id', user.id)
        .maybeSingle();

      if (!student || !student.is_paid) {
        await logSecurityAudit(admin, {
          eventType: 'unauthorized_media_access',
          severity: 'warning',
          actorUserId: user.id,
          actorRole: profile.role,
          targetType: kind,
          targetId: itemId,
          req,
          metadata: { reason: 'not_paid' },
        });
        return jsonResponse({ error: 'Active enrollment is required to access course media.' }, 403, req);
      }

      if (resourceBatchId && student.batch_id !== resourceBatchId) {
        await logSecurityAudit(admin, {
          eventType: 'unauthorized_media_access',
          severity: 'warning',
          actorUserId: user.id,
          actorRole: profile.role,
          targetType: kind,
          targetId: itemId,
          req,
          metadata: { reason: 'batch_mismatch' },
        });
        return jsonResponse({ error: 'You are not enrolled in this batch.' }, 403, req);
      }
    } else if (profile.role === 'instructor' && resourceBatchId) {
      const { data: assigned } = await admin
        .from('instructor_batches')
        .select('id')
        .eq('instructor_profile_id', user.id)
        .eq('batch_id', resourceBatchId)
        .maybeSingle();
      if (!assigned) {
        return jsonResponse({ error: 'Batch is not assigned to this instructor.' }, 403, req);
      }
    }

    // If stored in private Supabase Storage (storage://bucket/path), issue short-lived signed URL
    const storageRef = parseStorageRef(rawUrl);
    if (storageRef) {
      const { data: signed, error: signErr } = await admin.storage
        .from(storageRef.bucket)
        .createSignedUrl(storageRef.path, SIGNED_URL_TTL_SECONDS);
      if (signErr || !signed?.signedUrl) {
        return jsonResponse({ error: 'Unable to authorize media file.' }, 500, req);
      }
      return jsonResponse(
        {
          url: signed.signedUrl,
          signed: true,
          expires_in_seconds: SIGNED_URL_TTL_SECONDS,
        },
        200,
        req
      );
    }

    if (!isSafeHttpsUrl(rawUrl)) {
      return jsonResponse({ error: 'Unsafe resource URL blocked.' }, 400, req);
    }

    return jsonResponse(
      {
        url: rawUrl,
        signed: false,
        expires_in_seconds: null,
      },
      200,
      req
    );
  } catch (err) {
    console.error('media-access error:', err instanceof Error ? err.message : 'unknown');
    return jsonResponse({ error: 'Unable to load course media.' }, 500, req);
  }
});
