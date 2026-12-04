import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { useOnlineAuth } from '../contexts/OnlineAuthContext';
import { SkilvynLogo } from '../components/SkilvynLogo';
import AdminPayoutsPanel from '../components/AdminPayoutsPanel';
import AdminSecurityPanel from '../components/AdminSecurityPanel';
import {
  fetchAdminFinancialData,
  invokeAdminReconcile,
  invokeAdminRefund,
  updateCourseFinancialSettings,
} from '../services/courseService';
import type {
  Affiliate,
  AffiliateCommission,
  Batch,
  CourseSettings,
  OrderRow,
  PaymentRefund,
  PayoutRequest,
} from '../lib/course.types';
import {
  calculateEnrollmentDistribution,
  DEFAULT_FINANCIAL_CONFIG,
  formatINRPrecise,
} from '../lib/financials';

const AdminFinancialDashboardPage: React.FC = () => {
  const { profile, loading: authLoading, signOut } = useOnlineAuth();

  const [settingsList, setSettingsList] = useState<CourseSettings[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [commissions, setCommissions] = useState<AffiliateCommission[]>([]);
  const [refunds, setRefunds] = useState<PaymentRefund[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [affiliates, setAffiliates] = useState<
    Array<Pick<Affiliate, 'id' | 'referral_code' | 'full_name' | 'wallet_balance_paise' | 'is_active'>>
  >([]);
  const [batches, setBatches] = useState<Batch[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Filters
  const [courseFilter, setCourseFilter] = useState('all');
  const [batchFilter, setBatchFilter] = useState('all');
  const [affiliateFilter, setAffiliateFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [reportPeriod, setReportPeriod] = useState<'date' | 'month'>('date');

  // Config form state (live preview + save to course_settings)
  const [cfgPriceRupees, setCfgPriceRupees] = useState('799');
  const [cfgGstPct, setCfgGstPct] = useState('18');
  const [cfgGatewayPct, setCfgGatewayPct] = useState('1.95');
  const [cfgGatewayGstPct, setCfgGatewayGstPct] = useState('18');
  const [cfgAffiliateRupees, setCfgAffiliateRupees] = useState('150');
  const [cfgTargetNetRupees, setCfgTargetNetRupees] = useState('500');
  const [cfgCurrency, setCfgCurrency] = useState('INR');
  const [savingConfig, setSavingConfig] = useState(false);

  // Refund & Reconciliation modals
  const [refundTarget, setRefundTarget] = useState<OrderRow | null>(null);
  const [refundAmountRupees, setRefundAmountRupees] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [reverseComm, setReverseComm] = useState(true);
  const [callCashfreeRefund, setCallCashfreeRefund] = useState(true);

  const [reconcileTarget, setReconcileTarget] = useState<OrderRow | null>(null);
  const [recFeeRupees, setRecFeeRupees] = useState('');
  const [recGstRupees, setRecGstRupees] = useState('');
  const [recSettlementId, setRecSettlementId] = useState('');

  const [actionBusy, setActionBusy] = useState(false);

  const isAdmin =
    Boolean(profile?.is_active) &&
    ['admin', 'super_admin'].includes(String(profile?.role || ''));

  useEffect(() => {
    document.body.classList.add('portal-light');
    return () => document.body.classList.remove('portal-light');
  }, []);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminFinancialData();
      setSettingsList(data.settings);
      setOrders(data.orders);
      setCommissions(data.commissions);
      setRefunds(data.refunds);
      setPayouts(data.payouts);
      setAffiliates(data.affiliates);
      setBatches(data.batches);

      const tfe =
        data.settings.find((s) => s.course_slug === 'tech-for-everyone') ||
        data.settings[0];
      if (tfe) {
        setCfgPriceRupees((tfe.course_price_paise / 100).toFixed(2));
        setCfgGstPct(((tfe.gst_rate ?? 0.18) * 100).toFixed(2));
        setCfgGatewayPct(((tfe.gateway_fee_rate ?? 0.0195) * 100).toFixed(2));
        setCfgGatewayGstPct(((tfe.gateway_gst_rate ?? 0.18) * 100).toFixed(2));
        setCfgAffiliateRupees((tfe.affiliate_commission_paise / 100).toFixed(2));
        setCfgTargetNetRupees(
          (((tfe.target_company_net_paise ?? tfe.company_net_paise) || 50000) / 100).toFixed(2)
        );
        setCfgCurrency(tfe.currency || 'INR');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load financial records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && isAdmin) {
      loadAll();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, isAdmin]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (courseFilter !== 'all' && (o.course_slug || 'tech-for-everyone') !== courseFilter) {
        return false;
      }
      if (batchFilter !== 'all' && (o.batch_id || 'none') !== batchFilter) return false;
      if (affiliateFilter !== 'all') {
        if (affiliateFilter === 'direct' && o.affiliate_id) return false;
        if (affiliateFilter !== 'direct' && o.affiliate_id !== affiliateFilter) return false;
      }
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      const dt = (o.paid_at || o.created_at || '').slice(0, 10);
      if (dateFrom && dt < dateFrom) return false;
      if (dateTo && dt > dateTo) return false;
      return true;
    });
  }, [orders, courseFilter, batchFilter, affiliateFilter, statusFilter, dateFrom, dateTo]);

  // Financial KPIs computed strictly from real verified orders & refunds (excluding refunded revenue from retained revenue)
  const summary = useMemo(() => {
    const paidOrders = filteredOrders.filter((o) =>
      ['paid', 'partially_refunded', 'refunded'].includes(o.status)
    );
    const activeEnrollments = filteredOrders.filter((o) =>
      ['paid', 'partially_refunded'].includes(o.status)
    );
    const refundedOrders = filteredOrders.filter((o) =>
      ['refunded', 'partially_refunded'].includes(o.status)
    );

    const orderIds = new Set(filteredOrders.map((o) => o.id));
    const relevantRefunds = refunds.filter((r) => orderIds.has(r.order_id));

    let grossCollectedPaise = 0;
    let totalRefundedPaise = 0;
    let gstCollectedPaise = 0;
    let gstReversedPaise = 0;
    let cashfreeChargesPaise = 0;
    let affiliateCommPaise = 0;
    let skilvynNetPaise = 0;

    for (const o of paidOrders) {
      const dist = calculateEnrollmentDistribution(
        {
          coursePricePaise: o.amount_paise,
          gstRate: o.gst_rate ?? DEFAULT_FINANCIAL_CONFIG.gstRate,
          gatewayFeeRate: o.gateway_fee_rate ?? DEFAULT_FINANCIAL_CONFIG.gatewayFeeRate,
          gatewayGstRate: o.gateway_gst_rate ?? DEFAULT_FINANCIAL_CONFIG.gatewayGstRate,
          affiliateCommissionPaise: o.affiliate_commission_paise,
          currency: o.currency || 'INR',
        },
        Boolean(o.affiliate_id)
      );

      const gst = o.gst_amount_paise || dist.gstAmountPaise;
      const cfCharges =
        o.actual_gateway_fee_paise != null && o.actual_gateway_gst_paise != null
          ? o.actual_gateway_fee_paise + o.actual_gateway_gst_paise
          : o.total_gateway_charges_paise || dist.totalGatewayChargesPaise;

      grossCollectedPaise += o.amount_paise;
      gstCollectedPaise += gst;
      cashfreeChargesPaise += cfCharges;
      affiliateCommPaise += o.affiliate_commission_paise || 0;
      skilvynNetPaise +=
        o.amount_paise - gst - cfCharges - (o.affiliate_commission_paise || 0);
    }

    for (const r of relevantRefunds) {
      totalRefundedPaise += r.refund_amount_paise;
      gstReversedPaise += r.gst_reversed_paise;
      affiliateCommPaise -= r.commission_reversed_paise;
      skilvynNetPaise += r.skilvyn_net_adjustment_paise;
    }

    // Do not count refunded revenue as retained revenue
    const netRetainedRevenuePaise = Math.max(0, grossCollectedPaise - totalRefundedPaise);
    const netGstLiabilityPaise = Math.max(0, gstCollectedPaise - gstReversedPaise);

    const pendingAffiliatePayoutsPaise =
      commissions
        .filter((c) => c.status === 'pending' || c.status === 'approved')
        .reduce((sum, c) => sum + c.commission_amount_paise, 0) +
      payouts
        .filter((p) => p.status === 'pending' || p.status === 'processing')
        .reduce((sum, p) => sum + p.amount_paise, 0);

    return {
      netRetainedRevenuePaise,
      successfulEnrollments: activeEnrollments.length,
      netGstLiabilityPaise,
      cashfreeChargesPaise,
      affiliateCommPaise: Math.max(0, affiliateCommPaise),
      skilvynNetPaise,
      pendingAffiliatePayoutsPaise,
      refundedCount: refundedOrders.length,
      totalRefundedPaise,
    };
  }, [filteredOrders, refunds, commissions, payouts]);

  // Date-wise and Month-wise aggregation
  const periodRows = useMemo(() => {
    const map = new Map<
      string,
      {
        period: string;
        enrollments: number;
        revenuePaise: number;
        gstPaise: number;
        gatewayPaise: number;
        affiliatePaise: number;
        netPaise: number;
        refundedPaise: number;
      }
    >();

    for (const o of filteredOrders) {
      if (!['paid', 'partially_refunded', 'refunded'].includes(o.status)) continue;
      const iso = o.paid_at || o.created_at;
      const key = reportPeriod === 'month' ? iso.slice(0, 7) : iso.slice(0, 10);
      const curr = map.get(key) || {
        period: key,
        enrollments: 0,
        revenuePaise: 0,
        gstPaise: 0,
        gatewayPaise: 0,
        affiliatePaise: 0,
        netPaise: 0,
        refundedPaise: 0,
      };

      const refunded = o.refunded_amount_paise || 0;
      const retained = Math.max(0, o.amount_paise - refunded);
      const gst = o.gst_amount_paise || 0;
      const gw =
        o.actual_gateway_fee_paise != null && o.actual_gateway_gst_paise != null
          ? o.actual_gateway_fee_paise + o.actual_gateway_gst_paise
          : o.total_gateway_charges_paise || 0;
      const aff = o.status === 'refunded' ? 0 : o.affiliate_commission_paise || 0;

      if (o.status !== 'refunded') curr.enrollments += 1;
      curr.revenuePaise += retained;
      curr.refundedPaise += refunded;
      curr.gstPaise += o.status === 'refunded' ? 0 : gst;
      curr.gatewayPaise += gw;
      curr.affiliatePaise += aff;
      curr.netPaise += o.status === 'refunded' ? -gw : retained - gst - gw - aff;
      map.set(key, curr);
    }

    return Array.from(map.values()).sort((a, b) => b.period.localeCompare(a.period));
  }, [filteredOrders, reportPeriod]);

  // Live preview of pricing config
  const configPreview = useMemo(() => {
    return calculateEnrollmentDistribution(
      {
        coursePricePaise: Math.round((Number(cfgPriceRupees) || 0) * 100),
        gstRate: (Number(cfgGstPct) || 0) / 100,
        gatewayFeeRate: (Number(cfgGatewayPct) || 0) / 100,
        gatewayGstRate: (Number(cfgGatewayGstPct) || 0) / 100,
        affiliateCommissionPaise: Math.round((Number(cfgAffiliateRupees) || 0) * 100),
        currency: cfgCurrency || 'INR',
      },
      true
    );
  }, [cfgPriceRupees, cfgGstPct, cfgGatewayPct, cfgGatewayGstPct, cfgAffiliateRupees, cfgCurrency]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setError(null);
    setNotice(null);
    try {
      await updateCourseFinancialSettings(
        'tech-for-everyone',
        {
          course_price_paise: Math.round(Number(cfgPriceRupees) * 100),
          gst_rate: Number((Number(cfgGstPct) / 100).toFixed(5)),
          gateway_fee_rate: Number((Number(cfgGatewayPct) / 100).toFixed(5)),
          gateway_gst_rate: Number((Number(cfgGatewayGstPct) / 100).toFixed(5)),
          affiliate_commission_paise: Math.round(Number(cfgAffiliateRupees) * 100),
          target_company_net_paise: Math.round(Number(cfgTargetNetRupees) * 100),
          currency: cfgCurrency.trim().toUpperCase() || 'INR',
        },
        profile?.id
      );
      setNotice('Pricing and commission configuration updated and logged to financial audit.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save configuration.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleConfirmRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    setActionBusy(true);
    setError(null);
    setNotice(null);
    try {
      const paise = Math.round(Number(refundAmountRupees) * 100);
      await invokeAdminRefund({
        order_id: refundTarget.id,
        refund_amount_paise: paise,
        reason: refundReason.trim() || 'Admin refund',
        reverse_commission: reverseComm,
        call_cashfree: callCashfreeRefund,
      });
      setRefundTarget(null);
      setNotice('Refund processed with GST & commission accounting adjustments.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Refund failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmReconcile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reconcileTarget) return;
    setActionBusy(true);
    setError(null);
    setNotice(null);
    try {
      await invokeAdminReconcile({
        order_id: reconcileTarget.id,
        actual_gateway_fee_paise: Math.round(Number(recFeeRupees) * 100),
        actual_gateway_gst_paise: Math.round(Number(recGstRupees) * 100),
        settlement_id: recSettlementId.trim(),
      });
      setReconcileTarget(null);
      setNotice('Settlement reconciled and variance posted to immutable accounting ledger.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reconciliation failed.');
    } finally {
      setActionBusy(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-skilvyn-ivory flex items-center justify-center text-[14px] text-skilvyn-slate">
        Verifying administrator access…
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-skilvyn-ivory text-skilvyn-navy flex flex-col items-center justify-center px-6 text-center">
        <ShieldAlert className="w-8 h-8 text-skilvyn-navy mb-4" />
        <h1 className="text-[24px] font-bold">Administrator Access Required</h1>
        <p className="mt-2 text-[14px] text-skilvyn-slate max-w-md">
          The Skilvyn Financial Ledger and Pricing Configuration console is restricted to
          authorized administrator accounts.
        </p>
        <div className="mt-6 flex items-center gap-4">
          <Link
            to="/student/auth"
            className="rounded-md bg-skilvyn-blue px-4 py-2 text-[13px] font-semibold text-white"
          >
            Sign In
          </Link>
          <Link to="/" className="text-[13px] font-medium text-skilvyn-slate hover:text-skilvyn-navy">
            Back to Skilvyn
          </Link>
        </div>
      </div>
    );
  }

  const affiliateById = new Map(affiliates.map((a) => [a.id, a]));
  const batchById = new Map(batches.map((b) => [b.id, b]));

  return (
    <div className="min-h-screen bg-skilvyn-ivory text-skilvyn-navy antialiased">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-skilvyn-navy text-white border-b border-white/10">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <Link to="/" className="h-8 flex items-center">
              <SkilvynLogo variant="dark" />
            </Link>
            <span className="text-white/25">/</span>
            <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-skilvyn-gold">
              Finance &amp; Accounting Console
            </span>
          </div>
          <div className="flex items-center gap-4 text-[13px]">
            <button
              type="button"
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 text-white/75 hover:text-white"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => signOut()}
              className="text-white/70 hover:text-white"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Heading */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-skilvyn-border">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-skilvyn-blue">
              Production Ledger · Real Transactions Only
            </p>
            <h1 className="mt-1.5 text-[30px] sm:text-[38px] font-bold tracking-[-0.025em] text-skilvyn-navy">
              Financial Distribution &amp;{' '}
              <span className="font-editorial italic font-normal text-skilvyn-blue">
                Reconciliation.
              </span>
            </h1>
            <p className="mt-1.5 text-[14px] text-skilvyn-slate max-w-2xl">
              GST liabilities, Cashfree gateway charges, affiliate commissions, refunds, and
              retained Skilvyn net earnings are tracked as separate immutable accounting entries.
            </p>
          </div>
        </section>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
            {error}
          </div>
        )}
        {notice && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800">
            {notice}
          </div>
        )}

        {/* Filters */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <select
            aria-label="Filter by course"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="h-10 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px]"
          >
            <option value="all">All Courses</option>
            {settingsList.map((s) => (
              <option key={s.course_slug} value={s.course_slug}>
                {s.course_title}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by batch"
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="h-10 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px]"
          >
            <option value="all">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                Batch #{String(b.batch_number ?? 1).padStart(2, '0')}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by affiliate"
            value={affiliateFilter}
            onChange={(e) => setAffiliateFilter(e.target.value)}
            className="h-10 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px]"
          >
            <option value="all">All Channels</option>
            <option value="direct">Direct (No Affiliate)</option>
            {affiliates.map((a) => (
              <option key={a.id} value={a.id}>
                {a.referral_code} ({a.full_name || 'Partner'})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by payment status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px]"
          >
            <option value="all">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="partially_refunded">Partially Refunded</option>
            <option value="refunded">Refunded</option>
          </select>

          <input
            type="date"
            aria-label="From date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-10 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px]"
          />

          <input
            type="date"
            aria-label="To date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-10 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px]"
          />
        </section>

        {/* Financial Overview Metrics */}
        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              label: 'Retained Course Revenue',
              value: formatINRPrecise(summary.netRetainedRevenuePaise),
              note: 'Excludes refunded revenue',
              accent: 'text-skilvyn-navy',
            },
            {
              label: 'Net Skilvyn Earnings',
              value: formatINRPrecise(summary.skilvynNetPaise),
              note: 'After GST, Cashfree & affiliates',
              accent: 'text-skilvyn-blue',
            },
            {
              label: 'Total GST Collected (18%)',
              value: formatINRPrecise(summary.netGstLiabilityPaise),
              note: 'Separate tax liability (net of refunds)',
              accent: 'text-skilvyn-navy',
            },
            {
              label: 'Total Cashfree Charges',
              value: formatINRPrecise(summary.cashfreeChargesPaise),
              note: 'Gateway fee + GST on fee only',
              accent: 'text-skilvyn-navy',
            },
            {
              label: 'Successful Enrollments',
              value: String(summary.successfulEnrollments),
              note: 'Verified active paid seats',
              accent: 'text-skilvyn-navy',
            },
            {
              label: 'Total Affiliate Commissions',
              value: formatINRPrecise(summary.affiliateCommPaise),
              note: 'Net of reversed commissions',
              accent: 'text-skilvyn-gold-ink',
            },
            {
              label: 'Pending Affiliate Payouts',
              value: formatINRPrecise(summary.pendingAffiliatePayoutsPaise),
              note: 'Approved wallet + processing transfers',
              accent: 'text-skilvyn-navy',
            },
            {
              label: 'Refunded Transactions',
              value: `${summary.refundedCount} (${formatINRPrecise(summary.totalRefundedPaise)})`,
              note: 'Full & partial refunds issued',
              accent: 'text-red-700',
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-skilvyn-border bg-skilvyn-white p-5"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-skilvyn-slate">
                {item.label}
              </p>
              <p className={`mt-2 text-[22px] font-bold tabular-nums ${item.accent}`}>
                {loading ? '—' : item.value}
              </p>
              <p className="mt-1 text-[12px] text-skilvyn-slate">{item.note}</p>
            </div>
          ))}
        </section>

        {/* Date-wise / Month-wise Report */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[20px] font-bold text-skilvyn-navy">
              {reportPeriod === 'date' ? 'Date-Wise' : 'Month-Wise'} Accounting Report
            </h2>
            <div className="inline-flex rounded-md border border-skilvyn-border bg-skilvyn-white p-0.5 text-[12px]">
              {(['date', 'month'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setReportPeriod(p)}
                  className={`px-3 py-1.5 rounded font-medium capitalize ${
                    reportPeriod === p
                      ? 'bg-skilvyn-navy text-white'
                      : 'text-skilvyn-slate hover:text-skilvyn-navy'
                  }`}
                >
                  {p}-wise
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-skilvyn-border bg-skilvyn-white overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-skilvyn-border bg-skilvyn-ivory/60 text-[11px] uppercase tracking-[0.1em] text-skilvyn-slate">
                <tr>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3 text-right">Enrollments</th>
                  <th className="px-4 py-3 text-right">Retained Revenue</th>
                  <th className="px-4 py-3 text-right">GST Liability</th>
                  <th className="px-4 py-3 text-right">Cashfree Charges</th>
                  <th className="px-4 py-3 text-right">Affiliate Comm.</th>
                  <th className="px-4 py-3 text-right">Skilvyn Net</th>
                  <th className="px-4 py-3 text-right">Refunded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-skilvyn-border tabular-nums">
                {periodRows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-skilvyn-slate">
                      No verified payment transactions match the current filters.
                    </td>
                  </tr>
                ) : (
                  periodRows.map((row) => (
                    <tr key={row.period}>
                      <td className="px-4 py-3 font-medium text-skilvyn-navy">{row.period}</td>
                      <td className="px-4 py-3 text-right">{row.enrollments}</td>
                      <td className="px-4 py-3 text-right">{formatINRPrecise(row.revenuePaise)}</td>
                      <td className="px-4 py-3 text-right">{formatINRPrecise(row.gstPaise)}</td>
                      <td className="px-4 py-3 text-right">{formatINRPrecise(row.gatewayPaise)}</td>
                      <td className="px-4 py-3 text-right">{formatINRPrecise(row.affiliatePaise)}</td>
                      <td className="px-4 py-3 text-right font-semibold text-skilvyn-blue">
                        {formatINRPrecise(row.netPaise)}
                      </td>
                      <td className="px-4 py-3 text-right text-red-700">
                        {formatINRPrecise(row.refundedPaise)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Transaction Ledger with Refund & Reconciliation Controls */}
        <section className="space-y-4">
          <h2 className="text-[20px] font-bold text-skilvyn-navy">
            Order Ledger &amp; Settlement Reconciliation
          </h2>
          <div className="rounded-lg border border-skilvyn-border bg-skilvyn-white overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead className="border-b border-skilvyn-border bg-skilvyn-ivory/60 text-[11px] uppercase tracking-[0.1em] text-skilvyn-slate">
                <tr>
                  <th className="px-4 py-3">Date / Order</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Batch / Affiliate</th>
                  <th className="px-4 py-3 text-right">Gross</th>
                  <th className="px-4 py-3 text-right">GST</th>
                  <th className="px-4 py-3 text-right">Cashfree</th>
                  <th className="px-4 py-3 text-right">Affiliate</th>
                  <th className="px-4 py-3 text-right">Skilvyn Net</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-skilvyn-border tabular-nums">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-skilvyn-slate">
                      No orders found.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.slice(0, 50).map((o) => {
                    const aff = o.affiliate_id ? affiliateById.get(o.affiliate_id) : null;
                    const bat = o.batch_id ? batchById.get(o.batch_id) : null;
                    const gwTotal =
                      o.actual_gateway_fee_paise != null && o.actual_gateway_gst_paise != null
                        ? o.actual_gateway_fee_paise + o.actual_gateway_gst_paise
                        : o.total_gateway_charges_paise || 0;
                    const refundablePaise = Math.max(0, o.amount_paise - (o.refunded_amount_paise || 0));

                    return (
                      <tr key={o.id}>
                        <td className="px-4 py-3">
                          <p className="font-mono text-[11.5px] font-semibold text-skilvyn-navy">
                            {o.cashfree_order_id || o.id.slice(0, 12)}
                          </p>
                          <p className="text-[11px] text-skilvyn-slate">
                            {new Date(o.paid_at || o.created_at).toLocaleDateString('en-IN')}
                            {o.reconciliation_status === 'reconciled' ? ' · Reconciled' : ' · Est. fee'}
                          </p>
                        </td>
                        <td className="px-4 py-3 capitalize font-medium">{o.status.replace('_', ' ')}</td>
                        <td className="px-4 py-3 text-skilvyn-slate">
                          <p>{bat ? `Batch #${String(bat.batch_number ?? 1).padStart(2, '0')}` : 'Unassigned'}</p>
                          <p className="text-[11px]">{aff ? aff.referral_code : 'Direct'}</p>
                        </td>
                        <td className="px-4 py-3 text-right">{formatINRPrecise(o.amount_paise)}</td>
                        <td className="px-4 py-3 text-right">{formatINRPrecise(o.gst_amount_paise || 0)}</td>
                        <td className="px-4 py-3 text-right">{formatINRPrecise(gwTotal)}</td>
                        <td className="px-4 py-3 text-right">
                          {formatINRPrecise(o.affiliate_commission_paise || 0)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-skilvyn-blue">
                          {formatINRPrecise(o.company_net_paise)}
                        </td>
                        <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                          {['paid', 'partially_refunded'].includes(o.status) && refundablePaise > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setRefundTarget(o);
                                setRefundAmountRupees((refundablePaise / 100).toFixed(2));
                                setRefundReason('');
                                setReverseComm(true);
                              }}
                              className="text-[12px] font-semibold text-red-700 hover:underline"
                            >
                              Refund
                            </button>
                          )}
                          {['paid', 'partially_refunded'].includes(o.status) && (
                            <button
                              type="button"
                              onClick={() => {
                                setReconcileTarget(o);
                                setRecFeeRupees(((o.actual_gateway_fee_paise ?? o.gateway_fee_paise ?? 0) / 100).toFixed(2));
                                setRecGstRupees(((o.actual_gateway_gst_paise ?? o.gateway_fee_gst_paise ?? 0) / 100).toFixed(2));
                                setRecSettlementId(o.settlement_id || '');
                              }}
                              className="text-[12px] font-semibold text-skilvyn-blue hover:underline"
                            >
                              Reconcile
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Partner UPI payouts (Cashfree) */}
        <AdminPayoutsPanel />
        <AdminSecurityPanel currentRole={String(profile?.role || 'admin')} />

        {/* Admin Pricing & Commission Configuration */}
        <section className="rounded-xl border border-skilvyn-border bg-skilvyn-white p-6 sm:p-8">
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            <form onSubmit={handleSaveConfig} className="lg:col-span-7 space-y-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-skilvyn-blue">
                  Admin Configuration
                </p>
                <h2 className="mt-1 text-[20px] font-bold text-skilvyn-navy">
                  Pricing, GST &amp; Commission Rules
                </h2>
                <p className="mt-1 text-[13px] text-skilvyn-slate">
                  Backend order creation reads these values directly from <code>course_settings</code>.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-2">
                <label className="block">
                  <span className="text-[12px] font-semibold text-skilvyn-navy">
                    Selling Price (GST-inclusive, ₹)
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={cfgPriceRupees}
                    onChange={(e) => setCfgPriceRupees(e.target.value)}
                    className="mt-1 w-full h-10 rounded-md border border-skilvyn-border px-3 text-[13px]"
                  />
                </label>

                <label className="block">
                  <span className="text-[12px] font-semibold text-skilvyn-navy">GST Rate (%)</span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={cfgGstPct}
                    onChange={(e) => setCfgGstPct(e.target.value)}
                    className="mt-1 w-full h-10 rounded-md border border-skilvyn-border px-3 text-[13px]"
                  />
                </label>

                <label className="block">
                  <span className="text-[12px] font-semibold text-skilvyn-navy">
                    Cashfree Fee Rate (%)
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={cfgGatewayPct}
                    onChange={(e) => setCfgGatewayPct(e.target.value)}
                    className="mt-1 w-full h-10 rounded-md border border-skilvyn-border px-3 text-[13px]"
                  />
                </label>

                <label className="block">
                  <span className="text-[12px] font-semibold text-skilvyn-navy">
                    GST on Cashfree Fee (%)
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={cfgGatewayGstPct}
                    onChange={(e) => setCfgGatewayGstPct(e.target.value)}
                    className="mt-1 w-full h-10 rounded-md border border-skilvyn-border px-3 text-[13px]"
                  />
                </label>

                <label className="block">
                  <span className="text-[12px] font-semibold text-skilvyn-navy">
                    Fixed Affiliate Commission (₹)
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={cfgAffiliateRupees}
                    onChange={(e) => setCfgAffiliateRupees(e.target.value)}
                    className="mt-1 w-full h-10 rounded-md border border-skilvyn-border px-3 text-[13px]"
                  />
                </label>

                <label className="block">
                  <span className="text-[12px] font-semibold text-skilvyn-navy">Currency</span>
                  <input
                    type="text"
                    required
                    value={cfgCurrency}
                    onChange={(e) => setCfgCurrency(e.target.value.toUpperCase())}
                    className="mt-1 w-full h-10 rounded-md border border-skilvyn-border px-3 text-[13px]"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={savingConfig}
                className="mt-2 rounded-md bg-skilvyn-blue hover:bg-skilvyn-blue-hover disabled:opacity-60 px-5 py-2.5 text-[13px] font-semibold text-white"
              >
                {savingConfig ? 'Saving…' : 'Save Pricing Configuration'}
              </button>
            </form>

            {/* Exact Per-Enrollment Breakdown Preview */}
            <div className="lg:col-span-5 rounded-lg bg-[#EFECE1]/70 p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-skilvyn-slate">
                Per-Enrollment Distribution Preview
              </p>
              <dl className="mt-4 divide-y divide-skilvyn-border text-[13.5px] tabular-nums">
                <div className="py-2.5 flex justify-between">
                  <dt className="text-skilvyn-slate">Customer Pays (GST-incl.)</dt>
                  <dd className="font-semibold text-skilvyn-navy">
                    {formatINRPrecise(configPreview.grossAmountPaise, configPreview.currency)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-skilvyn-slate">GST Included ({cfgGstPct}%)</dt>
                  <dd className="text-skilvyn-navy">
                    − {formatINRPrecise(configPreview.gstAmountPaise, configPreview.currency)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-skilvyn-slate">Taxable Value (Before GST)</dt>
                  <dd className="text-skilvyn-navy">
                    {formatINRPrecise(configPreview.amountBeforeGstPaise, configPreview.currency)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-skilvyn-slate">
                    Cashfree Fee ({cfgGatewayPct}%) + {cfgGatewayGstPct}% GST
                  </dt>
                  <dd className="text-skilvyn-navy">
                    −{' '}
                    {formatINRPrecise(
                      configPreview.totalGatewayChargesPaise,
                      configPreview.currency
                    )}
                    <span className="block text-[11px] text-skilvyn-slate text-right">
                      ({formatINRPrecise(configPreview.gatewayFeePaise, configPreview.currency)} +{' '}
                      {formatINRPrecise(configPreview.gatewayFeeGstPaise, configPreview.currency)})
                    </span>
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-skilvyn-slate">Affiliate Commission (if referred)</dt>
                  <dd className="text-skilvyn-gold-ink font-medium">
                    −{' '}
                    {formatINRPrecise(
                      configPreview.affiliateCommissionPaise,
                      configPreview.currency
                    )}
                  </dd>
                </div>
                <div className="pt-3 flex justify-between text-[15px]">
                  <dt className="font-semibold text-skilvyn-navy">Skilvyn Net Earning</dt>
                  <dd className="font-bold text-skilvyn-blue">
                    {formatINRPrecise(configPreview.skilvynNetPaise, configPreview.currency)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
      </main>

      {/* Refund Modal */}
      {refundTarget && (
        <div className="fixed inset-0 z-50 bg-skilvyn-navy/50 flex items-center justify-center px-4">
          <form
            onSubmit={handleConfirmRefund}
            className="w-full max-w-md rounded-xl bg-skilvyn-white p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-[18px] font-bold text-skilvyn-navy">Process Refund</h3>
            <p className="text-[13px] text-skilvyn-slate">
              Order <code>{refundTarget.cashfree_order_id}</code> · Paid{' '}
              {formatINRPrecise(refundTarget.amount_paise)}
            </p>
            <label className="block">
              <span className="text-[12px] font-semibold">Refund Amount (₹)</span>
              <input
                type="number"
                step="0.01"
                required
                value={refundAmountRupees}
                onChange={(e) => setRefundAmountRupees(e.target.value)}
                className="mt-1 w-full h-10 rounded-md border border-skilvyn-border px-3 text-[13px]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-semibold">Reason</span>
              <input
                type="text"
                required
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="e.g. Student cancellation within refund window"
                className="mt-1 w-full h-10 rounded-md border border-skilvyn-border px-3 text-[13px]"
              />
            </label>
            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                checked={reverseComm}
                onChange={(e) => setReverseComm(e.target.checked)}
              />
              Reverse eligible affiliate commission
            </label>
            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                checked={callCashfreeRefund}
                onChange={(e) => setCallCashfreeRefund(e.target.checked)}
              />
              Execute refund via Cashfree PG API
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="px-4 py-2 text-[13px] text-skilvyn-slate"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className="rounded-md bg-red-700 px-4 py-2 text-[13px] font-semibold text-white"
              >
                {actionBusy ? 'Processing…' : 'Confirm Refund'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reconcile Modal */}
      {reconcileTarget && (
        <div className="fixed inset-0 z-50 bg-skilvyn-navy/50 flex items-center justify-center px-4">
          <form
            onSubmit={handleConfirmReconcile}
            className="w-full max-w-md rounded-xl bg-skilvyn-white p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-[18px] font-bold text-skilvyn-navy">
              Reconcile Cashfree Settlement
            </h3>
            <p className="text-[13px] text-skilvyn-slate">
              Order <code>{reconcileTarget.cashfree_order_id}</code>
            </p>
            <label className="block">
              <span className="text-[12px] font-semibold">Actual Cashfree Fee (₹)</span>
              <input
                type="number"
                step="0.01"
                required
                value={recFeeRupees}
                onChange={(e) => setRecFeeRupees(e.target.value)}
                className="mt-1 w-full h-10 rounded-md border border-skilvyn-border px-3 text-[13px]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-semibold">Actual GST on Fee (₹)</span>
              <input
                type="number"
                step="0.01"
                required
                value={recGstRupees}
                onChange={(e) => setRecGstRupees(e.target.value)}
                className="mt-1 w-full h-10 rounded-md border border-skilvyn-border px-3 text-[13px]"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-semibold">Cashfree Settlement ID / UTR</span>
              <input
                type="text"
                required
                value={recSettlementId}
                onChange={(e) => setRecSettlementId(e.target.value)}
                placeholder="e.g. CF_SET_20261203..."
                className="mt-1 w-full h-10 rounded-md border border-skilvyn-border px-3 text-[13px]"
              />
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setReconcileTarget(null)}
                className="px-4 py-2 text-[13px] text-skilvyn-slate"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className="rounded-md bg-skilvyn-blue px-4 py-2 text-[13px] font-semibold text-white"
              >
                {actionBusy ? 'Saving…' : 'Save Reconciliation'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminFinancialDashboardPage;
