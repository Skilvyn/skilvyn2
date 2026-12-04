import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatINRPrecise } from '../lib/financials';

// Admin view of affiliate UPI payouts. Every action goes through the admin-payouts Edge Function,
// which re-checks the administrator role and never sends statuses or secrets to the browser.

interface AdminPayout {
  id: string;
  affiliate_id: string;
  affiliate_name: string | null;
  referral_code: string | null;
  amount_paise: number;
  status: string;
  payee_masked: string | null;
  cashfree_transfer_id: string | null;
  cf_utr: string | null;
  cf_status: string | null;
  cf_status_code: string | null;
  status_description: string | null;
  failure_reason: string | null;
  review_required: boolean;
  legacy_unverified: boolean;
  created_at: string;
  completed_at: string | null;
}

interface AdminAffiliate {
  id: string;
  full_name: string | null;
  referral_code: string;
  payout_suspended: boolean;
  wallet_balance_paise: number;
}

interface Overview {
  cashfree: { configured: boolean; environment: 'sandbox' | 'production' | null; message: string | null };
  settings: { payouts_enabled: boolean; min_withdrawal_paise: number; max_withdrawal_paise: number } | null;
  payouts: AdminPayout[];
  reconciliation: Array<{ out_affiliate_id: string; out_issue: string; out_expected_paise: number; out_actual_paise: number }> | { error: string };
  suspended_affiliates: Array<{ id: string; full_name: string | null; payout_suspended_reason: string | null }>;
  affiliates: AdminAffiliate[];
}

const STATUS_TONE: Record<string, string> = {
  success: 'bg-emerald-50 text-emerald-700',
  processing: 'bg-skilvyn-blue-tint text-skilvyn-blue',
  requested: 'bg-skilvyn-blue-tint text-skilvyn-blue',
  failed: 'bg-red-50 text-red-700',
  reversed: 'bg-red-50 text-red-700',
};

async function callAdmin<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('admin-payouts', { body });
  if (error) {
    let message = error.message || 'Request failed.';
    const context = (error as { context?: Response }).context;
    if (context && typeof context.json === 'function') {
      try {
        const parsed = (await context.json()) as { error?: string };
        if (parsed.error) message = parsed.error;
      } catch {
        // keep generic message
      }
    }
    throw new Error(message);
  }
  return data as T;
}

const rupeesToPaise = (value: string) => Math.round(Number(value) * 100);

const AdminPayoutsPanel: React.FC = () => {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [minRupees, setMinRupees] = useState('');
  const [maxRupees, setMaxRupees] = useState('');
  const [adjustAffiliate, setAdjustAffiliate] = useState('');
  const [adjustRupees, setAdjustRupees] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await callAdmin<Overview>({ action: 'overview' });
      setOverview(data);
      if (data.settings) {
        setMinRupees(String(data.settings.min_withdrawal_paise / 100));
        setMaxRupees(String(data.settings.max_withdrawal_paise / 100));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load payouts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (label: string, fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
      setNotice(label);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const toggleEnabled = () => {
    const enabling = !overview?.settings?.payouts_enabled;
    if (enabling) {
      const env = overview?.cashfree.environment === 'production' ? 'LIVE' : 'sandbox';
      if (!window.confirm(`Enable partner withdrawals on ${env} Cashfree Payouts? Money will be sent to verified UPI IDs.`)) return;
    }
    void run(enabling ? 'Withdrawals enabled.' : 'Withdrawals disabled.', () =>
      callAdmin({ action: 'update_settings', payouts_enabled: enabling, confirm_production: true })
    );
  };

  const saveLimits = () => {
    const min = rupeesToPaise(minRupees);
    const max = rupeesToPaise(maxRupees);
    void run('Limits saved.', () =>
      callAdmin({ action: 'update_settings', min_withdrawal_paise: min, max_withdrawal_paise: max })
    );
  };

  const syncPayout = (id: string) => void run('Status checked with Cashfree.', () => callAdmin({ action: 'sync_payout', payout_id: id }));

  const markUnsent = (id: string) => {
    const reason = window.prompt('Reason (Cashfree must have no record of this transfer):');
    if (!reason || reason.trim().length < 10) {
      if (reason !== null) setError('Give a reason of at least 10 characters.');
      return;
    }
    void run('Payout resolved and balance restored.', () =>
      callAdmin({ action: 'resolve_unsent', payout_id: id, reason: reason.trim() })
    );
  };

  const setSuspension = (affiliate: AdminAffiliate, suspended: boolean) => {
    let reason = '';
    if (suspended) {
      const entered = window.prompt(`Reason for pausing withdrawals for ${affiliate.full_name ?? 'this partner'}:`);
      if (!entered || entered.trim().length < 5) {
        if (entered !== null) setError('Give a reason of at least 5 characters.');
        return;
      }
      reason = entered.trim();
    }
    void run(suspended ? 'Withdrawals paused.' : 'Withdrawals restored.', () =>
      callAdmin({ action: 'set_suspension', affiliate_id: affiliate.id, suspended, reason })
    );
  };

  const submitAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    const paise = rupeesToPaise(adjustRupees);
    if (!adjustAffiliate || !Number.isFinite(paise) || paise === 0) {
      setError('Choose a partner and enter a non-zero amount.');
      return;
    }
    if (adjustReason.trim().length < 10) {
      setError('Give a reason of at least 10 characters.');
      return;
    }
    void run('Adjustment recorded in the ledger.', async () => {
      await callAdmin({ action: 'adjust_wallet', affiliate_id: adjustAffiliate, amount_paise: paise, reason: adjustReason.trim() });
      setAdjustRupees('');
      setAdjustReason('');
    });
  };

  const reconciliation = overview?.reconciliation;
  const issues = Array.isArray(reconciliation) ? reconciliation : [];

  return (
    <section className="rounded-xl border border-skilvyn-border bg-skilvyn-white p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-skilvyn-blue">Partner Payouts</p>
          <h2 className="mt-1 text-[20px] font-bold text-skilvyn-navy">Cashfree UPI withdrawals</h2>
          <p className="mt-1 text-[13px] text-skilvyn-slate">
            Withdrawals go only to verified UPI IDs. Statuses change only from Cashfree results or signed webhooks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading || busy}
          className="inline-flex items-center gap-1.5 rounded-md border border-skilvyn-border px-3 py-2 text-[12px] font-semibold text-skilvyn-navy hover:bg-skilvyn-ivory disabled:opacity-60"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {notice && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-[13px] text-emerald-800">{notice}</div>}
      {error && <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2 text-[13px] text-red-700">{error}</div>}
      {loading && !overview && <p className="text-[13px] text-skilvyn-slate">Loading payouts…</p>}

      {overview && (
        <>
          {/* Configuration status (no secrets) */}
          <div className="grid md:grid-cols-3 gap-4">
            <div className="rounded-lg border border-skilvyn-border p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-skilvyn-slate">Cashfree Payouts</p>
              <p className="mt-2 text-[15px] font-semibold text-skilvyn-navy">
                {overview.cashfree.configured
                  ? `Connected · ${overview.cashfree.environment === 'production' ? 'LIVE' : 'Sandbox'}`
                  : 'Not configured'}
              </p>
              {!overview.cashfree.configured && overview.cashfree.message && (
                <p className="mt-1 text-[12px] text-red-700">{overview.cashfree.message}</p>
              )}
            </div>
            <div className="rounded-lg border border-skilvyn-border p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-skilvyn-slate">Withdrawals</p>
              <p className="mt-2 text-[15px] font-semibold text-skilvyn-navy">
                {overview.settings?.payouts_enabled ? 'Enabled' : 'Disabled'}
              </p>
              <button
                type="button"
                disabled={busy || (!overview.cashfree.configured && !overview.settings?.payouts_enabled)}
                onClick={toggleEnabled}
                className="mt-2 rounded-md bg-skilvyn-navy px-3 py-1.5 text-[12px] font-semibold text-white disabled:opacity-60"
              >
                {overview.settings?.payouts_enabled ? 'Disable withdrawals' : 'Enable withdrawals'}
              </button>
            </div>
            <div className="rounded-lg border border-skilvyn-border p-4 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-skilvyn-slate">Limits (₹)</p>
              <div className="flex gap-2">
                <input value={minRupees} onChange={(e) => setMinRupees(e.target.value)} placeholder="Min" inputMode="decimal" className="w-full h-9 rounded-md border border-skilvyn-border px-2 text-[13px]" />
                <input value={maxRupees} onChange={(e) => setMaxRupees(e.target.value)} placeholder="Max" inputMode="decimal" className="w-full h-9 rounded-md border border-skilvyn-border px-2 text-[13px]" />
              </div>
              <button type="button" disabled={busy} onClick={saveLimits} className="rounded-md border border-skilvyn-border px-3 py-1.5 text-[12px] font-semibold text-skilvyn-navy hover:bg-skilvyn-ivory disabled:opacity-60">
                Save limits
              </button>
            </div>
          </div>

          {/* Reconciliation */}
          <div className="rounded-lg border border-skilvyn-border p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[14px] font-semibold text-skilvyn-navy">Ledger reconciliation</p>
              <button type="button" disabled={busy} onClick={() => void run('Reconciliation finished.', () => callAdmin({ action: 'reconcile' }))} className="rounded-md border border-skilvyn-border px-3 py-1.5 text-[12px] font-semibold text-skilvyn-navy hover:bg-skilvyn-ivory disabled:opacity-60">
                Run check
              </button>
            </div>
            {!Array.isArray(reconciliation) && reconciliation?.error ? (
              <p className="text-[12.5px] text-red-700">{reconciliation.error}</p>
            ) : issues.length === 0 ? (
              <p className="text-[12.5px] text-emerald-700">No inconsistencies. Wallets match the ledger.</p>
            ) : (
              <ul className="text-[12.5px] space-y-1">
                {issues.map((i, idx) => (
                  <li key={`${i.out_affiliate_id}-${i.out_issue}-${idx}`} className="text-skilvyn-navy">
                    <span className="font-mono text-[11.5px] text-skilvyn-slate">{i.out_affiliate_id.slice(0, 8)}</span>{' '}
                    <span className="font-semibold">{i.out_issue.replace(/_/g, ' ')}</span>
                    {(i.out_expected_paise !== 0 || i.out_actual_paise !== 0) && (
                      <> · expected {formatINRPrecise(Number(i.out_expected_paise))}, found {formatINRPrecise(Number(i.out_actual_paise))}</>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Payout requests */}
          <div className="space-y-3">
            <p className="text-[14px] font-semibold text-skilvyn-navy">Payout requests</p>
            <div className="rounded-lg border border-skilvyn-border overflow-x-auto">
              <table className="w-full text-left text-[12.5px]">
                <thead className="bg-skilvyn-ivory/60 text-[11px] uppercase tracking-[0.08em] text-skilvyn-slate">
                  <tr>
                    <th className="px-3 py-2">Requested</th>
                    <th className="px-3 py-2">Partner</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                    <th className="px-3 py-2">UPI</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Reference</th>
                    <th className="px-3 py-2">Details</th>
                    <th className="px-3 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-skilvyn-border">
                  {overview.payouts.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-3 py-6 text-center text-skilvyn-slate">No withdrawal requests yet.</td>
                    </tr>
                  ) : (
                    overview.payouts.map((p) => {
                      const unresolved = p.status === 'requested' || p.status === 'processing';
                      return (
                        <tr key={p.id} className="align-top">
                          <td className="px-3 py-2 text-skilvyn-slate">{new Date(p.created_at).toLocaleString('en-IN')}</td>
                          <td className="px-3 py-2">
                            <p className="text-skilvyn-navy">{p.affiliate_name ?? '—'}</p>
                            <p className="font-mono text-[11px] text-skilvyn-slate">{p.referral_code}</p>
                          </td>
                          <td className="px-3 py-2 text-right font-semibold tabular-nums">{formatINRPrecise(p.amount_paise)}</td>
                          <td className="px-3 py-2 font-mono text-[11.5px]">{p.payee_masked ?? '—'}</td>
                          <td className="px-3 py-2">
                            <span className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold capitalize ${STATUS_TONE[p.status] ?? 'bg-skilvyn-gold-tint text-skilvyn-gold-ink'}`}>
                              {p.status}
                            </span>
                            {p.review_required && <p className="mt-1 text-[11px] font-semibold text-red-700">Needs review</p>}
                            {p.legacy_unverified && <p className="mt-1 text-[11px] text-skilvyn-slate">Imported (unverified)</p>}
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] text-skilvyn-slate break-all">
                            {p.cf_utr || p.cashfree_transfer_id || '—'}
                          </td>
                          <td className="px-3 py-2 text-[11.5px] text-skilvyn-slate max-w-[220px]">
                            {p.cf_status ? `${p.cf_status}${p.cf_status_code ? ` / ${p.cf_status_code}` : ''}` : ''}
                            {p.status_description && <p>{p.status_description}</p>}
                            {p.failure_reason && <p className="text-red-700">{p.failure_reason}</p>}
                          </td>
                          <td className="px-3 py-2 space-y-1">
                            {unresolved && (
                              <>
                                <button type="button" disabled={busy} onClick={() => syncPayout(p.id)} className="block rounded border border-skilvyn-border px-2 py-1 text-[11.5px] font-semibold text-skilvyn-navy hover:bg-skilvyn-ivory disabled:opacity-60">
                                  Check status
                                </button>
                                {!p.cashfree_transfer_id && (
                                  <button type="button" disabled={busy} onClick={() => markUnsent(p.id)} className="block rounded border border-skilvyn-border px-2 py-1 text-[11.5px] text-skilvyn-slate hover:bg-skilvyn-ivory disabled:opacity-60">
                                    Resolve unsent
                                  </button>
                                )}
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Partners: suspension + manual adjustments */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="rounded-lg border border-skilvyn-border p-4 space-y-3">
              <p className="text-[14px] font-semibold text-skilvyn-navy">Partner payout eligibility</p>
              <ul className="max-h-64 overflow-y-auto divide-y divide-skilvyn-border text-[12.5px]">
                {overview.affiliates.map((a) => (
                  <li key={a.id} className="py-2 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-skilvyn-navy">{a.full_name ?? a.referral_code}</p>
                      <p className="text-[11px] text-skilvyn-slate">
                        {a.referral_code} · wallet {formatINRPrecise(a.wallet_balance_paise)}
                        {a.payout_suspended && <span className="ml-2 font-semibold text-red-700">Paused</span>}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setSuspension(a, !a.payout_suspended)}
                      className="shrink-0 rounded border border-skilvyn-border px-2 py-1 text-[11.5px] font-semibold text-skilvyn-navy hover:bg-skilvyn-ivory disabled:opacity-60"
                    >
                      {a.payout_suspended ? 'Restore' : 'Pause payouts'}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <form onSubmit={submitAdjustment} className="rounded-lg border border-skilvyn-border p-4 space-y-3">
              <p className="text-[14px] font-semibold text-skilvyn-navy">Manual wallet adjustment</p>
              <p className="text-[12px] text-skilvyn-slate">
                Creates an audited ledger entry. Use a negative amount to deduct. Past payouts are never edited.
              </p>
              <select value={adjustAffiliate} onChange={(e) => setAdjustAffiliate(e.target.value)} className="w-full h-9 rounded-md border border-skilvyn-border px-2 text-[13px]">
                <option value="">Select partner</option>
                {overview.affiliates.map((a) => (
                  <option key={a.id} value={a.id}>
                    {(a.full_name ?? a.referral_code) + ' · ' + a.referral_code}
                  </option>
                ))}
              </select>
              <input value={adjustRupees} onChange={(e) => setAdjustRupees(e.target.value)} placeholder="Amount in ₹ (e.g. 150 or -150)" inputMode="decimal" className="w-full h-9 rounded-md border border-skilvyn-border px-2 text-[13px]" />
              <input value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} placeholder="Reason (at least 10 characters)" className="w-full h-9 rounded-md border border-skilvyn-border px-2 text-[13px]" />
              <button type="submit" disabled={busy} className="rounded-md bg-skilvyn-navy px-3 py-2 text-[12px] font-semibold text-white disabled:opacity-60">
                Record adjustment
              </button>
            </form>
          </div>
        </>
      )}
    </section>
  );
};

export default AdminPayoutsPanel;
