export type OnlineRole = 'online_student' | 'affiliate';

export interface CourseSettings {
  id: string;
  course_slug: string;
  course_title: string;
  course_price_paise: number;
  company_net_paise: number;
  target_company_net_paise?: number;
  affiliate_commission_paise: number;
  gst_rate?: number;
  gateway_fee_rate?: number;
  gateway_gst_rate?: number;
  pg_fee_rate: number;
  currency?: string;
  is_published: boolean;
  updated_at: string;
}

export interface CourseDomain {
  id: string;
  display_order: number;
  name: string;
  duration_days: number;
  description: string | null;
  is_published: boolean;
}

export interface CourseDay {
  id: string;
  domain_id: string;
  batch_id?: string | null;
  day_number: number;
  title: string;
  material_name: string | null;
  material_url: string | null;
  is_published: boolean;
}

export interface RecordedLecture {
  id: string;
  domain_id: string | null;
  batch_id?: string | null;
  title: string;
  video_url: string;
  thumbnail_url: string | null;
  recorded_on: string | null;
  duration_label?: string | null;
  description?: string | null;
  day_number?: number | null;
  sort_order: number;
  is_published: boolean;
}

export interface Batch {
  id: string;
  batch_number?: number | null;
  name: string;
  meet_link: string | null;
  meet_event_id: string | null;
  schedule_text?: string | null;
  instructor_name?: string | null;
  enrolled_count?: number | null;
  start_date: string | null;
  end_date?: string | null;
  capacity: number | null;
  is_active: boolean;
}

export interface StudentDoubt {
  id: string;
  online_student_id: string;
  domain_name: string;
  topic: string;
  question: string;
  whatsapp_number: string;
  status: string;
  instructor_reply?: string | null;
  created_at: string;
}

export type OccupationType =
  | 'college_student'
  | 'school_student'
  | 'working_professional'
  | 'entrepreneur';

export type GuardianRelation = 'father' | 'mother';

export interface StudentSignupDetails {
  occupationType: OccupationType;
  instituteName: string;
  guardianRelation: GuardianRelation;
  guardianName: string;
  guardianPhone: string;
}

export interface OnlineStudent {
  id: string;
  profile_id: string;
  photo_url: string | null;
  phone: string | null;
  occupation_type?: OccupationType | null;
  institute_name?: string | null;
  guardian_relation?: GuardianRelation | null;
  guardian_name?: string | null;
  guardian_phone?: string | null;
  enrolled_gmail: string | null;
  private_token: string;
  batch_id: string | null;
  progress_pct: number;
  is_paid: boolean;
  created_at: string;
  updated_at: string;
}

export interface Affiliate {
  id: string;
  profile_id: string;
  referral_code: string;
  referral_slug: string;
  full_name: string | null;
  phone: string | null;
  photo_url: string | null;
  bank_account_name: string | null;
  bank_account_number: string | null;
  bank_ifsc: string | null;
  /** Payout UPI as typed by the partner (verified only when upi_verified_at is set). */
  upi_id: string | null;
  upi_verified_vpa?: string | null;
  upi_verified_at?: string | null;
  upi_verified_name_masked?: string | null;
  payout_suspended?: boolean;
  payout_suspended_reason?: string | null;
  kyc_status: string;
  is_active: boolean;
  /** Cached available balance (equals the ledger's available bucket). */
  wallet_balance_paise: number;
  terms_accepted_at?: string | null;
  terms_version?: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderRow {
  id: string;
  course_slug?: string;
  online_student_id: string;
  batch_id?: string | null;
  currency?: string;
  amount_paise: number;
  amount_before_gst_paise?: number;
  gst_amount_paise?: number;
  gst_rate?: number;
  gateway_fee_paise?: number;
  gateway_fee_gst_paise?: number;
  total_gateway_charges_paise?: number;
  gateway_fee_rate?: number;
  gateway_gst_rate?: number;
  actual_gateway_fee_paise?: number | null;
  actual_gateway_gst_paise?: number | null;
  reconciliation_status?: 'estimated' | 'reconciled' | 'discrepancy' | string;
  settlement_id?: string | null;
  settled_at?: string | null;
  refunded_amount_paise?: number;
  verified_via?: string | null;
  company_net_paise: number;
  affiliate_commission_paise: number;
  promo_code: string | null;
  affiliate_id: string | null;
  cashfree_order_id: string | null;
  cashfree_payment_id: string | null;
  status: string;
  created_at: string;
  paid_at: string | null;
}

export interface AffiliateCommission {
  id: string;
  affiliate_id: string;
  referred_student_id: string;
  order_id: string;
  course_slug: string;
  payment_id: string | null;
  commission_amount_paise: number;
  status: 'pending' | 'approved' | 'paid' | 'reversed' | string;
  payout_request_id: string | null;
  created_at: string;
  approved_at: string | null;
  paid_at: string | null;
  reversed_at: string | null;
  reversal_reason: string | null;
}

export interface AffiliateReferral {
  id: string;
  affiliate_id: string;
  referral_code: string;
  visitor_token: string;
  referred_student_id: string | null;
  converted_order_id: string | null;
  created_at: string;
  converted_at: string | null;
}

export interface PaymentRefund {
  id: string;
  order_id: string;
  cashfree_refund_id: string | null;
  refund_type: 'full' | 'partial' | string;
  refund_amount_paise: number;
  gst_reversed_paise: number;
  commission_reversed_paise: number;
  skilvyn_net_adjustment_paise: number;
  reason: string | null;
  status: string;
  initiated_by: string | null;
  created_at: string;
  processed_at: string | null;
}

export interface FinancialAccountingEntry {
  id: string;
  order_id: string | null;
  refund_id: string | null;
  entry_category: string;
  amount_paise: number;
  currency: string;
  description: string | null;
  created_at: string;
}

/** Append-only wallet ledger entry (affiliate_wallet_ledger). Deltas are in paise. */
export interface AffiliateLedgerRow {
  id: string;
  affiliate_id: string;
  order_id: string | null;
  commission_id?: string | null;
  payout_request_id: string | null;
  entry_type:
    | 'commission_credited'
    | 'commission_reversed'
    | 'payout_reserved'
    | 'payout_released'
    | 'payout_paid'
    | 'payout_reversed'
    | 'admin_adjustment'
    | string;
  earned_delta_paise: number;
  available_delta_paise: number;
  reserved_delta_paise: number;
  paid_delta_paise: number;
  receivable_delta_paise: number;
  note: string | null;
  created_at: string;
}

/** Withdrawal record. Status changes only through the server-side state machine. */
export interface PayoutRequest {
  id: string;
  affiliate_id: string;
  amount_paise: number;
  /** Our transfer reference sent to Cashfree (not a secret). */
  cashfree_transfer_id: string | null;
  /** Bank reference (UTR) once Cashfree reports it. */
  cf_utr?: string | null;
  cf_status?: string | null;
  cf_status_code?: string | null;
  status_description?: string | null;
  /** Full VPA as stored; always masked before display. */
  payee_vpa?: string | null;
  status: 'requested' | 'processing' | 'success' | 'failed' | 'reversed' | string;
  failure_reason: string | null;
  submitted_at?: string | null;
  completed_at?: string | null;
  failed_at?: string | null;
  reversed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentProgressItem {
  id: string;
  online_student_id: string;
  item_type: 'day' | 'lecture' | string;
  item_id: string;
  completed_at: string;
}

export function paiseToRupees(paise: number): number {
  return Math.round(paise) / 100;
}

export function formatINR(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paiseToRupees(paise));
}
