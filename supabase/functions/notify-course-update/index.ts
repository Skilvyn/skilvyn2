import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient } from '../_shared/supabase.ts';
import { sendEmail } from '../_shared/email.ts';
import {
  escapeHtml,
  isServiceRoleBearer,
  logSecurityAudit,
  readJsonBody,
  requireAuthenticatedUser,
} from '../_shared/security.ts';

/**
 * Sends a manual course-update email to paid students.
 * Strictly restricted to service_role OR authenticated academic_admin / admin / super_admin.
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflightResponse(req);
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, req);

  const admin = adminClient();
  let actorId: string | null = null;
  let actorRole = 'service_role';

  if (!isServiceRoleBearer(req)) {
    const auth = await requireAuthenticatedUser(req, admin, {
      allowedRoles: ['academic_admin', 'admin', 'super_admin'],
    });
    if (auth.ok === false) {
      return jsonResponse({ error: auth.error }, auth.status, req);
    }
    actorId = auth.ctx.user.id;
    actorRole = auth.ctx.profile.role;
  }

  const parsed = await readJsonBody(req, 16_384);
  if (parsed.ok === false) return jsonResponse({ error: parsed.error }, parsed.status, req);

  try {
    const rawKind = typeof parsed.data.kind === 'string' ? parsed.data.kind.trim() : 'content';
    const kind = ['lecture', 'material', 'content'].includes(rawKind) ? rawKind : 'content';
    const title =
      typeof parsed.data.title === 'string' && parsed.data.title.trim()
        ? parsed.data.title.trim().slice(0, 160)
        : 'New course content';

    const { data: students } = await admin
      .from('online_students')
      .select('id, profile_id, profiles:profile_id(email, full_name)')
      .eq('is_paid', true);

    const appUrl = Deno.env.get('APP_URL') || 'http://localhost:3000';
    const safeTitle = escapeHtml(title);
    const safeKind = escapeHtml(kind);
    let sent = 0;

    for (const s of students || []) {
      const email = (s as { profiles?: { email?: string; full_name?: string } }).profiles?.email;
      const name = escapeHtml(
        (s as { profiles?: { full_name?: string } }).profiles?.full_name || 'Student'
      );
      if (!email) continue;
      await sendEmail({
        to: email,
        template: 'course_update',
        subject: `Update: ${title}`,
        html: `<p>Hi ${name},</p>
          <p>New ${safeKind} is available in Tech for Everyone: <strong>${safeTitle}</strong>.</p>
          <p><a href="${escapeHtml(appUrl)}/student/dashboard">Open dashboard</a></p>`,
        payload: { kind, title, student_id: s.id },
      }).catch(() => null);
      sent += 1;
    }

    await logSecurityAudit(admin, {
      eventType: 'course_update_broadcast_sent',
      severity: 'info',
      actorUserId: actorId,
      actorRole,
      req,
      metadata: { kind, sent },
    });

    return jsonResponse({ ok: true, sent }, 200, req);
  } catch (e) {
    console.error('notify-course-update error:', e instanceof Error ? e.message : 'unknown');
    return jsonResponse({ error: 'Unable to send course update.' }, 500, req);
  }
});
