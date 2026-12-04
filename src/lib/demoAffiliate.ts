import type {
  Affiliate,
  AffiliateCommission,
  AffiliateLedgerRow,
  AffiliateReferral,
  PayoutRequest,
} from './course.types';
import type { OnlineProfile } from '../services/onlineAuthService';

/**
 * Client-side demo partner (affiliate) account. Nothing here touches Supabase:
 * wallet, commissions, payouts and saved payout details live in localStorage.
 */
export const DEMO_PARTNER_EMAIL = 'partner.demo@skilvyn.com';
export const DEMO_PARTNER_PASSWORD = 'Partner@12345';

const STORAGE_KEY = 'tfe_demo_affiliate_v1';
/** Shared "which demo is active" marker (see demoStudent.ts). */
export const ACTIVE_DEMO_KEY = 'tfe_demo_active';
export const ACTIVE_DEMO_AFFILIATE = 'affiliate';

export const DEMO_AFFILIATE_ID = 'demo-affiliate';
const DEMO_PARTNER_PROFILE_ID = 'demo-partner';
const COMMISSION_PAISE = 15000; // ₹150

export interface DemoAffiliateState {
  profile: OnlineProfile;
  affiliate: Affiliate;
  commissions: AffiliateCommission[];
  referrals: AffiliateReferral[];
  ledger: AffiliateLedgerRow[];
  payouts: PayoutRequest[];
}

export function isDemoAffiliateLogin(email: string, password: string): boolean {
  return (
    email.trim().toLowerCase() === DEMO_PARTNER_EMAIL &&
    password === DEMO_PARTNER_PASSWORD
  );
}

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

function defaultState(): DemoAffiliateState {
  const now = new Date().toISOString();

  // Three already-verified enrolments → ₹450 wallet balance
  const commissions: AffiliateCommission[] = [
    {
      id: 'demo-comm-1',
      affiliate_id: DEMO_AFFILIATE_ID,
      referred_student_id: 'demo-ref-1',
      order_id: 'demo-order-1',
      course_slug: 'tech-for-everyone',
      payment_id: 'DEMOPAY10231',
      commission_amount_paise: COMMISSION_PAISE,
      status: 'approved',
      payout_request_id: null,
      created_at: daysAgo(12),
      approved_at: daysAgo(12),
      paid_at: null,
      reversed_at: null,
      reversal_reason: null,
    },
    {
      id: 'demo-comm-2',
      affiliate_id: DEMO_AFFILIATE_ID,
      referred_student_id: 'demo-ref-2',
      order_id: 'demo-order-2',
      course_slug: 'tech-for-everyone',
      payment_id: 'DEMOPAY10457',
      commission_amount_paise: COMMISSION_PAISE,
      status: 'approved',
      payout_request_id: null,
      created_at: daysAgo(6),
      approved_at: daysAgo(6),
      paid_at: null,
      reversed_at: null,
      reversal_reason: null,
    },
    {
      id: 'demo-comm-3',
      affiliate_id: DEMO_AFFILIATE_ID,
      referred_student_id: 'demo-ref-3',
      order_id: 'demo-order-3',
      course_slug: 'tech-for-everyone',
      payment_id: 'DEMOPAY10612',
      commission_amount_paise: COMMISSION_PAISE,
      status: 'approved',
      payout_request_id: null,
      created_at: daysAgo(1),
      approved_at: daysAgo(1),
      paid_at: null,
      reversed_at: null,
      reversal_reason: null,
    },
  ];

  const referrals: AffiliateReferral[] = [
    'demo-visit-1',
    'demo-visit-2',
    'demo-visit-3',
    'demo-visit-4',
    'demo-visit-5',
  ].map((id, i) => ({
    id,
    affiliate_id: DEMO_AFFILIATE_ID,
    referral_code: 'TFEDEMO150',
    visitor_token: `demo-visitor-${i + 1}`,
    referred_student_id: i < 3 ? `demo-ref-${i + 1}` : null,
    converted_order_id: i < 3 ? `demo-order-${i + 1}` : null,
    created_at: daysAgo(14 - i * 2),
    converted_at: i < 3 ? daysAgo(12 - i * 5) : null,
  }));

  const ledger: AffiliateLedgerRow[] = commissions.map((c, i) => ({
    id: `demo-ledger-${i + 1}`,
    affiliate_id: DEMO_AFFILIATE_ID,
    order_id: c.order_id,
    payout_request_id: null,
    entry_type: 'commission_credited',
    earned_delta_paise: COMMISSION_PAISE,
    available_delta_paise: COMMISSION_PAISE,
    reserved_delta_paise: 0,
    paid_delta_paise: 0,
    receivable_delta_paise: 0,
    note: 'Commission for verified enrollment (TFEDEMO150)',
    created_at: c.created_at,
  }));

  const wallet = commissions.length * COMMISSION_PAISE;

  return {
    profile: {
      id: DEMO_PARTNER_PROFILE_ID,
      role: 'affiliate',
      full_name: 'Riya Verma',
      email: DEMO_PARTNER_EMAIL,
      avatar_url: null,
      phone: '9812345670',
      is_active: true,
    },
    affiliate: {
      id: DEMO_AFFILIATE_ID,
      profile_id: DEMO_PARTNER_PROFILE_ID,
      referral_code: 'TFEDEMO150',
      referral_slug: 'riya-verma',
      full_name: 'Riya Verma',
      phone: '9812345670',
      photo_url: null,
      bank_account_name: null,
      bank_account_number: null,
      bank_ifsc: null,
      // Pre-filled so withdrawals can be tried straight away; editable on the page.
      upi_id: 'riya.demo@upi',
      kyc_status: 'pending',
      is_active: true,
      wallet_balance_paise: wallet,
      terms_accepted_at: now,
      terms_version: '2026-12-04',
      created_at: now,
      updated_at: now,
    },
    commissions,
    referrals,
    ledger,
    payouts: [],
  };
}

function readStored(): DemoAffiliateState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DemoAffiliateState;
  } catch {
    return null;
  }
}

/**
 * Earlier builds recorded fake withdrawals in this demo's localStorage. Those records are not
 * real payouts, so they are removed: no payout rows, no debit entries, and the demo wallet is
 * recomputed from the commission credits only.
 */
export function sanitizeDemoState(state: DemoAffiliateState): DemoAffiliateState {
  // Rows written by the earlier demo used a single amount_paise field and 'credit' / 'debit'.
  type LegacyLedgerRow = AffiliateLedgerRow & { amount_paise?: number };
  const legacyRows = state.ledger as LegacyLedgerRow[];

  const credits = legacyRows
    .filter((row) => row.entry_type === 'commission_credited' || row.entry_type === 'credit')
    .map((row) => {
      const amount = row.earned_delta_paise ?? row.amount_paise ?? 0;
      return {
        ...row,
        entry_type: 'commission_credited',
        earned_delta_paise: amount,
        available_delta_paise: amount,
        reserved_delta_paise: 0,
        paid_delta_paise: 0,
        receivable_delta_paise: 0,
      } as AffiliateLedgerRow;
    });

  const earned = credits.reduce((sum, row) => sum + row.earned_delta_paise, 0);
  const commissions = state.commissions.map((c) => ({
    ...c,
    // Demo commissions were never paid out for real.
    status: c.status === 'paid' ? 'approved' : c.status,
    paid_at: null,
    payout_request_id: null,
  }));

  return {
    ...state,
    commissions,
    ledger: credits,
    payouts: [],
    affiliate: { ...state.affiliate, wallet_balance_paise: earned },
  };
}

export function loadDemoAffiliate(): DemoAffiliateState | null {
  if (localStorage.getItem(ACTIVE_DEMO_KEY) !== ACTIVE_DEMO_AFFILIATE) return null;
  const stored = readStored();
  if (!stored) return null;
  const clean = sanitizeDemoState(stored);
  if (JSON.stringify(clean) !== JSON.stringify(stored)) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  }
  return clean;
}

export function saveDemoAffiliate(state: DemoAffiliateState): DemoAffiliateState {
  const wallet = state.affiliate.wallet_balance_paise;
  const next: DemoAffiliateState = {
    ...state,
    affiliate: { ...state.affiliate, updated_at: new Date().toISOString() },
  };
  if (wallet < 0) throw new Error('Wallet cannot go negative');
  localStorage.setItem(ACTIVE_DEMO_KEY, ACTIVE_DEMO_AFFILIATE);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function startDemoAffiliate(): DemoAffiliateState {
  const existing = readStored();
  const state = existing ?? defaultState();
  return saveDemoAffiliate(state);
}

export function clearDemoAffiliate() {
  localStorage.removeItem(STORAGE_KEY);
  if (localStorage.getItem(ACTIVE_DEMO_KEY) === ACTIVE_DEMO_AFFILIATE) {
    localStorage.removeItem(ACTIVE_DEMO_KEY);
  }
}
