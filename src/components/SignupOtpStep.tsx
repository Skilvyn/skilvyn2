import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, MailCheck } from 'lucide-react';

const RESEND_SECONDS = 45;

interface SignupOtpStepProps {
  email: string;
  theme?: 'light' | 'dark';
  onVerify: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
  onBack: () => void;
}

export const SignupOtpStep: React.FC<SignupOtpStepProps> = ({
  email,
  theme = 'light',
  onVerify,
  onResend,
  onBack,
}) => {
  const dark = theme === 'dark';
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await onVerify(code);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Verification failed. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(null);
    setInfo(null);
    try {
      await onResend();
      setCooldown(RESEND_SECONDS);
      setInfo('A new code has been sent.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend the code.');
    }
  };

  const heading = dark ? 'text-white' : 'text-skilvyn-navy';
  const muted = dark ? 'text-[#94A3B8]' : 'text-skilvyn-slate';
  const link = dark ? 'text-[#D4AF37]' : 'text-skilvyn-blue';

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            dark ? 'bg-white/10 text-[#D4AF37]' : 'bg-skilvyn-blue-tint text-skilvyn-blue'
          }`}
        >
          <MailCheck className="h-5 w-5" />
        </span>
        <div>
          <h2 className={`text-[18px] font-bold ${heading}`}>Verify your email</h2>
          <p className={`mt-1 text-[13px] leading-relaxed ${muted}`}>
            We sent a 6-digit code to{' '}
            <strong className={heading}>{email}</strong>. Enter it below to finish
            creating your account.
          </p>
        </div>
      </div>

      <input
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={code}
        onChange={(e) => {
          setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
          if (error) setError(null);
        }}
        placeholder="000000"
        aria-label="6-digit verification code"
        className={`w-full h-14 rounded-xl border text-center text-[26px] font-bold tracking-[0.5em] outline-none transition-colors ${
          dark
            ? 'border-white/15 bg-white/5 text-white placeholder-white/25 focus:border-[#D4AF37]'
            : 'border-skilvyn-border bg-skilvyn-white text-skilvyn-navy placeholder-skilvyn-slate/40 focus:border-skilvyn-blue focus:ring-2 focus:ring-skilvyn-blue-tint'
        }`}
      />

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-[13px] text-rose-800"
        >
          {error}
        </div>
      )}
      {info && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-[13px] text-emerald-800"
        >
          <Check className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{info}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={busy || code.length !== 6}
        className={`w-full min-h-[3rem] rounded-xl text-[14px] font-semibold transition-colors disabled:opacity-60 ${
          dark
            ? 'bg-[#D4AF37] text-black hover:bg-[#e0bd4c]'
            : 'bg-skilvyn-blue text-white hover:bg-skilvyn-blue-hover'
        }`}
      >
        {busy ? 'Verifying…' : 'Verify & Continue'}
      </button>

      <div className={`flex items-center justify-between text-[13px] ${muted}`}>
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex items-center gap-1 font-semibold hover:underline ${link}`}
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Change email
        </button>
        {cooldown > 0 ? (
          <span>Resend in {cooldown}s</span>
        ) : (
          <button
            type="button"
            onClick={resend}
            className={`font-semibold hover:underline ${link}`}
          >
            Resend code
          </button>
        )}
      </div>
    </form>
  );
};
