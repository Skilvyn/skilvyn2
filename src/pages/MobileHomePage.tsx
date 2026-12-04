// ============================================================
// FILE: src/pages/MobileHomePage.tsx
// ============================================================

import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";

import {
  ArrowDown,
  ArrowRight,
  Check,
  Layers,
  Sparkles,
  Target,
  Zap,
  Brain,
  Shield,
} from "lucide-react";

import {
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";

import { Navbar } from "../components/Navbar";
import { Footer } from "../components/Footer";

/* =========================================================
   MOBILE HOME PAGE

   Lightweight mobile-only landing page.
   Same Navbar + Footer as the main website.
   No Three.js / no heavy canvas / no large 3D assets.
========================================================= */

const EASE = [0.22, 1, 0.36, 1] as const;

/* =========================================================
   REVEAL
========================================================= */

const reveal = {
  hidden: {
    opacity: 0,
    y: 28,
  },

  show: {
    opacity: 1,
    y: 0,

    transition: {
      duration: 0.7,
      ease: EASE,
    },
  },
};

const stagger = {
  hidden: {},

  show: {
    transition: {
      staggerChildren: 0.09,
    },
  },
};

/* =========================================================
   REVEAL COMPONENT
========================================================= */

function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{
        once: true,
        margin: "-70px",
      }}
      variants={{
        hidden: {
          opacity: 0,
          y: 26,
        },

        show: {
          opacity: 1,
          y: 0,

          transition: {
            duration: 0.7,
            delay,
            ease: EASE,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* =========================================================
   SECTION TITLE
========================================================= */

function SectionTitle({
  number,
  title,
  description,
  dark = false,
}: {
  number: string;
  title: string;
  description: string;
  dark?: boolean;
}) {
  return (
    <Reveal>
      <div className="mb-8">
        <div className="mb-3 flex items-center gap-3">
          <span
            className={`text-[10px] font-bold tracking-[0.25em] ${
              dark ? "text-[#6F95FF]" : "text-[#2859D9]"
            }`}
          >
            {number}
          </span>

          <div
            className={`h-px w-8 ${
              dark ? "bg-[#6F95FF]/40" : "bg-[#2859D9]/30"
            }`}
          />
        </div>

        <h2
          className={`max-w-[340px] text-[36px] font-black leading-[0.94] tracking-[-0.055em] ${
            dark ? "text-white" : "text-[#101A2C]"
          }`}
        >
          {title}
        </h2>

        <p
          className={`mt-4 max-w-[330px] text-[14px] leading-6 ${
            dark ? "text-white/55" : "text-[#697484]"
          }`}
        >
          {description}
        </p>
      </div>
    </Reveal>
  );
}

/* =========================================================
   FLOATING SHAPE
========================================================= */

function FloatingShape({
  className = "",
  delay = 0,
}: {
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{
        opacity: 0,
        scale: 0.8,
      }}
      animate={{
        opacity: [0.35, 0.65, 0.35],
        y: [0, -12, 0],
        rotate: [0, 8, 0],
      }}
      transition={{
        duration: 6,
        repeat: Infinity,
        ease: "easeInOut",
        delay,
      }}
      className={`pointer-events-none absolute rounded-full blur-[1px] ${className}`}
    />
  );
}

/* =========================================================
   MOBILE TILT CARD
========================================================= */

function TiltCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, {
    stiffness: 180,
    damping: 22,
  });

  const springY = useSpring(y, {
    stiffness: 180,
    damping: 22,
  });

  const rotateX = useTransform(
    springY,
    [-1, 1],
    [4, -4]
  );

  const rotateY = useTransform(
    springX,
    [-1, 1],
    [-4, 4]
  );

  const handleTouch = (
    e: React.TouchEvent<HTMLDivElement>
  ) => {
    const rect =
      e.currentTarget.getBoundingClientRect();

    const touch = e.touches[0];

    if (!touch) return;

    const px =
      (touch.clientX - rect.left) / rect.width;

    const py =
      (touch.clientY - rect.top) / rect.height;

    x.set((px - 0.5) * 2);
    y.set((py - 0.5) * 2);
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      style={{
        rotateX,
        rotateY,
        transformPerspective: 700,
      }}
      onTouchMove={handleTouch}
      onTouchEnd={reset}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* =========================================================
   HERO VISUAL
========================================================= */

function MobileHeroVisual() {
  return (
    <div className="relative mx-auto mt-12 h-[320px] w-full max-w-[390px]">

      {/* SOFT BLUE ATMOSPHERE */}

      <motion.div
        animate={{
          scale: [1, 1.08, 1],
          opacity: [0.28, 0.42, 0.28],
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="
          absolute
          left-1/2
          top-1/2
          h-[240px]
          w-[240px]
          -translate-x-1/2
          -translate-y-1/2
          rounded-full
          bg-[#2859D9]/15
          blur-3xl
        "
      />

      {/* OUTER ORBIT */}

      <motion.div
        animate={{
          rotate: 360,
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "linear",
        }}
        className="
          absolute
          left-1/2
          top-1/2
          h-[250px]
          w-[250px]
          -translate-x-1/2
          -translate-y-1/2
          rounded-full
          border
          border-[#2859D9]/15
        "
      >
        <div
          className="
            absolute
            -left-1.5
            top-1/2
            h-3
            w-3
            -translate-y-1/2
            rounded-full
            bg-[#2859D9]
            shadow-[0_0_18px_rgba(40,89,217,.7)]
          "
        />
      </motion.div>

      {/* INNER ORBIT */}

      <motion.div
        animate={{
          rotate: -360,
        }}
        transition={{
          duration: 24,
          repeat: Infinity,
          ease: "linear",
        }}
        className="
          absolute
          left-1/2
          top-1/2
          h-[190px]
          w-[190px]
          -translate-x-1/2
          -translate-y-1/2
          rounded-full
          border
          border-[#101A2C]/10
        "
      >
        <div
          className="
            absolute
            -right-1.5
            top-1/2
            h-3
            w-3
            -translate-y-1/2
            rounded-full
            bg-[#101A2C]
          "
        />
      </motion.div>

      {/* CENTRAL OBJECT */}

      <motion.div
        animate={{
          y: [0, -9, 0],
          rotate: [0, 1.5, 0],
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="
          absolute
          left-1/2
          top-1/2
          h-[145px]
          w-[145px]
          -translate-x-1/2
          -translate-y-1/2
        "
      >
        <div
          className="
            absolute
            inset-0
            rotate-45
            rounded-[30px]
            border
            border-white/80
            bg-[#2859D9]
            shadow-[0_30px_70px_rgba(40,89,217,.25)]
          "
        />

        <div
          className="
            absolute
            inset-[12px]
            rotate-45
            rounded-[24px]
            border
            border-white/30
            bg-[#1e4fc7]
          "
        />

        <div className="absolute inset-0 flex items-center justify-center">
          <div className="-rotate-45 text-center">
            <div className="text-[9px] font-bold tracking-[0.25em] text-white/60">
              SKILVYN
            </div>

            <div className="mt-1 text-[26px] font-black tracking-[-0.06em] text-white">
              APPLY
            </div>
          </div>
        </div>
      </motion.div>

      {/* KNOWLEDGE CARD */}

      <motion.div
        animate={{
          y: [0, -10, 0],
          rotate: [-3, 0, -3],
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="
          absolute
          left-3
          top-12
          rounded-2xl
          border
          border-[#101A2C]/10
          bg-white/80
          px-4
          py-3
          shadow-[0_16px_40px_rgba(16,26,44,.10)]
          backdrop-blur-md
        "
      >
        <div className="flex items-center gap-2">
          <div className="grid h-7 w-7 place-items-center rounded-lg bg-[#2859D9]/10">
            <Brain className="h-3.5 w-3.5 text-[#2859D9]" />
          </div>

          <div>
            <div className="text-[8px] font-bold uppercase tracking-wider text-[#697484]">
              Knowledge
            </div>

            <div className="text-xs font-bold text-[#101A2C]">
              Understand
            </div>
          </div>
        </div>
      </motion.div>

      {/* PRACTICE CARD */}

      <motion.div
        animate={{
          y: [0, 9, 0],
          rotate: [3, 0, 3],
        }}
        transition={{
          duration: 5.5,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.5,
        }}
        className="
          absolute
          bottom-16
          right-1
          rounded-2xl
          border
          border-[#101A2C]/10
          bg-white/80
          px-4
          py-3
          shadow-[0_16px_40px_rgba(16,26,44,.10)]
          backdrop-blur-md
        "
      >
        <div className="flex items-center gap-2">
          <div className="grid h-7 w-7 place-items-center rounded-lg bg-[#101A2C]">
            <Target className="h-3.5 w-3.5 text-white" />
          </div>

          <div>
            <div className="text-[8px] font-bold uppercase tracking-wider text-[#697484]">
              Practice
            </div>

            <div className="text-xs font-bold text-[#101A2C]">
              Apply it
            </div>
          </div>
        </div>
      </motion.div>

      {/* FLOATING DOTS */}

      <FloatingShape
        delay={0}
        className="bottom-5 left-10 h-2 w-2 bg-[#2859D9]"
      />

      <FloatingShape
        delay={1}
        className="right-14 top-6 h-1.5 w-1.5 bg-[#101A2C]"
      />
    </div>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export const MobileHomePage: React.FC = () => {
  const pageRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLElement>(null);

  const heroInView = useInView(heroRef, {
    once: false,
    amount: 0.3,
  });

  /* =======================================================
     LIGHTWEIGHT PARALLAX
  ======================================================= */

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, {
    stiffness: 80,
    damping: 20,
  });

  const smoothY = useSpring(mouseY, {
    stiffness: 80,
    damping: 20,
  });

  const glowX = useTransform(
    smoothX,
    [-1, 1],
    [-12, 12]
  );

  const glowY = useTransform(
    smoothY,
    [-1, 1],
    [-10, 10]
  );

  /* =======================================================
     SMOOTH SCROLL
  ======================================================= */

  useEffect(() => {
    const previous =
      document.documentElement.style.scrollBehavior;

    document.documentElement.style.scrollBehavior =
      "smooth";

    return () => {
      document.documentElement.style.scrollBehavior =
        previous || "auto";
    };
  }, []);

  /* =======================================================
     POINTER PARALLAX
  ======================================================= */

  const handlePointerMove = (
    e: React.PointerEvent<HTMLElement>
  ) => {
    if (window.innerWidth > 768) return;

    const x =
      (e.clientX / window.innerWidth - 0.5) * 2;

    const y =
      (e.clientY / window.innerHeight - 0.5) * 2;

    mouseX.set(x);
    mouseY.set(y);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F7F8FA] text-[#101A2C]">

      {/* =====================================================
          SAME WEBSITE NAVBAR
      ====================================================== */}

      <Navbar />

      <main
        ref={pageRef}
        onPointerMove={handlePointerMove}
        className="relative overflow-x-hidden"
      >

        {/* =====================================================
            GLOBAL AMBIENCE
        ====================================================== */}

        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">

          <motion.div
            style={{
              x: glowX,
              y: glowY,
            }}
            className="
              absolute
              -left-28
              top-[18%]
              h-[280px]
              w-[280px]
              rounded-full
              bg-[#2859D9]/[0.045]
              blur-3xl
            "
          />

          <motion.div
            style={{
              x: useTransform(
                smoothX,
                [-1, 1],
                [10, -10]
              ),

              y: useTransform(
                smoothY,
                [-1, 1],
                [12, -12]
              ),
            }}
            className="
              absolute
              -right-32
              top-[48%]
              h-[300px]
              w-[300px]
              rounded-full
              bg-[#101A2C]/[0.025]
              blur-3xl
            "
          />

          <div
            className="absolute inset-0 opacity-[0.035]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(16,26,44,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(16,26,44,.5) 1px, transparent 1px)",
              backgroundSize: "38px 38px",
            }}
          />
        </div>

        {/* =====================================================
            01 — HERO
        ====================================================== */}

        <section
          ref={heroRef}
          className="
            relative
            z-10
            min-h-[calc(100svh-68px)]
            overflow-hidden
            px-5
            pb-10
            pt-12
          "
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{
              opacity: heroInView ? 1 : 0,
            }}
            transition={{
              duration: 1,
            }}
            className="mx-auto max-w-[430px]"
          >

            <Reveal>
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2859D9]" />

                <span className="text-[9px] font-bold uppercase tracking-[0.25em] text-[#697484]">
                  Practical learning
                </span>
              </div>
            </Reveal>

            <Reveal delay={0.08}>
              <h1
                className="
                  mt-7
                  text-[62px]
                  font-black
                  leading-[0.86]
                  tracking-[-0.075em]
                "
              >
                Learn it.
                <br />

                <span className="font-serif font-normal italic text-[#2859D9]">
                  Use it.
                </span>

                <br />

                Live it.
              </h1>
            </Reveal>

            <Reveal delay={0.16}>
              <p
                className="
                  mt-7
                  max-w-[350px]
                  text-[15px]
                  leading-6
                  text-[#697484]
                "
              >
                Skilvyn brings practical experiences into
                education — giving students a structured
                place to apply knowledge, make decisions,
                and learn from what happens next.
              </p>
            </Reveal>

            <Reveal delay={0.22}>
              <div className="mt-7 flex gap-3">
                <Link
                  to="/for-schools"
                  className="
                    group
                    flex
                    items-center
                    gap-2
                    rounded-xl
                    bg-[#2859D9]
                    px-5
                    py-3.5
                    text-[10px]
                    font-bold
                    uppercase
                    tracking-[0.13em]
                    text-white
                    shadow-[0_15px_35px_rgba(40,89,217,.22)]
                    transition-transform
                    active:scale-[0.98]
                  "
                >
                  Partner with Skilvyn

                  <ArrowRight
                    className="
                      h-3.5
                      w-3.5
                      transition-transform
                      duration-300
                      group-active:translate-x-1
                    "
                  />
                </Link>
              </div>
            </Reveal>

            <MobileHeroVisual />

            <motion.a
              href="#why"
              animate={{
                y: [0, 6, 0],
              }}
              transition={{
                duration: 2.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="
                mx-auto
                flex
                w-fit
                flex-col
                items-center
                gap-2
                text-[#697484]
              "
            >
              <span className="text-[8px] font-bold uppercase tracking-[0.25em]">
                Scroll
              </span>

              <ArrowDown className="h-4 w-4 text-[#2859D9]" />
            </motion.a>
          </motion.div>
        </section>

        {/* =====================================================
            02 — WHY
        ====================================================== */}

        <section
          id="why"
          className="
            relative
            z-10
            border-t
            border-[#101A2C]/[0.07]
            px-5
            py-20
          "
        >
          <SectionTitle
            number="02"
            title="Knowledge is only the beginning."
            description="Students can know the answer and still struggle when the situation becomes real."
          />

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="show"
            viewport={{
              once: true,
              margin: "-60px",
            }}
            className="space-y-3"
          >
            {[
              {
                icon: Brain,
                title: "Know",
                text: "Understand concepts inside the classroom.",
              },

              {
                icon: Zap,
                title: "Apply",
                text: "Use those concepts when the answer isn't obvious.",
              },

              {
                icon: Target,
                title: "Adapt",
                text: "Learn what happens when decisions create consequences.",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <motion.div
                  key={item.title}
                  variants={reveal}
                  whileTap={{
                    scale: 0.985,
                  }}
                  className="
                    rounded-2xl
                    border
                    border-[#101A2C]/[0.07]
                    bg-white
                    p-5
                    shadow-[0_12px_35px_rgba(16,26,44,.045)]
                  "
                >
                  <div className="flex items-start gap-4">

                    <motion.div
                      whileInView={{
                        rotate: [0, -4, 0],
                        scale: [0.92, 1, 0.98],
                      }}
                      viewport={{
                        once: true,
                      }}
                      transition={{
                        duration: 0.7,
                        ease: EASE,
                      }}
                      className="
                        grid
                        h-11
                        w-11
                        shrink-0
                        place-items-center
                        rounded-xl
                        bg-[#2859D9]/[0.08]
                      "
                    >
                      <Icon className="h-5 w-5 text-[#2859D9]" />
                    </motion.div>

                    <div>
                      <h3 className="text-lg font-bold">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-[13px] leading-5 text-[#697484]">
                        {item.text}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </section>

        {/* =====================================================
            03 — PROBLEM
        ====================================================== */}

        <section
          className="
            relative
            z-10
            overflow-hidden
            bg-[#101A2C]
            px-5
            py-20
            text-white
          "
        >
          <FloatingShape
            className="
              -right-10
              top-20
              h-32
              w-32
              bg-[#2859D9]/20
              blur-2xl
            "
          />

          <FloatingShape
            delay={1}
            className="
              -left-20
              bottom-10
              h-40
              w-40
              bg-[#6F95FF]/10
              blur-3xl
            "
          />

          <SectionTitle
            number="03"
            title="The gap is between knowing and doing."
            description="Education gives students knowledge. The real world asks what they can do with it."
            dark
          />

          <motion.div
            initial={{
              opacity: 0,
              scale: 0.97,
            }}
            whileInView={{
              opacity: 1,
              scale: 1,
            }}
            viewport={{
              once: true,
              margin: "-80px",
            }}
            transition={{
              duration: 0.8,
              ease: EASE,
            }}
            className="
              mt-10
              overflow-hidden
              rounded-3xl
              border
              border-white/10
              bg-white/[0.035]
              p-5
            "
          >
            <div className="space-y-7">
              {[
                [
                  "01",
                  "Theory",
                  "Information enters.",
                ],

                [
                  "02",
                  "Experience",
                  "Decisions happen.",
                ],

                [
                  "03",
                  "Reflection",
                  "Consequences become feedback.",
                ],

                [
                  "04",
                  "Capability",
                  "Learning becomes usable.",
                ],
              ].map(
                ([num, title, text], index) => (
                  <Reveal
                    key={num}
                    delay={index * 0.08}
                  >
                    <motion.div
                      whileInView={{
                        x: [18, 0],
                        opacity: [0, 1],
                      }}
                      viewport={{
                        once: true,
                      }}
                      transition={{
                        duration: 0.65,
                        delay: index * 0.08,
                        ease: EASE,
                      }}
                      className="flex gap-4"
                    >
                      <span className="pt-1 text-[9px] font-bold tracking-widest text-[#6F95FF]">
                        {num}
                      </span>

                      <div>
                        <h3 className="text-xl font-bold">
                          {title}
                        </h3>

                        <p className="mt-1 text-[13px] leading-5 text-white/50">
                          {text}
                        </p>
                      </div>
                    </motion.div>
                  </Reveal>
                )
              )}
            </div>
          </motion.div>
        </section>

        {/* =====================================================
            04 — HOW IT WORKS
        ====================================================== */}

        <section
          id="how"
          className="
            relative
            z-10
            px-5
            py-20
          "
        >
          <SectionTitle
            number="04"
            title="From school to practical capability."
            description="A structured bridge between what students learn and what they eventually need to do."
          />

          <div className="relative">

            <motion.div
              initial={{
                scaleY: 0,
              }}
              whileInView={{
                scaleY: 1,
              }}
              viewport={{
                once: true,
              }}
              transition={{
                duration: 1.2,
                ease: EASE,
              }}
              style={{
                transformOrigin: "top",
              }}
              className="
                absolute
                bottom-7
                left-[19px]
                top-7
                w-px
                bg-[#2859D9]/15
              "
            />

            <div className="space-y-6">
              {[
                {
                  number: "01",
                  title: "School",
                  text: "Academic foundation and learning environment.",
                },

                {
                  number: "02",
                  title: "Skilvyn",
                  text: "Practical frameworks, scenarios, activities and structured learning.",
                },

                {
                  number: "03",
                  title: "Students",
                  text: "Realistic problems, decisions and applications.",
                },

                {
                  number: "04",
                  title: "Capability",
                  text: "Better equipped to think, communicate, decide and act.",
                },
              ].map((item, index) => (
                <Reveal
                  key={item.number}
                  delay={index * 0.08}
                >
                  <div className="relative flex gap-5">

                    <motion.div
                      initial={{
                        scale: 0.75,
                      }}
                      whileInView={{
                        scale: [0.75, 1.08, 1],
                      }}
                      viewport={{
                        once: true,
                      }}
                      transition={{
                        duration: 0.55,
                        delay: index * 0.08,
                        ease: EASE,
                      }}
                      className="
                        relative
                        z-10
                        grid
                        h-10
                        w-10
                        shrink-0
                        place-items-center
                        rounded-full
                        border
                        border-[#2859D9]/20
                        bg-[#F7F8FA]
                        text-[9px]
                        font-black
                        text-[#2859D9]
                      "
                    >
                      {item.number}
                    </motion.div>

                    <div className="pt-1">
                      <h3 className="text-lg font-bold">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-[13px] leading-5 text-[#697484]">
                        {item.text}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* =====================================================
            05 — WHAT STUDENTS DO
        ====================================================== */}

        <section
          className="
            relative
            z-10
            overflow-hidden
            bg-[#EEF2F8]
            px-5
            py-20
          "
        >
          <SectionTitle
            number="05"
            title="Learning starts moving."
            description="Students don't just consume content. They interact with situations."
          />

          <div
            className="
              -mx-5
              flex
              snap-x
              snap-mandatory
              gap-4
              overflow-x-auto
              px-5
              pb-5
              [scrollbar-width:none]
              [&::-webkit-scrollbar]:hidden
            "
          >
            {[
              {
                icon: Layers,
                title: "Scenarios",
                text: "Step into situations that require more than remembering a textbook answer.",
              },

              {
                icon: Target,
                title: "Decisions",
                text: "Choose an approach, see what happens, and understand why.",
              },

              {
                icon: Shield,
                title: "Challenges",
                text: "Work through structured problems with changing conditions.",
              },

              {
                icon: Sparkles,
                title: "Reflection",
                text: "Turn the result into something that can be used next time.",
              },
            ].map((item, index) => {
              const Icon = item.icon;

              return (
                <TiltCard
                  key={item.title}
                  className="min-w-[275px] snap-center"
                >
                  <motion.div
                    initial={{
                      opacity: 0,
                      y: 30,
                    }}
                    whileInView={{
                      opacity: 1,
                      y: 0,
                    }}
                    viewport={{
                      once: true,
                    }}
                    transition={{
                      duration: 0.7,
                      delay: index * 0.08,
                      ease: EASE,
                    }}
                    whileTap={{
                      scale: 0.985,
                    }}
                    className="
                      h-full
                      rounded-3xl
                      border
                      border-[#101A2C]/[0.07]
                      bg-white
                      p-6
                      shadow-[0_18px_45px_rgba(16,26,44,.07)]
                    "
                  >
                    <motion.div
                      whileInView={{
                        rotate: [0, -8, 0],
                        scale: [0.9, 1.08, 1],
                      }}
                      viewport={{
                        once: true,
                      }}
                      transition={{
                        duration: 0.65,
                        delay: index * 0.08,
                        ease: EASE,
                      }}
                      className="
                        mb-10
                        grid
                        h-12
                        w-12
                        place-items-center
                        rounded-2xl
                        bg-[#101A2C]
                      "
                    >
                      <Icon className="h-5 w-5 text-white" />
                    </motion.div>

                    <h3 className="text-2xl font-black tracking-[-0.04em]">
                      {item.title}
                    </h3>

                    <p className="mt-3 text-[13px] leading-6 text-[#697484]">
                      {item.text}
                    </p>

                    <div className="
                      mt-7
                      flex
                      items-center
                      gap-2
                      text-[9px]
                      font-bold
                      uppercase
                      tracking-[0.18em]
                      text-[#2859D9]
                    ">
                      Explore

                      <motion.div
                        animate={{
                          x: [0, 4, 0],
                        }}
                        transition={{
                          duration: 1.8,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                      >
                        <ArrowRight className="h-3 w-3" />
                      </motion.div>
                    </div>
                  </motion.div>
                </TiltCard>
              );
            })}
          </div>
        </section>

        {/* =====================================================
            06 — THE CHANGE
        ====================================================== */}

        <section
          id="change"
          className="
            relative
            z-10
            px-5
            py-20
          "
        >
          <SectionTitle
            number="06"
            title="What changes?"
            description="The goal isn't more content. It's a different relationship with learning."
          />

          <div className="space-y-3">
            {[
              [
                "From",
                "memorising",
                "To",
                "understanding",
              ],

              [
                "From",
                "answers",
                "To",
                "decisions",
              ],

              [
                "From",
                "theory",
                "To",
                "application",
              ],

              [
                "From",
                "one result",
                "To",
                "reflection",
              ],
            ].map(
              ([a, b, c, d], index) => (
                <Reveal
                  key={index}
                  delay={index * 0.06}
                >
                  <motion.div
                    whileTap={{
                      scale: 0.985,
                    }}
                    className="
                      grid
                      grid-cols-[1fr_auto_1fr]
                      items-center
                      gap-3
                      rounded-2xl
                      border
                      border-[#101A2C]/[0.07]
                      bg-white
                      p-4
                    "
                  >
                    <div>
                      <span className="text-[8px] font-bold uppercase tracking-widest text-[#697484]">
                        {a}
                      </span>

                      <div className="mt-1 text-sm font-semibold text-[#697484]">
                        {b}
                      </div>
                    </div>

                    <motion.div
                      animate={{
                        x: [0, 3, 0],
                      }}
                      transition={{
                        duration: 1.8,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                    >
                      <ArrowRight className="h-4 w-4 text-[#2859D9]" />
                    </motion.div>

                    <div>
                      <span className="text-[8px] font-bold uppercase tracking-widest text-[#2859D9]">
                        {c}
                      </span>

                      <div className="mt-1 text-sm font-bold">
                        {d}
                      </div>
                    </div>
                  </motion.div>
                </Reveal>
              )
            )}
          </div>
        </section>

        {/* =====================================================
            07 — STUDENT
        ====================================================== */}

        <section
          className="
            relative
            z-10
            overflow-hidden
            bg-[#2859D9]
            px-5
            py-20
            text-white
          "
        >
          <motion.div
            animate={{
              rotate: [0, 12, 0],
              scale: [1, 1.04, 1],
            }}
            transition={{
              duration: 12,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="
              absolute
              right-[-100px]
              top-[-100px]
              h-[260px]
              w-[260px]
              rounded-full
              border
              border-white/10
            "
          />

          <motion.div
            animate={{
              rotate: [0, -10, 0],
              scale: [1, 1.05, 1],
            }}
            transition={{
              duration: 14,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="
              absolute
              bottom-[-120px]
              left-[-100px]
              h-[300px]
              w-[300px]
              rounded-full
              border
              border-white/10
            "
          />

          <Reveal>
            <span className="
              text-[9px]
              font-bold
              uppercase
              tracking-[0.25em]
              text-white/60
            ">
              For students
            </span>
          </Reveal>

          <Reveal delay={0.08}>
            <h2
              className="
                mt-5
                max-w-[350px]
                text-[45px]
                font-black
                leading-[0.92]
                tracking-[-0.06em]
              "
            >
              Don't just learn the world.
              <br />

              <span className="font-serif font-normal italic">
                practise in it.
              </span>
            </h2>
          </Reveal>

          <Reveal delay={0.16}>
            <p className="
              mt-6
              max-w-[340px]
              text-[14px]
              leading-6
              text-white/70
            ">
              Build judgement, confidence,
              communication and practical thinking
              while you're still in school.
            </p>
          </Reveal>

          <Reveal delay={0.24}>
            <div className="mt-8 grid grid-cols-2 gap-3">
              {[
                "Critical thinking",
                "Decision making",
                "Communication",
                "Problem solving",
              ].map((item, index) => (
                <motion.div
                  key={item}
                  initial={{
                    opacity: 0,
                    y: 20,
                  }}
                  whileInView={{
                    opacity: 1,
                    y: 0,
                  }}
                  viewport={{
                    once: true,
                  }}
                  transition={{
                    duration: 0.6,
                    delay: index * 0.08,
                    ease: EASE,
                  }}
                  whileTap={{
                    scale: 0.97,
                  }}
                  className="
                    rounded-xl
                    border
                    border-white/15
                    bg-white/[0.08]
                    p-4
                  "
                >
                  <Check className="mb-4 h-4 w-4 text-white/70" />

                  <div className="text-xs font-semibold">
                    {item}
                  </div>
                </motion.div>
              ))}
            </div>
          </Reveal>
        </section>

        {/* =====================================================
            08 — SCHOOL
        ====================================================== */}

        <section
          id="schools"
          className="
            relative
            z-10
            px-5
            py-20
          "
        >
          <SectionTitle
            number="08"
            title="Built to work with schools."
            description="Skilvyn isn't here to replace the classroom. It adds the layer the classroom often doesn't have time to provide."
          />

          <div className="space-y-4">
            {[
              {
                number: "01",
                title: "Structured",
                text: "Experiences follow a clear framework rather than random activities.",
              },

              {
                number: "02",
                title: "Trackable",
                text: "Student progress can be observed over time.",
              },

              {
                number: "03",
                title: "Practical",
                text: "Activities connect learning with situations beyond exams.",
              },
            ].map((item, index) => (
              <Reveal
                key={item.number}
                delay={index * 0.08}
              >
                <motion.div
                  whileTap={{
                    scale: 0.985,
                  }}
                  className="
                    relative
                    overflow-hidden
                    rounded-3xl
                    border
                    border-[#101A2C]/[0.07]
                    bg-white
                    p-6
                    shadow-[0_15px_40px_rgba(16,26,44,.05)]
                  "
                >
                  <motion.span
                    initial={{
                      opacity: 0,
                      x: 20,
                    }}
                    whileInView={{
                      opacity: 1,
                      x: 0,
                    }}
                    viewport={{
                      once: true,
                    }}
                    transition={{
                      duration: 0.7,
                      ease: EASE,
                    }}
                    className="
                      absolute
                      right-5
                      top-4
                      text-[38px]
                      font-black
                      tracking-[-0.08em]
                      text-[#101A2C]/[0.035]
                    "
                  >
                    {item.number}
                  </motion.span>

                  <div className="relative">
                    <h3 className="text-xl font-bold">
                      {item.title}
                    </h3>

                    <p className="
                      mt-2
                      max-w-[300px]
                      text-[13px]
                      leading-6
                      text-[#697484]
                    ">
                      {item.text}
                    </p>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* =====================================================
            09 — CAPABILITY STACK
        ====================================================== */}

        <section
          className="
            relative
            z-10
            overflow-hidden
            bg-[#101A2C]
            px-5
            py-20
            text-white
          "
        >
          <SectionTitle
            number="09"
            title="Capability is built layer by layer."
            description="Practical growth isn't one skill. It's a stack."
            dark
          />

          <div
            className="
              relative
              mx-auto
              mt-12
              h-[330px]
              max-w-[360px]
            "
          >
            {[
              {
                title: "ACTION",
                text: "Do",
                width: "88%",
                top: "0%",
                rotate: "-3deg",
              },

              {
                title: "JUDGEMENT",
                text: "Decide",
                width: "78%",
                top: "18%",
                rotate: "2deg",
              },

              {
                title: "UNDERSTANDING",
                text: "Think",
                width: "68%",
                top: "36%",
                rotate: "-2deg",
              },

              {
                title: "KNOWLEDGE",
                text: "Learn",
                width: "58%",
                top: "54%",
                rotate: "3deg",
              },
            ].map((item, index) => (
              <motion.div
                key={item.title}
                initial={{
                  opacity: 0,
                  y: 40,
                  x: -20,
                }}
                whileInView={{
                  opacity: 1,
                  y: 0,
                  x: 0,
                }}
                viewport={{
                  once: true,
                }}
                animate={{
                  y: [0, -3, 0],
                }}
                transition={{
                  opacity: {
                    duration: 0.7,
                    delay: index * 0.12,
                    ease: EASE,
                  },

                  x: {
                    duration: 0.7,
                    delay: index * 0.12,
                    ease: EASE,
                  },

                  y: {
                    duration: 5 + index * 0.4,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 0.8 + index * 0.15,
                  },
                }}
                style={{
                  width: item.width,
                  top: item.top,
                  rotate: item.rotate,
                }}
                className="
                  absolute
                  left-1/2
                  -translate-x-1/2
                  rounded-2xl
                  border
                  border-white/10
                  bg-white/[0.055]
                  p-5
                  backdrop-blur-sm
                "
              >
                <div className="flex items-center justify-between">

                  <div>
                    <div className="
                      text-[8px]
                      font-bold
                      tracking-[0.2em]
                      text-[#6F95FF]
                    ">
                      {item.title}
                    </div>

                    <div className="mt-1 text-lg font-bold">
                      {item.text}
                    </div>
                  </div>

                  <motion.div
                    whileTap={{
                      scale: 0.9,
                    }}
                    className="
                      grid
                      h-8
                      w-8
                      place-items-center
                      rounded-full
                      border
                      border-white/10
                    "
                  >
                    <ArrowRight className="h-3.5 w-3.5 text-white/50" />
                  </motion.div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* =====================================================
            10 — FINAL STATEMENT
        ====================================================== */}

        <section
          className="
            relative
            z-10
            overflow-hidden
            px-5
            py-24
          "
        >
          <motion.div
            initial={{
              opacity: 0,
              scale: 0.96,
              y: 20,
            }}
            whileInView={{
              opacity: 1,
              scale: 1,
              y: 0,
            }}
            viewport={{
              once: true,
              margin: "-80px",
            }}
            transition={{
              duration: 0.9,
              ease: EASE,
            }}
            className="
              relative
              overflow-hidden
              rounded-[32px]
              bg-[#E9EEF8]
              p-7
            "
          >
            <motion.div
              animate={{
                x: [0, 20, 0],
                y: [0, -15, 0],
                scale: [1, 1.08, 1],
              }}
              transition={{
                duration: 8,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="
                absolute
                -right-20
                -top-20
                h-[180px]
                w-[180px]
                rounded-full
                bg-[#2859D9]/10
                blur-2xl
              "
            />

            <div className="relative">

              <span className="
                text-[9px]
                font-bold
                uppercase
                tracking-[0.25em]
                text-[#2859D9]
              ">
                The idea
              </span>

              <h2
                className="
                  mt-5
                  text-[43px]
                  font-black
                  leading-[0.92]
                  tracking-[-0.065em]
                "
              >
                Education shouldn't stop at knowing.
              </h2>

              <p className="
                mt-6
                text-[14px]
                leading-6
                text-[#697484]
              ">
                The future belongs to students who can
                take what they know, understand what is
                happening, make a decision, and do
                something with it.
              </p>

              <Link
                to="/for-schools"
                className="
                  group
                  mt-8
                  flex
                  w-fit
                  items-center
                  gap-3
                  rounded-xl
                  bg-[#101A2C]
                  px-5
                  py-3.5
                  text-[10px]
                  font-bold
                  uppercase
                  tracking-[0.15em]
                  text-white
                  transition-transform
                  active:scale-[0.98]
                "
              >
                Build practical learning

                <ArrowRight
                  className="
                    h-3.5
                    w-3.5
                    text-[#6F95FF]
                    transition-transform
                    duration-300
                    group-active:translate-x-1
                  "
                />
              </Link>
            </div>
          </motion.div>
        </section>

        {/* =====================================================
            11 — MINI CLOSING
        ====================================================== */}

        <section
          className="
            relative
            z-10
            px-5
            pb-16
            pt-5
            text-center
          "
        >
          <Reveal>

            <motion.div
              initial={{
                width: 0,
              }}
              whileInView={{
                width: 64,
              }}
              viewport={{
                once: true,
              }}
              transition={{
                duration: 0.7,
                ease: EASE,
              }}
              className="
                mx-auto
                h-px
                bg-[#2859D9]/30
              "
            />

            <motion.div
              initial={{
                opacity: 0,
                y: 12,
              }}
              whileInView={{
                opacity: 1,
                y: 0,
              }}
              viewport={{
                once: true,
              }}
              transition={{
                duration: 0.7,
                delay: 0.15,
                ease: EASE,
              }}
              className="
                mt-8
                text-[30px]
                font-black
                tracking-[-0.07em]
              "
            >
              skilvyn
              <span className="text-[#2859D9]">
                .
              </span>
            </motion.div>

            <p
              className="
                mx-auto
                mt-3
                max-w-[280px]
                text-[11px]
                leading-5
                text-[#697484]
              "
            >
              Turning classroom knowledge into
              practical capability.
            </p>

          </Reveal>
        </section>

      </main>

      {/* =====================================================
          SAME WEBSITE FOOTER
      ====================================================== */}

      <Footer />

    </div>
  );
};

export default MobileHomePage;