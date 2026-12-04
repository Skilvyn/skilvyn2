// ============================================================
// FILE: src/pages/LoginPage.tsx
// ============================================================

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { signIn } from '../services/authService';
import { useAuth } from '../contexts/AuthContext';
import {
  Cpu,
  User,
  School,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle,
  Loader2,
  AlertTriangle,
  ShieldCheck,
  Sparkles,
  Activity,
  LockKeyhole,
  Fingerprint,
} from 'lucide-react';

// ============================================================
// TYPES
// ============================================================

type UserType = 'student' | 'school';
type AuthStatus = 'idle' | 'processing' | 'success' | 'error';
type ElectricityLevel = 'idle' | 'active' | 'surge' | 'short';

// ============================================================
// SMALL HELPERS
// ============================================================

const useInterval = (callback: () => void, delay: number | null) => {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (delay === null) return;

    const id = window.setInterval(() => {
      savedCallback.current();
    }, delay);

    return () => window.clearInterval(id);
  }, [delay]);
};

// ============================================================
// BACKGROUND
// ============================================================

const BackgroundCircuit: React.FC<{
  active: boolean;
  error: boolean;
}> = ({ active, error }) => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Main ambient glow */}
      <motion.div
        className="absolute w-[520px] h-[520px] rounded-full blur-[130px]"
        style={{
          background: error
            ? 'rgba(239,68,68,0.10)'
            : 'rgba(37,99,235,0.12)',
          left: '50%',
          top: '50%',
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          scale: active ? [1, 1.12, 1] : [1, 1.04, 1],
          opacity: active ? [0.55, 0.8, 0.55] : [0.45, 0.6, 0.45],
        }}
        transition={{
          duration: active ? 1.8 : 5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* Fine grid */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage: `
            linear-gradient(rgba(96,165,250,0.8) 1px, transparent 1px),
            linear-gradient(90deg, rgba(96,165,250,0.8) 1px, transparent 1px)
          `,
          backgroundSize: '48px 48px',
        }}
      />

      {/* Radial fade */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, transparent 0%, rgba(5,10,20,0.15) 45%, rgba(5,10,20,0.95) 100%)',
        }}
      />

      {/* Animated circuit lines */}
      <svg
        className="absolute inset-0 w-full h-full opacity-40"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="blueTrace" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0" />
            <stop offset="45%" stopColor="#60A5FA" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="verticalTrace" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0" />
            <stop offset="50%" stopColor="#60A5FA" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M0 180 H180 V250 H300"
          fill="none"
          stroke="url(#blueTrace)"
          strokeWidth="1"
          strokeDasharray="5 9"
        />

        <path
          d="M1440 180 H1260 V250 H1140"
          fill="none"
          stroke="url(#blueTrace)"
          strokeWidth="1"
          strokeDasharray="5 9"
        />

        <path
          d="M0 720 H180 V650 H300"
          fill="none"
          stroke="url(#blueTrace)"
          strokeWidth="1"
          strokeDasharray="5 9"
        />

        <path
          d="M1440 720 H1260 V650 H1140"
          fill="none"
          stroke="url(#blueTrace)"
          strokeWidth="1"
          strokeDasharray="5 9"
        />

        <path
          d="M240 0 V130 H330"
          fill="none"
          stroke="url(#verticalTrace)"
          strokeWidth="1"
          strokeDasharray="4 8"
        />

        <path
          d="M1200 0 V130 H1110"
          fill="none"
          stroke="url(#verticalTrace)"
          strokeWidth="1"
          strokeDasharray="4 8"
        />

        <path
          d="M240 900 V770 H330"
          fill="none"
          stroke="url(#verticalTrace)"
          strokeWidth="1"
          strokeDasharray="4 8"
        />

        <path
          d="M1200 900 V770 H1110"
          fill="none"
          stroke="url(#verticalTrace)"
          strokeWidth="1"
          strokeDasharray="4 8"
        />

        {[180, 1260].map((x, index) => (
          <motion.circle
            key={`top-node-${index}`}
            cx={x}
            cy="180"
            r="3"
            fill="#60A5FA"
            animate={{
              opacity: [0.15, 0.8, 0.15],
              r: [2, 4, 2],
            }}
            transition={{
              duration: 2.4 + index * 0.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}

        {[180, 1260].map((x, index) => (
          <motion.circle
            key={`bottom-node-${index}`}
            cx={x}
            cy="720"
            r="3"
            fill="#60A5FA"
            animate={{
              opacity: [0.1, 0.7, 0.1],
              r: [2, 4, 2],
            }}
            transition={{
              duration: 2.8 + index * 0.4,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </svg>

      {/* Floating light streaks */}
      <motion.div
        className="absolute left-[8%] top-[28%] w-24 h-px bg-gradient-to-r from-transparent via-blue-400/30 to-transparent"
        animate={{ x: [0, 80, 0], opacity: [0, 1, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div
        className="absolute right-[7%] bottom-[30%] w-28 h-px bg-gradient-to-r from-transparent via-blue-400/30 to-transparent"
        animate={{ x: [0, -90, 0], opacity: [0, 1, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      />
    </div>
  );
};

// ============================================================
// STATUS ORB
// ============================================================

const StatusOrb: React.FC<{
  status: AuthStatus;
  electricityLevel: ElectricityLevel;
  error: boolean;
}> = ({ status, electricityLevel, error }) => {
  const isProcessing = status === 'processing';
  const isSuccess = status === 'success';
  const isSurge = electricityLevel === 'surge';

  return (
    <div className="relative w-12 h-12 shrink-0">
      <motion.div
        className={`absolute inset-0 rounded-2xl border ${
          error
            ? 'border-red-400/40 bg-red-500/10'
            : isSuccess
            ? 'border-emerald-400/40 bg-emerald-500/10'
            : 'border-blue-400/40 bg-blue-500/10'
        }`}
        animate={{
          rotate: [0, 90, 180, 270, 360],
        }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: 'linear',
        }}
      />

      <motion.div
        className={`absolute inset-2 rounded-xl flex items-center justify-center ${
          error
            ? 'bg-red-500/15 text-red-400'
            : isSuccess
            ? 'bg-emerald-500/15 text-emerald-400'
            : 'bg-blue-500/15 text-blue-400'
        }`}
        animate={{
          scale: isProcessing || isSurge ? [1, 1.08, 1] : 1,
        }}
        transition={{
          duration: 1,
          repeat: isProcessing || isSurge ? Infinity : 0,
        }}
      >
        {error ? (
          <AlertTriangle size={18} />
        ) : isSuccess ? (
          <CheckCircle size={18} />
        ) : isProcessing ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <Cpu size={19} />
        )}
      </motion.div>
    </div>
  );
};

// ============================================================
// MAIN COMPONENT
// ============================================================

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { session, portalRole } = useAuth();

  const [userType, setUserType] = useState<UserType>('student');
  const [status, setStatus] = useState<AuthStatus>('idle');
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [showSuccess, setShowSuccess] = useState(false);
  const [showShortCircuit, setShowShortCircuit] = useState(false);
  const [electricityLevel, setElectricityLevel] =
    useState<ElectricityLevel>('idle');

  const [pinGlow, setPinGlow] = useState<Record<string, boolean>>({});

  // ----------------------------------------------------------
  // Mouse tilt
  // ----------------------------------------------------------

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, {
    stiffness: 120,
    damping: 22,
    mass: 0.5,
  });

  const smoothY = useSpring(mouseY, {
    stiffness: 120,
    damping: 22,
    mass: 0.5,
  });

  const rotateX = useTransform(smoothY, [-1, 1], [3.5, -3.5]);
  const rotateY = useTransform(smoothX, [-1, 1], [-4, 4]);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();

    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;

    mouseX.set(x * 2);
    mouseY.set(y * 2);
  };

  const resetMouse = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // ----------------------------------------------------------
  // Idle pin activity
  // ----------------------------------------------------------

  useInterval(
    () => {
      if (status !== 'idle' || showShortCircuit) return;

      const sides = ['top', 'bottom', 'left', 'right'];
      const side = sides[Math.floor(Math.random() * sides.length)];
      const max = side === 'top' || side === 'bottom' ? 14 : 10;
      const index = Math.floor(Math.random() * max);
      const key = `${side}-${index}`;

      setPinGlow((prev) => ({
        ...prev,
        [key]: true,
      }));

      window.setTimeout(() => {
        setPinGlow((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }, 380);
    },
    status === 'idle' && !showShortCircuit ? 950 : null
  );

  // ----------------------------------------------------------
  // Form
  // ----------------------------------------------------------

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (status === 'error') {
      setStatus('idle');
      setShowShortCircuit(false);
      setElectricityLevel('idle');
    }
  };

  const isFormValid = () => {
    return (
      formData.email.trim().length > 0 &&
      formData.password.trim().length > 0
    );
  };

  // ----------------------------------------------------------
  // Electrical animation
  // ----------------------------------------------------------

  const triggerSurge = (isWrong: boolean) => {
    setPinGlow({});

    window.setTimeout(() => {
      const allPins: string[] = [];

      for (let i = 0; i < 14; i++) {
        allPins.push(`top-${i}`);
        allPins.push(`bottom-${i}`);
      }

      for (let i = 0; i < 10; i++) {
        allPins.push(`left-${i}`);
        allPins.push(`right-${i}`);
      }

      const flash: Record<string, boolean> = {};

      allPins.forEach((pin) => {
        flash[pin] = true;
      });

      setPinGlow(flash);
      setElectricityLevel('active');
    }, 80);

    window.setTimeout(() => {
      const allPins: string[] = [];

      for (let i = 0; i < 14; i++) {
        allPins.push(`top-${i}`);
        allPins.push(`bottom-${i}`);
      }

      for (let i = 0; i < 10; i++) {
        allPins.push(`left-${i}`);
        allPins.push(`right-${i}`);
      }

      const surge: Record<string, boolean> = {};

      allPins.forEach((pin) => {
        surge[pin] = true;
      });

      setPinGlow(surge);
      setElectricityLevel('surge');

      if (isWrong) {
        window.setTimeout(() => {
          setElectricityLevel('short');
          setShowShortCircuit(true);

          let flickerCount = 0;

          const flicker = window.setInterval(() => {
            if (flickerCount > 8) {
              window.clearInterval(flicker);

              window.setTimeout(() => {
                setStatus('idle');
                setShowShortCircuit(false);
                setElectricityLevel('idle');
                setPinGlow({});
              }, 1200);

              return;
            }

            const randomPin = `top-${Math.floor(Math.random() * 14)}`;

            setPinGlow((prev) => {
              const next = { ...prev };

              if (next[randomPin]) {
                delete next[randomPin];
              } else {
                next[randomPin] = true;
              }

              return next;
            });

            flickerCount++;
          }, 120);
        }, 650);
      } else {
        window.setTimeout(() => {
          setStatus('success');
          setShowSuccess(true);
          setElectricityLevel('idle');

          window.setTimeout(() => {
            navigate(userType === 'student' ? '/student' : '/school');

            setStatus('idle');
            setShowSuccess(false);
            setPinGlow({});
          }, 1200);
        }, 850);
      }
    }, 330);
  };

  useEffect(() => {
    if (session && portalRole) {
      navigate(portalRole === 'student' ? '/student' : '/school', { replace: true });
    }
  }, [session, portalRole, navigate]);

  // ----------------------------------------------------------
  // Auth
  // ----------------------------------------------------------

  const handleAuth = async () => {
    if (status === 'processing' || !isFormValid()) return;

    setStatus('processing');
    setShowSuccess(false);
    setShowShortCircuit(false);
    setElectricityLevel('idle');

    const { error } = await signIn(formData.email, formData.password, userType);

    if (error) {
      triggerSurge(true);
      return;
    }

    triggerSurge(false);
  };

  // ----------------------------------------------------------
  // Pin renderer
  // ----------------------------------------------------------

  const renderPins = (
    side: 'top' | 'bottom' | 'left' | 'right'
  ) => {
    const count = side === 'top' || side === 'bottom' ? 14 : 10;

    return Array.from({ length: count }).map((_, i) => {
      const key = `${side}-${i}`;
      const active = Boolean(pinGlow[key]);

      const base =
        side === 'top' || side === 'bottom'
          ? 'w-1.5 h-4'
          : 'w-4 h-1.5';

      const position =
        side === 'top'
          ? 'absolute -top-3 left-1/2 -translate-x-1/2 flex gap-1.5'
          : side === 'bottom'
          ? 'absolute -bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5'
          : side === 'left'
          ? 'absolute -left-3 top-1/2 -translate-y-1/2 flex flex-col gap-1.5'
          : 'absolute -right-3 top-1/2 -translate-y-1/2 flex flex-col gap-1.5';

      if (i === 0) {
        return (
          <div key={`${side}-wrapper`} className={position}>
            <motion.div
              key={key}
              className={`${base} rounded-sm ${
                showShortCircuit
                  ? 'bg-red-500 shadow-[0_0_18px_rgba(239,68,68,0.9)]'
                  : active
                  ? 'bg-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.9)]'
                  : 'bg-[#1E2E56]'
              }`}
              animate={{
                opacity:
                  showShortCircuit || active || electricityLevel === 'surge'
                    ? [0.55, 1, 0.55]
                    : 0.42,
              }}
              transition={{
                duration: showShortCircuit ? 0.12 : 0.7,
                repeat: showShortCircuit || active ? Infinity : 0,
              }}
            />

            {Array.from({ length: count - 1 }).map((__, j) => {
              const pinKey = `${side}-${j + 1}`;
              const pinActive = Boolean(pinGlow[pinKey]);

              return (
                <motion.div
                  key={pinKey}
                  className={`${base} rounded-sm ${
                    showShortCircuit
                      ? 'bg-red-500 shadow-[0_0_18px_rgba(239,68,68,0.9)]'
                      : pinActive
                      ? 'bg-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.9)]'
                      : electricityLevel === 'surge'
                      ? 'bg-blue-300/50'
                      : 'bg-[#1E2E56]'
                  }`}
                  animate={{
                    opacity:
                      showShortCircuit ||
                      pinActive ||
                      electricityLevel === 'surge'
                        ? 0.9
                        : 0.42,
                  }}
                  transition={{ duration: 0.12 }}
                />
              );
            })}
          </div>
        );
      }

      return null;
    });
  };

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <main
      className="relative min-h-screen overflow-hidden bg-[#050A14] text-white flex items-center justify-center px-4 py-24 sm:px-6"
      onMouseMove={handleMouseMove}
      onMouseLeave={resetMouse}
    >
      <BackgroundCircuit
        active={electricityLevel === 'surge'}
        error={showShortCircuit}
      />

      {/* Top atmospheric line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-500/30 to-transparent" />

      {/* Decorative floating labels */}
      <motion.div
        className="hidden lg:flex absolute left-[8%] top-[22%] items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-blue-300/25"
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <Activity size={12} />
        {/* Learning Network */}
      </motion.div>

      <motion.div
        className="hidden lg:flex absolute right-[8%] bottom-[22%] items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-blue-300/25"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <ShieldCheck size={12} />
        {/* Secure Access */}
      </motion.div>

      {/* ======================================================
          CARD
      ====================================================== */}

      <motion.div
        style={{
          rotateX,
          rotateY,
          transformPerspective: 1200,
        }}
        initial={{ opacity: 0, y: 25, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          duration: 0.85,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="relative z-10 w-full max-w-[470px]"
      >
        {/* Back depth layer */}
        <motion.div
          className="absolute inset-x-5 -bottom-4 h-full rounded-[28px] border border-blue-500/10 bg-[#07101F]/70"
          animate={{
            y: [0, 3, 0],
          }}
          transition={{
            duration: 5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        {/* Glow behind card */}
        <div
          className={`absolute -inset-8 rounded-[40px] blur-3xl pointer-events-none transition-all duration-700 ${
            showShortCircuit
              ? 'bg-red-500/15'
              : electricityLevel === 'surge'
              ? 'bg-blue-400/20'
              : 'bg-blue-600/10'
          }`}
        />

        {/* Main card */}
        <motion.div
          className={`relative rounded-[28px] border bg-gradient-to-br from-[#0C1422] via-[#080F1C] to-[#050A14] p-5 sm:p-7 shadow-[0_30px_100px_rgba(0,0,0,0.45)] ${
            showShortCircuit
              ? 'border-red-500/60'
              : electricityLevel === 'surge'
              ? 'border-blue-400/60'
              : 'border-[#1E2E56]/60'
          }`}
          animate={{
            boxShadow: showShortCircuit
              ? '0 0 80px rgba(239,68,68,0.20), 0 30px 100px rgba(0,0,0,0.5)'
              : electricityLevel === 'surge'
              ? '0 0 80px rgba(37,99,235,0.20), 0 30px 100px rgba(0,0,0,0.5)'
              : '0 30px 100px rgba(0,0,0,0.45)',
          }}
          transition={{ duration: 0.4 }}
        >
          {/* Inner glass sheen */}
          <div className="absolute inset-[1px] rounded-[27px] bg-gradient-to-br from-white/[0.035] via-transparent to-blue-500/[0.025] pointer-events-none" />

          {/* Pins */}
          {renderPins('top')}
          {renderPins('bottom')}
          {renderPins('left')}
          {renderPins('right')}

          {/* Surge wash */}
          <AnimatePresence>
            {electricityLevel === 'surge' && !showShortCircuit && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: [0.03, 0.10, 0.03] }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.9,
                  repeat: Infinity,
                }}
                className="absolute inset-0 rounded-[28px] bg-blue-500 pointer-events-none"
              />
            )}
          </AnimatePresence>

          <div className="relative z-10">
            {/* ================================================
                HEADER
            ================================================= */}

            <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/[0.06]">
              <div className="flex items-center gap-3">
                <StatusOrb
                  status={status}
                  electricityLevel={electricityLevel}
                  error={showShortCircuit}
                />

                <div>
                  <div className="flex items-center gap-2">
                    {/* <span className="text-xl font-semibold tracking-tight">
                      Skilvyn
                    </span> */}

                    <Sparkles
                      size={13}
                      className="text-blue-400/70"
                    />
                  </div>

                  {/* <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-[#4A5A7A]">
                    Learning Platform
                  </p> */}
                </div>
              </div>

              <div className="text-right">
                <div className="flex items-center justify-end gap-2">
                  <motion.span
                    className={`w-1.5 h-1.5 rounded-full ${
                      showShortCircuit
                        ? 'bg-red-400'
                        : status === 'processing'
                        ? 'bg-amber-400'
                        : status === 'success'
                        ? 'bg-emerald-400'
                        : 'bg-blue-400'
                    }`}
                    animate={{
                      opacity:
                        status === 'idle'
                          ? [0.35, 1, 0.35]
                          : 1,
                      scale:
                        status === 'processing'
                          ? [1, 1.4, 1]
                          : 1,
                    }}
                    transition={{
                      duration: status === 'processing' ? 0.7 : 2,
                      repeat: Infinity,
                    }}
                  />

                  <span className="font-mono text-[9px] tracking-[0.16em] text-[#4A5A7A]">
                    {showShortCircuit
                      ? 'AUTH ERROR'
                      : status === 'processing'
                      ? 'VERIFYING'
                      : status === 'success'
                      ? 'AUTHENTICATED'
                      : electricityLevel === 'surge'
                      ? 'SECURE'
                      : ''}
                  </span>
                </div>

                {/* <div className="mt-1 flex items-center justify-end gap-1 text-[9px] text-[#33415F]">
                  <LockKeyhole size={9} />
                  Protected
                </div> */}
              </div>
            </div>

            {/* ================================================
                INTRO
            ================================================= */}

            <div className="pt-6">
              <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight">
                Welcome back.
              </h1>

              {/* <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#71809A]">
                Sign in to continue your learning journey and access your
                Skilvyn workspace.
              </p> */}
            </div>

            {/* ================================================
                USER TYPE
            ================================================= */}

            <div className="mt-6 rounded-2xl border border-[#1E2E56]/50 bg-[#050A14]/70 p-1.5">
              <div className="grid grid-cols-2 gap-1">
                {(['student', 'school'] as const).map((type) => {
                  const selected = userType === type;

                  return (
                    <button
                      key={type}
                      type="button"
                      disabled={status === 'processing'}
                      onClick={() => {
                        if (status !== 'processing') {
                          setUserType(type);
                          setStatus('idle');
                          setShowShortCircuit(false);
                          setElectricityLevel('idle');
                        }
                      }}
                      className={`relative rounded-xl px-3 py-3 text-sm font-medium transition-all disabled:cursor-not-allowed ${
                        selected
                          ? 'text-white'
                          : 'text-[#596780] hover:text-[#A9B5C8]'
                      }`}
                    >
                      {selected && (
                        <motion.div
                          layoutId="login-user-type"
                          className="absolute inset-0 rounded-xl bg-[#2563EB]"
                          transition={{
                            type: 'spring',
                            stiffness: 400,
                            damping: 30,
                          }}
                        />
                      )}

                      <span className="relative z-10 flex items-center justify-center gap-2">
                        {type === 'student' ? (
                          <User size={15} />
                        ) : (
                          <School size={15} />
                        )}

                        {type === 'student' ? 'Student' : 'School'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ================================================
                FORM
            ================================================= */}

            <div className="mt-6 space-y-4">
              {/* ID */}
              <div>
                <label className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.13em] text-[#66748C]">
                  <span>
                    {userType === 'student'
                      ? 'Student ID / Roll No.'
                      : 'School ID / Username'}
                  </span>

                  <Fingerprint
                    size={13}
                    className="text-[#33415F]"
                  />
                </label>

                <motion.div
                  whileFocus={{ scale: 1.01 }}
                  className="relative"
                >
                  <input
                    type="text"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={status === 'processing'}
                    placeholder={
                      userType === 'student'
                        ? 'e.g. S-2025-001'
                        : 'e.g. school-admin'
                    }
                    className="w-full rounded-xl border border-[#1E2E56]/70 bg-[#050A14]/80 px-4 py-3.5 text-sm text-white outline-none placeholder:text-[#33415F] transition-all focus:border-blue-500/70 focus:bg-[#07101D] focus:ring-4 focus:ring-blue-500/[0.08] disabled:opacity-50"
                  />

                  <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-[#33415F]">
                    <User size={16} />
                  </div>
                </motion.div>
              </div>

              {/* Password */}
              <div>
                <label className="mb-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.13em] text-[#66748C]">
                  <span>Password</span>

                  <LockKeyhole
                    size={13}
                    className="text-[#33415F]"
                  />
                </label>

                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    disabled={status === 'processing'}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-[#1E2E56]/70 bg-[#050A14]/80 px-4 py-3.5 pr-12 text-sm text-white outline-none placeholder:text-[#33415F] transition-all focus:border-blue-500/70 focus:bg-[#07101D] focus:ring-4 focus:ring-blue-500/[0.08] disabled:opacity-50"
                  />

                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? 'Hide password'
                        : 'Show password'
                    }
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[#46556F] transition hover:bg-white/[0.04] hover:text-white"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {showPassword ? (
                        <motion.span
                          key="hide"
                          initial={{ opacity: 0, scale: 0.7 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.7 }}
                        >
                          <EyeOff size={17} />
                        </motion.span>
                      ) : (
                        <motion.span
                          key="show"
                          initial={{ opacity: 0, scale: 0.7 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.7 }}
                        >
                          <Eye size={17} />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                </div>
              </div>
            </div>

            {/* ================================================
                LOGIN BUTTON
            ================================================= */}

            <motion.button
              type="button"
              onClick={handleAuth}
              disabled={!isFormValid() || status === 'processing'}
              whileHover={
                isFormValid() && status !== 'processing'
                  ? { y: -2 }
                  : undefined
              }
              whileTap={
                isFormValid() && status !== 'processing'
                  ? { scale: 0.985 }
                  : undefined
              }
              className={`relative mt-6 w-full overflow-hidden rounded-xl py-3.5 font-medium transition-all ${
                isFormValid() && status !== 'processing'
                  ? 'bg-[#2563EB] text-white shadow-[0_12px_30px_rgba(37,99,235,0.22)] hover:bg-[#3473EF] hover:shadow-[0_16px_40px_rgba(37,99,235,0.28)]'
                  : 'cursor-not-allowed bg-[#162039] text-[#53617A]'
              }`}
            >
              {/* Button sheen */}
              {isFormValid() && status !== 'processing' && (
                <motion.div
                  className="absolute inset-y-0 -left-1/2 w-1/3 skew-x-[-20deg] bg-white/10"
                  animate={{ left: ['-40%', '140%'] }}
                  transition={{
                    duration: 3.2,
                    repeat: Infinity,
                    repeatDelay: 2.5,
                    ease: 'easeInOut',
                  }}
                />
              )}

              <span className="relative z-10 flex items-center justify-center gap-2">
                {status === 'processing' ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>Verifying access</span>
                  </>
                ) : status === 'success' ? (
                  <>
                    <CheckCircle size={18} />
                    <span>Access granted</span>
                  </>
                ) : (
                  <>
                    <span>Continue to Skilvyn</span>
                    <ArrowRight
                      size={17}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </>
                )}
              </span>
            </motion.button>

            {/* ================================================
                STATUS MESSAGES
            ================================================= */}

            <AnimatePresence mode="wait">
              {showSuccess && (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, height: 0, y: -6 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 overflow-hidden"
                >
                  <div className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] px-4 py-3 text-sm text-emerald-400">
                    <CheckCircle size={17} />
                    <div>
                      {/* <div className="font-medium">
                        Authentication successful
                      </div> */}
                      {/* <div className="mt-0.5 text-xs text-emerald-400/60">
                        Opening your workspace...
                      </div> */}
                    </div>
                  </div>
                </motion.div>
              )}

              {showShortCircuit && (
                <motion.div
                  key="error"
                  initial={{ opacity: 0, height: 0, y: -6 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 overflow-hidden"
                >
                  <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.07] px-4 py-3 text-sm text-red-400">
                    <AlertTriangle size={17} />
                    <div>
                      <div className="font-medium">
                        Authentication failed
                      </div>
                      <div className="mt-0.5 text-xs text-red-400/60">
                        Please check your credentials and try again.
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Processing line */}
            <AnimatePresence>
              {status === 'processing' && !showShortCircuit && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="mt-4"
                >
                  <div className="h-[2px] overflow-hidden rounded-full bg-[#17223A]">
                    <motion.div
                      className="h-full w-1/3 rounded-full bg-blue-400"
                      animate={{
                        x: ['-120%', '420%'],
                      }}
                      transition={{
                        duration: 1.1,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ================================================
                FOOTNOTE
            ================================================= */}

            <div className="mt-7 flex items-start gap-3 border-t border-white/[0.05] pt-5">
              <ShieldCheck
                size={15}
                className="mt-0.5 shrink-0 text-blue-400/50"
              />

              <p className="text-[10px] leading-relaxed text-[#46536A]">
                Login credentials are shared by your school or Skilvyn admin (for example
                via WhatsApp). Use your Student ID / Roll No. or School ID with the
                password provided to you. There is no self sign-up.
              </p>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Bottom ambient text */}
      <div className="absolute bottom-5 left-0 right-0 text-center">
        <p className="text-[9px] uppercase tracking-[0.28em] text-[#253149]">
          Skilvyn • Learn • Build • Demonstrate
        </p>
      </div>
    </main>
  );
};

export default LoginPage;