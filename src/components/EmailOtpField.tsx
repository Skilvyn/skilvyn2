import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';

interface EmailOtpFieldProps {
  label: string;
  currentValue: string;
  placeholder?: string;
  helper?: string;
  /** Sends a code to the new address. The value only changes after verify. */
  onSendCode: (email: string) => Promise<void>;
  onVerify: (email: string, code: string) => Promise<void>;
  onVerified?: (email: string) => void | Promise<void>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass =
  'w-full h-10 rounded-md border border-skilvyn-border bg-skilvyn-white px-3 text-[13px] text-skilvyn-navy outline-none focus:border-skilvyn-blue focus:ring-2 focus:ring-skilvyn-blue-tint disabled:bg-skilvyn-ivory disabled:text-skilvyn-slate';

export const EmailOtpField: React.FC<EmailOtpFieldProps> = ({
  label,
  currentValue,
  placeholder,
  helper,
  onSendCode,
  onVerify,
  onVerified,
}) => {
  const [value, setValue] = useState(currentValue);
  const [pending, setPending] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!pending) setValue(currentValue);
  }, [currentValue, pending]);

  const normalized = value.trim().toLowerCase();
  const changed = normalized !== currentValue.trim().toLowerCase();
  const canSend = EMAIL_RE.test(normalized) && changed && !pending;
  // (an empty currentValue is also "changed" as soon as something valid is typed)

  const send = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await onSendCode(normalized);
      setPending(normalized);
      setCode('');
      setMessage(`We sent a 6-digit code to ${normalized}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the code.');
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (!pending) return;
    if (code.length !== 6) {
      setError('Enter the 6-digit code.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onVerify(pending, code);
      const verifiedEmail = pending;
      setPending(null);
      setCode('');
      setMessage('Email verified and updated.');
      await onVerified?.(verifiedEmail);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => {
    setPending(null);
    setCode('');
    setError(null);
    setMessage(null);
    setValue(currentValue);
  };

  return (
    <div>
      <label className="block text-[13px] font-medium text-skilvyn-navy mb-1.5">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          type="email"
          value={value}
          disabled={Boolean(pending)}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
            setMessage(null);
          }}
          placeholder={placeholder}
          className={inputClass}
        />
        {!pending && (
          <button
            type="button"
            onClick={send}
            disabled={!canSend || busy}
            className="shrink-0 rounded-md border border-skilvyn-blue px-3 text-[12px] font-semibold text-skilvyn-blue hover:bg-skilvyn-blue-tint disabled:cursor-not-allowed disabled:border-skilvyn-border disabled:text-skilvyn-slate/60 disabled:hover:bg-transparent"
          >
            {busy ? 'Sending…' : changed || !currentValue ? 'Send code' : 'Verified'}
          </button>
        )}
      </div>

      {pending && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
              setError(null);
            }}
            placeholder="6-digit code"
            className={`${inputClass} !w-40 text-center tracking-[0.3em]`}
          />
          <button
            type="button"
            onClick={verify}
            disabled={busy || code.length !== 6}
            className="rounded-md bg-skilvyn-blue hover:bg-skilvyn-blue-hover disabled:opacity-60 px-3 h-10 text-[12px] font-semibold text-white"
          >
            {busy ? 'Verifying…' : 'Verify'}
          </button>
          <button
            type="button"
            onClick={send}
            disabled={busy}
            className="text-[12px] font-semibold text-skilvyn-blue hover:underline"
          >
            Resend
          </button>
          <button
            type="button"
            onClick={cancel}
            className="text-[12px] font-semibold text-skilvyn-slate hover:underline"
          >
            Cancel
          </button>
        </div>
      )}

      {helper && !message && !error && (
        <p className="mt-1.5 text-[12px] text-skilvyn-slate">{helper}</p>
      )}
      {message && (
        <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-semibold text-skilvyn-success">
          <Check className="w-3.5 h-3.5" />
          {message}
        </p>
      )}
      {error && <p className="mt-1.5 text-[12px] text-red-600">{error}</p>}
    </div>
  );
};
