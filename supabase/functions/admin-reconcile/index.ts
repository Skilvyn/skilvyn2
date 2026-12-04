import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient } from '../_shared/supabase.ts';
import {
  isValidUuid,
  logSecurityAudit,
  readJsonBody,
  requireAuthenticatedUser,
} from '../_shared/security.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflightResponse(req);
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, req);

  const parsed = await readJsonBody(req, 16_384);
  if (parsed.ok === false) return jsonResponse({ error: parsed.error }, parsed.status, req);

  const admin = adminClient();
  const auth = await requireAuthenticatedUser(req, admin, {
    allowedRoles: ['admin', 'super_admin'],
  });
  if (auth.ok === false) {
    return jsonResponse({ error: auth.error, code: auth.code }, auth.status, req);
  }

  const { user, profile } = auth.ctx;

  try {
    const body = parsed.data;
    const orderId = typeof body.order_id === 'string' ? body.order_id.trim() : '';
    const actualFeePaise = Math.round(Number(body.actual_gateway_fee_paise));
    const actualGstPaise = Math.round(Number(body.actual_gateway_gst_paise));
    const settlementId =
      typeof body.settlement_id === 'string' ? body.settlement_id.trim().slice(0, 120) : '';
    const settledAt =
      typeof body.settled_at === 'string' && body.settled_at
        ? body.settled_at
        : new Date().toISOString();

    if (
      !isValidUuid(orderId) ||
      !Number.isFinite(actualFeePaise) ||
      actualFeePaise < 0 ||
      !Number.isFinite(actualGstPaise) ||
      actualGstPaise < 0 ||
      !settlementId
    ) {
      return jsonResponse({ error: 'Invalid reconciliation parameters.' }, 400, req);
    }

    const { data: rpcRes, error: rpcErr } = await admin.rpc('reconcile_order_settlement', {
      p_order_id: orderId,
      p_actual_gateway_fee_paise: actualFeePaise,
      p_actual_gateway_gst_paise: actualGstPaise,
      p_settlement_id: settlementId,
      p_settled_at: settledAt,
      p_actor_profile_id: user.id,
    });
    if (rpcErr) throw rpcErr;

    await logSecurityAudit(admin, {
      eventType: 'admin_settlement_reconciled',
      severity: 'info',
      actorUserId: user.id,
      actorRole: profile.role,
      targetType: 'order',
      targetId: orderId,
      req,
      metadata: { settlement_id: settlementId },
    });

    return jsonResponse({ success: true, ...(rpcRes as object) }, 200, req);
  } catch (e) {
    console.error('admin-reconcile error:', e instanceof Error ? e.message : 'unknown');
    return jsonResponse({ error: 'Reconciliation failed.' }, 500, req);
  }
});
