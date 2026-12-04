import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient } from '../_shared/supabase.ts';
import {
  fetchCashfreeOrder,
  verifyWebhookSignature,
} from '../_shared/cashfree.ts';
import { sendEmail } from '../_shared/email.ts';
import {
  escapeHtml,
  logSecurityAudit,
  sha256Hex,
  verifyCashfreeAmountMatches,
} from '../_shared/security.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflightResponse(req);
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, req);

  const admin = adminClient();

  try {
    const rawBody = await req.text();
    if (new TextEncoder().encode(rawBody).length > 131_072) {
      return jsonResponse({ error: 'Payload too large.' }, 413, req);
    }

    const signature =
      req.headers.get('x-webhook-signature') ||
      req.headers.get('x-cashfree-signature');
    const timestamp = req.headers.get('x-webhook-timestamp');

    // Verifies HMAC-SHA256 signature AND timestamp replay window (5 min past / 1 min future)
    const ok = await verifyWebhookSignature(rawBody, signature, timestamp);
    if (!ok) {
      await logSecurityAudit(admin, {
        eventType: 'pg_webhook_signature_failed',
        severity: 'high',
        req,
        metadata: { has_signature: Boolean(signature), has_timestamp: Boolean(timestamp) },
      });
      return jsonResponse({ error: 'Invalid webhook signature.' }, 401, req);
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: 'Malformed webhook payload.' }, 400, req);
    }

    // Event-level idempotency: deduplicate replayed deliveries
    const eventKey = `cfpg:${await sha256Hex(`${timestamp || ''}:${rawBody}`)}`;
    const type = String(payload?.type || payload?.event || '');
    const data = (payload?.data || payload) as Record<string, any>;
    const orderRef = String(
      data?.order?.order_id || data?.refund?.order_id || data?.order_id || payload?.orderId || ''
    );

    const { error: dedupErr } = await admin.from('payment_webhook_events').insert({
      provider: 'cashfree_pg',
      event_key: eventKey,
      event_type: type.slice(0, 80),
      order_ref: orderRef.slice(0, 120) || null,
    });
    if (dedupErr && String(dedupErr.code) === '23505') {
      return jsonResponse({ received: true, duplicate: true }, 200, req);
    }

    // 1. Handle Cashfree Refund Status Webhooks
    if (type.toUpperCase().includes('REFUND')) {
      const refundData = data?.refund || data;
      const cfOrderId = refundData?.order_id;
      const cfRefundId = String(refundData?.cf_refund_id || refundData?.refund_id || '');
      const refundStatus = String(refundData?.refund_status || '').toUpperCase();
      const refundAmountPaise = Math.round(Number(refundData?.refund_amount || 0) * 100);

      if (cfOrderId && refundStatus === 'SUCCESS' && refundAmountPaise > 0) {
        const { data: ord } = await admin
          .from('orders')
          .select('id')
          .eq('cashfree_order_id', cfOrderId)
          .maybeSingle();

        if (ord) {
          const { data: existingRef } = await admin
            .from('payment_refunds')
            .select('id')
            .eq('cashfree_refund_id', cfRefundId)
            .maybeSingle();

          if (!existingRef) {
            await admin.rpc('process_order_refund', {
              p_order_id: ord.id,
              p_refund_amount_paise: refundAmountPaise,
              p_cashfree_refund_id: cfRefundId || `wh_ref_${Date.now()}`,
              p_reason: refundData?.refund_note || 'Cashfree webhook refund confirmation',
              p_reverse_commission: true,
              p_actor_profile_id: null,
            });
          }
        }
      }
      return jsonResponse({ received: true, refund_handled: true }, 200, req);
    }

    // 2. Handle Payment Success / Order Paid Webhooks
    const orderStatus =
      data?.order?.order_status ||
      data?.payment?.payment_status ||
      data?.order_status ||
      '';

    const cashfreeOrderId = orderRef;
    const paymentId =
      data?.payment?.cf_payment_id ||
      data?.payment?.payment_id ||
      data?.cf_payment_id ||
      null;

    const success =
      String(orderStatus).toUpperCase() === 'PAID' ||
      String(orderStatus).toUpperCase() === 'SUCCESS' ||
      type.toLowerCase().includes('payment.success') ||
      type.toLowerCase().includes('order.paid');

    if (!cashfreeOrderId || !success) {
      return jsonResponse({ received: true, handled: false }, 200, req);
    }

    const { data: order } = await admin
      .from('orders')
      .select('*')
      .eq('cashfree_order_id', cashfreeOrderId)
      .maybeSingle();

    if (!order) return jsonResponse({ received: true, missing_order: true }, 200, req);

    // Cross-verify order status, amount, and currency directly against Cashfree server API
    const cfOrder = await fetchCashfreeOrder(String(cashfreeOrderId));
    if (String(cfOrder.order_status).toUpperCase() !== 'PAID') {
      return jsonResponse({ received: true, verified_paid: false }, 200, req);
    }

    if (
      !verifyCashfreeAmountMatches(
        cfOrder.order_amount,
        Number(order.amount_paise),
        cfOrder.order_currency,
        String(order.currency || 'INR')
      )
    ) {
      await logSecurityAudit(admin, {
        eventType: 'pg_webhook_amount_mismatch',
        severity: 'critical',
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
      return jsonResponse({ error: 'Order amount mismatch.' }, 409, req);
    }

    // Atomic, idempotent settlement via Postgres RPC
    const { data: settleResult, error: settleErr } = await admin.rpc('settle_verified_order', {
      p_order_id: order.id,
      p_payment_id: paymentId ? String(paymentId) : null,
      p_verified_via: 'webhook',
    });
    if (settleErr) throw settleErr;

    const settled = Boolean((settleResult as { settled?: boolean })?.settled);
    if (!settled) {
      return jsonResponse({ received: true, ...(settleResult as object) }, 200, req);
    }

    // Confirmation email — NEVER includes private_token or any sensitive token!
    const { data: student } = await admin
      .from('online_students')
      .select('id, profiles:profile_id(email, full_name)')
      .eq('id', order.online_student_id)
      .maybeSingle();

    const email = (student as { profiles?: { email?: string } })?.profiles?.email || null;
    const safeName = escapeHtml(
      (student as { profiles?: { full_name?: string } })?.profiles?.full_name || 'Student'
    );

    if (email) {
      const appUrl = escapeHtml(Deno.env.get('APP_URL') || 'http://localhost:3000');
      await sendEmail({
        to: email,
        template: 'purchase_confirmation',
        subject: 'Welcome to Skilvyn TechSphere — Enrollment Confirmed',
        html: `<p>Hi ${safeName},</p>
          <p>Your payment of ₹${(order.amount_paise / 100).toFixed(2)} (inclusive of GST) is verified and your enrollment is active.</p>
          <p>Open your student workspace: <a href="${appUrl}/student/dashboard">${appUrl}/student/dashboard</a></p>
          <p>— Skilvyn Academic Team</p>`,
        payload: { order_id: order.id, payment_id: paymentId },
      }).catch(() => null);
    }

    return jsonResponse({ received: true, paid: true, order_id: order.id }, 200, req);
  } catch (e) {
    console.error('cashfree-webhook error:', e instanceof Error ? e.message : 'unknown');
    return jsonResponse({ error: 'Webhook processing failed.' }, 500, req);
  }
});
