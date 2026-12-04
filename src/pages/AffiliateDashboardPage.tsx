import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import { useOnlineAuth } from '../contexts/OnlineAuthContext';
import { SkilvynLogo } from '../components/SkilvynLogo';
import { fetchAffiliateCommissions, fetchAffiliateReferrals } from '../services/courseService';
import {
  fetchMyLedger,
  fetchMyPayouts,
  fetchMyWallet,
  fetchPayoutConfig,
  fetchUpiView,
  ledgerRowDisplay,
  maskVpaForDisplay,
  payoutStatusLabel,
  payoutStatusMessage,
  requestWithdrawal,
  saveUpi,
  type PayoutConfig,
  type UpiView,
  type WalletBuckets,
} from '../services/payoutService';
import type {
  AffiliateCommission,
  AffiliateLedgerRow,
  AffiliateReferral,
  PayoutRequest,
} from '../lib/course.types';
import { formatINRPrecise } from '../lib/financials';
import { loadDemoAffiliate, saveDemoAffiliate, type DemoAffiliateState } from '../lib/demoAffiliate';

const DEMO_PAYOUT_CONFIG: PayoutConfig = {
  payouts_enabled: false,
  min_withdrawal_paise: 10000,
  max_withdrawal_paise: 5000000,
};

const UPI_PATTERN = /^[a-z0-9._-]{2,255}@[a-z]{2,64}$/i;

/** Strips the internal "code: " prefix from safe failure reasons before showing them. */
function displayReason(reason: string | null | undefined): string | null {
  if (!reason) return null;
  return reason.replace(/^[a-z_]+:\s*/i, '');
}

function demoWallet(demo: DemoAffiliateState): WalletBuckets {
  const earned = demo.ledger.reduce((sum, row) => sum + row.earned_delta_paise, 0);
  return {
    earned_paise: earned,
    available_paise: demo.affiliate.wallet_balance_paise,
    reserved_paise: 0,
    paid_paise: 0,
    receivable_paise: 0,
    pending_paise: demo.commissions
      .filter((c) => c.status === 'pending')
      .reduce((sum, c) => sum + c.commission_amount_paise, 0),
  };
}

const AffiliateDashboardPage: React.FC = () => {
  const { profile, affiliate, refresh, signOut, isDemo } = useOnlineAuth();

  const [commissions, setCommissions] = useState<AffiliateCommission[]>([]);
  const [referrals, setReferrals] = useState<AffiliateReferral[]>([]);
  const [ledger, setLedger] = useState<AffiliateLedgerRow[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [wallet, setWallet] = useState<WalletBuckets | null>(null);
  const [payoutConfig, setPayoutConfig] = useState<PayoutConfig | null>(null);
  const [upiView, setUpiView] = useState<UpiView | null>(null);
  const [withdrawRupees, setWithdrawRupees] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: 'ok' | 'bad' } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<'link' | 'code' | null>(null);

  const [upi, setUpi] = useState('');
  const [editingUpi, setEditingUpi] = useState(false);
  const [expandedPayout, setExpandedPayout] = useState<string | null>(null);

  useEffect(() => {
    document.body.classList.add('portal-light');
    return () => document.body.classList.remove('portal-light');
  }, []);

  const loadPartnerData = async (affiliateId: string) => {
    if (isDemo) {
      const demo = loadDemoAffiliate();
      if (!demo) return;
      setCommissions(demo.commissions);
      setReferrals(demo.referrals);
      setLedger(demo.ledger);
      setPayouts(demo.payouts);
      setWallet(demoWallet(demo));
      setPayoutConfig(DEMO_PAYOUT_CONFIG);
      setUpiView({
        upi_masked: maskVpaForDisplay(demo.affiliate.upi_id),
        verified: false,
        verified_at: null,
        verified_name_masked: null,
        payouts_configured: false,
        message: 'Demo account: UPI verification and withdrawals are not available.',
      });
      return;
    }

    const [c, r, l, p, w, cfg, u] = await Promise.all([
      fetchAffiliateCommissions(affiliateId).catch(() => []),
      fetchAffiliateReferrals(affiliateId).catch(() => []),
      fetchMyLedger(affiliateId),
      fetchMyPayouts(affiliateId),
      fetchMyWallet(),
      fetchPayoutConfig(),
      fetchUpiView().catch(() => null),
    ]);
    setCommissions(c);
    setReferrals(r);
    setLedger(l);
    setPayouts(p);
    setWallet(w);
    setPayoutConfig(cfg);
    setUpiView(u);
  };

  useEffect(() => {
    if (!affiliate) return;
    setUpi('');
    loadPartnerData(affiliate.id).catch((e) =>
      setError(e instanceof Error ? e.message : 'Unable to load partner data.')
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [affiliate]);

  const referralUrl = useMemo(() => {
    if (!affiliate) return '';
    return `${window.location.origin}/r/${affiliate.referral_slug}`;
  }, [affiliate]);

  // Commission metrics (scoped to this affiliate by RLS)
  const metrics = useMemo(() => {
    const activeComms = commissions.filter((c) => c.status !== 'reversed');
    const successfulEnrollments = activeComms.length;
    const totalReferrals = Math.max(referrals.length, successfulEnrollments);
    const conversionRate =
      totalReferrals > 0 ? ((successfulEnrollments / totalReferrals) * 100).toFixed(1) : '0.0';
    return { totalReferrals, successfulEnrollments, conversionRate };
  }, [commissions, referrals]);

  // Balances come from the ledger buckets on the server.
  const available = wallet?.available_paise ?? affiliate?.wallet_balance_paise ?? 0;
  const totalEarned = wallet?.earned_paise ?? 0;
  const paidOut = wallet?.paid_paise ?? 0;
  const reserved = wallet?.reserved_paise ?? 0;
  const pendingCommission = wallet?.pending_paise ?? 0;
  const receivable = wallet?.receivable_paise ?? 0;

  const inFlightPayout = payouts.find((p) => p.status === 'requested' || p.status === 'processing');
  const isVerified = Boolean(upiView?.verified);
  const minPaise = payoutConfig?.min_withdrawal_paise ?? 10000;
  const maxPaise = payoutConfig?.max_withdrawal_paise ?? 5000000;

  /** Why the Withdraw button is off right now (null = allowed). Server checks again. */
  const withdrawBlockReason = (): string | null => {
    if (isDemo) return 'Demo partner account: withdrawals are switched off.';
    if (!payoutConfig?.payouts_enabled) return 'Withdrawals are not enabled yet. Your balance is safe and will stay available.';
    if (affiliate?.payout_suspended) return 'Withdrawals are paused on this account. Contact support.';
    if (!isVerified) return 'Verify your UPI ID below to enable withdrawals.';
    if (inFlightPayout || reserved > 0) return 'A withdrawal is already in progress. Wait for it to finish.';
    if (available <= 0) return 'No balance available to withdraw yet.';
    return null;
  };
  const blockReason = withdrawBlockReason();

  const copy = async (kind: 'link' | 'code', value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(kind);
    window.setTimeout(() => setCopied(null), 1400);
  };

  const saveUpiDetails = async () => {
    if (!affiliate) return;
    setError(null);
    setMessage(null);
    const value = upi.trim().toLowerCase();
    if (!UPI_PATTERN.test(value)) {
      setError('Enter a valid UPI ID, for example name@upi.');
      return;
    }
    setBusy(true);
    try {
      if (isDemo) {
        const demo = loadDemoAffiliate();
        if (!demo) throw new Error('Demo session expired. Please sign in again.');
        saveDemoAffiliate({ ...demo, affiliate: { ...demo.affiliate, upi_id: value } });
        setUpiView((prev) => ({ ...(prev as UpiView), upi_masked: maskVpaForDisplay(value), message: 'Demo UPI ID saved.' }));
      } else {
        const view = await saveUpi(value);
        setUpiView(view);
        setMessage({ text: view.message || (view.verified ? 'UPI ID verified.' : 'UPI ID saved.'), tone: 'ok' });
        await refresh();
      }
      setEditingUpi(false);
      setUpi('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save your UPI ID.');
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async () => {
    if (!affiliate) return;
    const amountPaise = Math.round(Number(withdrawRupees) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise <= 0) {
      setError('Enter a valid amount in rupees.');
      return;
    }
    if (amountPaise < minPaise) {
      setError(`The minimum withdrawal is ${formatINRPrecise(minPaise)}.`);
      return;
    }
    if (amountPaise > maxPaise) {
      setError(`The maximum per withdrawal is ${formatINRPrecise(maxPaise)}.`);
      return;
    }
    if (amountPaise > available) {
      setError('Amount is more than your available balance.');
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await requestWithdrawal(amountPaise);
      const failed = result.status === 'failed' || result.status === 'reversed';
      setMessage({ text: result.message || payoutStatusMessage(result.status), tone: failed ? 'bad' : 'ok' });
      setWithdrawRupees('');
      await refresh();
      await loadPartnerData(affiliate.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Withdrawal could not be completed.');
      await loadPartnerData(affiliate.id).catch(() => undefined);
    } finally {
      setBusy(false);
    }
  };

  if (!affiliate) {
    return (
      <div className="min-h-screen bg-skilvyn-ivory flex items-center justify-center text-[14px] text-skilvyn-slate">
        Loading partner dashboard…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-skilvyn-ivory text-skilvyn-navy antialiased">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-skilvyn-navy text-white border-b border-white/10">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <Link to="/" className="h-8 flex items-center">
              <SkilvynLogo variant="dark" />
            </Link>
            <span className="text-white/25">/</span>
            <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-skilvyn-gold">
              Affiliate Partner Portal
            </span>
          </div>
          <div className="flex items-center gap-5 text-[13px]">
            <Link to="/earn" className="text-white/75 hover:text-white">
              Partner Program
            </Link>
            <button type="button" onClick={() => signOut()} className="text-white/70 hover:text-white">
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Welcome + Referral Code */}
        <section className="grid lg:grid-cols-12 gap-8 items-end pb-9 border-b border-skilvyn-border">
          <div className="lg:col-span-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-skilvyn-blue">
              Skilvyn TechSphere · ₹150 Fixed Commission Per Verified Enrollment
            </p>
            <h1 className="mt-2 text-[32px] sm:text-[40px] font-bold tracking-[-0.025em] text-skilvyn-navy leading-tight">
              Partner Dashboard,{' '}
              <span className="font-editorial italic font-normal text-skilvyn-blue">
                {(profile?.full_name || affiliate.full_name || 'Partner').split(' ')[0]}.
              </span>
            </h1>
            <p className="mt-2 text-[14.5px] text-skilvyn-slate max-w-xl">
              ₹150 is added to your Skilvyn Wallet only when a student pays for TechSphere with
              your promo code applied, after the payment is verified. Withdraw anytime to your
              verified UPI ID.
            </p>
          </div>

          <div className="lg:col-span-5 bg-skilvyn-navy text-white rounded-xl p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-white/60">Promo Code</p>
                <p className="mt-1 font-mono text-[20px] font-bold text-skilvyn-gold">
                  {affiliate.referral_code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => copy('code', affiliate.referral_code)}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-[12px] text-white/85 hover:bg-white/10"
              >
                {copied === 'code' ? <Check className="w-3.5 h-3.5 text-skilvyn-gold" /> : <Copy className="w-3.5 h-3.5" />}
                {copied === 'code' ? 'Copied' : 'Copy code'}
              </button>
            </div>

            <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
              <p className="text-[12px] text-white/75 truncate">{referralUrl}</p>
              <button
                type="button"
                onClick={() => copy('link', referralUrl)}
                className="shrink-0 text-[12px] font-semibold text-skilvyn-gold hover:underline"
              >
                {copied === 'link' ? 'Copied' : 'Copy link'}
              </button>
            </div>
          </div>
        </section>

        {/* Key Partner Metrics */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5">
          {[
            { label: 'Total Referrals', value: String(metrics.totalReferrals) },
            { label: 'Successful Enrollments', value: String(metrics.successfulEnrollments) },
            { label: 'Conversion Rate', value: `${metrics.conversionRate}%` },
            { label: 'Total Earned', value: formatINRPrecise(totalEarned) },
            { label: 'Wallet Balance', value: formatINRPrecise(available) },
            { label: 'Paid Commission', value: formatINRPrecise(paidOut) },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg border border-skilvyn-border bg-skilvyn-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-skilvyn-slate">{stat.label}</p>
              <p className="mt-2 text-[20px] font-bold text-skilvyn-navy tabular-nums">{stat.value}</p>
            </div>
          ))}
        </section>

        {message && (
          <div
            role="status"
            className={`rounded-lg border px-4 py-3 text-[13px] ${
              message.tone === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {message.text}
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
            {error}
          </div>
        )}

        {/* Commission History + Payouts */}
        <section className="grid lg:grid-cols-12 gap-10 items-start">
          {/* Commission History Table */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <h2 className="text-[20px] font-bold text-skilvyn-navy">Commission History</h2>
              <p className="text-[13px] text-skilvyn-slate mt-0.5">
                Shows pending, approved, paid, and reversed commissions for your referrals.
              </p>
            </div>

            <div className="rounded-lg border border-skilvyn-border bg-skilvyn-white overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-skilvyn-border bg-skilvyn-ivory/60 text-[11px] uppercase tracking-[0.1em] text-skilvyn-slate">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Payment ID</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Payout Date</th>
                    <th className="px-4 py-3 text-right">Commission</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-skilvyn-border tabular-nums">
                  {commissions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-skilvyn-slate">
                        No commissions recorded yet. Share your referral link or promo code to earn ₹150
                        per verified enrollment.
                      </td>
                    </tr>
                  ) : (
                    commissions.map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-3 text-skilvyn-navy">
                          {new Date(c.created_at).toLocaleDateString('en-IN')}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11.5px] text-skilvyn-slate">
                          {c.payment_id || c.order_id.slice(0, 10)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold capitalize ${
                              c.status === 'paid'
                                ? 'bg-emerald-50 text-emerald-700'
                                : c.status === 'approved'
                                ? 'bg-skilvyn-blue-tint text-skilvyn-blue'
                                : c.status === 'reversed'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-skilvyn-gold-tint text-skilvyn-gold-ink'
                            }`}
                          >
                            {c.status === 'reversed' ? 'reversed (refund)' : c.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-skilvyn-slate">
                          {c.paid_at ? new Date(c.paid_at).toLocaleDateString('en-IN') : '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-skilvyn-navy">
                          {formatINRPrecise(c.commission_amount_paise)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Wallet Ledger */}
            <div>
              <h3 className="text-[16px] font-semibold text-skilvyn-navy">Wallet Transactions</h3>
              <ul className="mt-3 rounded-lg border border-skilvyn-border bg-skilvyn-white divide-y divide-skilvyn-border text-[13px]">
                {ledger.length === 0 ? (
                  <li className="px-4 py-6 text-center text-skilvyn-slate">No wallet entries yet.</li>
                ) : (
                  ledger.map((row) => {
                    const display = ledgerRowDisplay(row);
                    const sign = display.tone === 'neutral' ? '' : display.amountPaise >= 0 ? '+' : '−';
                    return (
                      <li key={row.id} className="px-4 py-3 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-skilvyn-navy">{display.label}</p>
                          <p className="text-[11px] text-skilvyn-slate">
                            {new Date(row.created_at).toLocaleDateString('en-IN')}
                          </p>
                        </div>
                        <span
                          className={`font-semibold tabular-nums ${
                            display.tone === 'in'
                              ? 'text-skilvyn-success'
                              : display.tone === 'out'
                              ? 'text-skilvyn-navy'
                              : 'text-skilvyn-slate'
                          }`}
                        >
                          {sign}
                          {formatINRPrecise(Math.abs(display.amountPaise))}
                        </span>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          </div>

          {/* Payout Details & Withdrawal */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl bg-[#EFECE1]/75 p-6 space-y-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-skilvyn-slate">
                  Available Balance
                </p>
                <p className="mt-1 text-[28px] font-bold text-skilvyn-navy tabular-nums">
                  {formatINRPrecise(available)}
                </p>
                <p className="mt-1 text-[12px] text-skilvyn-slate tabular-nums">
                  Pending commissions {formatINRPrecise(pendingCommission)}
                  {reserved > 0 && <> · Held for withdrawal {formatINRPrecise(reserved)}</>}
                </p>
                {receivable > 0 && (
                  <p className="mt-1 text-[12px] text-skilvyn-gold-ink">
                    {formatINRPrecise(receivable)} will be deducted from your next commissions after a refund.
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  value={withdrawRupees}
                  inputMode="decimal"
                  onChange={(e) => setWithdrawRupees(e.target.value)}
                  placeholder="Amount in ₹"
                  disabled={busy}
                  className="flex-1 h-10 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px]"
                />
                <button
                  type="button"
                  disabled={busy || available <= 0}
                  onClick={() => setWithdrawRupees(String(available / 100))}
                  className="rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[12px] font-semibold text-skilvyn-navy hover:bg-skilvyn-ivory disabled:opacity-50"
                >
                  Max
                </button>
                <button
                  type="button"
                  disabled={busy || blockReason !== null}
                  onClick={withdraw}
                  className="rounded-md bg-skilvyn-blue hover:bg-skilvyn-blue-hover disabled:opacity-60 px-4 text-[13px] font-semibold text-white"
                >
                  {busy ? 'Submitting…' : 'Withdraw'}
                </button>
              </div>
              <p className="text-[12px] leading-relaxed text-skilvyn-slate">
                {blockReason ??
                  `Minimum ${formatINRPrecise(minPaise)} per withdrawal, paid to your verified UPI ID.`}
              </p>
              <p className="text-[11.5px] leading-relaxed text-skilvyn-slate">
                Your balance is reserved while a withdrawal is processed. If the transfer fails, the full
                amount returns to your available balance.
              </p>

              {payouts.length > 0 && (
                <div className="pt-3 border-t border-skilvyn-border">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-skilvyn-slate mb-2">
                    Recent Payout Transfers
                  </p>
                  <ul className="space-y-2 text-[12.5px]">
                    {payouts.slice(0, 5).map((p) => {
                      const reason = displayReason(p.failure_reason);
                      const reference = p.cf_utr || p.cashfree_transfer_id;
                      const open = expandedPayout === p.id;
                      return (
                        <li key={p.id} className="rounded-md bg-skilvyn-white/70 px-3 py-2">
                          <div className="flex justify-between gap-3">
                            <div>
                              <span
                                className={`font-semibold ${
                                  p.status === 'success'
                                    ? 'text-emerald-700'
                                    : p.status === 'failed' || p.status === 'reversed'
                                    ? 'text-red-700'
                                    : 'text-skilvyn-navy'
                                }`}
                              >
                                {payoutStatusLabel(p.status)}
                              </span>
                              <span className="ml-2 text-skilvyn-slate">
                                {new Date(p.created_at).toLocaleDateString('en-IN')}
                              </span>
                            </div>
                            <span className="font-semibold text-skilvyn-navy tabular-nums">
                              {formatINRPrecise(p.amount_paise)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11.5px] text-skilvyn-slate">
                            {payoutStatusMessage(p.status)}
                          </p>
                          <button
                            type="button"
                            onClick={() => setExpandedPayout(open ? null : p.id)}
                            className="mt-1 text-[11.5px] font-semibold text-skilvyn-blue hover:underline"
                          >
                            {open ? 'Hide details' : 'Details'}
                          </button>
                          {open && (
                            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[11.5px] text-skilvyn-slate">
                              <dt>To UPI</dt>
                              <dd className="font-mono text-skilvyn-navy">{maskVpaForDisplay(p.payee_vpa)}</dd>
                              <dt>Reference</dt>
                              <dd className="font-mono text-skilvyn-navy break-all">{reference ?? '—'}</dd>
                              <dt>Requested</dt>
                              <dd>{new Date(p.created_at).toLocaleString('en-IN')}</dd>
                              {p.completed_at && (
                                <>
                                  <dt>Completed</dt>
                                  <dd>{new Date(p.completed_at).toLocaleString('en-IN')}</dd>
                                </>
                              )}
                              {p.failed_at && (
                                <>
                                  <dt>Failed</dt>
                                  <dd>{new Date(p.failed_at).toLocaleString('en-IN')}</dd>
                                </>
                              )}
                              {reason && (
                                <>
                                  <dt>Reason</dt>
                                  <dd>{reason}</dd>
                                </>
                              )}
                            </dl>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-skilvyn-border bg-skilvyn-white p-6 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[16px] font-semibold text-skilvyn-navy">Payout UPI</h2>
                {upiView?.upi_masked && !editingUpi && (
                  isVerified ? (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <Check className="w-3 h-3" /> Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded bg-skilvyn-gold-tint px-2 py-0.5 text-[11px] font-semibold text-skilvyn-gold-ink">
                      Not verified
                    </span>
                  )
                )}
              </div>

              {upiView?.upi_masked && !editingUpi ? (
                <>
                  <dl className="divide-y divide-skilvyn-border text-[13px]">
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="text-skilvyn-slate">UPI ID</dt>
                      <dd className="font-semibold text-skilvyn-navy break-all text-right font-mono">
                        {upiView.upi_masked}
                      </dd>
                    </div>
                    {isVerified && upiView.verified_name_masked && (
                      <div className="py-2.5 flex justify-between gap-4">
                        <dt className="text-skilvyn-slate">Account name</dt>
                        <dd className="font-semibold text-skilvyn-navy text-right">{upiView.verified_name_masked}</dd>
                      </div>
                    )}
                    {isVerified && upiView.verified_at && (
                      <div className="py-2.5 flex justify-between gap-4">
                        <dt className="text-skilvyn-slate">Verified on</dt>
                        <dd className="text-skilvyn-navy">{new Date(upiView.verified_at).toLocaleDateString('en-IN')}</dd>
                      </div>
                    )}
                  </dl>
                  {upiView.message && <p className="text-[12px] text-skilvyn-slate">{upiView.message}</p>}
                  <button
                    type="button"
                    onClick={() => setEditingUpi(true)}
                    className="w-full h-10 rounded-md border border-skilvyn-border bg-skilvyn-white hover:bg-skilvyn-ivory text-[13px] font-semibold text-skilvyn-navy transition-colors"
                  >
                    Edit payout UPI
                  </button>
                </>
              ) : (
                <>
                  <p className="text-[12px] leading-relaxed text-skilvyn-slate">
                    Enter the UPI ID you want withdrawals sent to. Skilvyn checks it with our payment
                    provider before you can withdraw. Your full UPI ID is never shown after saving.
                  </p>
                  <input
                    value={upi}
                    onChange={(e) => setUpi(e.target.value.trim())}
                    placeholder="UPI ID (e.g. name@upi)"
                    autoComplete="off"
                    className="w-full h-10 rounded-md border border-skilvyn-border px-3 text-[13px]"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy || !upi.trim()}
                      onClick={saveUpiDetails}
                      className="flex-1 h-10 rounded-md bg-skilvyn-navy hover:bg-skilvyn-blue disabled:opacity-60 text-[13px] font-semibold text-white transition-colors"
                    >
                      {busy ? 'Verifying…' : 'Save & verify UPI'}
                    </button>
                    {upiView?.upi_masked && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingUpi(false);
                          setUpi('');
                          setError(null);
                        }}
                        className="px-4 h-10 rounded-md border border-skilvyn-border text-[13px] font-semibold text-skilvyn-slate hover:bg-skilvyn-ivory"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                  {upiView && !upiView.payouts_configured && !isDemo && (
                    <p className="text-[11.5px] leading-relaxed text-skilvyn-slate">
                      Withdrawals open once Skilvyn switches on payouts. Your UPI ID will be verified then.
                    </p>
                  )}
                  <p className="text-[11.5px] leading-relaxed text-skilvyn-slate">
                    Double-check the UPI ID — money is sent exactly to the verified handle. See the{' '}
                    <Link to="/legal?tab=partner" target="_blank" rel="noopener noreferrer" className="font-semibold text-skilvyn-blue hover:underline">
                      Partner Terms
                    </Link>
                    .
                  </p>
                </>
              )}
            </div>
          </div>
        </section>
        <footer className="pt-6 border-t border-skilvyn-border flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-skilvyn-slate">
          <Link to="/legal?tab=partner" className="hover:text-skilvyn-navy">
            Partner Terms
          </Link>
          <Link to="/legal?tab=data-privacy" className="hover:text-skilvyn-navy">
            Data Privacy
          </Link>
          <Link to="/legal?tab=refund" className="hover:text-skilvyn-navy">
            No Refund Policy
          </Link>
          <span className="sm:ml-auto">Enrolment fees are non-refundable.</span>
        </footer>
      </main>
    </div>
  );
};

export default AffiliateDashboardPage;
