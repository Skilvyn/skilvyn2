import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  IndianRupee,
  Link2,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useOnlineAuth } from '../contexts/OnlineAuthContext';
import { SkilvynLogo } from '../components/SkilvynLogo';
import { SignupOtpStep } from '../components/SignupOtpStep';
import {
  DEMO_PARTNER_EMAIL,
  DEMO_PARTNER_PASSWORD,
} from '../lib/demoAffiliate';

const PARTNER_TERMS_VERSION = '2026-12-04';

const inputClass =
  'w-full h-11 rounded-lg border border-skilvyn-border bg-skilvyn-white px-4 text-[14px] text-skilvyn-navy placeholder-skilvyn-slate/70 outline-none transition-colors focus:border-skilvyn-blue focus:ring-2 focus:ring-skilvyn-blue-tint';

const STEPS = [
  {
    icon: Link2,
    title: 'Get your promo code & link',
    text: 'Register once and receive your personal TechSphere promo code and referral link.',
  },
  {
    icon: IndianRupee,
    title: '₹150 for every paid enrolment',
    text: 'When a student pays using your promo code, ₹150 is added to your Skilvyn Wallet. Sign-ups or clicks alone earn nothing.',
  },
  {
    icon: Wallet,
    title: 'Withdraw anytime',
    text: 'Save your bank / UPI details once and withdraw your wallet balance whenever you want.',
  },
];

const EarnPage: React.FC = () => {
  const { signIn, signUp, verifySignupOtp, resendSignupOtp, session, role } =
    useOnlineAuth();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [otpEmail, setOtpEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.body.classList.add('portal-light');
    return () => document.body.classList.remove('portal-light');
  }, []);

  useEffect(() => {
    if (session && role === 'affiliate') {
      navigate('/affiliate/dashboard', { replace: true });
    }
  }, [session, role, navigate]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      const digits = phone.replace(/\D/g, '').slice(-10);
      if (!/^[6-9]\d{9}$/.test(digits)) {
        setError('Please enter a valid 10-digit mobile number.');
        return;
      }
      if (password.length < 8) {
        setError('Please use a password with at least 8 characters.');
        return;
      }
      if (!acceptedTerms) {
        setError('Please accept the Partner Terms, Data Privacy Notice and No Refund Policy.');
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else {
        const result = await signUp({
          email,
          password,
          fullName: fullName.trim(),
          role: 'affiliate',
          phone: phone.replace(/\D/g, '').slice(-10),
          termsVersion: PARTNER_TERMS_VERSION,
        });
        if (result.needsEmailOtp) {
          setOtpEmail(result.email);
          return;
        }
      }
      navigate('/affiliate/dashboard');
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (mode === 'login' && /email not confirmed/i.test(message)) {
        try {
          await resendSignupOtp(email);
          setOtpEmail(email.trim().toLowerCase());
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
      setError(message || 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  const legalLink = (tab: string, label: string) => (
    <Link
      to={`/legal?tab=${tab}`}
      target="_blank"
      rel="noopener noreferrer"
      className="font-semibold text-skilvyn-navy underline decoration-skilvyn-border hover:decoration-skilvyn-blue"
    >
      {label}
    </Link>
  );

  return (
    <div className="min-h-screen bg-skilvyn-ivory text-skilvyn-navy grid lg:grid-cols-12">
      {/* Left: programme pitch */}
      <aside className="lg:col-span-6 bg-skilvyn-navy text-white px-6 py-8 sm:px-10 lg:px-14 lg:py-12 flex flex-col justify-between gap-10">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" aria-label="Skilvyn Home" className="h-7 flex items-center">
            <SkilvynLogo variant="dark" />
          </Link>
          <Link
            to="/online-learning"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-white/70 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            TechSphere
          </Link>
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-skilvyn-gold">
            Skilvyn TechSphere · Partner Programme
          </p>
          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 text-[34px] sm:text-[44px] font-bold tracking-[-0.03em] leading-[1.05]"
          >
            Refer a student.
            <br />
            <span className="font-editorial italic font-normal text-skilvyn-gold">
              Earn ₹150.
            </span>
          </motion.h1>
          <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-white/70">
            Share your promo code or link. Every time a student pays for TechSphere with your
            code, ₹150 lands in your Skilvyn Wallet — withdraw it to your bank or UPI whenever
            you like.
          </p>

          <ul className="mt-8 space-y-5 max-w-md">
            {STEPS.map((step) => (
              <li key={step.title} className="flex items-start gap-3.5">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-skilvyn-gold">
                  <step.icon className="w-[18px] h-[18px]" />
                </span>
                <div>
                  <h3 className="text-[14px] font-semibold">{step.title}</h3>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-white/60">
                    {step.text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="flex items-start gap-2 text-[12px] leading-relaxed text-white/55 max-w-md">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-skilvyn-gold" />
          Commission is credited only after the student&apos;s payment is verified, and only when
          your promo code is applied. All enrolment fees are non-refundable.
        </p>
      </aside>

      {/* Right: auth card */}
      <section className="lg:col-span-6 flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-14 xl:px-20">
        <div className="w-full max-w-[440px] mx-auto rounded-3xl border border-skilvyn-border bg-white/85 p-6 sm:p-8 shadow-[0_24px_70px_rgba(26,39,72,0.075)]">
          <h2 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.025em] leading-tight">
            {otpEmail
              ? 'Check your email.'
              : mode === 'signup'
              ? 'Become a partner.'
              : 'Partner login.'}
          </h2>
          <p className="mt-1.5 text-[14px] text-skilvyn-slate">
            {otpEmail
              ? 'Verify your email to finish creating your partner account.'
              : mode === 'signup'
              ? 'Create your partner account to get your promo code and wallet.'
              : 'Sign in to open your partner dashboard.'}
          </p>

          {otpEmail ? (
            <div className="mt-6">
              <SignupOtpStep
                email={otpEmail}
                onVerify={async (code) => {
                  await verifySignupOtp(otpEmail, code);
                  navigate('/affiliate/dashboard');
                }}
                onResend={() => resendSignupOtp(otpEmail)}
                onBack={() => setOtpEmail(null)}
              />
            </div>
          ) : (
            <>
              <div
                role="tablist"
                aria-label="Partner authentication mode"
                className="mt-6 grid grid-cols-2 rounded-lg border border-skilvyn-border bg-skilvyn-white p-1"
              >
                {(['signup', 'login'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => {
                      setMode(m);
                      setError(null);
                    }}
                    className={`rounded-md py-2.5 text-[13px] font-semibold transition-colors ${
                      mode === m
                        ? 'bg-skilvyn-navy text-white'
                        : 'text-skilvyn-slate hover:text-skilvyn-navy'
                    }`}
                  >
                    {m === 'signup' ? 'Sign up' : 'Login'}
                  </button>
                ))}
              </div>

              <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
                {mode === 'signup' && (
                  <>
                    <div>
                      <label
                        htmlFor="partner-name"
                        className="block text-[12px] font-semibold mb-1.5"
                      >
                        Full Name
                      </label>
                      <input
                        id="partner-name"
                        required
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Riya Verma"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="partner-phone"
                        className="block text-[12px] font-semibold mb-1.5"
                      >
                        Mobile Number
                      </label>
                      <input
                        id="partner-phone"
                        type="tel"
                        inputMode="tel"
                        required
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="10-digit mobile number"
                        className={inputClass}
                      />
                    </div>
                  </>
                )}

                <div>
                  <label htmlFor="partner-email" className="block text-[12px] font-semibold mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="partner-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="partner-password"
                    className="block text-[12px] font-semibold mb-1.5"
                  >
                    Password
                  </label>
                  <input
                    id="partner-password"
                    type="password"
                    required
                    minLength={mode === 'signup' ? 8 : 6}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'Minimum 8 characters' : 'Your password'}
                    className={inputClass}
                  />
                </div>

                {mode === 'signup' && (
                  <label className="flex items-start gap-2.5 text-[12.5px] text-skilvyn-slate cursor-pointer select-none leading-relaxed">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => {
                        setAcceptedTerms(e.target.checked);
                        setError(null);
                      }}
                      className="mt-0.5 w-4 h-4 rounded border-skilvyn-border accent-[#2357D5] shrink-0"
                    />
                    <span>
                      I agree to the {legalLink('partner', 'Partner Programme Terms')},{' '}
                      {legalLink('data-privacy', 'Data Privacy Notice')} and{' '}
                      {legalLink('refund', 'No Refund Policy')}. I understand commission is
                      credited only when a student pays with my promo code.
                    </span>
                  </label>
                )}

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-[13px] text-rose-800"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[3rem] inline-flex items-center justify-center gap-2 rounded-lg bg-skilvyn-blue hover:bg-skilvyn-blue-hover disabled:opacity-60 text-[14px] font-semibold text-white transition-colors"
                >
                  {busy
                    ? 'Please wait…'
                    : mode === 'signup'
                    ? 'Create Partner Account'
                    : 'Sign In'}
                  {!busy && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>

              {import.meta.env.DEV && mode === 'login' && (
                <button
                  type="button"
                  onClick={() => {
                    setEmail(DEMO_PARTNER_EMAIL);
                    setPassword(DEMO_PARTNER_PASSWORD);
                    setError(null);
                  }}
                  className="mt-4 w-full text-center text-[12.5px] font-semibold text-skilvyn-blue hover:underline"
                >
                  Fill partner demo →
                </button>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default EarnPage;
