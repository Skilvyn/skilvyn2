import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient } from '../_shared/supabase.ts';
import { createCashfreeRefund } from '../_shared/cashfree.ts';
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
    const refundAmountPaise = Math.round(Number(body.refund_amount_paise));
    const reason =
      typeof body.reason === 'string' && body.reason.trim()
        ? body.reason.trim().slice(0, 300)
        : 'Admin-initiated refund';
    const reverseCommission = body.reverse_commission !== false;
    const callGateway = body.call_cashfree !== false;

    if (!isValidUuid(orderId) || !Number.isFinite(refundAmountPaise) || refundAmountPaise <= 0) {
      return jsonResponse({ error: 'Valid order_id and refund_amount_paise required.' }, 400, req);
    }

    const { data: order } = await admin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .maybeSingle();

    if (!order) return jsonResponse({ error: 'Order not found.' }, 404, req);

    let cashfreeRefundId = `ref_${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;

    if (callGateway && order.cashfree_order_id) {
      const cfRef = await createCashfreeRefund(order.cashfree_order_id, {
        refund_amount: Number((refundAmountPaise / 100).toFixed(2)),
        refund_id: cashfreeRefundId,
        refund_note: reason,
      });
      if (cfRef.cf_refund_id) cashfreeRefundId = String(cfRef.cf_refund_id);
    }

    const { data: rpcRes, error: rpcErr } = await admin.rpc('process_order_refund', {
      p_order_id: orderId,
      p_refund_amount_paise: refundAmountPaise,
      p_cashfree_refund_id: cashfreeRefundId,
      p_reason: reason,
      p_reverse_commission: reverseCommission,
      p_actor_profile_id: user.id,
    });
    if (rpcErr) throw rpcErr;

    await logSecurityAudit(admin, {
      eventType: 'admin_refund_processed',
      severity: 'high',
      actorUserId: user.id,
      actorRole: profile.role,
      targetType: 'order',
      targetId: orderId,
      req,
      metadata: { refund_amount_paise: refundAmountPaise, cashfree_refund_id: cashfreeRefundId },
    });

    return jsonResponse(
      {
        success: true,
        cashfree_refund_id: cashfreeRefundId,
        ...(rpcRes as object),
      },
      200,
      req
    );
  } catch (e) {
    console.error('admin-refund error:', e instanceof Error ? e.message : 'unknown');
    return jsonResponse({ error: 'Unable to process refund.' }, 500, req);
  }
});
