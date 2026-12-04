
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ShieldCheck, ShieldX, GraduationCap } from 'lucide-react';
import {
  verifyPublicEnrollmentPass,
  type EnrollmentPassInfo,
} from '../services/sessionService';

const EnrollmentPassPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();

  const [pass, setPass] = useState<EnrollmentPassInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setError('This enrollment pass is invalid, revoked, or has expired.');
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const verifyPass = async () => {
      try {
        setLoading(true);
        setError('');
        const verified = await verifyPublicEnrollmentPass(token, controller.signal);
        setPass(verified);
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(
            err.message || 'This enrollment pass is invalid, revoked, or has expired.'
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    verifyPass();

    return () => controller.abort();
  }, [token]);

  const formattedDate = (date?: string) => {
    if (!date) return '—';

    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return date;

    return parsed.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F4F5F8] flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm animate-pulse">
          <div className="h-8 w-40 rounded bg-slate-200" />
          <div className="mt-8 h-6 w-56 rounded bg-slate-200" />
          <div className="mt-4 h-4 w-full rounded bg-slate-100" />
          <div className="mt-3 h-4 w-3/4 rounded bg-slate-100" />
        </div>
      </main>
    );
  }

  if (error || !pass) {
    return (
      <main className="min-h-screen bg-[#F4F5F8] flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
          <ShieldX className="mx-auto h-12 w-12 text-red-500" />
          <h1 className="mt-5 text-xl font-bold text-slate-900">
            Pass could not be verified
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {error || 'The enrollment pass could not be found.'}
          </p>
          <p className="mt-6 text-sm font-medium text-slate-700">
            Skilvyn Student Support
          </p>
        </div>
      </main>
    );
  }

  const isActive = pass.enrollment_status === 'active';

  return (
    <main className="min-h-screen bg-[#F2F3F6] px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="overflow-hidden rounded-3xl bg-white shadow-[0_20px_70px_rgba(15,23,42,0.12)]">
          {/* Card header */}
          <div className="relative overflow-hidden bg-[#111D38] px-7 py-8 text-white sm:px-10 sm:py-10">
            <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -right-8 -top-16 h-48 w-48 rounded-full border border-white/10" />

            <div className="relative flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
                  <GraduationCap className="h-7 w-7 text-[#E8C77B]" />
                </div>
                <div>
                  <p className="text-xl font-bold tracking-wide">SKILVYN</p>
                  <p className="mt-0.5 text-xs text-white/65">
                    Learning beyond boundaries
                  </p>
                </div>
              </div>

              <div
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  isActive
                    ? 'border-emerald-300/30 bg-emerald-400/10 text-emerald-200'
                    : 'border-amber-300/30 bg-amber-400/10 text-amber-200'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                {isActive ? 'Verified' : 'Not Active'}
              </div>
            </div>

            <div className="relative mt-10">
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Enrollment Pass
              </h1>
              <p className="mt-2 text-sm text-white/65">
                {pass.course_name || 'Skilvyn TechSphere'}
              </p>
            </div>

            <div className="relative mt-8 h-px bg-white/15" />

            <div className="relative mt-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-white/55">Batch</p>
                <p className="mt-1 text-lg font-semibold text-[#E8C77B]">
                  {pass.batch_name || 'Allotment Pending'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-white/55">Enrollment date</p>
                <p className="mt-1 text-sm font-medium text-white">
                  {formattedDate(pass.enrolled_on)}
                </p>
              </div>
            </div>
          </div>

          {/* Student details */}
          <div className="px-7 py-8 sm:px-10 sm:py-10">
            <div>
              <p className="text-sm text-slate-500">Student name</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#111D38] sm:text-3xl">
                {pass.student_name}
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2">
              <div>
                <p className="text-sm text-slate-500">Student ID</p>
                <p className="mt-1 font-mono text-base font-semibold text-[#111D38]">
                  {pass.student_id}
                </p>
              </div>

              <div>
                <p className="text-sm text-slate-500">Program</p>
                <p className="mt-1 text-base font-semibold text-[#111D38]">
                  {pass.course_name || 'Skilvyn TechSphere'}
                </p>
              </div>
            </div>

            <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Enrollment record verified
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    This pass has been checked against Skilvyn's enrollment
                    records. Its validity reflects the status shown above.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between gap-4 border-t border-slate-100 pt-6">
              <div>
                <p className="text-sm font-bold text-[#111D38]">
                  SKILVYN TECHSPHERE
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Heliophania Anamorphe Private Limited
                </p>
              </div>
              <div className="text-right text-xs text-slate-400">
                Official digital credential
              </div>
            </div>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-slate-400">
          If you have questions about this pass, contact Skilvyn Support.
        </p>
      </div>
    </main>
  );
};

export default EnrollmentPassPage;