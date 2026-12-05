import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient } from '../_shared/supabase.ts';
import {
  fetchCashfreeOrder,
  fetchCashfreeOrderPayments,
} from '../_shared/cashfree.ts';
import { sendEmail } from '../_shared/email.ts';
import {
  escapeHtml,
  isValidUuid,
  logSecurityAudit,
  readJsonBody,
  requireAuthenticatedUser,
  verifyCashfreeAmountMatches,
} from '../_shared/security.ts';

/**
 * Server-side Cashfree verification endpoint.
 * NEVER trusts frontend status; verifies order status, amount, currency, and ownership
 * directly against Cashfree's server API before settling enrollment.
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflightResponse(req);
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, req);

  const parsed = await readJsonBody(req, 8_192);
  if (parsed.ok === false) return jsonResponse({ error: parsed.error }, parsed.status, req);

  const admin = adminClient();
  const auth = await requireAuthenticatedUser(req, admin, {
    allowedRoles: ['online_student'],
    enforceStudentSession: true,
  });
  if (auth.ok === false) {
    return jsonResponse({ error: auth.error, code: auth.code }, auth.status, req);
  }

  const { user, profile } = auth.ctx;

  try {
    const orderRef = typeof parsed.data.order_id === 'string' ? parsed.data.order_id.trim() : '';
    if (!orderRef) return jsonResponse({ error: 'Valid order_id required.' }, 400, req);

    const { data: student } = await admin
      .from('online_students')
      .select('id, batch_id, enrolled_gmail')
      .eq('profile_id', user.id)
      .maybeSingle();

    if (!student) return jsonResponse({ error: 'Student account not found.' }, 403, req);

    // Cashfree return_url substitutes {order_id} with cashfree_order_id; accept both.
    let orderQuery = admin.from('orders').select('*').eq('online_student_id', student.id);
    orderQuery = isValidUuid(orderRef)
      ? orderQuery.eq('id', orderRef)
      : orderQuery.eq('cashfree_order_id', orderRef);
    const { data: order } = await orderQuery.maybeSingle();

    if (!order || !order.cashfree_order_id) {
      return jsonResponse({ error: 'Order not found.' }, 404, req);
    }

    if (order.status === 'paid') {
      return jsonResponse({ verified: true, status: 'paid', order_id: order.id }, 200, req);
    }

    // Server-to-server verification with Cashfree PG API
    const cfOrder = await fetchCashfreeOrder(order.cashfree_order_id);
    const cfStatus = String(cfOrder.order_status || '').toUpperCase();

    if (cfStatus !== 'PAID') {
      return jsonResponse(
        {
          verified: false,
          status: cfStatus.toLowerCase() || order.status,
          order_id: order.id,
        },
        200,
        req
      );
    }

    // Strict amount & currency cross-check to prevent tampered checkout amounts
    if (
      !verifyCashfreeAmountMatches(
        cfOrder.order_amount,
        Number(order.amount_paise),
        cfOrder.order_currency,
        String(order.currency || 'INR')
      )
    ) {
      await logSecurityAudit(admin, {
        eventType: 'payment_amount_mismatch',
        severity: 'critical',
        actorUserId: user.id,
        actorRole: profile.role,
        targetType: 'order',
        targetId: order.id,
        req,
        metadata: {
          expected_paise: order.amount_paise,
          reported_rupees: cfOrder.order_amount,
          expected_currency: order.currency,
          reported_currency: cfOrder.order_currency,
        },
      });
      return jsonResponse(
        { error: 'Payment amount mismatch detected. Please contact Skilvyn Support.' },
        409,
        req
      );
    }

    const payments = await fetchCashfreeOrderPayments(order.cashfree_order_id).catch(() => []);
    const captured = payments.find(
      (p) => String(p.payment_status || '').toUpperCase() === 'SUCCESS'
    );
    const paymentId = captured?.cf_payment_id ? String(captured.cf_payment_id) : null;

    const { data: settleResult, error: settleErr } = await admin.rpc('settle_verified_order', {
      p_order_id: order.id,
      p_payment_id: paymentId,
      p_verified_via: 'server_api',
    });
    if (settleErr) throw settleErr;

    const newlySettled = Boolean((settleResult as { settled?: boolean })?.settled);
    if (newlySettled && profile.email) {
      const safeName = escapeHtml(profile.full_name || 'Student');
      const appUrl = escapeHtml(Deno.env.get('APP_URL') || 'http://localhost:3000');
      await sendEmail({
        to: profile.email,
        template: 'purchase_confirmation',
        subject: 'Welcome to Skilvyn TechSphere — Enrollment Confirmed',
        html: `<p>Hi ${safeName},</p>
          <p>Your payment of ₹${(order.amount_paise / 100).toFixed(2)} (inclusive of GST) has been verified and your enrollment is active.</p>
          <p>Open your dashboard: <a href="${appUrl}/student/dashboard">${appUrl}/student/dashboard</a></p>
          <p>— Skilvyn Academic Team</p>`,
        payload: { order_id: order.id, payment_id: paymentId },
      }).catch(() => null);
    }

    return jsonResponse(
      {
        verified: true,
        status: 'paid',
        order_id: order.id,
        payment_id: paymentId,
      },
      200,
      req
    );
  } catch (e) {
    console.error('verify-payment error:', e instanceof Error ? e.message : 'unknown');
    await logSecurityAudit(admin, {
      eventType: 'payment_verification_failed',
      severity: 'warning',
      actorUserId: user.id,
      actorRole: profile.role,
      req,
    });
    return jsonResponse({ error: 'Unable to verify payment right now.' }, 500, req);
  }
});
