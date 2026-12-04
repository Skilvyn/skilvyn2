import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Building2,
  Lock,
  Mail,
  Phone,
  User,
  UserRound,
} from 'lucide-react';
import { useOnlineAuth } from '../contexts/OnlineAuthContext';
import { SkilvynLogo } from '../components/SkilvynLogo';
import { SignupOtpStep } from '../components/SignupOtpStep';
import type { GuardianRelation, OccupationType } from '../lib/course.types';
import {
  AuthCharactersScene,
  type CharacterMood,
} from '../components/AuthCharactersScene';
import {
  requestPasswordResetOnline,
  updatePasswordOnline,
} from '../services/onlineAuthService';
import { isDemoAccountsAllowed, sanitizeInternalPath } from '../lib/security';
import {
  DEMO_STUDENT_EMAIL,
  DEMO_STUDENT_PASSWORD,
  DEMO_UNPAID_STUDENT_EMAIL,
  DEMO_UNPAID_STUDENT_PASSWORD,
} from '../lib/demoStudent';

const REMEMBER_EMAIL_KEY = 'skilvyn_remembered_student_email';

type ActiveField =
  | null
  | 'fullName'
  | 'phone'
  | 'email'
  | 'password'
  | 'confirmPassword'
  | 'institute'
  | 'guardianName'
  | 'guardianPhone';

const OCCUPATION_OPTIONS: {
  value: OccupationType;
  label: string;
  instituteLabel: string;
  institutePlaceholder: string;
}[] = [
  {
    value: 'school_student',
    label: 'School student',
    instituteLabel: 'School Name',
    institutePlaceholder: 'e.g. Delhi Public School',
  },
  {
    value: 'college_student',
    label: 'College student',
    instituteLabel: 'College / University Name',
    institutePlaceholder: 'e.g. IIT Delhi',
  },
  {
    value: 'working_professional',
    label: 'Working professional',
    instituteLabel: 'Company / Organization Name',
    institutePlaceholder: 'e.g. Infosys',
  },
  {
    value: 'entrepreneur',
    label: 'Entrepreneur',
    instituteLabel: 'Business / Startup Name',
    institutePlaceholder: 'e.g. Your startup name',
  },
];

/** Returns a 10-digit Indian mobile number, or null if invalid. */
function normalizeMobile(raw: string): string | null {
  let digits = raw.replace(/[^\d]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

const StudentAuthPage: React.FC = () => {
  const {
    signIn,
    signUp,
    verifySignupOtp,
    resendSignupOtp,
    session,
    role,
    sessionRevokedReason,
    clearSessionRevokedReason,
    recoveryMode,
    clearRecoveryMode,
    logoutAllDevices,
  } = useOnlineAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const urlReason = searchParams.get('reason');
  const isRecoveryFlow = recoveryMode || (searchParams.get('recovery') === '1' && Boolean(session));

  const revokedBanner = useMemo(() => {
    const r = sessionRevokedReason || urlReason;
    if (!r) return null;
    if (r === 'other_device' || r === 'replaced_by_new_login') {
      return 'You were signed out because your account was signed in on another device. Only one active device is permitted per student account.';
    }
    if (r === 'expired') {
      return 'Your session expired for your security. Please sign in again.';
    }
    if (r === 'revoked' || r === 'admin_revoked' || r === 'logout_all') {
      return 'Your session was revoked. Please sign in again to continue.';
    }
    return 'Your previous session is no longer active. Please sign in again.';
  }, [sessionRevokedReason, urlReason]);

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [forgotMode, setForgotMode] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBER_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBER_EMAIL_KEY));
    } catch {
      return true;
    }
  });
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [occupation, setOccupation] = useState<OccupationType | ''>('');
  const [instituteName, setInstituteName] = useState('');
  const [guardianRelation, setGuardianRelation] = useState<GuardianRelation>('father');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  /** Set once sign-up succeeded and an emailed OTP must be entered. */
  const [otpEmail, setOtpEmail] = useState<string | null>(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [activeField, setActiveField] = useState<ActiveField>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [authSucceeded, setAuthSucceeded] = useState(false);

  // Light scrollbar parity on Warm Ivory route
  useEffect(() => {
    document.body.classList.add('portal-light');
    return () => {
      document.body.classList.remove('portal-light');
    };
  }, []);

  // Redirect once authenticated as an online_student (except during password recovery)
  useEffect(() => {
    if (session && role === 'online_student' && !isRecoveryFlow) {
      const from = sanitizeInternalPath(
        (location.state as { from?: string })?.from,
        '/student/dashboard'
      );
      navigate(from, { replace: true });
    }
  }, [session, role, isRecoveryFlow, navigate, location.state]);

  // Compute interactive character mood from current form state
  const characterMood: CharacterMood = useMemo(() => {
    if (authSucceeded) return 'success';
    if (error) return 'error';

    const onPasswordField =
      activeField === 'password' || activeField === 'confirmPassword';
    const passwordCurrentlyVisible =
      (activeField === 'password' && showPassword) ||
      (activeField === 'confirmPassword' && showConfirmPassword) ||
      (activeField === null && (showPassword || showConfirmPassword) && password.length > 0);

    if (passwordCurrentlyVisible) return 'password-visible';
    if (onPasswordField) return 'password-hidden';

    if (
      activeField === 'email' ||
      activeField === 'fullName' ||
      activeField === 'phone' ||
      activeField === 'institute' ||
      activeField === 'guardianName' ||
      activeField === 'guardianPhone'
    ) {
      return 'typing';
    }
    return 'idle';
  }, [authSucceeded, error, activeField, showPassword, showConfirmPassword, password.length]);

  // Smooth horizontal eye-tracking ratio based on active text input length
  const typingProgress = useMemo(() => {
    const text =
      activeField === 'email'
        ? email
        : activeField === 'fullName'
        ? fullName
        : activeField === 'phone'
        ? phone
        : activeField === 'institute'
        ? instituteName
        : activeField === 'guardianName'
        ? guardianName
        : activeField === 'guardianPhone'
        ? guardianPhone
        : '';
    return Math.min(text.length / 28, 1);
  }, [activeField, email, fullName, phone, instituteName, guardianName, guardianPhone]);

  const passwordStrength = useMemo(() => {
    if (!password) return { score: 0, label: 'Add a password', tone: 'bg-skilvyn-border' };

    let score = 0;
    if (password.length >= 8) score += 1;
    if (password.length >= 12) score += 1;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    if (score <= 1) return { score, label: 'Weak', tone: 'bg-rose-500' };
    if (score <= 3) return { score, label: 'Getting stronger', tone: 'bg-amber-500' };
    return { score, label: 'Strong password', tone: 'bg-emerald-500' };
  }, [password]);

  const switchMode = (next: 'login' | 'signup') => {
    setMode(next);
    setForgotMode(false);
    setError(null);
    setStatusMessage(null);
    setActiveField(null);
    setOtpEmail(null);
  };

  const finishAuth = () => {
    clearSessionRevokedReason();
    setAuthSucceeded(true);
    const from = sanitizeInternalPath(
      (location.state as { from?: string })?.from,
      '/student/dashboard'
    );
    window.setTimeout(() => {
      navigate(from, { replace: true });
    }, prefersReducedMotion ? 0 : 280);
  };

  const selectedOccupation = OCCUPATION_OPTIONS.find((o) => o.value === occupation);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);

    if (isRecoveryFlow) {
      if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
        setError('Use at least 8 characters with uppercase, lowercase, and a number.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter to confirm.');
        return;
      }
      setBusy(true);
      try {
        await updatePasswordOnline(password);
        await logoutAllDevices().catch(() => null);
        clearRecoveryMode();
        setPassword('');
        setConfirmPassword('');
        setStatusMessage('Password updated. All previous sessions were signed out. Please sign in with your new password.');
        navigate('/student/auth', { replace: true });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to update password right now.');
      } finally {
        setBusy(false);
      }
      return;
    }

    if (forgotMode) {
      if (!email.trim()) {
        setError('Please enter your registered email address.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Please enter a valid email address.');
        return;
      }
      setBusy(true);
      try {
        await requestPasswordResetOnline(email);
        setStatusMessage(
          'If an account exists for that email, a password reset link has been sent. Please check your inbox and spam folder.'
        );
      } catch {
        setStatusMessage(
          'If an account exists for that email, a password reset link has been sent. Please check your inbox and spam folder.'
        );
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (!occupation) {
        setError('Please select whether you are a school student, college student, working professional or entrepreneur.');
        return;
      }
      if (!instituteName.trim()) {
        setError(`Please enter your ${(selectedOccupation?.instituteLabel || 'institute name').toLowerCase()}.`);
        return;
      }
      if (!guardianName.trim()) {
        setError(`Please enter your ${guardianRelation}'s name.`);
        return;
      }
      if (!normalizeMobile(guardianPhone)) {
        setError(`Please enter a valid 10-digit mobile number for your ${guardianRelation}.`);
        return;
      }
      if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
        setError('Use at least 8 characters including uppercase, lowercase, and a number.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter to confirm.');
        return;
      }
      if (!acceptedTerms) {
        setError('Please accept the Terms, Data Privacy Notice and No Refund Policy to continue.');
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        try {
          if (rememberMe && email.trim()) {
            localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
          } else {
            localStorage.removeItem(REMEMBER_EMAIL_KEY);
          }
        } catch {
          // ignore storage errors
        }
        await signIn(email, password);
      } else {
        const result = await signUp({
          email,
          password,
          fullName: fullName.trim(),
          role: 'online_student',
          phone: phone.trim() || undefined,
          termsVersion: '2026-12-04',
          student: {
            occupationType: occupation as OccupationType,
            instituteName: instituteName.trim(),
            guardianRelation,
            guardianName: guardianName.trim(),
            guardianPhone: normalizeMobile(guardianPhone) as string,
          },
        });
        if (result.needsEmailOtp) {
          // Account is created only after the emailed code is verified.
          setOtpEmail(result.email);
          return;
        }
      }
      finishAuth();
    } catch (err) {
      setAuthSucceeded(false);
      const message = err instanceof Error ? err.message : '';
      if (mode === 'login' && /email not confirmed/i.test(message)) {
        // Signed up earlier but never verified: send a fresh code and verify now.
        try {
          await resendSignupOtp(email);
          setOtpEmail(email.trim().toLowerCase());
          setStatusMessage('Please verify your email first. We have sent you a new code.');
          return;
        } catch (resendErr) {
          setError(
            resendErr instanceof Error
              ? resendErr.message
              : 'Please verify your email before signing in.'
          );
          return;
        }
      }
      setError(message || 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const fillDevDemo = (kind: 'paid' | 'unpaid' = 'paid') => {
    setMode('login');
    setForgotMode(false);
    setEmail(kind === 'unpaid' ? DEMO_UNPAID_STUDENT_EMAIL : DEMO_STUDENT_EMAIL);
    setPassword(kind === 'unpaid' ? DEMO_UNPAID_STUDENT_PASSWORD : DEMO_STUDENT_PASSWORD);
    setError(null);
    setStatusMessage(null);
  };

  const inputBaseClass =
    'w-full h-11 rounded-lg border border-skilvyn-border bg-skilvyn-white pl-10 pr-4 text-[14px] text-skilvyn-navy placeholder-skilvyn-slate/70 outline-none transition-colors focus:border-skilvyn-blue focus:ring-2 focus:ring-skilvyn-blue-tint';

  return (
    <div className="student-auth-page min-h-screen bg-skilvyn-ivory text-skilvyn-navy grid lg:grid-cols-12">
      <style>{`
        .student-auth-page {
          --auth-blue: #2357d5;
          background:
            radial-gradient(circle at 8% 12%, rgba(35,87,213,.055), transparent 27rem),
            radial-gradient(circle at 92% 88%, rgba(184,167,255,.10), transparent 24rem),
            #f7f6f0;
        }
        .student-auth-page .auth-stage {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          background:
            radial-gradient(circle at 50% 44%, rgba(255,255,255,.72), transparent 17rem),
            linear-gradient(145deg, #f0eee5 0%, #eeece2 52%, #e8edf9 100%);
        }
        .student-auth-page .auth-stage::before,
        .student-auth-page .auth-stage::after {
          content: '';
          position: absolute;
          z-index: -1;
          border-radius: 9999px;
          pointer-events: none;
        }
        .student-auth-page .auth-stage::before {
          width: 19rem;
          height: 19rem;
          top: 17%;
          left: -8rem;
          border: 1px solid rgba(35,87,213,.10);
          box-shadow: 0 24px 80px rgba(35,87,213,.07), inset 0 0 50px rgba(255,255,255,.45);
        }
        .student-auth-page .auth-stage::after {
          width: 12rem;
          height: 12rem;
          right: -4rem;
          bottom: 12%;
          background: linear-gradient(145deg, rgba(255,255,255,.7), rgba(184,167,255,.14));
          box-shadow: 0 22px 65px rgba(35,87,213,.08);
          animation: auth-orbit 12s ease-in-out infinite;
        }
        .student-auth-page .auth-card {
          border: 1px solid rgba(28,43,75,.08);
          border-radius: 1.5rem;
          background: rgba(255,255,255,.82);
          box-shadow: 0 24px 70px rgba(26,39,72,.075), 0 3px 10px rgba(26,39,72,.035);
          padding: clamp(1.25rem, 3vw, 2rem);
          backdrop-filter: blur(18px);
        }
        .student-auth-page .auth-input {
          height: 3rem;
          border-radius: .85rem;
          background: rgba(255,255,255,.92);
          transition: border-color .2s ease, box-shadow .2s ease, background .2s ease, transform .2s ease;
        }
        .student-auth-page .auth-input:focus {
          background: #fff;
          box-shadow: 0 0 0 4px rgba(35,87,213,.10);
          transform: translateY(-1px);
        }
        .student-auth-page .auth-primary {
          min-height: 3rem;
          border-radius: .85rem;
          box-shadow: 0 7px 16px rgba(35,87,213,.18);
          transition: transform .2s ease, box-shadow .2s ease, background .2s ease;
        }
        .student-auth-page .auth-primary:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 11px 22px rgba(35,87,213,.23);
        }
        .student-auth-page .auth-primary:active:not(:disabled) { transform: translateY(0); }
        @keyframes auth-orbit {
          0%, 100% { transform: translate3d(0,0,0) rotate(0deg); }
          50% { transform: translate3d(-12px,-16px,0) rotate(12deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .student-auth-page .auth-stage::after { animation: none; }
          .student-auth-page .auth-input,
          .student-auth-page .auth-primary { transition: none; }
        }
      `}</style>
      {/* ============================================================
          LEFT COLUMN (~50%): INTERACTIVE ANIMATED CHARACTER STAGE
         ============================================================ */}
      <aside className="auth-stage lg:col-span-6 relative skilvyn-paper-grid border-b lg:border-b-0 lg:border-r border-skilvyn-border flex flex-col justify-between px-6 py-5 sm:px-10 sm:py-8 lg:px-14 lg:py-10">
        {/* Top brand bar */}
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            aria-label="Skilvyn Home"
            className="inline-flex items-center h-[26px] sm:h-[30px] focus:outline-none focus-visible:ring-2 focus-visible:ring-skilvyn-blue rounded"
          >
            <SkilvynLogo variant="light" />
          </Link>

          <Link
            to="/online-learning"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-skilvyn-slate hover:text-skilvyn-navy transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            TechSphere
          </Link>
        </div>

        {/* Interactive Characters Centerpiece */}
        <div className="my-2 lg:my-0 flex flex-col items-center justify-center">
          {/* Desktop full-size stage */}
          <div className="hidden lg:block w-full">
            <AuthCharactersScene
              mood={characterMood}
              mode={mode}
              typingProgress={typingProgress}
            />
          </div>
          {/* Mobile compact stage */}
          <div className="lg:hidden w-full">
            <AuthCharactersScene
              mood={characterMood}
              mode={mode}
              typingProgress={typingProgress}
              compact
            />
          </div>
        </div>

        {/* Minimal editorial brand footer (desktop) */}
        <div className="hidden lg:flex items-center justify-between text-[12px] text-skilvyn-slate">
          <span className="font-semibold tracking-[0.14em] uppercase text-skilvyn-navy/75">
            SKILVYN
          </span>
          <span className="font-editorial italic text-[14px] text-skilvyn-slate">
            Learn it. Use it. Live it.
          </span>
        </div>
      </aside>

      {/* ============================================================
          RIGHT COLUMN (~50%): CLEAN AUTHENTICATION PANEL
         ============================================================ */}
      <section className="lg:col-span-6 flex flex-col justify-center px-5 py-8 sm:px-10 sm:py-12 lg:px-14 xl:px-20">
        <div className="auth-card w-full max-w-[460px] mx-auto">
          {/* Heading */}
          <div>
            <h1 className="mt-0 text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-skilvyn-navy leading-tight">
              {otpEmail
                ? 'Check your email.'
                : isRecoveryFlow
                ? 'Set a new password'
                : forgotMode
                ? 'Reset your password'
                : mode === 'login'
                ? 'Welcome back.'
                : 'Create your account.'}
            </h1>
            <p className="mt-1.5 text-[14px] text-skilvyn-slate">
              {otpEmail
                ? 'One last step to secure your Skilvyn TechSphere account.'
                : isRecoveryFlow
                ? 'Choose a strong new password. All existing sessions will be signed out.'
                : forgotMode
                ? 'Enter your registered email and we will send a password reset link.'
                : mode === 'login'
                ? 'Sign in to continue your Skilvyn TechSphere learning journey.'
                : 'Create your account to access your classes, learning materials, and student portal.'}
            </p>
          </div>

          {revokedBanner && !isRecoveryFlow && !otpEmail && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-900"
            >
              {revokedBanner}
            </div>
          )}

          {/* Segmented Mode Switch */}
          {!forgotMode && !otpEmail && !isRecoveryFlow && (
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="mt-6 grid grid-cols-2 rounded-lg border border-skilvyn-border bg-skilvyn-white p-1"
            >
              {(['login', 'signup'] as const).map((m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchMode(m)}
                    className={`relative py-2.5 text-[13px] font-semibold rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-skilvyn-blue ${
                      active
                        ? 'text-white'
                        : 'text-skilvyn-slate hover:text-skilvyn-navy'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="skilvyn-auth-tab"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 360, damping: 30 }
                        }
                        className="absolute inset-0 rounded-md bg-skilvyn-navy"
                      />
                    )}
                    <span className="relative z-10">
                      {m === 'login' ? 'Student Login' : 'Create Account'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Email OTP step (after sign-up, or when logging in unverified) */}
          {otpEmail && (
            <div className="mt-6">
              <SignupOtpStep
                email={otpEmail}
                onVerify={async (code) => {
                  await verifySignupOtp(otpEmail, code);
                  setOtpEmail(null);
                  finishAuth();
                }}
                onResend={() => resendSignupOtp(otpEmail)}
                onBack={() => {
                  setOtpEmail(null);
                  setStatusMessage(null);
                  setError(null);
                }}
              />
            </div>
          )}

          {/* Form Container */}
          <AnimatePresence mode="wait" initial={false}>
            {!otpEmail && (
            <motion.form
              key={forgotMode ? 'forgot' : mode}
              onSubmit={handleSubmit}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="mt-6 space-y-4"
              noValidate
            >
              {!forgotMode && !isRecoveryFlow && mode === 'signup' && (
                <>
                  <div>
                    <label
                      htmlFor="auth-fullname"
                      className="block text-[12px] font-semibold text-skilvyn-navy mb-1.5"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-skilvyn-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-fullname"
                        type="text"
                        required
                        autoComplete="name"
                        value={fullName}
                        onFocus={() => {
                          setActiveField('fullName');
                          setError(null);
                        }}
                        onBlur={() => setActiveField(null)}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="e.g. Aarav Sharma"
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-phone"
                      className="block text-[12px] font-semibold text-skilvyn-navy mb-1.5"
                    >
                      WhatsApp / Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-skilvyn-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={phone}
                        onFocus={() => {
                          setActiveField('phone');
                          setError(null);
                        }}
                        onBlur={() => setActiveField(null)}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="10-digit WhatsApp number"
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  {/* Category */}
                  <div>
                    <span className="block text-[12px] font-semibold text-skilvyn-navy mb-1.5">
                      I am a
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Category"
                      className="grid grid-cols-2 gap-2"
                    >
                      {OCCUPATION_OPTIONS.map((opt) => {
                        const active = occupation === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => {
                              setOccupation(opt.value);
                              if (error) setError(null);
                            }}
                            className={`h-11 rounded-lg border px-3 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-skilvyn-blue ${
                              active
                                ? 'border-skilvyn-blue bg-skilvyn-blue-tint text-skilvyn-blue'
                                : 'border-skilvyn-border bg-skilvyn-white text-skilvyn-slate hover:text-skilvyn-navy'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Institute / organization */}
                  <div>
                    <label
                      htmlFor="auth-institute"
                      className="block text-[12px] font-semibold text-skilvyn-navy mb-1.5"
                    >
                      {selectedOccupation?.instituteLabel || 'Institute Name'}
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-skilvyn-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-institute"
                        type="text"
                        required
                        autoComplete="organization"
                        value={instituteName}
                        onFocus={() => {
                          setActiveField('institute');
                          setError(null);
                        }}
                        onBlur={() => setActiveField(null)}
                        onChange={(e) => {
                          setInstituteName(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder={
                          selectedOccupation?.institutePlaceholder || 'Institute / organization name'
                        }
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  {/* Parent / guardian */}
                  <div className="rounded-xl border border-skilvyn-border bg-skilvyn-ivory/50 p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[12px] font-semibold text-skilvyn-navy">
                        Parent details
                      </span>
                      <div
                        role="radiogroup"
                        aria-label="Parent"
                        className="inline-flex rounded-md border border-skilvyn-border bg-skilvyn-white p-0.5"
                      >
                        {(['father', 'mother'] as const).map((rel) => {
                          const active = guardianRelation === rel;
                          return (
                            <button
                              key={rel}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setGuardianRelation(rel)}
                              className={`px-3 py-1 rounded text-[12px] font-semibold capitalize transition-colors ${
                                active
                                  ? 'bg-skilvyn-navy text-white'
                                  : 'text-skilvyn-slate hover:text-skilvyn-navy'
                              }`}
                            >
                              {rel}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-guardian-name"
                        className="block text-[12px] font-semibold text-skilvyn-navy mb-1.5 capitalize"
                      >
                        {guardianRelation}&apos;s Name
                      </label>
                      <div className="relative">
                        <UserRound className="w-4 h-4 text-skilvyn-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-guardian-name"
                          type="text"
                          required
                          value={guardianName}
                          onFocus={() => {
                            setActiveField('guardianName');
                            setError(null);
                          }}
                          onBlur={() => setActiveField(null)}
                          onChange={(e) => {
                            setGuardianName(e.target.value);
                            if (error) setError(null);
                          }}
                          placeholder={`${guardianRelation === 'father' ? 'Father' : 'Mother'}'s full name`}
                          className={inputBaseClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-guardian-phone"
                        className="block text-[12px] font-semibold text-skilvyn-navy mb-1.5 capitalize"
                      >
                        {guardianRelation}&apos;s Mobile Number
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-skilvyn-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-guardian-phone"
                          type="tel"
                          inputMode="tel"
                          required
                          value={guardianPhone}
                          onFocus={() => {
                            setActiveField('guardianPhone');
                            setError(null);
                          }}
                          onBlur={() => setActiveField(null)}
                          onChange={(e) => {
                            setGuardianPhone(e.target.value);
                            if (error) setError(null);
                          }}
                          placeholder="10-digit mobile number"
                          className={inputBaseClass}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Email */}
              {!isRecoveryFlow && (
              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-[12px] font-semibold text-skilvyn-navy mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-skilvyn-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onFocus={() => {
                      setActiveField('email');
                      setError(null);
                    }}
                    onBlur={() => setActiveField(null)}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="you@gmail.com"
                    className={inputBaseClass}
                  />
                </div>
              </div>
              )}

              {/* Password */}
              {(!forgotMode || isRecoveryFlow) && (
                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-[12px] font-semibold text-skilvyn-navy mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-skilvyn-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={
                        mode === 'login' ? 'current-password' : 'new-password'
                      }
                      value={password}
                      onFocus={() => {
                        setActiveField('password');
                        setError(null);
                      }}
                      onBlur={() => setActiveField(null)}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Minimum 6 characters"
                      className={`${inputBaseClass} pr-11`}
                    />
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md flex items-center justify-center text-skilvyn-slate hover:text-skilvyn-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-skilvyn-blue"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {mode === 'signup' && (
                    <div className="mt-3 space-y-2" aria-live="polite">
                      <div className="flex items-center justify-between gap-3 text-[11px]">
                        <span className="font-medium text-skilvyn-slate">Password strength</span>
                        <span className={`font-semibold ${
                          passwordStrength.score <= 1
                            ? 'text-rose-600'
                            : passwordStrength.score <= 3
                            ? 'text-amber-600'
                            : 'text-emerald-700'
                        }`}>{passwordStrength.label}</span>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
                        {Array.from({ length: 5 }).map((_, index) => (
                          <span
                            key={index}
                            className={`h-1.5 rounded-full transition-colors ${
                              index < passwordStrength.score ? passwordStrength.tone : 'bg-skilvyn-border'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-[11px] leading-relaxed text-skilvyn-slate">
                        Use 8 or more characters. A mix of uppercase, lowercase, numbers and symbols makes it stronger.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Confirm Password (Signup or Recovery) */}
              {((!forgotMode && mode === 'signup') || isRecoveryFlow) && (
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="block text-[12px] font-semibold text-skilvyn-navy mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-skilvyn-slate absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onFocus={() => {
                        setActiveField('confirmPassword');
                        setError(null);
                      }}
                      onBlur={() => setActiveField(null)}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Re-enter your password"
                      className={`${inputBaseClass} pr-11`}
                    />
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={
                        showConfirmPassword
                          ? 'Hide confirm password'
                          : 'Show confirm password'
                      }
                      aria-pressed={showConfirmPassword}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md flex items-center justify-center text-skilvyn-slate hover:text-skilvyn-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-skilvyn-blue"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Remember me & Forgot password (Login only) */}
              {!forgotMode && !isRecoveryFlow && mode === 'login' && (
                <div className="flex items-center justify-between gap-3 pt-0.5">
                  <label className="inline-flex items-center gap-2 text-[13px] text-skilvyn-slate cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-skilvyn-border text-skilvyn-blue focus:ring-skilvyn-blue accent-[#2357D5]"
                    />
                    Remember me
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setError(null);
                      setStatusMessage(null);
                    }}
                    className="text-[13px] font-semibold text-skilvyn-blue hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-skilvyn-blue rounded"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {/* Terms & Privacy Policy (Signup only) */}
              {!forgotMode && !isRecoveryFlow && mode === 'signup' && (
                <label className="flex items-start gap-2.5 pt-0.5 text-[12.5px] text-skilvyn-slate cursor-pointer select-none leading-relaxed">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => {
                      setAcceptedTerms(e.target.checked);
                      if (error) setError(null);
                    }}
                    className="mt-0.5 w-4 h-4 rounded border-skilvyn-border text-skilvyn-blue focus:ring-skilvyn-blue accent-[#2357D5] shrink-0"
                  />
                  <span>
                    I agree to Skilvyn&apos;s{' '}
                    <Link
                      to="/legal?tab=techsphere"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-skilvyn-navy underline decoration-skilvyn-border hover:decoration-skilvyn-blue"
                    >
                      Terms
                    </Link>
                    ,{' '}
                    <Link
                      to="/legal?tab=data-privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-skilvyn-navy underline decoration-skilvyn-border hover:decoration-skilvyn-blue"
                    >
                      Data Privacy Notice
                    </Link>{' '}
                    and{' '}
                    <Link
                      to="/legal?tab=refund"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-skilvyn-navy underline decoration-skilvyn-border hover:decoration-skilvyn-blue"
                    >
                      No Refund Policy
                    </Link>
                    . I understand fees are non-refundable.
                  </span>
                </label>
              )}

              {/* Feedback banners */}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-[13px] leading-relaxed text-rose-800"
                >
                  {error}
                </div>
              )}

              {statusMessage && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-[13px] leading-relaxed text-emerald-800 flex items-start gap-2"
                >
                  <Check className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {/* Primary CTA */}
              <button
                type="submit"
                disabled={busy}
                className="auth-primary w-full inline-flex items-center justify-center gap-2 rounded-lg bg-skilvyn-blue hover:bg-skilvyn-blue-hover disabled:opacity-60 text-[14px] font-semibold text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-skilvyn-blue focus-visible:ring-offset-2 focus-visible:ring-offset-skilvyn-ivory"
              >
                {busy
                  ? 'Please wait…'
                  : isRecoveryFlow
                  ? 'Update Password'
                  : forgotMode
                  ? 'Send Reset Link'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Create Student Account'}
                {!busy && <ArrowRight className="w-4 h-4" />}
              </button>

              {/* Secondary mode switcher footer */}
              <div className="pt-2 text-center text-[13px] text-skilvyn-slate">
                {forgotMode ? (
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(false);
                      setError(null);
                      setStatusMessage(null);
                    }}
                    className="font-semibold text-skilvyn-blue hover:underline"
                  >
                    ← Back to Sign In
                  </button>
                ) : mode === 'login' ? (
                  <>
                    New to Skilvyn?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="font-semibold text-skilvyn-blue hover:underline"
                    >
                      Create Account
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-semibold text-skilvyn-blue hover:underline"
                    >
                      Sign In
                    </button>
                  </>
                )}
              </div>
            </motion.form>
            )}
          </AnimatePresence>

          {/* Development-only demo helper (stripped from production builds) */}
          {isDemoAccountsAllowed() && !forgotMode && !isRecoveryFlow && (
            <div className="mt-8 pt-5 border-t border-skilvyn-border flex items-center justify-between gap-3 text-[12px] text-skilvyn-slate">
              <span>Local dev preview</span>
              <div className="flex flex-wrap justify-end gap-x-4 gap-y-1">
                <button
                  type="button"
                  onClick={() => fillDevDemo('paid')}
                  className="font-semibold text-skilvyn-navy hover:text-skilvyn-blue transition-colors"
                >
                  Paid demo →
                </button>
                <button
                  type="button"
                  onClick={() => fillDevDemo('unpaid')}
                  className="font-semibold text-skilvyn-navy hover:text-skilvyn-blue transition-colors"
                >
                  Unpaid demo →
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default StudentAuthPage;
