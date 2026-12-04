import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Laptop, LogOut, ShieldAlert, ShieldCheck, KeyRound } from 'lucide-react';
import { useOnlineAuth } from '../contexts/OnlineAuthContext';
import { StudentPortalShell } from '../components/StudentPortalShell';
import { fetchBatch, updateOnlineStudent, uploadAvatar } from '../services/courseService';
import { supabase } from '../lib/supabase';
import type { Batch } from '../lib/course.types';
import { demoBatch } from '../lib/demoStudent';
import { EmailOtpField } from '../components/EmailOtpField';
import {
  requestAccountEmailChange,
  sendMeetGmailOtp,
  updatePasswordOnline,
  verifyAccountEmailChange,
  verifyMeetGmailOtp,
} from '../services/onlineAuthService';
import {
  listMySessions,
  submitDataDeletionRequest,
  type ActiveSessionMeta,
} from '../services/sessionService';

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

const StudentProfilePage: React.FC = () => {
  const { user, profile, onlineStudent, refresh, isDemo, updateDemo, logoutAllDevices } =
    useOnlineAuth();
  const [batch, setBatch] = useState<Batch | null>(null);
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(onlineStudent?.phone || '');
  const [photoUrl, setPhotoUrl] = useState(
    onlineStudent?.photo_url || profile?.avatar_url || ''
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Active device sessions
  const [sessions, setSessions] = useState<ActiveSessionMeta[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [logoutAllBusy, setLogoutAllBusy] = useState(false);

  // Password change (requires current-password reauthentication)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);

  // DPDP Data Deletion Request
  const [deletionReason, setDeletionReason] = useState('');
  const [deletionBusy, setDeletionBusy] = useState(false);
  const [deletionMsg, setDeletionMsg] = useState<string | null>(null);
  const [deletionErr, setDeletionErr] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    if (isDemo || !user) return;
    setSessionsLoading(true);
    try {
      const list = await listMySessions();
      setSessions(list);
    } catch {
      // Non-fatal
    } finally {
      setSessionsLoading(false);
    }
  }, [isDemo, user]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setPhone(onlineStudent?.phone || '');
    setPhotoUrl(onlineStudent?.photo_url || profile?.avatar_url || '');
  }, [profile, onlineStudent]);

  useEffect(() => {
    if (!onlineStudent) return;
    if (isDemo) {
      setBatch(onlineStudent.is_paid ? demoBatch : null);
      return;
    }
    if (onlineStudent.batch_id) {
      fetchBatch(onlineStudent.batch_id)
        .then(setBatch)
        .catch(() => null);
    }
  }, [onlineStudent, isDemo]);

  const onPhoto = async (file: File | null) => {
    if (!file || !user) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (isDemo) {
        const url = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error('Could not read photo'));
          reader.readAsDataURL(file);
        });
        setPhotoUrl(url);
        updateDemo({ photoUrl: url });
        setMessage('Profile picture updated.');
        return;
      }
      const url = await uploadAvatar(user.id, file);
      setPhotoUrl(url);
      if (onlineStudent) {
        await updateOnlineStudent(onlineStudent.id, { photo_url: url });
      }
      await supabase.from('profiles').update({ avatar_url: url }).eq('id', user.id);
      await refresh();
      setMessage('Profile picture updated.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to upload photo.');
    } finally {
      setBusy(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !onlineStudent) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (isDemo) {
        updateDemo({
          fullName,
          phone,
          photoUrl,
        });
        setMessage('Profile changes saved.');
        return;
      }

      await supabase.from('profiles').update({ full_name: fullName, phone }).eq('id', user.id);
      await updateOnlineStudent(onlineStudent.id, {
        phone,
        photo_url: photoUrl || null,
      });

      await refresh();
      setMessage('Profile changes saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setBusy(false);
    }
  };

  if (!onlineStudent) {
    return (
      <div className="min-h-screen bg-skilvyn-ivory flex items-center justify-center text-[14px] text-skilvyn-slate">
        Loading profile…
      </div>
    );
  }

  const initials = (fullName || 'ST')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const studentIdCode = `SKV-${onlineStudent.id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
  const batchLabel = batch
    ? `Batch #${String(batch.batch_number ?? 1).padStart(2, '0')} — ${batch.name}`
    : 'Pending Allotment';
  const progressPct = Math.min(100, Math.round(Number(onlineStudent.progress_pct ?? 0)));
  const certificateStatus =
    progressPct >= 100
      ? 'Eligible for Issuance'
      : `In Progress (${progressPct}% completed)`;

  return (
    <StudentPortalShell batch={batch}>
      <header className="pb-8 border-b border-skilvyn-border">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-skilvyn-blue">
          Student Account
        </p>
        <h1 className="mt-1.5 text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-skilvyn-navy">
          My Profile
        </h1>
        <p className="mt-1.5 text-[14px] text-skilvyn-slate">
          Manage your contact information and email addresses. Email changes are confirmed with a 6-digit code. Academic
          enrollment records are maintained by Skilvyn.
        </p>
      </header>

      <div className="pt-8 grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Editable Personal Details */}
        <form
          onSubmit={save}
          className="lg:col-span-7 rounded-lg border border-skilvyn-border bg-skilvyn-white p-6 space-y-6"
        >
          <div className="flex items-center gap-5 pb-6 border-b border-skilvyn-border">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={fullName}
                className="w-16 h-16 rounded-full object-cover border border-skilvyn-border shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-skilvyn-navy text-white text-[18px] font-semibold flex items-center justify-center shrink-0">
                {initials}
              </div>
            )}
            <div>
              <p className="text-[14px] font-semibold text-skilvyn-navy">Profile Picture</p>
              <p className="text-[12px] text-skilvyn-slate mt-0.5">
                PNG or JPG recommended. Used across your student workspace.
              </p>
              <label className="mt-2.5 inline-block cursor-pointer rounded-md border border-skilvyn-border bg-skilvyn-ivory/60 hover:bg-skilvyn-ivory px-3 py-1.5 text-[12px] font-medium text-skilvyn-navy transition-colors">
                Upload new photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => onPhoto(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-[13px] font-medium text-skilvyn-navy mb-1.5">
                Full Name
              </label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-10 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px] text-skilvyn-navy outline-none focus:border-skilvyn-blue focus:ring-2 focus:ring-skilvyn-blue-tint"
              />
            </div>

            <EmailOtpField
              label="Account Email"
              currentValue={profile?.email || user?.email || ''}
              placeholder="you@example.com"
              helper={
                isDemo
                  ? 'Demo mode: use code 123456 to verify.'
                  : 'Changing your email sends a 6-digit code to the new address. It only changes after you verify it.'
              }
              onSendCode={async (next) => {
                if (isDemo) return;
                await requestAccountEmailChange(next);
              }}
              onVerify={async (next, code) => {
                if (isDemo) {
                  if (code !== '123456') throw new Error('Incorrect code. Use 123456 in demo mode.');
                  return;
                }
                await verifyAccountEmailChange(next, code);
              }}
              onVerified={async () => {
                if (!isDemo) await refresh();
              }}
            />

            <div>
              <label className="block text-[13px] font-medium text-skilvyn-navy mb-1.5">
                Phone / WhatsApp Number
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit WhatsApp number"
                className="w-full h-10 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px] text-skilvyn-navy outline-none focus:border-skilvyn-blue focus:ring-2 focus:ring-skilvyn-blue-tint"
              />
            </div>

            <EmailOtpField
              label="Authorized Google Meet Gmail"
              currentValue={onlineStudent.enrolled_gmail || ''}
              placeholder="yourname@gmail.com"
              helper={
                isDemo
                  ? 'Demo mode: use code 123456 to verify.'
                  : 'Live class invitations are issued to this Gmail address. A 6-digit code is emailed to it before it can be changed.'
              }
              onSendCode={async (next) => {
                if (isDemo) return;
                await sendMeetGmailOtp(next);
              }}
              onVerify={async (next, code) => {
                if (isDemo) {
                  if (code !== '123456') throw new Error('Incorrect code. Use 123456 in demo mode.');
                  updateDemo({ gmail: next });
                  return;
                }
                await verifyMeetGmailOtp(next, code);
              }}
              onVerified={async () => {
                if (!isDemo) await refresh();
              }}
            />
          </div>

          {message && (
            <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-skilvyn-success">
              <Check className="w-4 h-4" />
              {message}
            </p>
          )}
          {error && (
            <p className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
              {error}
            </p>
          )}

          <div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-md bg-skilvyn-blue hover:bg-skilvyn-blue-hover disabled:opacity-60 px-5 py-2.5 text-[13px] font-semibold text-white transition-colors"
            >
              {busy ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>

        {/* Right: Protected Academic Record */}
        <aside className="lg:col-span-5">
          <div className="rounded-lg border border-skilvyn-border bg-skilvyn-white p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-skilvyn-navy">Academic Record</h2>
                <p className="mt-0.5 text-[12px] text-skilvyn-slate">
                  Protected cohort fields managed by Skilvyn administration.
                </p>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-skilvyn-gold shrink-0" />
            </div>

            <dl className="mt-5 border-t border-skilvyn-border divide-y divide-skilvyn-border text-[13px]">
              {[
                { label: 'Student ID', value: studentIdCode, mono: true },
                { label: 'Enrolled Course', value: 'Skilvyn TechSphere — Tech for Everyone' },
                { label: 'Batch Number', value: batchLabel },
                {
                  label: 'Enrollment Status',
                  value: onlineStudent.is_paid ? 'Active' : 'Payment Pending',
                },
                { label: 'Enrollment Date', value: formatDate(onlineStudent.created_at) },
                { label: 'Learning Progress', value: `${progressPct}%` },
                { label: 'Certificate Status', value: certificateStatus },
              ].map((item) => (
                <div key={item.label} className="py-3 flex items-baseline justify-between gap-4">
                  <dt className="text-skilvyn-slate">{item.label}</dt>
                  <dd
                    className={`text-right font-semibold text-skilvyn-navy ${
                      item.mono ? 'font-mono' : ''
                    }`}
                  >
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 pt-4 border-t border-skilvyn-border">
              <Link
                to="/student/dashboard#cohort"
                className="text-[13px] font-semibold text-skilvyn-blue hover:underline"
              >
                View Official Batch Pass →
              </Link>
            </div>
          </div>

          {/* Active Device & Session Control (Single Active Device Policy) */}
          <div className="mt-6 rounded-lg border border-skilvyn-border bg-skilvyn-white p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold text-skilvyn-navy flex items-center gap-2">
                  <Laptop className="w-4 h-4 text-skilvyn-blue" />
                  Active Device &amp; Sessions
                </h2>
                <p className="mt-0.5 text-[12px] text-skilvyn-slate">
                  Only 1 active device is allowed per student account. Signing in elsewhere immediately revokes this device.
                </p>
              </div>
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
            </div>

            {isDemo ? (
              <p className="mt-4 text-[12.5px] text-skilvyn-slate">
                Active session enforcement is enabled on live student accounts.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {sessionsLoading ? (
                  <p className="text-[12.5px] text-skilvyn-slate">Loading device sessions…</p>
                ) : sessions.length === 0 ? (
                  <p className="text-[12.5px] text-skilvyn-slate">No session records found.</p>
                ) : (
                  <ul className="divide-y divide-skilvyn-border border border-skilvyn-border rounded-md">
                    {sessions.slice(0, 5).map((s) => (
                      <li key={s.id} className="p-3 text-[12px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-skilvyn-navy">
                            {s.device_label || `${s.browser || 'Browser'} on ${s.os || 'Device'}`}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                              s.is_active
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {s.is_current
                              ? 'This Device · Active'
                              : s.is_active
                              ? 'Active'
                              : s.revoked_reason || 'Revoked'}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-skilvyn-slate">
                          Signed in: {formatDate(s.created_at)} · Last active: {formatDate(s.last_active_at)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}

                <button
                  type="button"
                  disabled={logoutAllBusy}
                  onClick={async () => {
                    setLogoutAllBusy(true);
                    try {
                      await logoutAllDevices();
                    } finally {
                      setLogoutAllBusy(false);
                    }
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 px-4 py-2 text-[12.5px] font-semibold text-rose-700 transition-colors disabled:opacity-60"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {logoutAllBusy ? 'Signing out…' : 'Log out from all devices'}
                </button>
              </div>
            )}
          </div>

          {/* Change Password (Reauthenticated) */}
          {!isDemo && (
            <div className="mt-6 rounded-lg border border-skilvyn-border bg-skilvyn-white p-6">
              <h2 className="text-[16px] font-semibold text-skilvyn-navy flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-skilvyn-blue" />
                Change Password
              </h2>
              <p className="mt-0.5 text-[12px] text-skilvyn-slate">
                Re-enter your current password to confirm your identity.
              </p>
              <form
                className="mt-4 space-y-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setPwErr(null);
                  setPwMsg(null);
                  if (!currentPassword) {
                    setPwErr('Enter your current password to verify your identity.');
                    return;
                  }
                  if (
                    newPassword.length < 8 ||
                    !/[A-Z]/.test(newPassword) ||
                    !/[a-z]/.test(newPassword) ||
                    !/\d/.test(newPassword)
                  ) {
                    setPwErr('New password needs 8+ characters with uppercase, lowercase, and a number.');
                    return;
                  }
                  if (newPassword !== confirmNewPassword) {
                    setPwErr('New passwords do not match.');
                    return;
                  }
                  setPwBusy(true);
                  try {
                    const accountEmail = profile?.email || user?.email || '';
                    const { error: reauthErr } = await supabase.auth.signInWithPassword({
                      email: accountEmail,
                      password: currentPassword,
                    });
                    if (reauthErr) {
                      throw new Error('Current password is incorrect.');
                    }
                    await updatePasswordOnline(newPassword);
                    setCurrentPassword('');
                    setNewPassword('');
                    setConfirmNewPassword('');
                    setPwMsg('Password changed successfully.');
                  } catch (err) {
                    setPwErr(err instanceof Error ? err.message : 'Unable to change password.');
                  } finally {
                    setPwBusy(false);
                  }
                }}
              >
                <input
                  type="password"
                  autoComplete="current-password"
                  placeholder="Current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full h-9 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px] text-skilvyn-navy outline-none focus:border-skilvyn-blue"
                />
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="New password (8+ chars, Aa1)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-9 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px] text-skilvyn-navy outline-none focus:border-skilvyn-blue"
                />
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Confirm new password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full h-9 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px] text-skilvyn-navy outline-none focus:border-skilvyn-blue"
                />
                {pwErr && <p className="text-[12px] text-rose-700">{pwErr}</p>}
                {pwMsg && <p className="text-[12px] font-medium text-emerald-700">{pwMsg}</p>}
                <button
                  type="submit"
                  disabled={pwBusy}
                  className="rounded-md bg-skilvyn-navy hover:bg-skilvyn-navy/90 disabled:opacity-60 px-4 py-2 text-[12.5px] font-semibold text-white"
                >
                  {pwBusy ? 'Updating…' : 'Update Password'}
                </button>
              </form>
            </div>
          )}

          {/* Data Privacy & Deletion Request (DPDP Act Workflow) */}
          {!isDemo && (
            <div className="mt-6 rounded-lg border border-skilvyn-border bg-skilvyn-white p-6">
              <h2 className="text-[15px] font-semibold text-skilvyn-navy flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                Data Privacy &amp; Erasure Request
              </h2>
              <p className="mt-1 text-[12px] leading-relaxed text-skilvyn-slate">
                Under the Digital Personal Data Protection (DPDP) Act, you (or your parent/guardian for school students) may request deletion of personal data not required by tax or legal retention rules.
              </p>
              <textarea
                rows={2}
                value={deletionReason}
                onChange={(e) => setDeletionReason(e.target.value)}
                placeholder="Optional reason or parent/guardian contact note"
                className="mt-3 w-full rounded-md border border-skilvyn-border bg-skilvyn-white p-2.5 text-[12.5px] text-skilvyn-navy outline-none focus:border-skilvyn-blue"
              />
              {deletionErr && <p className="mt-2 text-[12px] text-rose-700">{deletionErr}</p>}
              {deletionMsg && <p className="mt-2 text-[12px] font-medium text-emerald-700">{deletionMsg}</p>}
              <button
                type="button"
                disabled={deletionBusy}
                onClick={async () => {
                  if (!window.confirm('Submit a formal account & personal data deletion request to Skilvyn Privacy Support?')) {
                    return;
                  }
                  setDeletionBusy(true);
                  setDeletionErr(null);
                  setDeletionMsg(null);
                  try {
                    await submitDataDeletionRequest(deletionReason.trim() || undefined);
                    setDeletionReason('');
                    setDeletionMsg('Your data deletion request has been logged for review by Skilvyn Privacy Support.');
                  } catch (err) {
                    setDeletionErr(err instanceof Error ? err.message : 'Unable to submit request.');
                  } finally {
                    setDeletionBusy(false);
                  }
                }}
                className="mt-3 rounded-md border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:opacity-60 px-3.5 py-2 text-[12px] font-semibold text-amber-900"
              >
                {deletionBusy ? 'Submitting…' : 'Request Account Data Deletion'}
              </button>
            </div>
          )}
        </aside>
      </div>
    </StudentPortalShell>
  );
};

export default StudentProfilePage;
