import { supabase } from '../lib/supabase';
import { sessionHeaders, validateAvatarFile } from '../lib/security';
import type {
  Affiliate,
  AffiliateCommission,
  AffiliateLedgerRow,
  AffiliateReferral,
  Batch,
  CourseDay,
  CourseDomain,
  CourseSettings,
  OnlineStudent,
  OrderRow,
  PaymentRefund,
  PayoutRequest,
  RecordedLecture,
  StudentDoubt,
  StudentProgressItem,
} from '../lib/course.types';

export async function fetchCourseSettings(): Promise<CourseSettings | null> {
  const { data, error } = await supabase
    .from('course_settings')
    .select('*')
    .eq('course_slug', 'tech-for-everyone')
    .maybeSingle();
  if (error) throw error;
  return data as CourseSettings | null;
}

export async function fetchCourseDomains(): Promise<CourseDomain[]> {
  const { data, error } = await supabase
    .from('course_domains')
    .select('*')
    .eq('is_published', true)
    .order('display_order', { ascending: true });
  if (error) throw error;
  return (data ?? []) as CourseDomain[];
}

export async function fetchCourseDays(batchId?: string | null): Promise<CourseDay[]> {
  let q = supabase
    .from('course_days')
    .select('*')
    .eq('is_published', true);

  if (batchId) {
    q = q.or(`batch_id.eq.${batchId},batch_id.is.null`);
  } else {
    q = q.is('batch_id', null);
  }

  const { data, error } = await q.order('day_number', { ascending: true });
  if (error) throw error;
  const rows = (data ?? []) as CourseDay[];
  if (!batchId) return rows;

  // If both a batch-specific row and a shared fallback exist for a day, prefer the batch-specific one.
  const byDay = new Map<number, CourseDay>();
  for (const row of rows) {
    const prev = byDay.get(row.day_number);
    if (!prev || (row.batch_id === batchId && prev.batch_id !== batchId)) {
      byDay.set(row.day_number, row);
    }
  }
  return Array.from(byDay.values()).sort((a, b) => a.day_number - b.day_number);
}

export async function fetchRecordedLectures(batchId?: string | null): Promise<RecordedLecture[]> {
  let q = supabase
    .from('recorded_lectures')
    .select('*')
    .eq('is_published', true);

  if (batchId) {
    q = q.or(`batch_id.eq.${batchId},batch_id.is.null`);
  } else {
    q = q.is('batch_id', null);
  }

  const { data, error } = await q.order('sort_order', { ascending: true });
  if (error) throw error;
  return (data ?? []) as RecordedLecture[];
}

export async function fetchOnlineStudentByProfile(
  profileId: string
): Promise<OnlineStudent | null> {
  const { data, error } = await supabase
    .from('online_students')
    .select('*')
    .eq('profile_id', profileId)
    .maybeSingle();
  if (error) throw error;
  return data as OnlineStudent | null;
}

export async function fetchAffiliateByProfile(
  profileId: string
): Promise<Affiliate | null> {
  const { data, error } = await supabase
    .from('affiliates')
    .select('*')
    .eq('profile_id', profileId)
    .maybeSingle();
  if (error) throw error;
  return data as Affiliate | null;
}

export async function fetchAffiliateByCode(
  code: string
): Promise<Pick<Affiliate, 'id' | 'referral_code' | 'referral_slug'> | null> {
  const trimmed = code.trim();
  if (!trimmed) return null;
  const { data, error } = await supabase.rpc('lookup_affiliate_promo', {
    p_code: trimmed,
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return (row as Pick<Affiliate, 'id' | 'referral_code' | 'referral_slug'>) ?? null;
}

export async function fetchAffiliateBySlug(
  slug: string
): Promise<Pick<Affiliate, 'id' | 'referral_code' | 'referral_slug'> | null> {
  const { data, error } = await supabase.rpc('lookup_affiliate_slug', {
    p_slug: slug.trim(),
  });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return (row as Pick<Affiliate, 'id' | 'referral_code' | 'referral_slug'>) ?? null;
}

export async function fetchBatch(batchId: string): Promise<Batch | null> {
  const { data, error } = await supabase
    .from('batches')
    .select('*')
    .eq('id', batchId)
    .maybeSingle();
  if (error) throw error;
  return data as Batch | null;
}

export async function updateOnlineStudent(
  id: string,
  patch: Partial<OnlineStudent>
): Promise<OnlineStudent> {
  const { data, error } = await supabase
    .from('online_students')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data as OnlineStudent;
}

export async function updateAffiliate(
  id: string,
  patch: Partial<Affiliate>
): Promise<Affiliate> {
  const { data, error } = await supabase
    .from('affiliates')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data as Affiliate;
}

export async function fetchStudentOrders(studentId: string): Promise<OrderRow[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('online_student_id', studentId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as OrderRow[];
}

export async function fetchProgressItems(
  studentId: string
): Promise<StudentProgressItem[]> {
  const { data, error } = await supabase
    .from('student_progress_items')
    .select('*')
    .eq('online_student_id', studentId);
  if (error) throw error;
  return (data ?? []) as StudentProgressItem[];
}

export async function markProgress(
  studentId: string,
  itemType: 'day' | 'lecture',
  itemId: string
): Promise<void> {
  const { error } = await supabase.from('student_progress_items').upsert(
    {
      online_student_id: studentId,
      item_type: itemType,
      item_id: itemId,
    },
    { onConflict: 'online_student_id,item_type,item_id' }
  );
  if (error) throw error;
}

export async function fetchStudentDoubts(
  studentId: string
): Promise<StudentDoubt[]> {
  const { data, error } = await supabase
    .from('student_doubts')
    .select('*')
    .eq('online_student_id', studentId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as StudentDoubt[];
}

export async function createStudentDoubt(params: {
  online_student_id: string;
  domain_name: string;
  topic: string;
  question: string;
  whatsapp_number: string;
}): Promise<StudentDoubt> {
  const { data, error } = await supabase
    .from('student_doubts')
    .insert({
      ...params,
      status: 'sent_to_whatsapp',
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as StudentDoubt;
}

/** Wallet ledger (append-only). Withdrawal and payout flows live in payoutService.ts. */
export async function fetchAffiliateLedger(
  affiliateId: string
): Promise<AffiliateLedgerRow[]> {
  const { data, error } = await supabase
    .from('affiliate_wallet_ledger')
    .select('*')
    .eq('affiliate_id', affiliateId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as AffiliateLedgerRow[];
}

export async function fetchPayoutRequests(
  affiliateId: string
): Promise<PayoutRequest[]> {
  const { data, error } = await supabase
    .from('payout_requests')
    .select('*')
    .eq('affiliate_id', affiliateId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as PayoutRequest[];
}

export async function uploadAvatar(
  userId: string,
  file: File
): Promise<string> {
  // Strictly validates MIME type, 2 MB size cap, and binary magic bytes
  const { safeExt, mime } = await validateAvatarFile(file);
  const path = `${userId}/avatar.${safeExt}`;
  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, file, { upsert: true, contentType: mime });
  if (error) throw error;
  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return `${data.publicUrl}?t=${Date.now()}`;
}

function randomCode(len = 8): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  return `${base || 'partner'}-${randomCode(4).toLowerCase()}`;
}

export async function ensureOnlineStudentRow(
  profileId: string,
  extras?: {
    phone?: string;
    occupation_type?: string | null;
    institute_name?: string | null;
    guardian_relation?: string | null;
    guardian_name?: string | null;
    guardian_phone?: string | null;
  }
): Promise<OnlineStudent> {
  const existing = await fetchOnlineStudentByProfile(profileId);
  if (existing) return existing;

  const { data, error } = await supabase
    .from('online_students')
    .insert({
      profile_id: profileId,
      phone: extras?.phone ?? null,
      occupation_type: extras?.occupation_type ?? null,
      institute_name: extras?.institute_name ?? null,
      guardian_relation: extras?.guardian_relation ?? null,
      guardian_name: extras?.guardian_name ?? null,
      guardian_phone: extras?.guardian_phone ?? null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as OnlineStudent;
}

export async function ensureAffiliateRow(
  profileId: string,
  fullName: string,
  extras?: { phone?: string | null; terms_accepted_at?: string | null; terms_version?: string | null }
): Promise<Affiliate> {
  const existing = await fetchAffiliateByProfile(profileId);
  if (existing) return existing;

  let code = randomCode(8);
  let slug = slugify(fullName);
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await supabase
      .from('affiliates')
      .insert({
        profile_id: profileId,
        referral_code: code,
        referral_slug: slug,
        full_name: fullName,
        phone: extras?.phone ?? null,
        terms_accepted_at: extras?.terms_accepted_at ?? null,
        terms_version: extras?.terms_version ?? null,
      })
      .select('*')
      .single();
    if (!error && data) return data as Affiliate;
    code = randomCode(8);
    slug = slugify(fullName);
  }
  throw new Error('Could not create affiliate profile. Try again.');
}

async function extractFunctionError(error: unknown, fallback: string): Promise<Error> {
  let msg = error instanceof Error ? error.message : fallback;
  const ctx = (error as { context?: Response })?.context;
  if (ctx && typeof ctx.json === 'function') {
    const parsed = await ctx.json().catch(() => null);
    if (parsed && typeof parsed.error === 'string') msg = parsed.error;
  }
  return new Error(msg);
}

export async function invokeCreateOrder(promoCode?: string) {
  const { data, error } = await supabase.functions.invoke('create-order', {
    body: { promo_code: promoCode?.trim() || null },
    headers: sessionHeaders(),
  });
  if (error) throw await extractFunctionError(error, 'Unable to initialize checkout.');
  return data as {
    payment_session_id: string;
    order_id: string;
    cashfree_order_id: string;
    amount_paise: number;
    currency?: string;
    affiliate_applied?: boolean;
  };
}

export async function invokeVerifyPayment(orderId: string) {
  const { data, error } = await supabase.functions.invoke('verify-payment', {
    body: { order_id: orderId },
    headers: sessionHeaders(),
  });
  if (error) throw await extractFunctionError(error, 'Unable to verify payment.');
  return data as {
    verified: boolean;
    status: string;
    order_id: string;
    payment_id?: string | null;
  };
}

export async function trackAffiliateReferralClick(slug: string) {
  let token = '';
  try {
    token = localStorage.getItem('skv_visitor_token') || '';
    if (!token) {
      token = crypto.randomUUID();
      localStorage.setItem('skv_visitor_token', token);
    }
  } catch {
    token = crypto.randomUUID();
  }
  await supabase.rpc('track_affiliate_referral_click', {
    p_slug: slug,
    p_visitor_token: token,
  });
}

export async function fetchAffiliateCommissions(
  affiliateId: string
): Promise<AffiliateCommission[]> {
  const { data, error } = await supabase
    .from('affiliate_commissions')
    .select('*')
    .eq('affiliate_id', affiliateId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as AffiliateCommission[];
}

export async function fetchAffiliateReferrals(
  affiliateId: string
): Promise<AffiliateReferral[]> {
  const { data, error } = await supabase
    .from('affiliate_referrals')
    .select('*')
    .eq('affiliate_id', affiliateId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as AffiliateReferral[];
}

/* ==================== ADMIN FINANCIAL REPORTING & CONFIG ==================== */

export async function fetchAdminFinancialData() {
  const [settingsRes, ordersRes, commsRes, refundsRes, payoutsRes, affiliatesRes, batchesRes] =
    await Promise.all([
      supabase.from('course_settings').select('*').order('course_slug', { ascending: true }),
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('affiliate_commissions').select('*').order('created_at', { ascending: false }),
      supabase.from('payment_refunds').select('*').order('created_at', { ascending: false }),
      supabase.from('payout_requests').select('*').order('created_at', { ascending: false }),
      supabase
        .from('affiliates')
        .select('id, referral_code, full_name, wallet_balance_paise, is_active')
        .order('created_at', { ascending: false }),
      supabase.from('batches').select('*').order('batch_number', { ascending: true }),
    ]);

  if (ordersRes.error) throw ordersRes.error;
  return {
    settings: (settingsRes.data ?? []) as CourseSettings[],
    orders: (ordersRes.data ?? []) as OrderRow[],
    commissions: (commsRes.data ?? []) as AffiliateCommission[],
    refunds: (refundsRes.data ?? []) as PaymentRefund[],
    payouts: (payoutsRes.data ?? []) as PayoutRequest[],
    affiliates: (affiliatesRes.data ?? []) as Array<
      Pick<Affiliate, 'id' | 'referral_code' | 'full_name' | 'wallet_balance_paise' | 'is_active'>
    >,
    batches: (batchesRes.data ?? []) as Batch[],
  };
}

export async function updateCourseFinancialSettings(
  courseSlug: string,
  patch: {
    course_price_paise: number;
    gst_rate: number;
    gateway_fee_rate: number;
    gateway_gst_rate: number;
    affiliate_commission_paise: number;
    target_company_net_paise: number;
    currency: string;
  },
  actorProfileId?: string
): Promise<CourseSettings> {
  const { data, error } = await supabase
    .from('course_settings')
    .update({
      ...patch,
      company_net_paise: patch.target_company_net_paise,
      pg_fee_rate: Number((patch.gateway_fee_rate * (1 + patch.gateway_gst_rate)).toFixed(5)),
      updated_at: new Date().toISOString(),
    })
    .eq('course_slug', courseSlug)
    .select('*')
    .single();
  if (error) throw error;

  // Record audit log entry for config change
  await supabase.from('financial_audit_log').insert({
    actor_profile_id: actorProfileId ?? null,
    action: 'pricing_config_updated',
    entity_type: 'course_settings',
    entity_id: courseSlug,
    details: patch,
  });

  return data as CourseSettings;
}

export async function invokeAdminRefund(params: {
  order_id: string;
  refund_amount_paise: number;
  reason: string;
  reverse_commission: boolean;
  call_cashfree: boolean;
}) {
  const { data, error } = await supabase.functions.invoke('admin-refund', {
    body: params,
  });
  if (error) throw error;
  return data;
}

export async function invokeAdminReconcile(params: {
  order_id: string;
  actual_gateway_fee_paise: number;
  actual_gateway_gst_paise: number;
  settlement_id: string;
}) {
  const { data, error } = await supabase.functions.invoke('admin-reconcile', {
    body: params,
  });
  if (error) throw error;
  return data;
}

// Withdrawals: see payoutService.requestWithdrawal (the server chooses the payee UPI).
