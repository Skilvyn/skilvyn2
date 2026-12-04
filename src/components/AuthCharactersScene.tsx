import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export type CharacterMood =
  | 'idle'
  | 'typing'
  | 'password-hidden'
  | 'password-visible'
  | 'success'
  | 'error';

interface AuthCharactersSceneProps {
  mood: CharacterMood;
  mode: 'login' | 'signup';
  /** 0..1 horizontal reading progress as the user types in email/name/phone */
  typingProgress?: number;
  /** Compact height variant for mobile screens */
  compact?: boolean;
}

const SPRING_SMOOTH = { type: 'spring' as const, stiffness: 210, damping: 22 };
const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 320, damping: 24 };

/**
 * Original Skilvyn interactive geometric character trio:
 * - Blue (#2357D5) tall arch scholar (center-back) — covers eyes for password privacy
 * - Midnight Navy (#12151F) rounded cube companion (front-left) — closes eyes / peeks curiously
 * - Signature Gold (#E8B830) dome companion (front-right) — turns away politely on password entry
 */
export const AuthCharactersScene: React.FC<AuthCharactersSceneProps> = ({
  mood,
  mode,
  typingProgress = 0,
  compact = false,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [blinking, setBlinking] = useState(false);
  const [idleLook, setIdleLook] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Natural periodic eye blink
  useEffect(() => {
    if (prefersReducedMotion) return;
    let blinkTimeout: number | undefined;
    let closeTimeout: number | undefined;

    const scheduleBlink = () => {
      const delay = 2800 + Math.random() * 2400;
      blinkTimeout = window.setTimeout(() => {
        setBlinking(true);
        closeTimeout = window.setTimeout(() => {
          setBlinking(false);
          scheduleBlink();
        }, 135);
      }, delay);
    };

    scheduleBlink();
    return () => {
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
      if (closeTimeout) window.clearTimeout(closeTimeout);
    };
  }, [prefersReducedMotion]);

  // Occasional subtle look-around while idle
  useEffect(() => {
    if (prefersReducedMotion || mood !== 'idle') {
      setIdleLook({ x: 0, y: 0 });
      return;
    }
    const poses = [
      { x: 0, y: 0 },
      { x: 3.2, y: -1 },
      { x: -2.8, y: -0.6 },
      { x: 1.8, y: 1.4 },
      { x: 0, y: -1.5 },
    ];
    let idx = 0;
    const interval = window.setInterval(() => {
      idx = (idx + 1) % poses.length;
      setIdleLook(poses[idx]);
    }, 3400);

    return () => window.clearInterval(interval);
  }, [mood, prefersReducedMotion]);

  const isPrivacy = mood === 'password-hidden';
  const isPeeking = mood === 'password-visible';
  const isTyping = mood === 'typing';
  const isSuccess = mood === 'success';
  const isError = mood === 'error';
  const isSignup = mode === 'signup';

  // Compute pupil offset toward the right-hand form when typing or peeking
  const gazeX = isTyping
    ? 3.2 + typingProgress * 3.4
    : isPeeking
    ? 5.2
    : isPrivacy
    ? -4.5
    : isError
    ? 0
    : isSuccess
    ? 0
    : idleLook.x;

  const gazeY = isTyping
    ? 1.2 + Math.sin(typingProgress * Math.PI) * 1.1
    : isPeeking
    ? 0.4
    : isPrivacy
    ? 1.5
    : isError
    ? 1.6
    : idleLook.y;

  const eyeScaleY = blinking && !isPrivacy && !isSuccess ? 0.1 : 1;

  // Idle float helper (disabled under reduced motion)
  const floatAnim = (amp: number, duration: number, delay = 0) =>
    prefersReducedMotion
      ? undefined
      : {
          y: [0, -amp, 0],
          transition: {
            duration,
            repeat: Infinity,
            ease: 'easeInOut' as const,
            delay,
          },
        };

  return (
    <div
      className={`relative w-full select-none flex items-center justify-center ${
        compact ? 'h-[168px]' : 'h-[360px] xl:h-[420px]'
      }`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 460 340"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full max-w-[460px] overflow-visible"
      >
        {/* Grounded soft editorial shadow */}
        <motion.ellipse
          cx="230"
          cy="308"
          rx="168"
          ry="13"
          fill="#12151F"
          animate={{
            opacity: isSuccess ? 0.11 : 0.08,
            scaleX: isSignup ? 1.03 : 1,
          }}
          transition={SPRING_SMOOTH}
        />

        {/* Subtle geometric ambient accents (minimal, brand-only) */}
        <motion.circle
          cx="76"
          cy="86"
          r="5"
          fill="#E8B830"
          animate={
            prefersReducedMotion
              ? { opacity: 0.7 }
              : {
                  y: [0, -8, 0],
                  opacity: isSuccess ? [0.8, 1, 0.8] : [0.45, 0.85, 0.45],
                  scale: isSuccess ? [1, 1.35, 1] : 1,
                }
          }
          transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.rect
          x="384"
          y="78"
          width="10"
          height="10"
          rx="3"
          fill="#2357D5"
          animate={
            prefersReducedMotion
              ? { opacity: 0.35 }
              : {
                  y: [0, 7, 0],
                  rotate: [12, 26, 12],
                  opacity: isSuccess ? 0.9 : 0.32,
                }
          }
          transition={{ duration: 5.1, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.circle
          cx="396"
          cy="148"
          r="3.5"
          fill="#12151F"
          opacity="0.18"
          animate={prefersReducedMotion ? undefined : floatAnim(6, 4.6, 0.8)}
        />

        {/* ============================================================
            CHARACTER 1: BLUE ARCH ("VYN") — CENTER BACK (#2357D5)
           ============================================================ */}
        <motion.g
          animate={
            isError
              ? { x: [0, -6, 6, -4, 4, 0], y: 0, rotate: 0 }
              : isSuccess
              ? { x: 0, y: [0, -10, 0], rotate: 0 }
              : {
                  x: isSignup ? -6 : 0,
                  y: isTyping ? -3 : 0,
                  rotate: isTyping ? 1.8 : isPeeking ? 2.5 : isPrivacy ? -1.5 : 0,
                }
          }
          transition={isError || isSuccess ? { duration: 0.48 } : SPRING_SMOOTH}
          style={{ transformOrigin: '230px 298px' }}
        >
          <motion.g animate={isError || isSuccess ? undefined : floatAnim(5, 4.8, 0)}>
            {/* Main tall pill-arch body */}
            <path
              d="M158 148C158 103.817 190.236 68 230 68C269.764 68 302 103.817 302 148V292C302 298.627 296.627 304 290 304H170C163.373 304 158 298.627 158 292V148Z"
              fill="#2357D5"
            />
            {/* Subtle top geometric rim highlight */}
            <path
              d="M174 140C174 108 198 84 230 84C244 84 257 89 267 98"
              stroke="#FFFFFF"
              strokeOpacity="0.16"
              strokeWidth="4"
              strokeLinecap="round"
            />

            {/* Face group (shifts gently with gaze) */}
            <motion.g
              animate={{
                x: isPrivacy ? -3 : gazeX * 0.65,
                y: isPrivacy ? 2 : gazeY * 0.65,
              }}
              transition={SPRING_SNAPPY}
            >
              {/* Eyebrows for curious / error states */}
              <motion.path
                d="M196 132 Q206 126 216 131"
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinecap="round"
                animate={{
                  opacity: isPeeking || isError ? 0.9 : 0,
                  y: isPeeking ? -4 : isError ? 2 : 0,
                  rotate: isError ? -10 : 0,
                }}
                style={{ transformOrigin: '206px 131px' }}
                transition={SPRING_SNAPPY}
              />
              <motion.path
                d="M244 131 Q254 126 264 132"
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinecap="round"
                animate={{
                  opacity: isPeeking || isError ? 0.9 : 0,
                  y: isPeeking ? -4 : isError ? 2 : 0,
                  rotate: isError ? 10 : 0,
                }}
                style={{ transformOrigin: '254px 131px' }}
                transition={SPRING_SNAPPY}
              />

              {/* Eyes */}
              {isSuccess ? (
                <>
                  <path
                    d="M196 150 Q206 139 216 150"
                    stroke="#FFFFFF"
                    strokeWidth="4"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M244 150 Q254 139 264 150"
                    stroke="#FFFFFF"
                    strokeWidth="4"
                    strokeLinecap="round"
                    fill="none"
                  />
                </>
              ) : (
                <>
                  {/* Left eye */}
                  <motion.g
                    animate={{ scaleY: eyeScaleY }}
                    transition={{ duration: 0.08 }}
                    style={{ transformOrigin: '206px 150px' }}
                  >
                    <circle cx="206" cy="150" r={isPeeking ? 12.5 : 11.5} fill="#FFFFFF" />
                    <motion.circle
                      cx="206"
                      cy="150"
                      r="5.4"
                      fill="#12151F"
                      animate={{ x: gazeX * 0.72, y: gazeY * 0.72 }}
                      transition={SPRING_SNAPPY}
                    />
                    <motion.circle
                      cx="208.5"
                      cy="147.5"
                      r="1.9"
                      fill="#FFFFFF"
                      animate={{ x: gazeX * 0.72, y: gazeY * 0.72 }}
                      transition={SPRING_SNAPPY}
                    />
                  </motion.g>
                  {/* Right eye */}
                  <motion.g
                    animate={{ scaleY: eyeScaleY }}
                    transition={{ duration: 0.08 }}
                    style={{ transformOrigin: '254px 150px' }}
                  >
                    <circle cx="254" cy="150" r={isPeeking ? 12.5 : 11.5} fill="#FFFFFF" />
                    <motion.circle
                      cx="254"
                      cy="150"
                      r="5.4"
                      fill="#12151F"
                      animate={{ x: gazeX * 0.72, y: gazeY * 0.72 }}
                      transition={SPRING_SNAPPY}
                    />
                    <motion.circle
                      cx="256.5"
                      cy="147.5"
                      r="1.9"
                      fill="#FFFFFF"
                      animate={{ x: gazeX * 0.72, y: gazeY * 0.72 }}
                      transition={SPRING_SNAPPY}
                    />
                  </motion.g>
                </>
              )}

              {/* Mouth */}
              {isError ? (
                <path
                  d="M220 182 Q230 175 240 182"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : isPeeking ? (
                <circle cx="230" cy="179" r="5" fill="#12151F" stroke="#FFFFFF" strokeWidth="2.5" />
              ) : isSuccess || isSignup ? (
                <path
                  d="M216 175 Q230 189 244 175"
                  stroke="#FFFFFF"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : (
                <path
                  d="M220 176 Q230 184 240 176"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                />
              )}
            </motion.g>

            {/* Blue Character Hands — rise smoothly to cover eyes on password-hidden, lower slightly on password-visible */}
            <motion.rect
              x="179"
              y="135"
              width="38"
              height="30"
              rx="15"
              fill="#1B46B0"
              stroke="#FFFFFF"
              strokeOpacity="0.22"
              strokeWidth="2"
              animate={
                isPrivacy
                  ? { y: 0, x: 8, rotate: -8, opacity: 1 }
                  : isPeeking
                  ? { y: 24, x: 4, rotate: -14, opacity: 1 }
                  : { y: 88, x: -24, rotate: -18, opacity: 0 }
              }
              transition={SPRING_SMOOTH}
              style={{ transformOrigin: '198px 150px' }}
            />
            <motion.rect
              x="243"
              y="135"
              width="38"
              height="30"
              rx="15"
              fill="#1B46B0"
              stroke="#FFFFFF"
              strokeOpacity="0.22"
              strokeWidth="2"
              animate={
                isPrivacy
                  ? { y: 0, x: -8, rotate: 8, opacity: 1 }
                  : isPeeking
                  ? { y: 24, x: -4, rotate: 14, opacity: 1 }
                  : { y: 88, x: 24, rotate: 18, opacity: 0 }
              }
              transition={SPRING_SMOOTH}
              style={{ transformOrigin: '262px 150px' }}
            />
          </motion.g>
        </motion.g>

        {/* ============================================================
            CHARACTER 2: MIDNIGHT NAVY ("NOX") — FRONT LEFT (#12151F)
           ============================================================ */}
        <motion.g
          animate={
            isError
              ? { x: [0, -5, 5, -3, 3, 0], y: 0, rotate: 0 }
              : isSuccess
              ? { x: 0, y: [0, -12, 0], rotate: -3 }
              : {
                  x: isSignup ? 8 : 0,
                  y: isTyping ? -2 : 0,
                  rotate: isTyping ? 2.5 : isPeeking ? 4 : isPrivacy ? -4 : 0,
                }
          }
          transition={isError || isSuccess ? { duration: 0.45, delay: 0.04 } : SPRING_SMOOTH}
          style={{ transformOrigin: '132px 304px' }}
        >
          <motion.g animate={isError || isSuccess ? undefined : floatAnim(4, 4.1, 0.5)}>
            {/* Rounded geometric squircle body */}
            <rect x="76" y="182" width="112" height="122" rx="34" fill="#12151F" />
            {/* Small Signature Gold accent stud */}
            <circle cx="102" cy="204" r="4.5" fill="#E8B830" />

            {/* Face */}
            <motion.g
              animate={{
                x: isPrivacy ? -4 : gazeX * 0.7,
                y: isPrivacy ? 2 : gazeY * 0.7,
              }}
              transition={SPRING_SNAPPY}
            >
              {isPrivacy ? (
                /* Tightly closed privacy eyes */
                <>
                  <path
                    d="M104 234 Q113 241 122 234"
                    stroke="#FFFFFF"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M142 234 Q151 241 160 234"
                    stroke="#FFFFFF"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                </>
              ) : isSuccess ? (
                /* Happy smiling eyes */
                <>
                  <path
                    d="M104 236 Q113 227 122 236"
                    stroke="#FFFFFF"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M142 236 Q151 227 160 236"
                    stroke="#FFFFFF"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    fill="none"
                  />
                </>
              ) : (
                <>
                  <motion.g
                    animate={{ scaleY: eyeScaleY }}
                    transition={{ duration: 0.08 }}
                    style={{ transformOrigin: '113px 234px' }}
                  >
                    <circle cx="113" cy="234" r={isPeeking ? 10.5 : 9.2} fill="#FFFFFF" />
                    <motion.circle
                      cx="113"
                      cy="234"
                      r="4.2"
                      fill="#12151F"
                      animate={{ x: gazeX * 0.65, y: gazeY * 0.65 }}
                      transition={SPRING_SNAPPY}
                    />
                  </motion.g>
                  <motion.g
                    animate={{ scaleY: eyeScaleY }}
                    transition={{ duration: 0.08 }}
                    style={{ transformOrigin: '151px 234px' }}
                  >
                    <circle cx="151" cy="234" r={isPeeking ? 10.5 : 9.2} fill="#FFFFFF" />
                    <motion.circle
                      cx="151"
                      cy="234"
                      r="4.2"
                      fill="#12151F"
                      animate={{ x: gazeX * 0.65, y: gazeY * 0.65 }}
                      transition={SPRING_SNAPPY}
                    />
                  </motion.g>
                </>
              )}

              {/* Mouth */}
              {isError ? (
                <path
                  d="M124 260 Q132 255 140 260"
                  stroke="#E8B830"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : isPrivacy ? (
                <line
                  x1="126"
                  y1="258"
                  x2="138"
                  y2="258"
                  stroke="#FFFFFF"
                  strokeOpacity="0.65"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              ) : isPeeking ? (
                <ellipse cx="132" cy="258" rx="4.5" ry="5.5" fill="#E8B830" />
              ) : (
                <path
                  d="M122 256 Q132 264 142 256"
                  stroke="#E8B830"
                  strokeWidth="3"
                  strokeLinecap="round"
                  fill="none"
                />
              )}
            </motion.g>
          </motion.g>
        </motion.g>

        {/* ============================================================
            CHARACTER 3: SIGNATURE GOLD ("SOL") — FRONT RIGHT (#E8B830)
           ============================================================ */}
        <motion.g
          animate={
            isError
              ? { x: [0, -5, 5, -3, 3, 0], y: 0, rotate: 0 }
              : isSuccess
              ? { x: 0, y: [0, -11, 0], rotate: 3 }
              : {
                  x: isSignup ? -6 : isPrivacy ? 8 : 0,
                  y: isTyping ? -2 : 0,
                  rotate: isPrivacy ? -7 : isPeeking ? 4 : isTyping ? 2.5 : 0,
                }
          }
          transition={isError || isSuccess ? { duration: 0.45, delay: 0.08 } : SPRING_SMOOTH}
          style={{ transformOrigin: '324px 304px' }}
        >
          <motion.g animate={isError || isSuccess ? undefined : floatAnim(4.5, 3.8, 1.0)}>
            {/* Playful dome capsule body */}
            <path
              d="M266 232C266 196.654 291.967 168 324 168C356.033 168 382 196.654 382 232V288C382 296.837 374.837 304 366 304H282C273.163 304 266 296.837 266 288V232Z"
              fill="#E8B830"
            />
            {/* Warm subtle specular highlight */}
            <path
              d="M282 222C282 199 298 182 320 182"
              stroke="#FFFFFF"
              strokeOpacity="0.32"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            {/* Face — turns away to the left during password privacy */}
            <motion.g
              animate={{
                x: isPrivacy ? -14 : gazeX * 0.75,
                y: isPrivacy ? 3 : gazeY * 0.65,
              }}
              transition={SPRING_SMOOTH}
            >
              {isPrivacy ? (
                /* Politely closed eyes while turning away */
                <>
                  <path
                    d="M299 230 Q306 235 313 230"
                    stroke="#12151F"
                    strokeWidth="3"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M333 230 Q340 235 347 230"
                    stroke="#12151F"
                    strokeWidth="3"
                    strokeLinecap="round"
                    fill="none"
                  />
                </>
              ) : isSuccess ? (
                <>
                  <path
                    d="M298 231 Q306 222 314 231"
                    stroke="#12151F"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M334 231 Q342 222 350 231"
                    stroke="#12151F"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    fill="none"
                  />
                </>
              ) : (
                <>
                  <motion.g
                    animate={{ scaleY: eyeScaleY }}
                    transition={{ duration: 0.08 }}
                    style={{ transformOrigin: '306px 230px' }}
                  >
                    <circle cx="306" cy="230" r={isPeeking ? 9.5 : 8} fill="#FFFFFF" />
                    <motion.circle
                      cx="306"
                      cy="230"
                      r="4.2"
                      fill="#12151F"
                      animate={{ x: gazeX * 0.65, y: gazeY * 0.65 }}
                      transition={SPRING_SNAPPY}
                    />
                  </motion.g>
                  <motion.g
                    animate={{ scaleY: eyeScaleY }}
                    transition={{ duration: 0.08 }}
                    style={{ transformOrigin: '342px 230px' }}
                  >
                    <circle cx="342" cy="230" r={isPeeking ? 9.5 : 8} fill="#FFFFFF" />
                    <motion.circle
                      cx="342"
                      cy="230"
                      r="4.2"
                      fill="#12151F"
                      animate={{ x: gazeX * 0.65, y: gazeY * 0.65 }}
                      transition={SPRING_SNAPPY}
                    />
                  </motion.g>
                </>
              )}

              {/* Mouth */}
              {isError ? (
                <path
                  d="M316 257 Q324 252 332 257"
                  stroke="#12151F"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : isPeeking ? (
                <circle cx="324" cy="255" r="4.2" fill="#12151F" />
              ) : isPrivacy ? (
                <path
                  d="M318 254 Q324 256 330 254"
                  stroke="#12151F"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : (
                <path
                  d="M314 252 Q324 261 334 252"
                  stroke="#12151F"
                  strokeWidth="3"
                  strokeLinecap="round"
                  fill="none"
                />
              )}
            </motion.g>
          </motion.g>
        </motion.g>
      </svg>
    </div>
  );
};
