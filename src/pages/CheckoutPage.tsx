import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Lock } from 'lucide-react';
import { useOnlineAuth } from '../contexts/OnlineAuthContext';
import { SkilvynLogo } from '../components/SkilvynLogo';
import { ContactLinks } from '../components/ContactLinks';
import {
  fetchAffiliateByCode,
  fetchCourseSettings,
  invokeCreateOrder,
  invokeVerifyPayment,
} from '../services/courseService';

declare global {
  interface Window {
    Cashfree?: (opts: { mode: 'sandbox' | 'production' }) => {
      checkout: (opts: { paymentSessionId: string; redirectTarget?: string }) => Promise<unknown>;
    };
  }
}

let cashfreeSdkPromise: Promise<void> | null = null;
function loadCashfreeSdk(): Promise<void> {
  if (typeof window !== 'undefined' && typeof window.Cashfree === 'function') {
    return Promise.resolve();
  }
  if (!cashfreeSdkPromise) {
    cashfreeSdkPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        cashfreeSdkPromise = null;
        reject(new Error('Unable to load Cashfree Secure Checkout. Please check your connection.'));
      };
      document.head.appendChild(script);
    });
  }
  return cashfreeSdkPromise;
}
import type { CourseSettings } from '../lib/course.types';
import {
  calculateEnrollmentDistribution,
  DEFAULT_FINANCIAL_CONFIG,
  formatINRPrecise,
} from '../lib/financials';



const checkoutStyles = `
  .checkout-page {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    background:
      radial-gradient(circle at 8% 8%, rgba(65, 112, 220, .10), transparent 28rem),
      radial-gradient(circle at 92% 88%, rgba(196, 177, 255, .16), transparent 25rem),
      #f7f6f0;
  }
  .checkout-page::before,
  .checkout-page::after {
    content: '';
    position: fixed;
    z-index: -1;
    pointer-events: none;
    border-radius: 9999px;
  }
  .checkout-page::before {
    width: 19rem; height: 19rem; top: 16%; left: -11rem;
    border: 1px solid rgba(48, 91, 190, .13);
    box-shadow: 0 0 70px rgba(48, 91, 190, .07), inset 0 0 45px rgba(255,255,255,.5);
    animation: checkout-drift 13s ease-in-out infinite;
  }
  .checkout-page::after {
    width: 14rem; height: 14rem; right: -6rem; bottom: 8%;
    background: linear-gradient(145deg, rgba(255,255,255,.7), rgba(190,178,255,.22));
    box-shadow: 0 24px 80px rgba(68, 88, 160, .10);
    animation: checkout-drift 16s ease-in-out infinite reverse;
  }
  .checkout-header {
    background: rgba(250, 249, 243, .82);
    backdrop-filter: blur(18px);
    border-color: rgba(36, 54, 91, .09);
  }
  .checkout-main { perspective: 1400px; }
  .checkout-intro { animation: checkout-rise .65s cubic-bezier(.2,.75,.25,1) both; }
  .checkout-card {
    position: relative;
    overflow: hidden;
    border: 1px solid rgba(37, 55, 91, .09);
    border-radius: 1.5rem;
    background: rgba(255,255,255,.88);
    box-shadow: 0 28px 80px rgba(34, 49, 83, .09), 0 4px 14px rgba(34,49,83,.035);
    backdrop-filter: blur(18px);
    transform-style: preserve-3d;
    animation: checkout-card-in .8s cubic-bezier(.2,.75,.25,1) .08s both;
    transition: transform .35s ease, box-shadow .35s ease;
  }
  .checkout-card::before {
    content: '';
    position: absolute;
    inset: 0 0 auto;
    height: 4px;
    background: linear-gradient(90deg, #315fd1, #8d9ef0 48%, #c7b8ff);
  }
  .checkout-card:hover {
    transform: translateY(-3px) rotateX(.35deg);
    box-shadow: 0 34px 92px rgba(34,49,83,.13), 0 7px 20px rgba(34,49,83,.05);
  }
  .checkout-price-panel {
    border: 1px solid rgba(43, 68, 119, .08);
    border-radius: 1.1rem;
    background: linear-gradient(145deg, rgba(247,248,253,.95), rgba(250,249,245,.92));
    box-shadow: inset 0 1px 0 rgba(255,255,255,.9);
  }
  .checkout-pay-button {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    min-height: 3.5rem;
    border-radius: .95rem;
    background: linear-gradient(110deg, #2854c5, #376fe4 52%, #2854c5);
    background-size: 200% 100%;
    box-shadow: 0 12px 26px rgba(42, 88, 199, .24), inset 0 1px 0 rgba(255,255,255,.2);
    transition: transform .22s ease, box-shadow .22s ease, background-position .5s ease;
  }
  .checkout-pay-button::after {
    content: '';
    position: absolute;
    z-index: -1;
    top: -80%; bottom: -80%; left: -35%;
    width: 24%;
    transform: rotate(22deg);
    background: linear-gradient(90deg, transparent, rgba(255,255,255,.32), transparent);
    animation: checkout-shine 3.8s ease-in-out infinite;
  }
  .checkout-pay-button:hover:not(:disabled) {
    transform: translateY(-2px);
    background-position: 100% 0;
    box-shadow: 0 16px 32px rgba(42,88,199,.30), inset 0 1px 0 rgba(255,255,255,.2);
  }
  .checkout-pay-button:active:not(:disabled) { transform: translateY(1px) scale(.995); }
  .checkout-pay-button:disabled { cursor: wait; opacity: .72; }
  .checkout-floating-orb {
    position: absolute;
    border-radius: 9999px;
    pointer-events: none;
    filter: blur(.2px);
    background: linear-gradient(145deg, rgba(255,255,255,.9), rgba(194,207,255,.4));
    box-shadow: 9px 13px 30px rgba(68,91,155,.10), inset 2px 2px 7px rgba(255,255,255,.9);
    animation: checkout-float 7s ease-in-out infinite;
  }
  .checkout-success {
    animation: checkout-rise .55s cubic-bezier(.2,.75,.25,1) both;
    box-shadow: 0 18px 48px rgba(16, 140, 86, .08);
  }
  .checkout-success svg { animation: checkout-success-pop .65s cubic-bezier(.2,.9,.25,1.35) both; }
  @keyframes checkout-success-pop {
    from { opacity: 0; transform: scale(.45) rotate(-18deg); }
    to { opacity: 1; transform: scale(1) rotate(0); }
  }
  .checkout-loader-orbit {
    position: relative; width: 76px; height: 76px; margin: 0 auto;
    display: grid; place-items: center;
  }
  .checkout-loader-orbit > span {
    position: absolute; inset: 0; border-radius: 50%;
    border: 1.5px solid rgba(49,95,209,.2);
    animation: checkout-spin 3s linear infinite;
  }
  .checkout-loader-orbit > span:nth-child(2) { inset: 8px; border-color: rgba(49,95,209,.38); animation-direction: reverse; }
  .checkout-loader-orbit > span:nth-child(3) { inset: 16px; border-style: dashed; border-color: rgba(49,95,209,.48); animation-duration: 5s; }
  .checkout-loader-core {
    width: 38px; height: 38px; display: grid; place-items: center; border-radius: 14px;
    color: #315fd1; background: white; box-shadow: 0 5px 18px rgba(49,95,209,.15);
  }
  .checkout-loading-card {
    width: min(100%, 390px); padding: 34px 28px; text-align: center;
    border: 1px solid rgba(37,55,91,.08); border-radius: 24px;
    background: rgba(255,255,255,.82); box-shadow: 0 24px 70px rgba(34,49,83,.09);
    backdrop-filter: blur(16px); animation: checkout-rise .5s ease both;
  }
  @keyframes checkout-rise {
    from { opacity: 0; transform: translateY(18px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes checkout-card-in {
    from { opacity: 0; transform: translateY(24px) rotateX(4deg) scale(.985); }
    to { opacity: 1; transform: translateY(0) rotateX(0) scale(1); }
  }
  @keyframes checkout-drift {
    0%,100% { transform: translate3d(0,0,0) rotate(0); }
    50% { transform: translate3d(16px,-18px,0) rotate(10deg); }
  }
  @keyframes checkout-float {
    0%,100% { transform: translate3d(0,0,0) rotate(0); }
    50% { transform: translate3d(0,-13px,0) rotate(8deg); }
  }
  @keyframes checkout-shine {
    0%, 35% { left: -35%; opacity: 0; }
    48% { opacity: 1; }
    72%, 100% { left: 125%; opacity: 0; }
  }
  @keyframes checkout-spin { to { transform: rotate(360deg); } }
  .postpay {
    position: fixed;
    inset: 0;
    z-index: 80;
    display: grid;
    place-items: center;
    padding: 2rem 1.25rem;
    background: #12151F;
    color: #F6F5EE;
    overflow: hidden;
  }
  .postpay::before {
    content: '';
    position: absolute;
    width: 38rem;
    height: 38rem;
    border-radius: 9999px;
    background: radial-gradient(circle, rgba(35,87,213,.28), transparent 68%);
    animation: postpay-glow 2.8s ease-in-out infinite;
  }
  .postpay-stage {
    position: relative;
    width: min(100%, 440px);
    text-align: center;
    animation: postpay-in .55s cubic-bezier(.2,.8,.2,1) both;
  }
  .postpay-orbit {
    position: relative;
    width: 148px;
    height: 148px;
    margin: 0 auto 1.75rem;
  }
  .postpay-orbit span {
    position: absolute;
    border-radius: 9999px;
  }
  .postpay-orbit-a,
  .postpay-orbit-b,
  .postpay-orbit-c {
    inset: 0;
    border: 1.5px solid transparent;
  }
  .postpay-orbit-a {
    border-top-color: #2357D5;
    border-right-color: rgba(35,87,213,.35);
    animation: checkout-spin .9s linear infinite;
  }
  .postpay-orbit-b {
    inset: 14px;
    border-bottom-color: #E8B830;
    border-left-color: rgba(232,184,48,.4);
    animation: checkout-spin 1.35s linear infinite reverse;
  }
  .postpay-orbit-c {
    inset: 28px;
    border: 1.5px dashed rgba(246,245,238,.28);
    animation: checkout-spin 6s linear infinite;
  }
  .postpay-core {
    inset: 42px;
    display: grid;
    place-items: center;
    background: #2357D5;
    box-shadow: 0 0 0 8px rgba(35,87,213,.18), 0 16px 40px rgba(35,87,213,.35);
    animation: postpay-core 1.4s ease-in-out infinite;
  }
  .postpay-core.done {
    background: #E8B830;
    color: #12151F;
    box-shadow: 0 0 0 10px rgba(232,184,48,.16), 0 16px 40px rgba(232,184,48,.28);
    animation: postpay-pop .45s cubic-bezier(.2,.9,.2,1.3) both;
  }
  .postpay-kicker {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: .18em;
    text-transform: uppercase;
    color: #E8B830;
  }
  .postpay-title {
    margin-top: .7rem;
    font-size: clamp(28px, 5vw, 40px);
    line-height: 1.05;
    font-weight: 650;
    letter-spacing: -.03em;
  }
  .postpay-steps {
    margin: 1.6rem auto 0;
    width: min(100%, 320px);
    text-align: left;
  }
  .postpay-step {
    display: flex;
    align-items: center;
    gap: .75rem;
    min-height: 2.15rem;
    font-size: 14px;
    color: rgba(246,245,238,.38);
    transition: color .35s ease;
  }
  .postpay-step.active { color: #F6F5EE; }
  .postpay-step.done { color: rgba(246,245,238,.78); }
  .postpay-dot {
    width: 8px;
    height: 8px;
    border-radius: 9999px;
    background: rgba(246,245,238,.22);
    flex: none;
  }
  .postpay-step.active .postpay-dot {
    background: #2357D5;
    box-shadow: 0 0 0 5px rgba(35,87,213,.22);
    animation: postpay-core 1s ease-in-out infinite;
  }
  .postpay-step.done .postpay-dot { background: #E8B830; }
  .postpay-track {
    margin: 1.35rem auto 0;
    width: min(100%, 320px);
    height: 3px;
    border-radius: 9999px;
    background: rgba(246,245,238,.12);
    overflow: hidden;
  }
  .postpay-fill {
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, #2357D5, #E8B830);
    transition: width .7s cubic-bezier(.2,.8,.2,1);
  }
  @keyframes postpay-in {
    from { opacity: 0; transform: translateY(16px) scale(.98); }
    to { opacity: 1; transform: none; }
  }
  @keyframes postpay-glow {
    0%, 100% { transform: scale(.92); opacity: .7; }
    50% { transform: scale(1.06); opacity: 1; }
  }
  @keyframes postpay-core {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.06); }
  }
  @keyframes postpay-pop {
    from { transform: scale(.6); }
    to { transform: scale(1); }
  }
  @media (prefers-reduced-motion: reduce) {
    .checkout-page::before, .checkout-page::after, .checkout-intro, .checkout-card,
    .checkout-floating-orb, .checkout-success, .checkout-success svg, .checkout-loader-orbit > span,
    .checkout-pay-button::after, .checkout-loading-card,
    .postpay::before, .postpay-stage, .postpay-orbit-a, .postpay-orbit-b, .postpay-orbit-c,
    .postpay-core, .postpay-step.active .postpay-dot { animation: none !important; }
    .checkout-card, .checkout-pay-button, .postpay-fill, .postpay-step { transition: none !important; }
  }
  @media (max-width: 640px) {
    .checkout-card { border-radius: 1.15rem; }
    .checkout-card:hover { transform: none; }
  }
`;

const CheckoutPage: React.FC = () => {
  const { session, role, onlineStudent, loading, refresh } = useOnlineAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [promo, setPromo] = useState(() => {
    const queryPromo = searchParams.get('promo');
    if (queryPromo) return queryPromo;
    try {
      return localStorage.getItem('tfe_promo') || '';
    } catch {
      return '';
    }
  });
  const [promoStatus, setPromoStatus] = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle');
  const [settings, setSettings] = useState<CourseSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifiedSuccess, setVerifiedSuccess] = useState(false);
  const [postPayment, setPostPayment] = useState(false);
  const [postStep, setPostStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const postSteps = [
    'Payment received',
    'Enrollment confirmed',
    'Opening your workspace',
  ];

  useEffect(() => {
    document.body.classList.add('portal-light');
    return () => document.body.classList.remove('portal-light');
  }, []);

  useEffect(() => {
    if (!postPayment) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      const jump = window.setTimeout(() => navigate('/student/dashboard'), 400);
      return () => window.clearTimeout(jump);
    }
    const timers = [
      window.setTimeout(() => setPostStep(1), 1050),
      window.setTimeout(() => setPostStep(2), 2200),
      window.setTimeout(() => setPostStep(3), 3350),
      window.setTimeout(() => navigate('/student/dashboard'), 4100),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [postPayment, navigate]);

  useEffect(() => {
    fetchCourseSettings()
      .then((s) => {
        if (s) setSettings(s);
      })
      .catch(() => undefined);
  }, []);

  // Server-side verification when returning from Cashfree checkout (?order_id=...)
  // Never activates enrollment from frontend query params alone!
  useEffect(() => {
    const returnOrderId = searchParams.get('order_id');
    if (!returnOrderId || loading || !session) return;

    let cancelled = false;
    (async () => {
      setVerifying(true);
      setError(null);
      try {
        const res = await invokeVerifyPayment(returnOrderId);
        if (cancelled) return;
        if (res.verified) {
          setVerifiedSuccess(true);
          setPostStep(0);
          setPostPayment(true);
          await refresh();
        } else {
          setError(
            `Payment status is currently "${res.status}". If funds were debited, your enrollment will activate automatically once Cashfree confirms settlement.`
          );
        }
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof Error ? e.message : 'Unable to verify payment right now.'
          );
        }
      } finally {
        if (!cancelled) setVerifying(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams, loading, session, refresh]);

  useEffect(() => {
    const code = promo.trim();
    let cancelled = false;

    if (!code) {
      setPromoStatus('idle');
      return;
    }

    setPromoStatus('checking');
    const t = setTimeout(() => {
      fetchAffiliateByCode(code)
        .then((aff) => {
          if (!cancelled) setPromoStatus(aff ? 'valid' : 'invalid');
        })
        .catch(() => {
          if (!cancelled) setPromoStatus('invalid');
        });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [promo]);

  useEffect(() => {
    if (!loading && !session) {
      const orderId = searchParams.get('order_id');
      const from = orderId
        ? `/course/checkout?order_id=${encodeURIComponent(orderId)}`
        : '/course/checkout';
      navigate('/student/auth', { state: { from } });
    } else if (!loading && session && role && role !== 'online_student') {
      navigate('/earn');
    }
  }, [loading, session, role, navigate, searchParams]);

  const pricePaise =
    settings?.course_price_paise ?? DEFAULT_FINANCIAL_CONFIG.coursePricePaise;
  const gstRate = settings?.gst_rate ?? DEFAULT_FINANCIAL_CONFIG.gstRate;
  const currency = settings?.currency || DEFAULT_FINANCIAL_CONFIG.currency || 'INR';
  const affiliateCommPaise =
    settings?.affiliate_commission_paise ?? DEFAULT_FINANCIAL_CONFIG.affiliateCommissionPaise;

  const breakdown = calculateEnrollmentDistribution(
    {
      coursePricePaise: pricePaise,
      gstRate,
      gatewayFeeRate:
        settings?.gateway_fee_rate ?? DEFAULT_FINANCIAL_CONFIG.gatewayFeeRate,
      gatewayGstRate:
        settings?.gateway_gst_rate ?? DEFAULT_FINANCIAL_CONFIG.gatewayGstRate,
      affiliateCommissionPaise: affiliateCommPaise,
      currency,
    },
    promoStatus === 'valid'
  );

  const pay = async () => {
    if (!onlineStudent) {
      setError('Student profile not ready. Please log in again.');
      return;
    }
    if (onlineStudent.is_paid) {
      navigate('/student/dashboard');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      // Server-side order creation: price, GST, and affiliate split are computed strictly on the backend.
      const order = await invokeCreateOrder(promoStatus === 'valid' ? promo.trim() : undefined);
      if (!order.payment_session_id) {
        throw new Error('Checkout session could not be created. Please try again.');
      }

      await loadCashfreeSdk();
      if (typeof window.Cashfree !== 'function') {
        throw new Error('Cashfree checkout failed to initialize.');
      }

      const mode =
        String(import.meta.env.VITE_CASHFREE_MODE || 'sandbox').toLowerCase() === 'production'
          ? 'production'
          : 'sandbox';
      const cashfree = window.Cashfree({ mode });
      await cashfree.checkout({
        paymentSessionId: order.payment_session_id,
        redirectTarget: '_self',
      });
    } catch (err) {
      setPostPayment(false);
      setError(err instanceof Error ? err.message : 'Unable to start secure payment.');
      setBusy(false);
    }
  };

  if (postPayment) {
    const fill = ['18%', '52%', '84%', '100%'][postStep] ?? '18%';
    return (
      <div className="postpay" role="status" aria-live="polite">
        <style>{checkoutStyles}</style>
        <div className="postpay-stage">
          <div className="postpay-orbit" aria-hidden="true">
            <span className="postpay-orbit-a" />
            <span className="postpay-orbit-b" />
            <span className="postpay-orbit-c" />
            <span className={`postpay-core ${postStep >= 3 ? 'done' : ''}`}>
              {postStep >= 3 ? (
                <CheckCircle2 className="h-7 w-7" />
              ) : (
                <Lock className="h-5 w-5 text-white" />
              )}
            </span>
          </div>
          <p className="postpay-kicker">Skilvyn TechSphere</p>
          <h1 className="postpay-title">Setting up your enrollment</h1>
          <ol className="postpay-steps">
            {postSteps.map((label, index) => (
              <li
                key={label}
                className={`postpay-step ${
                  postStep > index ? 'done' : postStep === index ? 'active' : ''
                }`}
              >
                <span className="postpay-dot" />
                {label}
              </li>
            ))}
          </ol>
          <div className="postpay-track" aria-hidden="true">
            <div className="postpay-fill" style={{ width: fill }} />
          </div>
        </div>
      </div>
    );
  }

  if (loading || verifying) {
    return (
      <div className="checkout-page min-h-screen flex items-center justify-center px-5 text-[14px] text-skilvyn-slate">
        <style>{checkoutStyles}</style>
        <div className="checkout-loading-card">
          <div className="checkout-loader-orbit">
            <span />
            <span />
            <span />
            <div className="checkout-loader-core"><Lock className="h-5 w-5" /></div>
          </div>
          <p className="mt-6 text-[16px] font-semibold text-skilvyn-navy">
            {verifying ? 'Confirming your payment' : 'Preparing your checkout'}
          </p>
          <p className="mt-1 text-[13px] text-skilvyn-slate">
            {verifying
              ? 'Cashfree is being checked securely. Please keep this page open.'
              : 'Getting your secure enrollment page ready…'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page min-h-screen text-skilvyn-navy antialiased">
      <style>{checkoutStyles}</style>
      <span aria-hidden="true" className="checkout-floating-orb h-14 w-14 right-[9%] top-32 hidden sm:block" />
      <span aria-hidden="true" className="checkout-floating-orb h-7 w-7 left-[8%] top-[58%] hidden sm:block" style={{ animationDelay: '1.7s' }} />
      <span aria-hidden="true" className="checkout-floating-orb h-10 w-10 right-[13%] bottom-24 hidden sm:block" style={{ animationDelay: '3.1s' }} />
      <header className="checkout-header border-b">
        <div className="max-w-[960px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="h-7 flex items-center">
            <SkilvynLogo variant="light" />
          </Link>
          <Link
            to="/online-learning"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-skilvyn-slate hover:text-skilvyn-navy"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            TechSphere Overview
          </Link>
        </div>
      </header>

      <main className="checkout-main relative max-w-[600px] mx-auto px-4 sm:px-6 py-9 sm:py-14">
        <div className="checkout-intro mb-7 sm:mb-9">
          <div className="inline-flex items-center gap-2 rounded-full border border-skilvyn-blue/15 bg-white/70 px-3 py-1.5 text-[11px] font-semibold tracking-[0.08em] text-skilvyn-blue shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-skilvyn-success shadow-[0_0_0_4px_rgba(35,150,105,.10)]" />
            SECURE ENROLLMENT
          </div>
          <h1 className="mt-4 text-[32px] sm:text-[40px] font-bold tracking-[-0.04em] text-skilvyn-navy leading-[1.08]">
            Your next chapter
            <span className="block text-skilvyn-blue">starts here.</span>
          </h1>
          <p className="mt-3 max-w-[480px] text-[14px] sm:text-[15px] leading-relaxed text-skilvyn-slate">
            Complete your enrollment in Skilvyn TechSphere. Your course access activates after your payment is verified.
          </p>
        </div>

        {verifiedSuccess && (
          <div className="checkout-success mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/95 p-5 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-[14px] font-semibold text-emerald-900">
                Payment verified &amp; enrollment confirmed
              </p>
              <p className="mt-1 text-[13px] text-emerald-800">
                Your student workspace is now active. Welcome to Skilvyn TechSphere.
              </p>
              <Link
                to="/student/dashboard"
                className="mt-3 inline-block text-[13px] font-semibold text-skilvyn-blue hover:underline"
              >
                Open Student Dashboard →
              </Link>
            </div>
          </div>
        )}

        {/* Transparent GST-inclusive pricing summary */}
        <div className="checkout-card p-5 sm:p-7">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-bold text-skilvyn-navy">Enrollment summary</h2>
              <p className="mt-1 text-[12px] text-skilvyn-slate">Review your course fee before continuing</p>
            </div>
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-skilvyn-blue/10 bg-skilvyn-blue/5 text-[20px] shadow-[inset_0_1px_0_rgba(255,255,255,.9)]" aria-hidden="true">
              ✦
            </div>
          </div>
          <dl className="divide-y divide-skilvyn-border text-[13.5px] tabular-nums">
            <div className="pb-3 flex justify-between">
              <dt className="text-skilvyn-slate">Course Fee (before GST)</dt>
              <dd className="text-skilvyn-navy">
                {formatINRPrecise(breakdown.amountBeforeGstPaise, currency)}
              </dd>
            </div>
            <div className="py-3 flex justify-between">
              <dt className="text-skilvyn-slate">
                GST ({Math.round(gstRate * 100)}% included)
              </dt>
              <dd className="text-skilvyn-navy">
                {formatINRPrecise(breakdown.gstAmountPaise, currency)}
              </dd>
            </div>
            <div className="checkout-price-panel mt-2 px-4 py-4 flex items-center justify-between gap-3">
              <div>
                <dt className="text-[12px] font-semibold text-skilvyn-slate">Total payable</dt>
                <dd className="mt-0.5 text-[11px] text-skilvyn-slate">Inclusive of applicable GST</dd>
              </div>
              <dd className="text-[25px] sm:text-[28px] font-bold tracking-[-0.035em] text-skilvyn-navy">
                {formatINRPrecise(breakdown.grossAmountPaise, currency)}
              </dd>
            </div>
          </dl>

          <div className="mt-6 pt-5 border-t border-skilvyn-border">
            <label
              htmlFor="checkout-promo"
              className="block text-[12px] font-semibold text-skilvyn-navy"
            >
              Partner Referral / Promo Code (optional)
            </label>
            <input
              id="checkout-promo"
              value={promo}
              onChange={(e) => setPromo(e.target.value.toUpperCase())}
              placeholder="Enter partner code"
              className="mt-2 w-full h-11 rounded-xl border border-skilvyn-border bg-white px-4 text-[13.5px] text-skilvyn-navy outline-none transition-all focus:border-skilvyn-blue focus:ring-4 focus:ring-skilvyn-blue/10"
            />
            {promo.trim() && (
              <p
                className={`mt-1.5 text-[12px] ${
                  promoStatus === 'valid'
                    ? 'text-skilvyn-success'
                    : promoStatus === 'invalid'
                    ? 'text-skilvyn-warning'
                    : 'text-skilvyn-slate'
                }`}
              >
                {promoStatus === 'valid'
                  ? `Verified partner code applied (${formatINRPrecise(affiliateCommPaise, currency)} partner attribution).`
                  : promoStatus === 'invalid'
                  ? 'This code could not be verified. You can continue without partner attribution.'
                  : 'Checking your code…'}
              </p>
            )}
          </div>

          {onlineStudent?.is_paid ? (
            <Link
              to="/student/dashboard"
              className="mt-6 flex w-full h-11 items-center justify-center rounded-lg bg-skilvyn-success text-[14px] font-semibold text-white"
            >
              Already Enrolled — Open Student Dashboard
            </Link>
          ) : (
            <button
              type="button"
              disabled={
                busy ||
                (!!promo.trim() && promoStatus !== 'valid' && promoStatus !== 'invalid')
              }
              onClick={pay}
              className="checkout-pay-button mt-6 flex w-full items-center justify-center gap-2.5 px-5 text-[14px] font-semibold text-white disabled:opacity-60"
            >
              {busy ? (
                <>
                  <span className="h-4 w-4 rounded-full border-2 border-white/35 border-t-white animate-spin" />
                  Unlocking enrollment…
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Pay {formatINRPrecise(breakdown.grossAmountPaise, currency)} via Cashfree
                </>
              )}
            </button>
          )}

          {error && (
            <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] leading-relaxed text-rose-800">
              {error}
            </p>
          )}

          <div className="mt-5 flex flex-col items-center gap-2 text-center">
            <p className="max-w-[390px] rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] leading-relaxed text-amber-900">
              <strong>No refund at any point.</strong> By enrolling you accept our{' '}
              <Link
                to="/legal?tab=refund"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline"
              >
                No Refund Policy
              </Link>{' '}
              and{' '}
              <Link
                to="/legal?tab=techsphere"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline"
              >
                Terms
              </Link>
              .
            </p>
            <p className="max-w-[390px] text-[11px] leading-relaxed text-skilvyn-slate/80">
              Secured by Cashfree Payments. Enrollment activates only after server-side payment verification.
            </p>
          </div>
        </div>
        <div className="max-w-[1180px] mx-auto px-5 pb-10 flex justify-center">
          <ContactLinks />
        </div>
      </main>
    </div>
  );
};

export default CheckoutPage;
