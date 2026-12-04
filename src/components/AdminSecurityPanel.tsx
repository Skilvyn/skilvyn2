import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Laptop,
  History,
  UserCog,
  RefreshCw,
  KeyRound,
  Lock,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { sessionHeaders } from '../lib/security';

interface ActiveSessionRow {
  id: string;
  user_id: string;
  user_email?: string | null;
  user_name?: string | null;
  role_snapshot: string;
  device_label: string | null;
  browser: string | null;
  os: string | null;
  is_active: boolean;
  created_at: string;
  last_active_at: string;
}

interface AuditLogRow {
  id: string;
  created_at: string;
  actor_role: string | null;
  event_type: string;
  severity: string;
  target_type: string | null;
  target_id: string | null;
  metadata: Record<string, unknown> | null;
}

interface DeletionRequestRow {
  id: string;
  user_id: string;
  reason: string | null;
  status: string;
  created_at: string;
}

interface AdminSecurityPanelProps {
  currentRole: string;
}

async function invokeAdminSecurity<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('admin-security', {
    body,
    headers: sessionHeaders(),
  });
  if (error) {
    throw new Error(error.message || 'Admin security request failed');
  }
  const payload = data as T & { error?: string };
  if (payload && typeof payload === 'object' && 'error' in payload && payload.error) {
    throw new Error(payload.error);
  }
  return payload;
}

const AdminSecurityPanel: React.FC<AdminSecurityPanelProps> = ({ currentRole }) => {
  const isSuperAdmin = currentRole === 'super_admin';

  const [sessions, setSessions] = useState<ActiveSessionRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [deletionRequests, setDeletionRequests] = useState<DeletionRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // MFA State
  const [mfaEnrolled, setMfaEnrolled] = useState<boolean>(false);
  const [aalLevel, setAalLevel] = useState<string>('aal1');
  const [enrollingFactorId, setEnrollingFactorId] = useState<string | null>(null);
  const [mfaQrSvg, setMfaQrSvg] = useState<string | null>(null);
  const [mfaSecret, setMfaSecret] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');

  // Super-Admin Role Change form
  const [roleTargetId, setRoleTargetId] = useState('');
  const [roleNewRole, setRoleNewRole] = useState('instructor');
  const [roleReason, setRoleReason] = useState('');

  // Account Suspend / Reinstate form
  const [acctTargetId, setAcctTargetId] = useState('');
  const [acctActive, setAcctActive] = useState(false);
  const [acctReason, setAcctReason] = useState('');

  const loadMfaStatus = useCallback(async () => {
    try {
      const [{ data: factors }, { data: aal }] = await Promise.all([
        supabase.auth.mfa.listFactors(),
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
      ]);
      const verifiedTotp = (factors?.totp || []).some((f) => f.status === 'verified');
      setMfaEnrolled(verifiedTotp);
      setAalLevel(aal?.currentLevel || 'aal1');
    } catch {
      // MFA API unavailable or not enabled on project
    }
  }, []);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await invokeAdminSecurity<{
        sessions: ActiveSessionRow[];
        audit_logs: AuditLogRow[];
        deletion_requests: DeletionRequestRow[];
      }>({ action: 'overview' });
      setSessions((data.sessions || []).filter((s) => s.is_active));
      setAuditLogs(data.audit_logs || []);
      setDeletionRequests(data.deletion_requests || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load security overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
    void loadMfaStatus();
  }, [loadOverview, loadMfaStatus]);

  const startMfaEnroll = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const { data, error: enrollErr } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Skilvyn Admin Authenticator',
      });
      if (enrollErr || !data) {
        throw enrollErr || new Error('Unable to start MFA enrollment.');
      }
      setEnrollingFactorId(data.id);
      setMfaQrSvg(data.totp.qr_code);
      setMfaSecret(data.totp.secret);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'MFA enrollment failed.');
    } finally {
      setBusy(false);
    }
  };

  const verifyMfaEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollingFactorId || !mfaCode.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const { error: verErr } = await supabase.auth.mfa.challengeAndVerify({
        factorId: enrollingFactorId,
        code: mfaCode.trim(),
      });
      if (verErr) throw verErr;
      setEnrollingFactorId(null);
      setMfaQrSvg(null);
      setMfaSecret(null);
      setMfaCode('');
      setNotice('Authenticator MFA enabled and verified for this admin account.');
      await loadMfaStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid 6-digit authenticator code.');
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    if (!window.confirm('Revoke this active device session immediately?')) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await invokeAdminSecurity({
        action: 'revoke_session',
        session_id: sessionId,
        reason: 'admin_revoked',
      });
      setNotice('Session revoked and logged.');
      await loadOverview();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to revoke session.');
    } finally {
      setBusy(false);
    }
  };

  const handleRoleChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleTargetId.trim() || roleReason.trim().length < 10) {
      setError('Enter a valid target User UUID and a reason of at least 10 characters.');
      return;
    }
    if (
      !window.confirm(
        `Confirm privileged role change of user ${roleTargetId.trim()} to "${roleNewRole}"? All of their active sessions will be revoked.`
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await invokeAdminSecurity({
        action: 'change_user_role',
        target_user_id: roleTargetId.trim(),
        new_role: roleNewRole,
        reason: roleReason.trim(),
        confirm: true,
      });
      setRoleTargetId('');
      setRoleReason('');
      setNotice(`Role updated to ${roleNewRole} and audited.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Role update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAccountStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acctTargetId.trim() || acctReason.trim().length < 5) {
      setError('Enter a valid User UUID and a reason (min 5 characters).');
      return;
    }
    const label = acctActive ? 'reinstate' : 'suspend';
    if (!window.confirm(`Confirm ${label} for account ${acctTargetId.trim()}?`)) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await invokeAdminSecurity({
        action: 'set_account_active',
        target_user_id: acctTargetId.trim(),
        is_active: acctActive,
        reason: acctReason.trim(),
        confirm: true,
      });
      setAcctTargetId('');
      setAcctReason('');
      setNotice(`Account ${acctActive ? 'reinstated' : 'suspended'} and logged.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update account status.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-10 rounded-xl border border-skilvyn-border bg-white p-6 shadow-sm space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-skilvyn-border pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-skilvyn-blue">
            Security Operations &amp; RBAC
          </p>
          <h2 className="mt-1 text-[20px] font-bold text-skilvyn-navy flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-skilvyn-blue" />
            Admin Security, Sessions &amp; Audit Trail
          </h2>
        </div>
        <button
          type="button"
          onClick={() => void loadOverview()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-md border border-skilvyn-border px-3 py-1.5 text-[12px] font-semibold text-skilvyn-navy hover:bg-skilvyn-ivory"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800">
          {notice}
        </div>
      )}

      {/* Admin MFA Enforcement Card */}
      <div
        className={`rounded-lg border p-4 ${
          mfaEnrolled
            ? 'border-emerald-200 bg-emerald-50/50'
            : 'border-amber-300 bg-amber-50/80'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <KeyRound
              className={`w-4 h-4 mt-0.5 shrink-0 ${
                mfaEnrolled ? 'text-emerald-700' : 'text-amber-700'
              }`}
            />
            <div>
              <p className="text-[13.5px] font-semibold text-skilvyn-navy">
                Privileged Admin MFA ({aalLevel.toUpperCase()})
              </p>
              <p className="text-[12px] text-skilvyn-slate">
                {mfaEnrolled
                  ? 'TOTP Authenticator MFA is enrolled on your administrator account.'
                  : 'Action required: Enroll a TOTP Authenticator app (Google Authenticator / 1Password / Authy) to protect privileged admin actions.'}
              </p>
            </div>
          </div>
          {!mfaEnrolled && !enrollingFactorId && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void startMfaEnroll()}
              className="rounded-md bg-skilvyn-navy px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-skilvyn-navy/90"
            >
              Enroll TOTP MFA
            </button>
          )}
        </div>

        {enrollingFactorId && mfaQrSvg && (
          <form onSubmit={verifyMfaEnroll} className="mt-4 pt-4 border-t border-amber-200 flex flex-col sm:flex-row gap-4 items-start">
            <img
              src={mfaQrSvg}
              alt="Scan TOTP QR code with authenticator app"
              className="w-36 h-36 rounded border border-skilvyn-border bg-white p-1"
            />
            <div className="space-y-2 text-[12px]">
              <p className="font-semibold text-skilvyn-navy">
                1. Scan this QR code in your authenticator app.
              </p>
              {mfaSecret && (
                <p className="font-mono text-[11px] text-skilvyn-slate break-all">
                  Manual key: {mfaSecret}
                </p>
              )}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit code"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  className="h-9 w-36 rounded border border-skilvyn-border bg-white px-3 text-[13px] font-mono"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="h-9 rounded bg-skilvyn-blue px-4 text-[12px] font-semibold text-white"
                >
                  Verify &amp; Activate
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Active Sessions */}
      <div>
        <h3 className="text-[14px] font-semibold text-skilvyn-navy flex items-center gap-2 mb-3">
          <Laptop className="w-4 h-4 text-skilvyn-blue" />
          Active Device Sessions ({sessions.length})
        </h3>
        <div className="overflow-x-auto rounded-lg border border-skilvyn-border">
          <table className="w-full text-left text-[12px] border-collapse min-w-[680px]">
            <thead className="bg-skilvyn-ivory text-skilvyn-slate">
              <tr>
                <th className="py-2.5 px-3">User ID</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Device</th>
                <th className="py-2.5 px-3">Last Active</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-skilvyn-border">
              {sessions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 px-3 text-center text-skilvyn-slate">
                    No active server sessions recorded yet.
                  </td>
                </tr>
              ) : (
                sessions.slice(0, 20).map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 px-3 text-[11px]">
                      {s.user_email || `${s.user_id.slice(0, 8)}…`}
                    </td>
                    <td className="py-2 px-3 font-semibold">{s.role_snapshot}</td>
                    <td className="py-2 px-3">{s.device_label || `${s.browser || 'Browser'} on ${s.os || 'OS'}`}</td>
                    <td className="py-2 px-3">{new Date(s.last_active_at).toLocaleString('en-IN')}</td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRevokeSession(s.id)}
                        className="rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Privileged RBAC & Account Governance */}
      <div className="grid md:grid-cols-2 gap-6">
        <form
          onSubmit={handleRoleChange}
          className="rounded-lg border border-skilvyn-border bg-skilvyn-ivory/40 p-4 space-y-3"
        >
          <h3 className="text-[13.5px] font-semibold text-skilvyn-navy flex items-center gap-2">
            <UserCog className="w-4 h-4 text-skilvyn-blue" />
            Role Assignment (Super Admin Only)
          </h3>
          {!isSuperAdmin ? (
            <p className="text-[12px] text-skilvyn-slate flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              Requires <code className="font-mono">super_admin</code> privileges.
            </p>
          ) : (
            <>
              <input
                type="text"
                placeholder="Target User UUID"
                value={roleTargetId}
                onChange={(e) => setRoleTargetId(e.target.value)}
                className="w-full h-9 rounded border border-skilvyn-border bg-white px-3 text-[12px] font-mono"
              />
              <select
                value={roleNewRole}
                onChange={(e) => setRoleNewRole(e.target.value)}
                className="w-full h-9 rounded border border-skilvyn-border bg-white px-3 text-[12px]"
              >
                <option value="online_student">Student (online_student)</option>
                <option value="instructor">Instructor (instructor)</option>
                <option value="academic_admin">Academic Admin (academic_admin)</option>
                <option value="admin">Admin (admin)</option>
                <option value="super_admin">Super Admin (super_admin)</option>
              </select>
              <input
                type="text"
                placeholder="Audit reason (min 10 chars)"
                value={roleReason}
                onChange={(e) => setRoleReason(e.target.value)}
                className="w-full h-9 rounded border border-skilvyn-border bg-white px-3 text-[12px]"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-md bg-skilvyn-navy px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-skilvyn-navy/90 disabled:opacity-60"
              >
                Update Role &amp; Revoke Sessions
              </button>
            </>
          )}
        </form>

        <form
          onSubmit={handleAccountStatus}
          className="rounded-lg border border-skilvyn-border bg-skilvyn-ivory/40 p-4 space-y-3"
        >
          <h3 className="text-[13.5px] font-semibold text-skilvyn-navy flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            Suspend / Reinstate Account
          </h3>
          <input
            type="text"
            placeholder="Target User UUID"
            value={acctTargetId}
            onChange={(e) => setAcctTargetId(e.target.value)}
            className="w-full h-9 rounded border border-skilvyn-border bg-white px-3 text-[12px] font-mono"
          />
          <select
            value={acctActive ? 'reinstate' : 'suspend'}
            onChange={(e) => setAcctActive(e.target.value === 'reinstate')}
            className="w-full h-9 rounded border border-skilvyn-border bg-white px-3 text-[12px]"
          >
            <option value="suspend">Suspend Account &amp; Revoke Sessions</option>
            <option value="reinstate">Reinstate Account</option>
          </select>
          <input
            type="text"
            placeholder="Audit reason (min 5 chars)"
            value={acctReason}
            onChange={(e) => setAcctReason(e.target.value)}
            className="w-full h-9 rounded border border-skilvyn-border bg-white px-3 text-[12px]"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-md border border-amber-300 bg-amber-50 px-3.5 py-2 text-[12px] font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
          >
            Apply Account Status
          </button>
        </form>
      </div>

      {/* Security Audit Logs */}
      <div>
        <h3 className="text-[14px] font-semibold text-skilvyn-navy flex items-center gap-2 mb-3">
          <History className="w-4 h-4 text-skilvyn-blue" />
          Recent Security Audit Events ({auditLogs.length})
        </h3>
        <div className="overflow-x-auto rounded-lg border border-skilvyn-border">
          <table className="w-full text-left text-[12px] border-collapse min-w-[680px]">
            <thead className="bg-skilvyn-ivory text-skilvyn-slate">
              <tr>
                <th className="py-2 px-3">Timestamp</th>
                <th className="py-2 px-3">Severity</th>
                <th className="py-2 px-3">Event</th>
                <th className="py-2 px-3">Actor Role</th>
                <th className="py-2 px-3">Resource</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-skilvyn-border">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 px-3 text-center text-skilvyn-slate">
                    No security audit events recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.slice(0, 25).map((log) => (
                  <tr key={log.id}>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString('en-IN')}
                    </td>
                    <td className="py-2 px-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase ${
                          log.severity === 'critical' || log.severity === 'high'
                            ? 'bg-rose-100 text-rose-800'
                            : log.severity === 'warning'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {log.severity}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-mono text-[11px]">{log.event_type}</td>
                    <td className="py-2 px-3">{log.actor_role || 'system'}</td>
                    <td className="py-2 px-3 font-mono text-[11px]">
                      {log.target_type ? `${log.target_type}:${(log.target_id || '').slice(0, 8)}` : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DPDP Data Deletion Requests */}
      {deletionRequests.length > 0 && (
        <div>
          <h3 className="text-[14px] font-semibold text-skilvyn-navy mb-2">
            Pending DPDP Data Deletion Requests ({deletionRequests.length})
          </h3>
          <div className="overflow-x-auto rounded-lg border border-skilvyn-border">
            <table className="w-full text-left text-[12px] border-collapse">
              <thead className="bg-skilvyn-ivory text-skilvyn-slate">
                <tr>
                  <th className="py-2 px-3">Date</th>
                  <th className="py-2 px-3">Requester</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-skilvyn-border">
                {deletionRequests.map((req) => (
                  <tr key={req.id}>
                    <td className="py-2 px-3">{new Date(req.created_at).toLocaleDateString('en-IN')}</td>
                    <td className="py-2 px-3 font-mono text-[11px]">{req.user_id.slice(0, 8)}…</td>
                    <td className="py-2 px-3 font-semibold">{req.status}</td>
                    <td className="py-2 px-3">{req.reason || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};

export default AdminSecurityPanel;
