import React, { useState } from 'react';
import type { OnlineRole } from '../lib/course.types';
import { signInWithGoogle } from '../services/onlineAuthService';

interface GoogleSignInButtonProps {
  role: OnlineRole;
  onError: (message: string) => void;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({ role, onError }) => {
  const [busy, setBusy] = useState(false);

  return (
    <div className="mt-6">
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          onError('');
          void signInWithGoogle(role).catch((err: unknown) => {
            setBusy(false);
            onError(err instanceof Error ? err.message : 'Google sign-in failed. Please try again.');
          });
        }}
        className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-skilvyn-border bg-white px-4 py-3 text-[14px] font-semibold text-skilvyn-navy transition-colors hover:bg-skilvyn-ivory disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-skilvyn-blue"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" />
          <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" />
          <path fill="#FBBC05" d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332z" />
          <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58z" />
        </svg>
        {busy ? 'Opening Google…' : 'Continue with Google'}
      </button>
      <div className="mt-5 flex items-center gap-3 text-[12px] text-skilvyn-slate">
        <span className="h-px flex-1 bg-skilvyn-border" />
        or
        <span className="h-px flex-1 bg-skilvyn-border" />
      </div>
    </div>
  );
};
