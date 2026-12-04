import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient } from '../_shared/supabase.ts';
import {
  isValidUuid,
  logSecurityAudit,
  readJsonBody,
  requireAuthenticatedUser,
} from '../_shared/security.ts';

// Privileged Admin Security Operations
// Permission matrix:
//   - super_admin : all actions (sessions, audit logs, role changes, instructor batches, pass revocation, suspensions, deletions)
//   - admin       : sessions, audit logs, pass revocation, suspensions, instructor batches (NO role changes)
//   - academic_admin : view/revoke student sessions, assign instructor batches, revoke student passes (NO audit logs or role changes)

const ALLOWED_ROLES = ['super_admin', 'admin', 'academic_admin'];
const ASSIGNABLE_ROLES = [
  'student',
  'online_student',
  'affiliate',
  'school',
  'instructor',
  'academic_admin',
  'admin',
  'super_admin',
];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflightResponse(req);
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, req);

  const parsed = await readJsonBody(req, 32_768);
  if (parsed.ok === false) return jsonResponse({ error: parsed.error }, parsed.status, req);
  const body = parsed.data;
  const action = typeof body.action === 'string' ? body.action.trim() : '';

  const admin = adminClient();
  const auth = await requireAuthenticatedUser(req, admin, {
    allowedRoles: ALLOWED_ROLES,
  });
  if (auth.ok === false) {
    return jsonResponse({ error: auth.error, code: auth.code }, auth.status, req);
  }

  const { user, profile } = auth.ctx;
  const isSuper = profile.role === 'super_admin';
  const isFullAdmin = profile.role === 'super_admin' || profile.role === 'admin';

  try {
    // ── 1. Overview: active sessions, recent security logs, deletion requests, users ──
    if (action === 'overview') {
      const [sessionsRes, logsRes, deletionsRes, profilesRes, batchesRes, assignmentsRes] =
        await Promise.all([
          admin
            .from('user_sessions')
            .select(
              'id, user_id, role_snapshot, device_label, browser, os, is_active, created_at, last_active_at, expires_at, revoked_at, revoked_reason'
            )
            .order('created_at', { ascending: false })
            .limit(100),
          isFullAdmin
            ? admin
                .from('security_audit_logs')
                .select(
                  'id, event_type, severity, actor_user_id, actor_role, target_type, target_id, request_id, metadata, created_at'
                )
                .order('created_at', { ascending: false })
                .limit(100)
            : Promise.resolve({ data: [], error: null }),
          isFullAdmin
            ? admin
                .from('data_deletion_requests')
                .select('id, user_id, reason, status, created_at, reviewed_at')
                .order('created_at', { ascending: false })
                .limit(50)
            : Promise.resolve({ data: [], error: null }),
          admin
            .from('profiles')
            .select('id, email, full_name, role, is_active, created_at')
            .order('created_at', { ascending: false })
            .limit(200),
          admin.from('batches').select('id, batch_number, name, is_active').order('batch_number'),
          admin
            .from('instructor_batches')
            .select('id, instructor_profile_id, batch_id, created_at'),
        ]);

      if (sessionsRes.error) throw sessionsRes.error;
      if (profilesRes.error) throw profilesRes.error;

      const userById = new Map<string, { email: string | null; full_name: string | null }>();
      for (const p of profilesRes.data ?? []) {
        userById.set(p.id, { email: p.email, full_name: p.full_name });
      }

      const sessions = (sessionsRes.data ?? []).map((s) => ({
        ...s,
        user_email: userById.get(s.user_id)?.email ?? null,
        user_name: userById.get(s.user_id)?.full_name ?? null,
      }));

      return jsonResponse(
        {
          actor_role: profile.role,
          sessions,
          audit_logs: logsRes.data ?? [],
          deletion_requests: deletionsRes.data ?? [],
          users: profilesRes.data ?? [],
          batches: batchesRes.data ?? [],
          instructor_batches: assignmentsRes.data ?? [],
        },
        200,
        req
      );
    }

    // ── 2. Revoke a user session (or all sessions for a user) ───────────────
    if (action === 'revoke_session') {
      const sessionId = typeof body.session_id === 'string' ? body.session_id.trim() : '';
      const targetUserId = typeof body.user_id === 'string' ? body.user_id.trim() : '';
      const reason =
        typeof body.reason === 'string' && body.reason.trim().length >= 5
          ? body.reason.trim().slice(0, 120)
          : 'admin_revoked';

      if (isValidUuid(sessionId)) {
        const { data: targetRow } = await admin
          .from('user_sessions')
          .select('id, user_id, role_snapshot')
          .eq('id', sessionId)
          .maybeSingle();
        if (!targetRow) return jsonResponse({ error: 'Session not found.' }, 404, req);

        // Academic admins can only revoke student/instructor sessions, never admin sessions
        if (!isFullAdmin && !['online_student', 'student', 'instructor'].includes(targetRow.role_snapshot)) {
          return jsonResponse({ error: 'Insufficient permission for this session.' }, 403, req);
        }

        await admin.rpc('revoke_user_session', {
          p_session_id: sessionId,
          p_reason: reason,
        });

        await logSecurityAudit(admin, {
          eventType: 'admin_session_revoked',
          severity: 'warning',
          actorUserId: user.id,
          actorRole: profile.role,
          targetType: 'user_session',
          targetId: sessionId,
          req,
          metadata: { target_user_id: targetRow.user_id, reason },
        });
        return jsonResponse({ ok: true }, 200, req);
      }

      if (isValidUuid(targetUserId)) {
        if (!isFullAdmin) {
          return jsonResponse({ error: 'Admin privileges required.' }, 403, req);
        }
        const { data: count } = await admin.rpc('revoke_all_user_sessions', {
          p_user_id: targetUserId,
          p_reason: reason,
        });
        await logSecurityAudit(admin, {
          eventType: 'admin_user_sessions_revoked_all',
          severity: 'warning',
          actorUserId: user.id,
          actorRole: profile.role,
          targetType: 'profile',
          targetId: targetUserId,
          req,
          metadata: { count: count ?? 0, reason },
        });
        return jsonResponse({ ok: true, revoked_count: count ?? 0 }, 200, req);
      }

      return jsonResponse({ error: 'Valid session_id or user_id required.' }, 400, req);
    }

    // ── 3. Change a user's role (super_admin ONLY, audited, revokes user's sessions) ──
    if (action === 'change_user_role') {
      if (!isSuper) {
        await logSecurityAudit(admin, {
          eventType: 'unauthorized_role_change_attempt',
          severity: 'high',
          actorUserId: user.id,
          actorRole: profile.role,
          req,
        });
        return jsonResponse({ error: 'Only Super Admin can change user roles.' }, 403, req);
      }

      const targetUserId = typeof body.target_user_id === 'string' ? body.target_user_id.trim() : '';
      const newRole = typeof body.new_role === 'string' ? body.new_role.trim() : '';
      const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
      const confirmed = body.confirm === true;

      if (!isValidUuid(targetUserId) || !ASSIGNABLE_ROLES.includes(newRole)) {
        return jsonResponse({ error: 'Invalid target_user_id or new_role.' }, 400, req);
      }
      if (!confirmed || reason.length < 10) {
        return jsonResponse(
          { error: 'Explicit confirmation and a reason (min 10 chars) are required.' },
          400,
          req
        );
      }

      const { data, error } = await admin.rpc('admin_change_user_role', {
        p_target_user_id: targetUserId,
        p_new_role: newRole,
        p_actor_user_id: user.id,
        p_reason: reason,
      });
      if (error) {
        return jsonResponse({ error: 'Unable to change role for this account.' }, 400, req);
      }
      return jsonResponse(data, 200, req);
    }

    // ── 4. Suspend or reinstate a student/user account ──────────────────────
    if (action === 'set_account_active') {
      if (!isFullAdmin) {
        return jsonResponse({ error: 'Admin privileges required.' }, 403, req);
      }
      const targetUserId = typeof body.target_user_id === 'string' ? body.target_user_id.trim() : '';
      const active = body.is_active === true;
      const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

      if (!isValidUuid(targetUserId) || targetUserId === user.id) {
        return jsonResponse({ error: 'Invalid target account.' }, 400, req);
      }
      if (reason.length < 5) {
        return jsonResponse({ error: 'Provide a reason (min 5 characters).' }, 400, req);
      }

      const { data: targetProf } = await admin
        .from('profiles')
        .select('id, role')
        .eq('id', targetUserId)
        .maybeSingle();
      if (!targetProf) return jsonResponse({ error: 'User not found.' }, 404, req);
      if (targetProf.role === 'super_admin' && !isSuper) {
        return jsonResponse({ error: 'Cannot modify a Super Admin account.' }, 403, req);
      }

      const { error } = await admin
        .from('profiles')
        .update({ is_active: active, updated_at: new Date().toISOString() })
        .eq('id', targetUserId);
      if (error) throw error;

      if (!active) {
        await admin.rpc('revoke_all_user_sessions', {
          p_user_id: targetUserId,
          p_reason: 'account_suspended',
        });
      }

      await logSecurityAudit(admin, {
        eventType: active ? 'account_reinstated' : 'account_suspended',
        severity: 'high',
        actorUserId: user.id,
        actorRole: profile.role,
        targetType: 'profile',
        targetId: targetUserId,
        req,
        metadata: { reason },
      });

      return jsonResponse({ ok: true, is_active: active }, 200, req);
    }

    // ── 5. Assign / unassign an instructor to a batch ───────────────────────
    if (action === 'assign_instructor_batch' || action === 'remove_instructor_batch') {
      const instructorId =
        typeof body.instructor_profile_id === 'string' ? body.instructor_profile_id.trim() : '';
      const batchId = typeof body.batch_id === 'string' ? body.batch_id.trim() : '';
      if (!isValidUuid(instructorId) || !isValidUuid(batchId)) {
        return jsonResponse({ error: 'Valid instructor_profile_id and batch_id required.' }, 400, req);
      }

      if (action === 'assign_instructor_batch') {
        const { data: inst } = await admin
          .from('profiles')
          .select('id, role, is_active')
          .eq('id', instructorId)
          .maybeSingle();
        if (!inst || !inst.is_active || inst.role !== 'instructor') {
          return jsonResponse({ error: 'Target user must have the active instructor role.' }, 400, req);
        }
        const { error } = await admin.from('instructor_batches').upsert(
          {
            instructor_profile_id: instructorId,
            batch_id: batchId,
            assigned_by: user.id,
          },
          { onConflict: 'instructor_profile_id,batch_id' }
        );
        if (error) throw error;
      } else {
        const { error } = await admin
          .from('instructor_batches')
          .delete()
          .eq('instructor_profile_id', instructorId)
          .eq('batch_id', batchId);
        if (error) throw error;
      }

      await logSecurityAudit(admin, {
        eventType: action,
        severity: 'info',
        actorUserId: user.id,
        actorRole: profile.role,
        targetType: 'instructor_batch',
        targetId: `${instructorId}:${batchId}`,
        req,
      });

      return jsonResponse({ ok: true }, 200, req);
    }

    // ── 6. Revoke a student's enrollment pass ───────────────────────────────
    if (action === 'revoke_enrollment_pass') {
      const studentId = typeof body.online_student_id === 'string' ? body.online_student_id.trim() : '';
      const reason =
        typeof body.reason === 'string' && body.reason.trim().length >= 5
          ? body.reason.trim().slice(0, 200)
          : 'revoked_by_admin';
      if (!isValidUuid(studentId)) {
        return jsonResponse({ error: 'Valid online_student_id required.' }, 400, req);
      }

      await admin
        .from('enrollment_passes')
        .update({
          status: 'revoked',
          revoked_at: new Date().toISOString(),
          revoked_by: user.id,
          revoked_reason: reason,
        })
        .eq('online_student_id', studentId)
        .eq('status', 'active');

      await logSecurityAudit(admin, {
        eventType: 'admin_enrollment_pass_revoked',
        severity: 'warning',
        actorUserId: user.id,
        actorRole: profile.role,
        targetType: 'online_student',
        targetId: studentId,
        req,
        metadata: { reason },
      });

      return jsonResponse({ ok: true }, 200, req);
    }

    return jsonResponse({ error: 'Unsupported action.' }, 400, req);
  } catch (err) {
    console.error('admin-security error:', err instanceof Error ? err.message : 'unknown');
    return jsonResponse({ error: 'Unable to complete security action.' }, 500, req);
  }
});
