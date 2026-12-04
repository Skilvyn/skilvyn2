import { preflightResponse, jsonResponse } from '../_shared/cors.ts';
import { adminClient } from '../_shared/supabase.ts';
import { createCashfreeOrder } from '../_shared/cashfree.ts';
import { calculateEnrollmentDistribution } from '../_shared/financials.ts';
import {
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
    allowedRoles: ['online_student'],
    requireEmailVerified: true,
    enforceStudentSession: true,
  });
  if (auth.ok === false) {
    return jsonResponse({ error: auth.error, code: auth.code }, auth.status, req);
  }

  const { user, profile } = auth.ctx;

  try {
    // Rate limit order creation: max 5 attempts per 15 minutes per user
    const rl = await admin.rpc('check_rate_limit', {
      p_bucket: `create_order:${user.id}`,
      p_limit: 5,
      p_window_seconds: 15 * 60,
    });
    if (!(rl.data as { allowed?: boolean })?.allowed) {
      await logSecurityAudit(admin, {
        eventType: 'order_create_rate_limited',
        severity: 'warning',
        actorUserId: user.id,
        actorRole: profile.role,
        req,
      });
      return jsonResponse(
        { error: 'Too many checkout attempts. Please wait a few minutes and try again.' },
        429,
        req
      );
    }

    const promoRaw =
      typeof parsed.data.promo_code === 'string'
        ? parsed.data.promo_code.trim().slice(0, 32)
        : '';
    const courseSlug =
      typeof parsed.data.course_slug === 'string' &&
      /^[a-z0-9-]{2,64}$/.test(parsed.data.course_slug.trim())
        ? parsed.data.course_slug.trim()
        : 'tech-for-everyone';

    const { data: student } = await admin
      .from('online_students')
      .select('id, phone, batch_id, is_paid')
      .eq('profile_id', user.id)
      .maybeSingle();

    if (!student) return jsonResponse({ error: 'Student profile missing.' }, 400, req);
    if (student.is_paid) return jsonResponse({ error: 'Already enrolled.' }, 400, req);

    const { data: existingPaid } = await admin
      .from('orders')
      .select('id')
      .eq('online_student_id', student.id)
      .eq('course_slug', courseSlug)
      .in('status', ['paid', 'partially_refunded'])
      .limit(1)
      .maybeSingle();

    if (existingPaid) {
      return jsonResponse({ error: 'An active enrollment already exists for this course.' }, 400, req);
    }

    // Always read price from trusted server-side course_settings — never trust client amounts
    const { data: settings } = await admin
      .from('course_settings')
      .select('*')
      .eq('course_slug', courseSlug)
      .eq('is_published', true)
      .maybeSingle();

    if (!settings) return jsonResponse({ error: 'Course is currently unavailable.' }, 404, req);

    let affiliateId: string | null = null;
    let verifiedPromoCode: string | null = null;
    if (promoRaw) {
      const { data: aff } = await admin
        .from('affiliates')
        .select('id, is_active, referral_code, profile_id')
        .eq('referral_code', promoRaw.toUpperCase())
        .eq('is_active', true)
        .maybeSingle();
      // Prevent self-referral abuse
      if (aff && aff.profile_id !== user.id) {
        affiliateId = aff.id;
        verifiedPromoCode = aff.referral_code;
      }
    }

    const gstRate = Number(settings.gst_rate ?? 0.18);
    const gatewayFeeRate = Number(settings.gateway_fee_rate ?? 0.0195);
    const gatewayGstRate = Number(settings.gateway_gst_rate ?? 0.18);
    const currency = settings.currency || 'INR';

    const dist = calculateEnrollmentDistribution(
      {
        coursePricePaise: Number(settings.course_price_paise),
        gstRate,
        gatewayFeeRate,
        gatewayGstRate,
        affiliateCommissionPaise: Number(settings.affiliate_commission_paise ?? 15000),
        currency,
      },
      Boolean(affiliateId)
    );

    const orderId = crypto.randomUUID();
    const cashfreeOrderId = `tfe_${orderId.replace(/-/g, '').slice(0, 20)}`;
    const amountRupees = Number((dist.grossAmountPaise / 100).toFixed(2));
    const appUrl = Deno.env.get('APP_URL') || 'http://localhost:3000';
    const phone = student.phone || '9999999999';

    const cf = await createCashfreeOrder({
      order_id: cashfreeOrderId,
      order_amount: amountRupees,
      order_currency: currency,
      customer_details: {
        customer_id: student.id,
        customer_email: profile.email || user.email || 'student@skilvyn.com',
        customer_phone: String(phone).replace(/\D/g, '').slice(-10).padStart(10, '9'),
      },
      order_meta: {
        return_url: `${appUrl}/course/checkout?order_id=${orderId}`,
        notify_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/cashfree-webhook`,
      },
    });

    const { error: insertError } = await admin.from('orders').insert({
      id: orderId,
      course_slug: courseSlug,
      online_student_id: student.id,
      batch_id: student.batch_id,
      currency,
      amount_paise: dist.grossAmountPaise,
      amount_before_gst_paise: dist.amountBeforeGstPaise,
      gst_amount_paise: dist.gstAmountPaise,
      gst_rate: gstRate,
      gateway_fee_paise: dist.gatewayFeePaise,
      gateway_fee_gst_paise: dist.gatewayFeeGstPaise,
      total_gateway_charges_paise: dist.totalGatewayChargesPaise,
      gateway_fee_rate: gatewayFeeRate,
      gateway_gst_rate: gatewayGstRate,
      affiliate_commission_paise: dist.affiliateCommissionPaise,
      company_net_paise: dist.skilvynNetPaise,
      promo_code: verifiedPromoCode,
      affiliate_id: affiliateId,
      cashfree_order_id: cashfreeOrderId,
      status: 'pending',
    });

    if (insertError) throw insertError;

    return jsonResponse(
      {
        order_id: orderId,
        cashfree_order_id: cashfreeOrderId,
        payment_session_id: cf.payment_session_id,
        amount_paise: dist.grossAmountPaise,
        currency,
        affiliate_applied: Boolean(affiliateId),
      },
      200,
      req
    );
  } catch (e) {
    console.error('create-order error:', e instanceof Error ? e.message : 'unknown');
    return jsonResponse(
      { error: 'Unable to initialize payment checkout right now. Please try again.' },
      500,
      req
    );
  }
});
