import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  Hammer,
  Lightbulb,
  Menu,
  X,
  Compass,
  Users,
  Target,
  BarChart3,
  ChevronDown,
  Sparkles,
  Shield,
  Rocket,
  Layers3,
  CircleDot,
  Network,
  Check,
  Play,
} from "lucide-react";

import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useScroll,
  useInView,
} from "framer-motion";

/* ============================================================
   SKILVYN — DESKTOP LONG-FORM EXPERIENCE
   ============================================================ */

const navy = "#101A2C";
const blue = "#2457D6";
const yellow = "#E9B82F";
const paper = "#F7F5EF";
const soft = "#ECE8DE";

/* ============================================================
   DATA
   ============================================================ */

const nav = [
  { name: "Why Skilvyn", href: "#why" },
  { name: "How it works", href: "#how" },
  { name: "For schools", href: "#schools" },
];

const capabilities = [
  {
    title: "Problem solving",
    description:
      "Students learn to break unfamiliar problems into smaller decisions.",
    icon: Brain,
  },
  {
    title: "Building",
    description:
      "Ideas move off the page and become something students can actually test.",
    icon: Hammer,
  },
  {
    title: "Communication",
    description:
      "Students explain their choices, defend them and listen to others.",
    icon: Users,
  },
  {
    title: "Judgement",
    description:
      "Not every decision has a perfect answer. Students learn to work with that.",
    icon: Compass,
  },
];

const journey = [
  {
    number: "01",
    title: "Encounter",
    text: "Start with a situation rather than a chapter.",
  },
  {
    number: "02",
    title: "Question",
    text: "Figure out what matters and what is still missing.",
  },
  {
    number: "03",
    title: "Create",
    text: "Build, test, calculate, write, design or decide.",
  },
  {
    number: "04",
    title: "Defend",
    text: "Explain why you chose your approach.",
  },
  {
    number: "05",
    title: "Reflect",
    text: "Look at the result and decide what you would change.",
  },
];

const progressSteps = [
  {
    number: "01",
    title: "I can start.",
    text: "I know how to approach something I have never seen before.",
  },
  {
    number: "02",
    title: "I can work through it.",
    text: "I can gather information, test ideas and change direction.",
  },
  {
    number: "03",
    title: "I can explain it.",
    text: "I can communicate the reasoning behind my decisions.",
  },
  {
    number: "04",
    title: "I can improve it.",
    text: "I can look at what happened and make the next attempt better.",
  },
];

const subjects = [
  "Technology",
  "Artificial Intelligence",
  "Cybersecurity",
  "Entrepreneurship",
  "Finance",
  "Communication",
  "Design",
  "Research",
];

const schoolFeatures = [
  {
    title: "Existing curriculum",
    text: "The academic foundation stays where it is.",
  },
  {
    title: "Practical experiences",
    text: "Students get structured opportunities to apply it.",
  },
  {
    title: "Visible development",
    text: "Schools can follow capability as it develops.",
  },
];

const ecosystem = [
  {
    title: "Student",
    text: "Learns by doing, reflecting and improving.",
    icon: Users,
  },
  {
    title: "Teacher",
    text: "Sees how students approach unfamiliar situations.",
    icon: Lightbulb,
  },
  {
    title: "School",
    text: "Gets a clearer picture of practical development.",
    icon: Layers3,
  },
  {
    title: "Parent",
    text: "Can see growth beyond marks and certificates.",
    icon: Target,
  },
];

const labCards = [
  {
    number: "01",
    title: "Solve",
    text: "Find a way through an unfamiliar problem.",
    icon: Brain,
  },
  {
    number: "02",
    title: "Build",
    text: "Turn an idea into something testable.",
    icon: Hammer,
  },
  {
    number: "03",
    title: "Explain",
    text: "Make the reasoning visible to others.",
    icon: Users,
  },
];

/* ============================================================
   MAGNETIC BUTTON
   ============================================================ */

function MagneticButton({
  children,
  href,
  dark = false,
}: {
  children: React.ReactNode;
  href: string;
  dark?: boolean;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, {
    stiffness: 280,
    damping: 22,
    mass: 0.4,
  });

  const springY = useSpring(y, {
    stiffness: 280,
    damping: 22,
    mass: 0.4,
  });

  function move(e: React.MouseEvent<HTMLAnchorElement>) {
    const rect = e.currentTarget.getBoundingClientRect();

    x.set((e.clientX - rect.left - rect.width / 2) * 0.14);
    y.set((e.clientY - rect.top - rect.height / 2) * 0.14);
  }

  function leave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.a
      href={href}
      style={{ x: springX, y: springY }}
      onMouseMove={move}
      onMouseLeave={leave}
      whileTap={{ scale: 0.96 }}
      className={`group inline-flex items-center gap-3 rounded-full px-7 py-4 text-[11px] font-bold uppercase tracking-[0.12em] transition ${
        dark
          ? "bg-white text-[#101A2C] hover:bg-[#E9B82F]"
          : "bg-[#2457D6] text-white hover:bg-[#101A2C]"
      }`}
    >
      {children}

      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/10">
        <ArrowRight
          size={13}
          className="transition-transform duration-300 group-hover:translate-x-1"
        />
      </span>
    </motion.a>
  );
}

/* ============================================================
   REVEAL
   ============================================================ */

function Reveal({
  children,
  delay = 0,
  y = 60,
  scale = 0.97,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  scale?: number;
}) {
  return (
    <motion.div
      initial={{
        opacity: 0,
        y,
        scale,
        filter: "blur(7px)",
      }}
      whileInView={{
        opacity: 1,
        y: 0,
        scale: 1,
        filter: "blur(0px)",
      }}
      viewport={{
        once: true,
        amount: 0.12,
        margin: "0px 0px -70px 0px",
      }}
      transition={{
        duration: 1.05,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

/* ============================================================
   FLOATING ORB
   ============================================================ */

function FloatingOrb({
  className = "",
  color = blue,
  size = 20,
  delay = 0,
}: {
  className?: string;
  color?: string;
  size?: number;
  delay?: number;
}) {
  return (
    <motion.div
      animate={{
        y: [0, -18, 0, 12, 0],
        x: [0, 8, 0, -7, 0],
        scale: [1, 1.08, 1, 0.95, 1],
      }}
      transition={{
        duration: 6 + delay,
        repeat: Infinity,
        ease: "easeInOut",
        delay,
      }}
      className={`absolute rounded-full ${className}`}
      style={{
        width: size,
        height: size,
        background: color,
        boxShadow: `0 15px 35px ${color}33`,
      }}
    />
  );
}

/* ============================================================
   KINETIC HERO
   ============================================================ */

function KineticHero() {
  const scene = useRef<HTMLDivElement>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, {
    stiffness: 90,
    damping: 22,
    mass: 0.6,
  });

  const smoothY = useSpring(mouseY, {
    stiffness: 90,
    damping: 22,
    mass: 0.6,
  });

  const rotateX = useSpring(
    useTransform(smoothY, [-0.5, 0.5], [12, -12]),
    {
      stiffness: 110,
      damping: 25,
    }
  );

  const rotateY = useSpring(
    useTransform(smoothX, [-0.5, 0.5], [-15, 15]),
    {
      stiffness: 110,
      damping: 25,
    }
  );

  const { scrollYProgress } = useScroll({
    target: scene,
    offset: ["start end", "end start"],
  });

  const sceneY = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    [100, 0, -100]
  );

  const orbitY = useTransform(
    scrollYProgress,
    [0, 1],
    [60, -70]
  );

  const blueX = useTransform(
    scrollYProgress,
    [0, 1],
    [-35, 45]
  );

  const blueY = useTransform(
    scrollYProgress,
    [0, 1],
    [70, -90]
  );

  const yellowY = useTransform(
    scrollYProgress,
    [0, 1],
    [80, -80]
  );

  function move(e: React.MouseEvent<HTMLDivElement>) {
    if (!scene.current) return;

    const rect = scene.current.getBoundingClientRect();

    mouseX.set(
      (e.clientX - rect.left) / rect.width - 0.5
    );

    mouseY.set(
      (e.clientY - rect.top) / rect.height - 0.5
    );
  }

  function leave() {
    mouseX.set(0);
    mouseY.set(0);
  }

  return (
    <div
      ref={scene}
      onMouseMove={move}
      onMouseLeave={leave}
      className="relative h-[650px] w-full"
      style={{
        perspective: "1600px",
        transformStyle: "preserve-3d",
      }}
    >
      {/* Ambient light */}

      <motion.div
        animate={{
          scale: [1, 1.16, 1],
          opacity: [0.16, 0.32, 0.16],
        }}
        transition={{
          duration: 9,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute left-[18%] top-[18%] h-[390px] w-[390px] rounded-full bg-[#2457D6]/20 blur-[120px]"
      />

      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.05, 0.14, 0.05],
        }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 1,
        }}
        className="absolute right-[5%] top-[45%] h-[250px] w-[250px] rounded-full bg-[#E9B82F]/20 blur-[90px]"
      />

      {/* Giant orbit */}

      <motion.div
        style={{ y: orbitY }}
        animate={{ rotate: 360 }}
        transition={{
          duration: 42,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute left-[2%] top-[2%] h-[570px] w-[570px] rounded-full border border-[#101A2C]/10"
      >
        <motion.div
          animate={{
            scale: [1, 1.4, 1],
            opacity: [0.25, 0.9, 0.25],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
          }}
          className="absolute right-[-3px] top-1/2 h-3 w-3 rounded-full bg-[#2457D6]"
        />
      </motion.div>

      <motion.div
        style={{ y: orbitY }}
        animate={{ rotate: -360 }}
        transition={{
          duration: 27,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute left-[13%] top-[14%] h-[410px] w-[410px] rounded-full border border-[#2457D6]/15"
      >
        <div className="absolute left-[9%] top-[15%] h-2 w-2 rounded-full bg-[#E9B82F]" />
      </motion.div>

      <motion.div
        animate={{ rotate: 360 }}
        transition={{
          duration: 70,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute left-[-5%] top-[-9%] h-[700px] w-[700px] rounded-full border border-[#101A2C]/5"
      />

      {/* Main 3D system */}

      <motion.div
        style={{
          rotateX,
          rotateY,
          y: sceneY,
        }}
        className="absolute inset-0"
      >
        {/* Ground shadow */}

        <motion.div
          animate={{
            scaleX: [1, 1.1, 1],
            opacity: [0.1, 0.18, 0.1],
          }}
          transition={{
            duration: 5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute left-[18%] top-[68%] h-[80px] w-[390px] rounded-full bg-[#101A2C] blur-[34px]"
        />

        {/* Rear plane */}

        <motion.div
          animate={{
            rotateZ: [17, 18, 17, 16, 17],
            y: [0, -5, 0, 5, 0],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute left-[20%] top-[15%] h-[340px] w-[270px] rounded-[28px] bg-[#101A2C]"
          style={{ translateZ: -100 }}
        />

        {/* Blue plane */}

        <motion.div
          style={{
            x: blueX,
            y: blueY,
            translateZ: -30,
          }}
          animate={{
            rotateZ: [-13, -10.5, -13],
          }}
          transition={{
            duration: 9,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute left-[28%] top-[8%] h-[380px] w-[265px] rounded-[28px] bg-[#2457D6] shadow-[0_35px_80px_rgba(36,87,214,.20)]"
          
        />

        {/* Blue diagonal stripe */}

        <motion.div
          animate={{
            x: ["-10%", "115%"],
            opacity: [0, 0.22, 0],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1,
          }}
          className="absolute left-[24%] top-[15%] h-[430px] w-[18px] rotate-[25deg] bg-white blur-[7px]"
          style={{ translateZ: 10 }}
        />

        {/* Yellow core */}

        <motion.div
          style={{
            y: yellowY,
            translateZ: 65,
          }}
          animate={{
            rotateZ: [0, 2.2, 0, -2.2, 0],
            rotateY: [0, 1.5, 0, -1.5, 0],
          }}
          transition={{
            duration: 9,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          whileHover={{
            scale: 1.035,
          }}
          className="absolute left-[36%] top-[18%] h-[365px] w-[240px] overflow-hidden rounded-[28px] bg-[#E9B82F] shadow-[0_45px_100px_rgba(16,26,44,.22)]"
        >
          {/* shine */}

          <motion.div
            animate={{
              y: [-80, 430],
              opacity: [0, 0.28, 0],
            }}
            transition={{
              duration: 7,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute left-0 right-0 top-0 h-24 bg-white/30 blur-2xl"
          />

          {/* top dot */}

          <motion.div
            animate={{
              scale: [1, 1.25, 1],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
            }}
            className="absolute left-8 top-8 h-3 w-3 rounded-full bg-[#101A2C]"
          />

          {/* fake interface */}

          <div className="absolute left-8 right-8 top-[105px]">
            <div className="flex items-center justify-between">
              <div className="h-2 w-20 rounded-full bg-[#101A2C]/25" />
              <div className="h-2 w-8 rounded-full bg-[#101A2C]/15" />
            </div>

            <div className="mt-8 h-[1px] w-full bg-[#101A2C]/15" />

            <div className="mt-8 grid grid-cols-3 gap-2">
              {[1, 2, 3].map((item) => (
                <motion.div
                  key={item}
                  animate={{
                    opacity: [0.25, 0.55, 0.25],
                  }}
                  transition={{
                    duration: 2.5,
                    delay: item * 0.25,
                    repeat: Infinity,
                  }}
                  className="h-14 rounded-lg bg-[#101A2C]/10"
                />
              ))}
            </div>
          </div>

          {/* graph */}

          <div className="absolute bottom-9 left-8 right-8">
            <div className="h-[2px] w-full bg-[#101A2C]/20" />

            <div className="mt-5 flex items-end gap-2">
              {[30, 52, 42, 72, 60, 88].map(
                (height, index) => (
                  <motion.div
                    key={index}
                    animate={{
                      height: [`${height}%`, `${Math.min(height + 8, 96)}%`, `${height}%`],
                    }}
                    transition={{
                      duration: 2.8 + index * 0.2,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="w-full origin-bottom bg-[#101A2C]"
                    style={{
                      minHeight: 16,
                      maxHeight: 80,
                    }}
                  />
                )
              )}
            </div>
          </div>
        </motion.div>

        {/* Sphere */}

        <motion.div
          animate={{
            y: [0, -22, 0, 13, 0],
            x: [0, 12, 0, -8, 0],
            rotateZ: [0, 12, 0, -12, 0],
          }}
          transition={{
            duration: 7,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute left-[9%] top-[34%] h-[82px] w-[82px] rounded-full bg-[#2457D6] shadow-[0_25px_50px_rgba(36,87,214,.30)]"
          style={{ translateZ: 150 }}
        >
          <div className="absolute inset-[18%] rounded-full bg-white/10 blur-md" />
        </motion.div>

        {/* Yellow orb */}

        <motion.div
          animate={{
            y: [0, 18, 0, -12, 0],
            x: [0, -7, 0, 8, 0],
            scale: [1, 1.12, 1],
          }}
          transition={{
            duration: 5.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute right-[8%] top-[57%] h-[42px] w-[42px] rounded-full bg-[#E9B82F]"
          style={{ translateZ: 160 }}
        />

        {/* Dark orb */}

        <motion.div
          animate={{
            y: [0, -14, 0],
            x: [0, 9, 0],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
          }}
          className="absolute right-[20%] top-[13%] h-4 w-4 rounded-full bg-[#101A2C]"
          style={{ translateZ: 180 }}
        />

        {/* Lines */}

        <motion.div
          animate={{
            rotateZ: [8, 16, 8, 0, 8],
            scaleX: [1, 1.1, 1],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute left-[2%] top-[65%] h-px w-[180px] bg-[#101A2C]/25"
          style={{ translateZ: 130 }}
        />

        <motion.div
          animate={{
            rotateZ: [-10, -5, -10],
            scaleX: [1, 0.8, 1],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
          }}
          className="absolute right-[4%] top-[25%] h-px w-[100px] bg-[#2457D6]/30"
          style={{ translateZ: 130 }}
        />

        {/* particles */}

        {[0, 1, 2, 3, 4, 5, 6].map((item) => (
          <motion.div
            key={item}
            animate={{
              y: [0, -20 - item * 2, 0],
              x: [0, item % 2 ? 9 : -9, 0],
              opacity: [0.15, 0.8, 0.15],
              scale: [0.7, 1.2, 0.7],
            }}
            transition={{
              duration: 3.5 + item * 0.45,
              repeat: Infinity,
              ease: "easeInOut",
              delay: item * 0.3,
            }}
            className="absolute h-2 w-2 rounded-full bg-[#101A2C]/35"
            style={{
              left: `${10 + item * 12}%`,
              top: `${14 + (item % 4) * 18}%`,
              translateZ: 190 + item * 10,
            }}
          />
        ))}
      </motion.div>
    </div>
  );
}

/* ============================================================
   PARALLAX STATEMENT
   ============================================================ */

function ParallaxStatement() {
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const x = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    ["-18%", "0%", "18%"]
  );

  const rotate = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    [-5, 0, 5]
  );

  const scale = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    [0.82, 1, 0.86]
  );

  return (
    <motion.div
      ref={ref}
      style={{ x, rotate, scale }}
      className="relative"
    >
      <motion.div
        animate={{
          rotate: 360,
        }}
        transition={{
          duration: 35,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute -left-16 -top-24 h-48 w-48 rounded-full border border-white/15"
      />

      <motion.div
        animate={{
          rotate: -360,
        }}
        transition={{
          duration: 45,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute -bottom-32 right-0 h-72 w-72 rounded-full border border-white/10"
      />

      <h2 className="relative max-w-[1250px] text-6xl font-black leading-[.81] tracking-[-.075em] text-white sm:text-8xl lg:text-[9rem]">
        Give students
        <br />
        something worth
        <br />
        <span className="font-serif font-normal italic text-[#F5D76E]">
          figuring out.
        </span>
      </h2>
    </motion.div>
  );
}

/* ============================================================
   PROGRESS VISUAL
   ============================================================ */

function ProgressVisual() {
  const ref = useRef<HTMLDivElement>(null);

  const inView = useInView(ref, {
    once: true,
    amount: 0.25,
  });

  const bars = [28, 43, 51, 66, 73, 87];

  return (
    <div
      ref={ref}
      className="relative min-h-[470px] border-y border-[#101A2C]/15 py-12"
    >
      <div className="absolute right-0 top-0 font-mono text-[9px] uppercase tracking-[.2em] text-[#8A929E]">
        Capability / trajectory
      </div>

      <div className="flex h-[330px] items-end gap-4 pt-8 sm:gap-7">
        {bars.map((height, index) => (
          <motion.div
            key={index}
            initial={{
              height: 0,
              opacity: 0,
            }}
            animate={
              inView
                ? {
                    height: `${height}%`,
                    opacity: 1,
                  }
                : {}
            }
            transition={{
              duration: 1.1,
              delay: index * 0.12,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="group relative flex-1 bg-[#2457D6]"
          >
            <motion.div
              initial={{
                scaleY: 0,
              }}
              animate={
                inView
                  ? {
                      scaleY: 1,
                    }
                  : {}
              }
              transition={{
                duration: 0.8,
                delay: 0.5 + index * 0.1,
              }}
              className="absolute inset-x-0 bottom-0 h-full origin-bottom bg-[#101A2C]/10"
            />

            <motion.span
              initial={{
                opacity: 0,
                y: 10,
              }}
              animate={
                inView
                  ? {
                      opacity: 1,
                      y: 0,
                    }
                  : {}
              }
              transition={{
                delay: 0.9 + index * 0.08,
              }}
              className="absolute -top-7 left-0 font-mono text-[9px] text-[#7C8592]"
            >
              {index + 1}
            </motion.span>
          </motion.div>
        ))}
      </div>

      <div className="mt-8 flex justify-between text-[9px] font-bold uppercase tracking-[.16em] text-[#8A929E]">
        <span>Starting point</span>
        <span>Developing</span>
        <span>Independent</span>
      </div>
    </div>
  );
}

/* ============================================================
   FLOATING NETWORK
   ============================================================ */

function NetworkVisual() {
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const rotate = useTransform(
    scrollYProgress,
    [0, 1],
    [-8, 8]
  );

  const y = useTransform(
    scrollYProgress,
    [0, 1],
    [80, -80]
  );

  const nodes = [
    { x: "16%", y: "20%", size: 72, color: blue },
    { x: "53%", y: "10%", size: 42, color: yellow },
    { x: "76%", y: "32%", size: 62, color: navy },
    { x: "36%", y: "55%", size: 92, color: yellow },
    { x: "66%", y: "68%", size: 48, color: blue },
    { x: "15%", y: "76%", size: 35, color: navy },
  ];

  return (
    <motion.div
      ref={ref}
      style={{ rotate, y }}
      className="relative h-[600px] w-full"
    >
      {/* connecting lines */}

      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 800 600"
        preserveAspectRatio="none"
      >
        <motion.path
          d="M130 140 C280 50 370 90 420 230 C470 370 610 100 680 190"
          fill="none"
          stroke={navy}
          strokeOpacity="0.15"
          strokeWidth="1"
          strokeDasharray="8 12"
          animate={{
            strokeDashoffset: [0, -100],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "linear",
          }}
        />

        <motion.path
          d="M130 470 C280 360 350 520 520 410 C620 340 660 440 690 420"
          fill="none"
          stroke={blue}
          strokeOpacity="0.18"
          strokeWidth="1"
          strokeDasharray="6 10"
          animate={{
            strokeDashoffset: [0, 120],
          }}
          transition={{
            duration: 12,
            repeat: Infinity,
            ease: "linear",
          }}
        />

        <path
          d="M420 230 C420 310 420 390 520 410"
          fill="none"
          stroke={navy}
          strokeOpacity="0.1"
          strokeWidth="1"
        />
      </svg>

      {nodes.map((node, index) => (
        <motion.div
          key={index}
          animate={{
            y: [0, -15 - index * 2, 0],
            scale: [1, 1.08, 1],
          }}
          transition={{
            duration: 4.5 + index * 0.55,
            repeat: Infinity,
            ease: "easeInOut",
            delay: index * 0.2,
          }}
          className="absolute rounded-full shadow-[0_25px_60px_rgba(16,26,44,.12)]"
          style={{
            left: node.x,
            top: node.y,
            width: node.size,
            height: node.size,
            background: node.color,
          }}
        >
          <div className="absolute inset-[25%] rounded-full border border-white/25" />
        </motion.div>
      ))}

      <motion.div
        animate={{
          rotate: 360,
        }}
        transition={{
          duration: 28,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute left-[40%] top-[32%] h-[170px] w-[170px] rounded-full border border-[#2457D6]/15"
      />

      <motion.div
        animate={{
          rotate: -360,
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute left-[44%] top-[37%] h-[90px] w-[90px] rounded-full border border-[#101A2C]/10"
      />

      <div className="absolute left-[48%] top-[43%] flex h-14 w-14 items-center justify-center rounded-full bg-[#101A2C] text-white shadow-xl">
        <Network size={20} />
      </div>
    </motion.div>
  );
}

/* ============================================================
   SKILL GRAPH
   ============================================================ */

function SkillGraph() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, {
    once: true,
    amount: 0.3,
  });

  const points = [
    [0, 78],
    [15, 68],
    [30, 73],
    [45, 49],
    [60, 55],
    [76, 30],
    [100, 18],
  ];

  const path = points
    .map(([x, y], index) => `${index === 0 ? "M" : "L"} ${x} ${y}`)
    .join(" ");

  return (
    <div ref={ref} className="relative h-[400px] w-full">
      <div className="absolute inset-0 flex flex-col justify-between">
        {[0, 1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-px w-full bg-[#101A2C]/10"
          />
        ))}
      </div>

      <svg
        className="absolute inset-0 h-full w-full overflow-visible"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <motion.path
          d={path}
          fill="none"
          stroke={blue}
          strokeWidth="1.4"
          vectorEffect="non-scaling-stroke"
          initial={{
            pathLength: 0,
          }}
          animate={
            inView
              ? {
                  pathLength: 1,
                }
              : {}
          }
          transition={{
            duration: 2,
            ease: [0.16, 1, 0.3, 1],
          }}
        />

        <motion.path
          d={`${path} L 100 100 L 0 100 Z`}
          fill={blue}
          fillOpacity="0.06"
          stroke="none"
          initial={{
            opacity: 0,
          }}
          animate={
            inView
              ? {
                  opacity: 1,
                }
              : {}
          }
          transition={{
            duration: 1.5,
            delay: 0.5,
          }}
        />
      </svg>

      {points.map(([x, y], index) => (
        <motion.div
          key={index}
          initial={{
            scale: 0,
            opacity: 0,
          }}
          animate={
            inView
              ? {
                  scale: 1,
                  opacity: 1,
                }
              : {}
          }
          transition={{
            delay: 0.35 + index * 0.18,
            type: "spring",
            stiffness: 180,
            damping: 16,
          }}
          className="absolute h-3 w-3 rounded-full border-2 border-white bg-[#2457D6] shadow-md"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            transform: "translate(-50%, -50%)",
          }}
        />
      ))}
    </div>
  );
}

/* ============================================================
   MAIN PAGE
   ============================================================ */

export function HomePage() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeCapability, setActiveCapability] = useState(0);

  const heroRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const heroScale = useTransform(
    scrollYProgress,
    [0, 1],
    [1, 0.84]
  );

  const heroY = useTransform(
    scrollYProgress,
    [0, 1],
    [0, -120]
  );

  const heroOpacity = useTransform(
    scrollYProgress,
    [0, 0.7, 1],
    [1, 1, 0]
  );

  return (
    <main
      className="min-h-screen overflow-x-hidden text-[#101A2C]"
      style={{
        background: paper,
      }}
    >
      <style>{`
        html {
          scroll-behavior: smooth;
        }

        body {
          overflow-x: hidden;
        }

        ::selection {
          background: #2457D6;
          color: white;
        }

        .paper-noise {
          background-image:
            url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.025'/%3E%3C/svg%3E");
        }

        .fine-grid {
          background-image:
            linear-gradient(rgba(16,26,44,.035) 1px, transparent 1px),
            linear-gradient(90deg, rgba(16,26,44,.035) 1px, transparent 1px);
          background-size: 72px 72px;
        }

        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }

        .hide-scrollbar {
          scrollbar-width: none;
        }
      `}</style>

      {/* ======================================================
          NAVIGATION
      ====================================================== */}

      <header className="fixed left-0 right-0 top-0 z-50 px-5 pt-5 lg:px-8">
        <motion.nav
          initial={{
            y: -30,
            opacity: 0,
          }}
          animate={{
            y: 0,
            opacity: 1,
          }}
          transition={{
            duration: 0.8,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="mx-auto flex max-w-[1450px] items-center justify-between"
        >
          <Link
            to="/"
            className="group flex items-center gap-3"
          >
            <motion.div
              whileHover={{
                rotate: 180,
                scale: 1.08,
              }}
              transition={{
                type: "spring",
                stiffness: 240,
                damping: 16,
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#101A2C] text-[13px] font-black text-white"
            >
              S
            </motion.div>

            <span className="text-[21px] font-black tracking-[-.07em]">
              skilvyn
            </span>
          </Link>

          <div className="hidden items-center gap-10 md:flex">
            {nav.map((item, index) => (
              <motion.a
                key={item.href}
                href={item.href}
                whileHover={{
                  y: -2,
                }}
                transition={{
                  type: "spring",
                  stiffness: 300,
                  damping: 20,
                }}
                className="text-[11px] font-semibold text-[#667080] transition hover:text-[#101A2C]"
              >
                {item.name}
              </motion.a>
            ))}
          </div>

          <div className="hidden md:block">
            <Link
              to="/for-schools"
              className="group flex items-center gap-2 rounded-full bg-[#101A2C] px-5 py-3 text-[10px] font-bold uppercase tracking-[.12em] text-white transition hover:bg-[#2457D6]"
            >
              For schools

              <ArrowUpRight
                size={13}
                className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-full border border-[#101A2C]/10 bg-[#F7F5EF] p-2.5 md:hidden"
          >
            {mobileOpen ? (
              <X size={18} />
            ) : (
              <Menu size={18} />
            )}
          </button>
        </motion.nav>

        {mobileOpen && (
          <motion.div
            initial={{
              opacity: 0,
              y: -15,
              scale: 0.98,
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            className="mx-auto mt-4 max-w-[1450px] border border-[#101A2C]/10 bg-[#F7F5EF] p-5 shadow-xl md:hidden"
          >
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block border-b border-[#101A2C]/10 py-4 text-sm font-semibold"
              >
                {item.name}
              </a>
            ))}
          </motion.div>
        )}
      </header>

      {/* ======================================================
          01 — HERO
      ====================================================== */}

      <section
        ref={heroRef}
        className="relative min-h-screen overflow-hidden px-5 pb-20 pt-32 sm:px-8 lg:px-12"
      >
        <div className="paper-noise pointer-events-none absolute inset-0 opacity-60" />
        <div className="fine-grid pointer-events-none absolute inset-0 opacity-50" />

        {/* diagonal blue motion */}

        <motion.div
          animate={{
            x: ["-12%", "105%"],
            y: ["20%", "-10%"],
            rotate: [-16, -12, -16],
          }}
          transition={{
            duration: 18,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="pointer-events-none absolute left-[-30%] top-[60%] h-[90px] w-[180%] rotate-[-14deg] bg-[#2457D6]/[0.045] blur-[2px]"
        />

        <motion.div
          style={{
            scale: heroScale,
            y: heroY,
            opacity: heroOpacity,
          }}
          className="relative mx-auto grid min-h-[calc(100vh-150px)] max-w-[1450px] items-center gap-6 lg:grid-cols-[1.02fr_.98fr]"
        >
          <div className="relative z-10">
            <motion.div
              initial={{
                opacity: 0,
                x: -25,
              }}
              animate={{
                opacity: 1,
                x: 0,
              }}
              transition={{
                duration: 0.8,
                delay: 0.15,
              }}
              className="mb-8 flex items-center gap-3"
            >
              {/* <span className="h-px w-9 bg-[#2457D6]" /> */}
              {/* <span className="text-[10px] font-bold uppercase tracking-[.2em] text-[#737D8A]">
                Education, beyond the lesson
              </span> */}
            </motion.div>

            <motion.h1
              initial={{
                opacity: 0,
                y: 70,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 1.15,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="max-w-[900px] text-[clamp(4.3rem,9vw,9.6rem)] font-black leading-[.77] tracking-[-.095em]"
            >
              Lear n it.
              <br />

              <span className="font-serif font-normal italic text-[#2457D6]">
                Use it.
              </span>

              <br />

              Live it.
            </motion.h1>

            <motion.p
              initial={{
                opacity: 0,
                y: 35,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 0.85,
                delay: 0.35,
              }}
              className="mt-10 max-w-xl text-base leading-7 text-[#687384] sm:text-lg"
            >
              {/* Skilvyn brings practical experiences into education —
              giving students a place to apply knowledge, make decisions
              and learn from what happens next. */}
            </motion.p>

            <motion.div
              initial={{
                opacity: 0,
                y: 25,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 0.7,
                delay: 0.55,
              }}
              className="mt-9 flex flex-wrap items-center gap-5"
            >
              <MagneticButton href="#why">
                Explore Skilvyn
              </MagneticButton>

              <a
                href="#how"
                className="group flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.12em] text-[#667080]"
              >
                See the approach

                <ArrowDown
                  size={14}
                  className="transition-transform duration-300 group-hover:translate-y-1"
                />
              </a>
            </motion.div>
          </div>

          <KineticHero />
        </motion.div>
      </section>

      {/* ======================================================
          02 — WHY
      ====================================================== */}

      <section
        id="why"
        className="relative overflow-hidden bg-[#101A2C] px-5 py-36 text-white sm:px-8 lg:px-12 lg:py-52"
      >
        <div className="paper-noise absolute inset-0 opacity-20" />

        <motion.div
          animate={{
            x: ["-20%", "120%"],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "linear",
          }}
          className="absolute top-[22%] h-px w-[60%] bg-white/10"
        />

        <div className="relative mx-auto max-w-[1450px]">
          <Reveal>
            <h2 className="max-w-[1250px] text-5xl font-black leading-[.84] tracking-[-.075em] sm:text-7xl lg:text-[7.5rem]">
              Education gives you
              <br />
              the pieces.
              <br />

              <span className="font-serif font-normal italic text-[#E9B82F]">
                Life gives you the puzzle.
              </span>
            </h2>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="mt-24 grid gap-14 lg:grid-cols-[.75fr_1fr] lg:items-end">
              <div className="relative h-px w-full overflow-hidden bg-white/10">
                <motion.div
                  animate={{
                    x: ["-100%", "100%"],
                  }}
                  transition={{
                    duration: 3.5,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                  className="absolute inset-y-0 w-1/3 bg-[#E9B82F]"
                />
              </div>

              <p className="max-w-2xl text-lg leading-8 text-[#8E99AB]">
                A student can remember a formula and still struggle
                to know when to use it. They can know the theory and
                still hesitate when the situation is unfamiliar.
                Practical learning closes that distance.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ======================================================
          03 — CAPABILITIES
      ====================================================== */}

      <section className="relative overflow-hidden px-5 py-36 sm:px-8 lg:px-12 lg:py-48">
        <FloatingOrb
          className="right-[7%] top-[13%]"
          size={15}
          color={yellow}
        />

        <FloatingOrb
          className="left-[5%] top-[48%]"
          size={9}
          color={blue}
          delay={1}
        />

        <div className="mx-auto max-w-[1450px]">
          <Reveal>
            <h2 className="max-w-5xl text-5xl font-black leading-[.85] tracking-[-.07em] sm:text-7xl lg:text-[7rem]">
              We care about what
              <br />
              happens{" "}
              <span className="font-serif font-normal italic text-[#2457D6]">
                after
              </span>
              <br />
              the lesson.
            </h2>
          </Reveal>

          <div className="mt-28 grid gap-16 lg:grid-cols-[.65fr_1.35fr]">
            <Reveal>
              <motion.div
                whileHover={{
                  scale: 1.015,
                }}
                className="relative min-h-[560px] overflow-hidden bg-[#E8E1D4] p-8"
              >
                <motion.div
                  animate={{
                    rotate: 360,
                  }}
                  transition={{
                    duration: 25,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                  className="absolute -right-28 -top-28 h-[390px] w-[390px] rounded-full border border-[#101A2C]/10"
                />

                <motion.div
                  animate={{
                    rotate: -360,
                  }}
                  transition={{
                    duration: 35,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                  className="absolute -bottom-40 -left-20 h-[420px] w-[420px] rounded-full border border-[#2457D6]/10"
                />

                <motion.div
                  animate={{
                    y: [0, -18, 0],
                    x: [0, 7, 0],
                  }}
                  transition={{
                    duration: 5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="absolute left-10 top-20 h-24 w-24 rounded-full bg-[#2457D6]"
                />

                <motion.div
                  animate={{
                    y: [0, 15, 0],
                    scale: [1, 1.15, 1],
                  }}
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                  }}
                  className="absolute right-16 top-[38%] h-8 w-8 rounded-full bg-[#E9B82F]"
                />

                <motion.div
                  key={activeCapability}
                  initial={{
                    opacity: 0,
                    y: 35,
                    rotate: -4,
                    scale: 0.97,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    rotate: 0,
                    scale: 1,
                  }}
                  transition={{
                    duration: 0.65,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="absolute bottom-10 left-10 right-10"
                >
                  {React.createElement(
                    capabilities[activeCapability].icon,
                    {
                      size: 30,
                      strokeWidth: 1.5,
                    }
                  )}

                  <h3 className="mt-8 text-5xl font-black tracking-[-.06em]">
                    {capabilities[activeCapability].title}
                  </h3>

                  <p className="mt-5 max-w-md text-sm leading-6 text-[#697384]">
                    {capabilities[activeCapability].description}
                  </p>
                </motion.div>
              </motion.div>
            </Reveal>

            <div className="border-y border-[#101A2C]/10">
              {capabilities.map((item, index) => (
                <Reveal
                  key={item.title}
                  delay={index * 0.07}
                >
                  <motion.button
                    whileHover={{
                      x: 12,
                      backgroundColor: "rgba(36,87,214,.035)",
                    }}
                    onMouseEnter={() =>
                      setActiveCapability(index)
                    }
                    onClick={() =>
                      setActiveCapability(index)
                    }
                    className="group flex w-full items-center justify-between border-b border-[#101A2C]/10 px-2 py-9 text-left last:border-b-0"
                  >
                    <div className="flex items-center gap-8">
                      <span className="font-mono text-[10px] text-[#9AA2AE]">
                        0{index + 1}
                      </span>

                      <h3
                        className={`text-2xl font-semibold tracking-[-.03em] transition ${
                          activeCapability === index
                            ? "text-[#2457D6]"
                            : ""
                        }`}
                      >
                        {item.title}
                      </h3>
                    </div>

                    <ArrowUpRight
                      size={18}
                      className={`transition duration-300 ${
                        activeCapability === index
                          ? "-translate-y-1 translate-x-1 text-[#2457D6]"
                          : "text-[#A0A8B3]"
                      }`}
                    />
                  </motion.button>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================
          04 — HOW IT WORKS
      ====================================================== */}

      <section
        id="how"
        className="relative overflow-hidden bg-[#E9E3D8] px-5 py-36 sm:px-8 lg:px-12 lg:py-48"
      >
        <motion.div
          animate={{
            rotate: [0, 8, 0, -8, 0],
          }}
          transition={{
            duration: 18,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute right-[-8%] top-[10%] h-[520px] w-[520px] rounded-full border border-[#101A2C]/10"
        />

        <div className="mx-auto max-w-[1450px]">
          <Reveal>
            <h2 className="max-w-6xl text-5xl font-black leading-[.84] tracking-[-.07em] sm:text-7xl lg:text-[7.4rem]">
              A different way
              <br />
              to{" "}
              <span className="font-serif font-normal italic text-[#2457D6]">
                learn.
              </span>
            </h2>
          </Reveal>

          <div className="mt-28 border-y border-[#101A2C]/15">
            {journey.map((item, index) => (
              <Reveal
                key={item.number}
                delay={index * 0.08}
              >
                <motion.div
                  whileHover={{
                    x: 14,
                    backgroundColor: "rgba(255,255,255,.24)",
                  }}
                  className="group grid gap-8 border-b border-[#101A2C]/15 px-3 py-10 last:border-b-0 md:grid-cols-[100px_1fr_1fr] md:items-center"
                >
                  <span className="font-mono text-[10px] text-[#8E96A3]">
                    {item.number}
                  </span>

                  <h3 className="text-3xl font-semibold tracking-[-.04em] transition group-hover:text-[#2457D6]">
                    {item.title}
                  </h3>

                  <p className="max-w-md text-sm leading-6 text-[#737D8B]">
                    {item.text}
                  </p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ======================================================
          05 — GIANT STATEMENT
      ====================================================== */}

      <section className="relative h-[140vh] bg-[#2457D6]">
        <div className="sticky top-0 flex h-screen items-center overflow-hidden px-5 sm:px-8 lg:px-12">
          <div className="mx-auto w-full max-w-[1450px]">
            <ParallaxStatement />
          </div>

          <motion.div
            animate={{
              x: ["-10%", "110%"],
              rotate: [25, 25],
            }}
            transition={{
              duration: 14,
              repeat: Infinity,
              ease: "linear",
            }}
            className="pointer-events-none absolute bottom-[22%] h-px w-[40%] bg-white/30"
          />
        </div>
      </section>

      {/* ======================================================
          06 — STUDENT PROGRESS
      ====================================================== */}

      <section className="px-5 py-36 sm:px-8 lg:px-12 lg:py-48">
        <div className="mx-auto max-w-[1450px]">
          <div className="grid gap-20 lg:grid-cols-[.72fr_1.28fr]">
            <Reveal>
              <div className="lg:sticky lg:top-32">
                {/* <span className="font-mono text-[10px] uppercase tracking-[.2em] text-[#8D96A3]">
                  Student development
                </span> */}

                <h2 className="mt-8 text-5xl font-black leading-[.85] tracking-[-.065em] sm:text-7xl">
                  The student
                  <br />
                  should see
                  <br />
                  their own
                  <span className="font-serif font-normal italic text-[#2457D6]">
                    {" "}progress.
                  </span>
                </h2>

                {/* <p className="mt-8 max-w-sm text-sm leading-6 text-[#717B8B]">
                  Progress is more than a number. It is the growing
                  ability to approach something unfamiliar with
                  confidence.
                </p> */}
              </div>
            </Reveal>

            <div className="space-y-5">
              {progressSteps.map((item, index) => (
                <Reveal
                  key={item.number}
                  delay={index * 0.08}
                >
                  <motion.div
                    whileHover={{
                      y: -7,
                      scale: 1.012,
                    }}
                    transition={{
                      type: "spring",
                      stiffness: 220,
                      damping: 20,
                    }}
                    className="border border-[#101A2C]/10 bg-[#F7F2E9] p-9 sm:p-11"
                  >
                    <div className="flex items-start justify-between">
                      <span className="font-mono text-[10px] text-[#9AA2AD]">
                        {item.number}
                      </span>

                      <Target
                        size={18}
                        strokeWidth={1.5}
                        className="text-[#2457D6]"
                      />
                    </div>

                    <h3 className="mt-16 text-3xl font-semibold tracking-[-.04em]">
                      {item.title}
                    </h3>

                    <p className="mt-4 max-w-lg text-sm leading-6 text-[#737D8A]">
                      {item.text}
                    </p>
                  </motion.div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================
          07 — SKILL GRAPH
      ====================================================== */}

      <section className="relative overflow-hidden bg-[#E8E1D5] px-5 py-36 sm:px-8 lg:px-12 lg:py-48">
        <motion.div
          animate={{
            rotate: 360,
          }}
          transition={{
            duration: 45,
            repeat: Infinity,
            ease: "linear",
          }}
          className="absolute -right-40 top-20 h-[700px] w-[700px] rounded-full border border-[#101A2C]/10"
        />

        <div className="relative mx-auto max-w-[1450px]">
          <Reveal>
            <h2 className="max-w-6xl text-5xl font-black leading-[.84] tracking-[-.07em] sm:text-7xl lg:text-[7.2rem]">
              Growth should be
              <br />
              something you can{" "}
              <span className="font-serif font-normal italic text-[#2457D6]">
                see.
              </span>
            </h2>
          </Reveal>

          <div className="mt-24 grid gap-16 lg:grid-cols-[.5fr_1.5fr]">
            <Reveal>
              <div>
                <BarChart3
                  size={28}
                  strokeWidth={1.4}
                  className="text-[#2457D6]"
                />

                <p className="mt-8 max-w-sm text-sm leading-6 text-[#737D8A]">
                  A student's journey becomes a collection of attempts,
                  decisions, reflections and improvements — not just
                  a final score.
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.12}>
              <SkillGraph />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ======================================================
          08 — SUBJECT MARQUEE
      ====================================================== */}

      <section className="relative overflow-hidden bg-[#101A2C] py-36 text-white lg:py-48">
        <div className="mx-auto max-w-[1450px] px-5 sm:px-8 lg:px-12">
          <Reveal>
            <h2 className="max-w-6xl text-5xl font-black leading-[.84] tracking-[-.07em] sm:text-7xl lg:text-[7.3rem]">
              Real problems
              <br />
              rarely stay inside
              <br />
              one{" "}
              <span className="font-serif font-normal italic text-[#E9B82F]">
                subject.
              </span>
            </h2>
          </Reveal>
        </div>

        <div className="mt-28 overflow-hidden border-y border-white/10">
          <motion.div
            animate={{
              x: ["0%", "-50%"],
            }}
            transition={{
              duration: 30,
              repeat: Infinity,
              ease: "linear",
            }}
            className="flex w-max"
          >
            {[...subjects, ...subjects].map(
              (subject, index) => (
                <motion.div
                  key={`${subject}-${index}`}
                  whileHover={{
                    y: -5,
                  }}
                  className="flex items-center border-r border-white/10 px-10 py-8"
                >
                  <span className="text-2xl font-semibold tracking-[-.035em] sm:text-3xl">
                    {subject}
                  </span>

                  <span className="ml-10 h-2 w-2 rounded-full bg-[#2457D6]" />
                </motion.div>
              )
            )}
          </motion.div>
        </div>
      </section>

      {/* ======================================================
          09 — PRACTICE LAB
      ====================================================== */}

      <section className="relative overflow-hidden px-5 py-36 sm:px-8 lg:px-12 lg:py-52">
        <div className="mx-auto max-w-[1450px]">
          <div className="grid gap-20 lg:grid-cols-[.8fr_1.2fr]">
            <Reveal>
              <div>
                {/* <span className="font-mono text-[10px] uppercase tracking-[.2em] text-[#8D96A3]">
                  The practice layer
                </span> */}

                <h2 className="mt-8 text-5xl font-black leading-[.84] tracking-[-.07em] sm:text-7xl lg:text-[6.5rem]">
                  Learning becomes
                  <br />
                  real when
                  <br />
                  <span className="font-serif font-normal italic text-[#2457D6]">
                    something happens.
                  </span>
                </h2>
              </div>
            </Reveal>

            <div className="grid gap-5">
              {labCards.map((card, index) => {
                const Icon = card.icon;

                return (
                  <Reveal
                    key={card.number}
                    delay={index * 0.1}
                  >
                    <motion.div
                      whileHover={{
                        x: 12,
                        rotateX: 2,
                        rotateY: -2,
                        scale: 1.015,
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 180,
                        damping: 18,
                      }}
                      className="group relative overflow-hidden border border-[#101A2C]/10 p-8 sm:p-10"
                      style={{
                        transformPerspective: 900,
                      }}
                    >
                      <motion.div
                        initial={{
                          x: "-100%",
                        }}
                        whileHover={{
                          x: "100%",
                        }}
                        transition={{
                          duration: 0.8,
                        }}
                        className="absolute inset-y-0 w-1/3 bg-[#2457D6]/[0.035] skew-x-[-20deg]"
                      />

                      <div className="relative flex items-start justify-between">
                        <span className="font-mono text-[10px] text-[#9AA2AD]">
                          {card.number}
                        </span>

                        <Icon
                          size={22}
                          strokeWidth={1.5}
                          className="text-[#2457D6]"
                        />
                      </div>

                      <h3 className="relative mt-14 text-4xl font-semibold tracking-[-.05em]">
                        {card.title}
                      </h3>

                      <p className="relative mt-4 max-w-md text-sm leading-6 text-[#737D8A]">
                        {card.text}
                      </p>

                      <motion.div
                        className="relative mt-10 h-px w-full bg-[#101A2C]/10"
                        whileHover={{
                          scaleX: 1.05,
                          transformOrigin: "left",
                        }}
                      />
                    </motion.div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================
          10 — ECOSYSTEM
      ====================================================== */}

      <section className="relative overflow-hidden bg-[#F0ECE3] px-5 py-36 sm:px-8 lg:px-12 lg:py-48">
        <div className="mx-auto max-w-[1450px]">
          <Reveal>
            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <h2 className="max-w-5xl text-5xl font-black leading-[.84] tracking-[-.07em] sm:text-7xl lg:text-[7.2rem]">
                One learning
                <br />
                ecosystem.
              </h2>

              <p className="max-w-md text-sm leading-7 text-[#737D8A]">
                Practical development becomes stronger when the
                student, teacher, school and parent can all see
                the same direction.
              </p>
            </div>
          </Reveal>

          <div className="mt-28 grid gap-px bg-[#101A2C]/10 md:grid-cols-2 lg:grid-cols-4">
            {ecosystem.map((item, index) => {
              const Icon = item.icon;

              return (
                <Reveal
                  key={item.title}
                  delay={index * 0.08}
                >
                  <motion.div
                    whileHover={{
                      y: -10,
                    }}
                    className="group min-h-[330px] bg-[#F0ECE3] p-8 sm:p-10"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-[#9AA2AD]">
                        0{index + 1}
                      </span>

                      <Icon
                        size={22}
                        strokeWidth={1.4}
                        className="text-[#2457D6] transition-transform duration-500 group-hover:rotate-12"
                      />
                    </div>

                    <h3 className="mt-24 text-3xl font-semibold tracking-[-.04em]">
                      {item.title}
                    </h3>

                    <p className="mt-4 text-sm leading-6 text-[#737D8A]">
                      {item.text}
                    </p>
                  </motion.div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ======================================================
          11 — NETWORK / CONNECTION
      ====================================================== */}

      <section className="relative overflow-hidden px-5 py-36 sm:px-8 lg:px-12 lg:py-48">
        <div className="mx-auto grid max-w-[1450px] gap-20 lg:grid-cols-[.85fr_1.15fr] lg:items-center">
          <Reveal>
            <div>
              {/* <span className="font-mono text-[10px] uppercase tracking-[.2em] text-[#8D96A3]">
                Connected development
              </span> */}

              <h2 className="mt-8 text-5xl font-black leading-[.84] tracking-[-.07em] sm:text-7xl lg:text-[6.8rem]">
                Progress is
                <br />
                not{" "}
                <span className="font-serif font-normal italic text-[#2457D6]">
                  isolated.
                </span>
              </h2>

              <p className="mt-9 max-w-md text-sm leading-7 text-[#737D8A]">
                Every experience creates information. Every reflection
                creates another starting point. The system grows with
                the learner.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <NetworkVisual />
          </Reveal>
        </div>
      </section>

      {/* ======================================================
          12 — SCHOOL SECTION
      ====================================================== */}

      <section
        id="schools"
        className="relative overflow-hidden bg-[#101A2C] px-5 py-36 text-white sm:px-8 lg:px-12 lg:py-52"
      >
        <motion.div
          animate={{
            rotate: [0, 12, 0, -12, 0],
            scale: [1, 1.05, 1],
          }}
          transition={{
            duration: 18,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute right-[-14%] top-[-22%] h-[720px] w-[720px] rounded-full border border-[#2457D6]/20"
        />

        <motion.div
          animate={{
            rotate: [0, -8, 0],
          }}
          transition={{
            duration: 12,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute right-[10%] top-[10%] h-[390px] w-[390px] rounded-full border border-[#E9B82F]/10"
        />

        <div className="relative mx-auto max-w-[1450px]">
          <div className="grid gap-16 lg:grid-cols-[1.15fr_.85fr]">
            <Reveal>
              <h2 className="text-5xl font-black leading-[.84] tracking-[-.07em] sm:text-7xl lg:text-[7.3rem]">
                Built to work
                <br />
                with the
                <span className="font-serif font-normal italic text-[#E9B82F]">
                  {" "}school.
                </span>
              </h2>
            </Reveal>

            <Reveal delay={0.15}>
              <div className="flex h-full flex-col justify-end">
                <p className="max-w-lg text-lg leading-8 text-[#8995A8]">
                  Skilvyn is not trying to replace the classroom.
                  It adds the layer that comes after understanding:
                  practice.
                </p>

                <div className="mt-10">
                  <MagneticButton
                    href="/for-schools"
                    dark
                  >
                    Explore school partnerships
                  </MagneticButton>
                </div>
              </div>
            </Reveal>
          </div>

          <div className="mt-32 grid border-y border-white/10 md:grid-cols-3">
            {schoolFeatures.map((item, index) => (
              <Reveal
                key={item.title}
                delay={index * 0.1}
              >
                <motion.div
                  whileHover={{
                    y: -8,
                    backgroundColor: "rgba(255,255,255,.025)",
                  }}
                  className={`min-h-[300px] p-8 sm:p-10 ${
                    index > 0
                      ? "border-t border-white/10 md:border-l md:border-t-0"
                      : ""
                  }`}
                >
                  <span className="font-mono text-[10px] text-[#647086]">
                    0{index + 1}
                  </span>

                  <h3 className="mt-20 max-w-xs text-2xl font-semibold tracking-[-.035em]">
                    {item.title}
                  </h3>

                  <p className="mt-4 max-w-sm text-sm leading-6 text-[#7D899D]">
                    {item.text}
                  </p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ======================================================
          13 — NUMBERS
      ====================================================== */}

      <section className="relative overflow-hidden px-5 py-36 sm:px-8 lg:px-12 lg:py-48">
        <div className="mx-auto max-w-[1450px]">
          <Reveal>
            <div className="grid gap-px bg-[#101A2C]/10 md:grid-cols-3">
              {[
                {
                  number: "01",
                  label: "Learn",
                  text: "Understand the foundation.",
                },
                {
                  number: "02",
                  label: "Apply",
                  text: "Use it in unfamiliar situations.",
                },
                {
                  number: "03",
                  label: "Improve",
                  text: "Reflect and make the next attempt better.",
                },
              ].map((item, index) => (
                <motion.div
                  key={item.number}
                  whileHover={{
                    y: -8,
                  }}
                  className="min-h-[310px] bg-[#F7F5EF] p-9 sm:p-12"
                >
                  <span className="font-mono text-[10px] text-[#9AA2AD]">
                    {item.number}
                  </span>

                  <motion.div
                    animate={{
                      rotate: [0, 5, 0, -5, 0],
                    }}
                    transition={{
                      duration: 8 + index,
                      repeat: Infinity,
                    }}
                    className="mt-14 flex h-16 w-16 items-center justify-center rounded-full border border-[#101A2C]/10"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#2457D6]" />
                  </motion.div>

                  <h3 className="mt-10 text-4xl font-black tracking-[-.05em]">
                    {item.label}
                  </h3>

                  <p className="mt-3 text-sm text-[#737D8A]">
                    {item.text}
                  </p>
                </motion.div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ======================================================
          14 — FINAL TRANSFORMATION
      ====================================================== */}

      <section className="relative min-h-[105vh] overflow-hidden bg-[#E9B82F] px-5 py-36 sm:px-8 lg:px-12 lg:py-48">
        <motion.div
          animate={{
            rotate: 360,
          }}
          transition={{
            duration: 40,
            repeat: Infinity,
            ease: "linear",
          }}
          className="absolute -right-[8%] top-[10%] h-[620px] w-[620px] rounded-full border border-[#101A2C]/10"
        />

        <motion.div
          animate={{
            rotate: -360,
          }}
          transition={{
            duration: 28,
            repeat: Infinity,
            ease: "linear",
          }}
          className="absolute right-[12%] top-[23%] h-[350px] w-[350px] rounded-full border border-[#101A2C]/10"
        />

        <FloatingOrb
          className="left-[8%] top-[18%]"
          size={28}
          color={navy}
        />

        <FloatingOrb
          className="left-[18%] bottom-[20%]"
          size={13}
          color={blue}
          delay={1}
        />

        <div className="relative mx-auto max-w-[1450px]">
          <Reveal>
            {/* <span className="font-mono text-[10px] uppercase tracking-[.2em] text-[#101A2C]/55">
              The outcome
            </span> */}

            <h2 className="mt-9 max-w-[1200px] text-6xl font-black leading-[.79] tracking-[-.08em] sm:text-8xl lg:text-[9.5rem]">
              From knowing
              <br />
              to{" "}
              <span className="font-serif font-normal italic">
                doing.
              </span>
            </h2>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="mt-24 grid gap-10 lg:grid-cols-[1fr_.6fr] lg:items-end">
              <p className="max-w-xl text-lg leading-8 text-[#101A2C]/65">
                The goal is not to make education louder.
                It is to make learning useful when the answer
                is no longer printed on the next page.
              </p>

              <div className="flex justify-start lg:justify-end">
                <MagneticButton href="#contact">
                  Build the next layer
                </MagneticButton>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ======================================================
          15 — FINAL CTA
      ====================================================== */}

      <section
        id="contact"
        className="relative overflow-hidden bg-[#101A2C] px-5 py-40 text-white sm:px-8 lg:px-12 lg:py-56"
      >
        <motion.div
          animate={{
            scale: [1, 1.12, 1],
            rotate: [0, 7, 0],
          }}
          transition={{
            duration: 16,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute right-[-16%] top-[-35%] h-[760px] w-[760px] rounded-full border border-[#2457D6]/20"
        />

        <motion.div
          animate={{
            rotate: [0, -12, 0],
          }}
          transition={{
            duration: 12,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute right-[6%] top-[-4%] h-[430px] w-[430px] rounded-full border border-[#E9B82F]/10"
        />

        <motion.div
          animate={{
            x: ["-20%", "120%"],
          }}
          transition={{
            duration: 12,
            repeat: Infinity,
            ease: "linear",
          }}
          className="absolute top-[45%] h-px w-[45%] bg-[#2457D6]/30"
        />

        <div className="relative mx-auto max-w-[1450px]">
          <Reveal>
            <h2 className="max-w-6xl text-5xl font-black leading-[.81] tracking-[-.075em] sm:text-7xl lg:text-[8rem]">
              The world is
              <br />
              not an exam.
              <br />

              <span className="font-serif font-normal italic text-[#2457D6]">
                Prepare for it.
              </span>
            </h2>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="mt-16 flex flex-col gap-10 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-lg text-base leading-7 text-[#8995A8]">
                Give students the space to practise the things
                that matter when there is no teacher standing
                beside them with the answer.
              </p>

              <MagneticButton
                href="/contact"
                dark
              >
                Start a conversation
              </MagneticButton>
            </div>
          </Reveal>

          <div className="mt-36 border-t border-white/10 pt-8">
            <div className="flex flex-col justify-between gap-5 text-[9px] font-bold uppercase tracking-[.2em] text-[#647086] sm:flex-row">
              {/* <span>skilvyn</span> */}

              {/* <span>
                Learn · Apply · Build · Reflect
              </span>

              <span>
                Education, beyond the lesson
              </span> */}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

/* ============================================================
   ARROW
   ============================================================ */

function ArrowDown({
  size = 16,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <ChevronDown
      size={size}
      className={className}
    />
  );
}