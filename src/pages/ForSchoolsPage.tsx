// ============================================================
// FILE: src/pages/ForSchoolsPage.tsx
// ============================================================

import React, { useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  Award,
  BarChart3,
  Brain,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  DollarSign,
  Globe2,
  Lightbulb,
  MessageCircle,
  Network,
  Search,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Wifi,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';


// ============================================================
// TYPES
// ============================================================

type RevealProps = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  x?: number;
};
import { submitContactInquiry } from '../services/contactService';

// ============================================================
// DATA
// ============================================================

const capabilityAreas = [
  {
    icon: Brain,
    title: 'Artificial Intelligence',
    short: 'AI',
    desc: 'Understanding AI, responsible AI usage, AI-assisted problem solving and practical applications.',
    accent: 'blue',
  },
  {
    icon: Wrench,
    title: 'Robotics',
    short: 'ROBOTICS',
    desc: 'Hands-on understanding of robotics, automation, sensors and physical systems.',
    accent: 'gold',
  },
  {
    icon: Wifi,
    title: 'Internet of Things',
    short: 'IOT',
    desc: 'Connected devices, sensors, data and real-world IoT applications.',
    accent: 'blue',
  },
  {
    icon: Shield,
    title: 'Cybersecurity',
    short: 'SECURITY',
    desc: 'Digital security, privacy, cyber awareness and responsible technology usage.',
    accent: 'gold',
  },
  {
    icon: Code2,
    title: 'Programming & Technology',
    short: 'CODE',
    desc: 'Computational thinking, coding fundamentals and technology-based solutions.',
    accent: 'blue',
  },
  {
    icon: Briefcase,
    title: 'Entrepreneurship',
    short: 'VENTURE',
    desc: 'Idea generation, product thinking, market awareness and execution.',
    accent: 'gold',
  },
  {
    icon: DollarSign,
    title: 'Financial Literacy',
    short: 'MONEY',
    desc: 'Budgeting, saving, investing concepts, opportunity cost and financial decisions.',
    accent: 'gold',
  },
  {
    icon: MessageCircle,
    title: 'Communication',
    short: 'VOICE',
    desc: 'Public speaking, articulation, presentation and communicating with confidence.',
    accent: 'blue',
  },
  {
    icon: Search,
    title: 'Research & Critical Thinking',
    short: 'THINK',
    desc: 'Questioning assumptions, researching problems and evaluating information.',
    accent: 'gold',
  },
  {
    icon: Lightbulb,
    title: 'Real-World Problem Solving',
    short: 'SOLVE',
    desc: 'Turning knowledge into practical solutions for complex challenges.',
    accent: 'blue',
  },
];

const roadmapStages = [
  {
    number: '01',
    title: 'Discovery',
    desc: "Understand the school's cohorts, academic structure, timetable, infrastructure and goals.",
  },
  {
    number: '02',
    title: 'Pilot',
    desc: 'Start with a defined student cohort and evaluate engagement, feasibility and outcomes.',
  },
  {
    number: '03',
    title: 'Design',
    desc: "Adapt the practical-learning structure to the school's environment and student needs.",
  },
  {
    number: '04',
    title: 'Implement',
    desc: 'Deploy structured activities, projects, exercises, resources and facilitator support.',
  },
  {
    number: '05',
    title: 'Measure',
    desc: 'Track participation, projects, demonstrated capabilities and practical application.',
  },
  {
    number: '06',
    title: 'Report',
    desc: 'Provide structured visibility into progress, outcomes and areas for improvement.',
  },
  {
    number: '07',
    title: 'Scale',
    desc: 'Expand across grades, cohorts and capability areas after successful validation.',
  },
];

const outputs = [
  'AI Projects',
  'Robotics Prototypes',
  'IoT Systems',
  'Cybersecurity Exercises',
  'Software Projects',
  'Research Projects',
  'Business Ideas',
  'Presentations',
  'Financial Planning',
  'Problem-Solving Projects',
];

const faqs = [
  {
    q: 'Will this interfere with academic classes?',
    a: "No. Skilvyn is designed to complement the existing academic system. The program fits into the school's available timetable without displacing core academic instruction.",
  },
  {
    q: 'How much teacher involvement is required?',
    a: 'Skilvyn is designed to minimise additional teacher workload. Teachers facilitate the experience rather than having to build the curriculum from scratch.',
  },
  {
    q: 'What age groups can participate?',
    a: 'Programs are designed for secondary-school students, typically grades 6 through 12, with age-appropriate content and complexity.',
  },
  {
    q: 'How does the pilot work?',
    a: 'The pilot starts with a defined student cohort over a predetermined period. The school can then evaluate engagement, feasibility, learning outcomes and operational requirements before scaling.',
  },
  {
    q: 'What does the school need to provide?',
    a: 'The school provides student cohorts, suitable timetable allocation, institutional coordination and required physical or digital access where applicable.',
  },
  {
    q: 'How are student outcomes measured?',
    a: 'Through participation tracking, project completion, demonstrated capabilities, communication, problem solving and practical application.',
  },
  {
    q: 'Can the program scale across multiple grades?',
    a: 'Yes. After a successful pilot, the program can expand across additional grades, cohorts and capability areas.',
  },
  {
    q: 'Can the program be adapted to our school?',
    a: 'Yes. The program design can be adapted around age groups, timetable, infrastructure, academic environment and student needs.',
  },
];


// ============================================================
// SMALL COMPONENTS
// ============================================================

const Reveal = ({
  children,
  className = '',
  delay = 0,
  y = 45,
  x = 0,
}: RevealProps) => {
  return (
    <motion.div
      className={className}
      initial={{
        opacity: 0,
        y,
        x,
        filter: 'blur(8px)',
      }}
      whileInView={{
        opacity: 1,
        y: 0,
        x: 0,
        filter: 'blur(0px)',
      }}
      viewport={{
        once: true,
        amount: 0.12,
      }}
      transition={{
        duration: 0.8,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
};


const SectionLabel = ({
  children,
  light = false,
}: {
  children: React.ReactNode;
  light?: boolean;
}) => (
  <div
    className={`flex items-center gap-3 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.28em] ${
      light ? 'text-blue-300' : 'text-[#2859D9]'
    }`}
  >
    <span
      className={`h-px w-8 ${
        light ? 'bg-blue-300/70' : 'bg-[#2859D9]/70'
      }`}
    />
    {children}
  </div>
);


const BlueOrb = ({
  className = '',
}: {
  className?: string;
}) => (
  <motion.div
    className={`pointer-events-none absolute rounded-full bg-[#2859D9]/20 blur-3xl ${className}`}
    animate={{
      scale: [1, 1.12, 1],
      opacity: [0.45, 0.7, 0.45],
    }}
    transition={{
      duration: 7,
      repeat: Infinity,
      ease: 'easeInOut',
    }}
  />
);


const GoldOrb = ({
  className = '',
}: {
  className?: string;
}) => (
  <motion.div
    className={`pointer-events-none absolute rounded-full bg-[#D6B77A]/15 blur-3xl ${className}`}
    animate={{
      scale: [1, 1.18, 1],
      opacity: [0.35, 0.6, 0.35],
    }}
    transition={{
      duration: 8,
      repeat: Infinity,
      ease: 'easeInOut',
    }}
  />
);


// ============================================================
// HERO 3D SYSTEM
// ============================================================

const School3DScene = () => {
  const { scrollYProgress } = useScroll();

  const rotateY = useTransform(
    scrollYProgress,
    [0, 0.2],
    [-8, 10]
  );

  const rotateX = useTransform(
    scrollYProgress,
    [0, 0.2],
    [4, -3]
  );

  const y = useTransform(
    scrollYProgress,
    [0, 0.2],
    [0, -70]
  );

  return (
    <div
      className="relative mx-auto h-[440px] w-full max-w-[560px] sm:h-[520px]"
      style={{
        perspective: '1400px',
      }}
    >
      {/* ambient orbital ring */}
      <motion.div
        className="absolute left-1/2 top-1/2 h-[330px] w-[330px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#2859D9]/15 sm:h-[410px] sm:w-[410px]"
        animate={{
          rotate: 360,
        }}
        transition={{
          duration: 35,
          repeat: Infinity,
          ease: 'linear',
        }}
      />

      <motion.div
        className="absolute left-1/2 top-1/2 h-[255px] w-[255px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#D6B77A]/20 sm:h-[320px] sm:w-[320px]"
        animate={{
          rotate: -360,
        }}
        transition={{
          duration: 28,
          repeat: Infinity,
          ease: 'linear',
        }}
      />

      {/* floating nodes */}
      <motion.div
        className="absolute left-[12%] top-[28%] h-3 w-3 rounded-full bg-[#2859D9] shadow-[0_0_25px_rgba(40,89,217,.7)]"
        animate={{
          y: [-10, 10, -10],
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <motion.div
        className="absolute right-[14%] top-[25%] h-2.5 w-2.5 rounded-full bg-[#D6B77A]"
        animate={{
          y: [8, -12, 8],
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <motion.div
        className="absolute bottom-[22%] right-[20%] h-4 w-4 rounded-full border border-[#2859D9]/40"
        animate={{
          scale: [1, 1.35, 1],
          opacity: [0.5, 1, 0.5],
        }}
        transition={{
          duration: 3.5,
          repeat: Infinity,
        }}
      />

      {/* main 3D object */}
      <motion.div
        style={{
          rotateY,
          rotateX,
          y,
          transformStyle: 'preserve-3d',
        }}
        className="absolute left-1/2 top-1/2 h-[250px] w-[270px] -translate-x-1/2 -translate-y-1/2 sm:h-[310px] sm:w-[330px]"
      >
        {/* back slab */}
        <motion.div
          className="absolute inset-0 rounded-[34px] bg-[#0D2147]"
          style={{
            transform: 'translateZ(-65px) translate(28px, 32px) rotate(-7deg)',
            boxShadow: '0 45px 80px rgba(4,15,35,.28)',
          }}
          animate={{
            rotateZ: [-7, -4, -7],
            y: [0, -8, 0],
          }}
          transition={{
            duration: 6,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        {/* blue front plane */}
        <motion.div
          className="absolute inset-0 overflow-hidden rounded-[34px] border border-white/10 bg-[#2859D9]"
          style={{
            transform: 'translateZ(10px)',
            boxShadow:
              '0 35px 75px rgba(40,89,217,.28), inset 0 1px 0 rgba(255,255,255,.14)',
          }}
        >
          <div className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-white/10 blur-2xl" />

          <div className="absolute bottom-7 left-7 right-7">
            <div className="mb-2 text-[9px] font-bold tracking-[0.25em] text-blue-100/70">
              SCHOOL SYSTEM
            </div>
            <div className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Knowledge
              <br />
              → Application
            </div>
          </div>

          {/* internal lines */}
          <div className="absolute left-7 top-8 h-px w-20 bg-white/30" />
          <div className="absolute right-7 top-8 text-[9px] font-bold tracking-[0.2em] text-white/60">
            01 / 07
          </div>
        </motion.div>

        {/* gold floating card */}
        <motion.div
          className="absolute -right-12 -top-9 h-[120px] w-[150px] rounded-[22px] border border-white/20 bg-[#D6B77A] p-5 sm:-right-16 sm:-top-12 sm:h-[145px] sm:w-[180px]"
          style={{
            transform: 'translateZ(100px) rotate(7deg)',
            boxShadow: '0 25px 55px rgba(40,30,10,.22)',
          }}
          animate={{
            y: [-7, 7, -7],
            rotateZ: [7, 9, 7],
          }}
          transition={{
            duration: 5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <div className="text-[8px] font-bold tracking-[0.22em] text-[#0D2147]/60">
            CAPABILITY
          </div>

          <div className="mt-4 flex items-end gap-1.5">
            {[30, 48, 65, 88].map((height, index) => (
              <motion.div
                key={index}
                className="w-4 rounded-t-sm bg-[#0D2147]"
                initial={{ height: 5 }}
                animate={{ height }}
                transition={{
                  duration: 1.2,
                  delay: index * 0.12,
                  repeat: Infinity,
                  repeatDelay: 4,
                }}
              />
            ))}
          </div>
        </motion.div>

        {/* small floating data chip */}
        <motion.div
          className="absolute -bottom-8 -left-12 rounded-full border border-[#DCE5F0] bg-white px-4 py-2 text-[9px] font-bold tracking-[0.18em] text-[#0D2147] shadow-xl sm:-left-16"
          style={{
            transform: 'translateZ(115px) rotate(-5deg)',
          }}
          animate={{
            y: [4, -4, 4],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          LEARN → BUILD → REFLECT
        </motion.div>
      </motion.div>
    </div>
  );
};


// ============================================================
// MAIN PAGE
// ============================================================

export const ForSchoolsPage: React.FC = () => {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const [formSubmitted, setFormSubmitted] = useState(false);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    institutionName: '',
    contactName: '',
    role: 'Principal / Head of School',
    email: '',
    targetGrades: 'Grades 9–10',
  });

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.institutionName || !formData.email || formSubmitting) {
      return;
    }

    setFormSubmitting(true);
    setFormError(null);

    const { error } = await submitContactInquiry({
      source: 'for_schools',
      name: formData.contactName,
      email: formData.email,
      role: formData.role,
      organization: formData.institutionName,
      targetGrades: formData.targetGrades,
      inquiryType: 'School Pilot Request',
      message: `School pilot request from ${formData.institutionName}.`,
    });

    setFormSubmitting(false);

    if (error) {
      setFormError(error);
      return;
    }

    setFormSubmitted(true);
  };

  return (
    <main
      id="for-schools-page"
      className="relative overflow-hidden bg-[#F4F7FB] text-[#0D2147]"
    >
      {/* ======================================================
          GLOBAL AMBIENT BACKGROUND
          ====================================================== */}

      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <BlueOrb className="left-[-180px] top-[12%] h-[400px] w-[400px]" />
        <GoldOrb className="right-[-200px] top-[42%] h-[450px] w-[450px]" />
      </div>


      {/* ======================================================
          01 — HERO
          ====================================================== */}

      <section className="relative min-h-[calc(100vh-80px)] overflow-hidden border-b border-[#DCE5F0]">
        {/* grid */}
        <div
          className="absolute inset-0 opacity-[0.42]"
          style={{
            backgroundImage:
              'linear-gradient(#DCE5F0 1px, transparent 1px), linear-gradient(90deg, #DCE5F0 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage:
              'linear-gradient(to bottom, black 0%, transparent 80%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, black 0%, transparent 80%)',
          }}
        />

        {/* diagonal blue motion */}
        <motion.div
          className="absolute -bottom-[25%] -left-[30%] h-[70%] w-[125%] rotate-[-16deg] bg-[#2859D9]"
          initial={{ x: '-22%' }}
          animate={{ x: '0%' }}
          transition={{
            duration: 1.4,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{
            opacity: 0.055,
          }}
        />

        <div className="relative z-10 mx-auto grid min-h-[calc(100vh-80px)] max-w-[1450px] grid-cols-1 items-center gap-8 px-5 py-20 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-0 lg:px-12 lg:py-16">
          <Reveal y={55}>
            <div className="max-w-[700px]">
              {/* <SectionLabel> */}
                {/* FOR SCHOOLS
              </SectionLabel> */}

              <h1 className="mt-7 text-[clamp(3.1rem,7vw,7.3rem)] font-semibold leading-[0.88] tracking-[-0.065em] text-[#0D2147]">
                Build practical
                <br />
                capability
                <br />
                <span className="font-serif italic font-normal text-[#2859D9]">
                  into your school.
                </span>
              </h1>

              <p className="mt-8 max-w-[620px] text-base leading-7 text-[#64748B] sm:text-lg sm:leading-8">
                Skilvyn works alongside the academic system already in place —
                giving students structured opportunities to apply knowledge,
                make decisions, build things and learn from what happens next.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <a
                  href="#school-pilot-form"
                  className="group inline-flex items-center justify-center gap-3 rounded-full bg-[#2859D9] px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-white shadow-[0_15px_40px_rgba(40,89,217,.2)] transition-all duration-300 hover:-translate-y-1 hover:bg-[#1D4ED8] hover:shadow-[0_22px_50px_rgba(40,89,217,.3)]"
                >
                  Partner with Skilvyn
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15">
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </a>

                <a
                  href="#how-it-works"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#C9D5E4] bg-white/70 px-7 py-4 text-xs font-bold uppercase tracking-[0.14em] text-[#0D2147] backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-[#2859D9]/40 hover:bg-white"
                >
                  See how it works
                  <ArrowDown className="h-4 w-4" />
                </a>
              </div>

              <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#94A3B8]">
                <span>Grades 6–12</span>
                <span>•</span>
                <span>Works alongside academics</span>
                <span>•</span>
                <span>Measurable</span>
              </div>
            </div>
          </Reveal>

          <Reveal
            y={30}
            delay={0.15}
            className="relative flex min-h-[440px] items-center justify-center lg:min-h-[620px]"
          >
            <School3DScene />
          </Reveal>
        </div>
      </section>


      {/* ======================================================
          02 — PROBLEM / GAP
          ====================================================== */}

      <section className="relative overflow-hidden bg-[#0D2147] py-24 text-white sm:py-32">
        <div className="absolute inset-0 opacity-[0.08]">
          <div
            className="h-full w-full"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.3) 1px, transparent 1px)',
              backgroundSize: '72px 72px',
            }}
          />
        </div>

        <motion.div
          className="absolute -right-40 top-20 h-[500px] w-[500px] rounded-full bg-[#2859D9]/25 blur-[110px]"
          animate={{
            x: [-20, 20, -20],
            y: [0, 30, 0],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        <div className="relative z-10 mx-auto max-w-[1250px] px-5 sm:px-8 lg:px-12">
          <div className="grid gap-16 lg:grid-cols-[0.7fr_1.3fr] lg:gap-24">
            <Reveal>
              <div className="lg:sticky lg:top-28">
                {/* <SectionLabel light>
                  THE GAP
                </SectionLabel> */}

                <h2 className="mt-7 text-[clamp(2.7rem,5vw,5.5rem)] font-semibold leading-[0.92] tracking-[-0.055em]">
                  Academic
                  <br />
                  performance is
                  <br />
                  measurable.
                  <br />
                  <span className="font-serif italic font-normal text-[#6EA3FF]">
                    Capability isn't.
                  </span>
                </h2>
              </div>
            </Reveal>

            <div className="space-y-6">
              <Reveal delay={0.1}>
                <p className="max-w-2xl text-lg leading-8 text-[#A9BAD3] sm:text-xl">
                  Schools already have curriculum, examinations, assessments
                  and academic schedules.
                </p>
              </Reveal>

              <Reveal delay={0.15}>
                <p className="max-w-2xl text-lg leading-8 text-[#A9BAD3] sm:text-xl">
                  The missing layer is often what happens when the answer
                  isn't sitting at the back of the textbook.
                </p>
              </Reveal>

              <div className="mt-10 grid gap-4 sm:grid-cols-2">
                <Reveal delay={0.2}>
                  <div className="group rounded-[28px] border border-white/10 bg-white/[0.035] p-7 backdrop-blur-md transition-all duration-500 hover:-translate-y-2 hover:border-white/20 hover:bg-white/[0.06]">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                      <Building2 className="h-5 w-5 text-[#D6B77A]" />
                    </div>

                    <div className="mt-7 text-[10px] font-bold uppercase tracking-[0.2em] text-[#7186A5]">
                      EXISTING SYSTEM
                    </div>

                    <div className="mt-5 space-y-3">
                      {[
                        'Academic learning',
                        'Examinations',
                        'Grades',
                      ].map((item) => (
                        <div
                          key={item}
                          className="flex items-center gap-3 text-sm text-[#C1CEE0]"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-[#7186A5]" />
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                </Reveal>

                <Reveal delay={0.3}>
                  <div className="group rounded-[28px] border border-[#2859D9]/30 bg-[#2859D9]/10 p-7 backdrop-blur-md transition-all duration-500 hover:-translate-y-2 hover:border-[#6EA3FF]/40 hover:bg-[#2859D9]/15">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2859D9] shadow-[0_10px_30px_rgba(40,89,217,.3)]">
                      <Sparkles className="h-5 w-5 text-white" />
                    </div>

                    <div className="mt-7 text-[10px] font-bold uppercase tracking-[0.2em] text-[#6EA3FF]">
                      SKILVYN EXTENDS IT
                    </div>

                    <div className="mt-5 space-y-3">
                      {[
                        'Practical application',
                        'Projects & experiences',
                        'Decisions',
                        'Demonstrable capability',
                      ].map((item) => (
                        <div
                          key={item}
                          className="flex items-center gap-3 text-sm text-white"
                        >
                          <Check className="h-4 w-4 text-[#6EA3FF]" />
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                </Reveal>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* ======================================================
          03 — STATEMENT
          ====================================================== */}

      <section className="relative overflow-hidden bg-white py-28 sm:py-40">
        <div className="mx-auto max-w-[1100px] px-5 text-center sm:px-8">
          <Reveal>
            <div className="text-[clamp(2.5rem,6vw,6.5rem)] font-semibold leading-[0.95] tracking-[-0.065em] text-[#0D2147]">
              Knowledge becomes
              <br />
              <span className="font-serif italic font-normal text-[#2859D9]">
                valuable
              </span>{' '}
              when students
              <br />
              know what to do with it.
            </div>
          </Reveal>

          <Reveal delay={0.2}>
            <p className="mx-auto mt-10 max-w-2xl text-base leading-7 text-[#64748B] sm:text-lg">
              Skilvyn gives schools a structured environment where students
              can move from knowing something to applying it.
            </p>
          </Reveal>
        </div>

        <motion.div
          className="absolute -bottom-32 left-[15%] h-64 w-64 rounded-full border border-[#2859D9]/10"
          animate={{ rotate: 360 }}
          transition={{
            duration: 30,
            repeat: Infinity,
            ease: 'linear',
          }}
        />
      </section>


      {/* ======================================================
          04 — CAPABILITY AREAS
          ====================================================== */}

      <section
        id="how-it-works"
        className="relative overflow-hidden bg-[#F4F7FB] py-24 sm:py-32"
      >
        <div className="mx-auto max-w-[1350px] px-5 sm:px-8 lg:px-12">
          <Reveal>
            <div className="max-w-3xl">
              {/* <SectionLabel>
                WHAT STUDENTS CAN BUILD
              </SectionLabel> */}

              <h2 className="mt-7 text-[clamp(2.8rem,5vw,5.6rem)] font-semibold leading-[0.92] tracking-[-0.06em] text-[#0D2147]">
                Ten capability areas.
                <br />
                <span className="font-serif italic font-normal text-[#2859D9]">
                  One connected experience.
                </span>
              </h2>

              <p className="mt-7 max-w-2xl text-base leading-7 text-[#64748B] sm:text-lg">
                Students can explore technology, business, communication,
                research and problem solving through structured practical
                experiences.
              </p>
            </div>
          </Reveal>

          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {capabilityAreas.map((area, index) => {
              const Icon = area.icon;

              return (
                <Reveal
                  key={area.title}
                  delay={Math.min(index * 0.045, 0.35)}
                  y={30}
                >
                  <motion.div
                    whileHover={{
                      y: -10,
                      rotateX: 3,
                      rotateY: index % 2 === 0 ? 2 : -2,
                    }}
                    transition={{
                      duration: 0.35,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="group relative h-full overflow-hidden rounded-[25px] border border-[#DCE5F0] bg-white p-6 shadow-[0_10px_35px_rgba(13,33,71,.035)]"
                    style={{
                      transformStyle: 'preserve-3d',
                    }}
                  >
                    <div
                      className={`absolute -right-12 -top-12 h-28 w-28 rounded-full blur-2xl transition-opacity duration-500 group-hover:opacity-100 ${
                        area.accent === 'blue'
                          ? 'bg-[#2859D9]/10'
                          : 'bg-[#D6B77A]/15'
                      }`}
                    />

                    <div className="relative z-10">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                          area.accent === 'blue'
                            ? 'bg-[#2859D9] text-white'
                            : 'bg-[#0D2147] text-[#D6B77A]'
                        } shadow-lg`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>

                      <div className="mt-7 text-[9px] font-bold tracking-[0.22em] text-[#94A3B8]">
                        {String(index + 1).padStart(2, '0')} /{' '}
                        {area.short}
                      </div>

                      <h3 className="mt-3 text-lg font-semibold leading-tight tracking-[-0.025em] text-[#0D2147]">
                        {area.title}
                      </h3>

                      <p className="mt-3 text-sm leading-6 text-[#718096]">
                        {area.desc}
                      </p>

                      <div className="mt-6 h-px w-8 bg-[#DCE5F0] transition-all duration-500 group-hover:w-16 group-hover:bg-[#2859D9]" />
                    </div>
                  </motion.div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>


      {/* ======================================================
          05 — FLOW / 3D JOURNEY
          ====================================================== */}

      <section className="relative overflow-hidden bg-white py-24 sm:py-36">
        <div className="mx-auto max-w-[1250px] px-5 sm:px-8 lg:px-12">
          <div className="grid items-center gap-16 lg:grid-cols-[0.85fr_1.15fr]">
            <Reveal>
              {/* <SectionLabel>
                THE EXPERIENCE
              </SectionLabel> */}

              <h2 className="mt-7 text-[clamp(2.8rem,5vw,5.5rem)] font-semibold leading-[0.92] tracking-[-0.06em]">
                Students don't
                <br />
                just receive
                <br />
                <span className="font-serif italic font-normal text-[#2859D9]">
                  another lesson.
                </span>
              </h2>

              <p className="mt-8 max-w-xl text-base leading-7 text-[#64748B] sm:text-lg">
                They enter situations, work with information, make choices,
                see consequences and reflect on what happened.
              </p>
            </Reveal>

            <Reveal delay={0.15} y={30}>
              <div
                className="relative mx-auto h-[500px] w-full max-w-[650px]"
                style={{ perspective: '1200px' }}
              >
                {/* orbital plane */}
                <motion.div
                  className="absolute left-1/2 top-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#DCE5F0]"
                  animate={{ rotate: 360 }}
                  transition={{
                    duration: 25,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                />

                {/* central sphere */}
                <motion.div
                  className="absolute left-1/2 top-1/2 flex h-36 w-36 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-[#0D2147] text-center text-white shadow-[0_30px_80px_rgba(13,33,71,.25)]"
                  animate={{
                    y: [-8, 8, -8],
                  }}
                  transition={{
                    duration: 5,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <Network className="h-7 w-7 text-[#6EA3FF]" />
                  <div className="mt-3 text-[9px] font-bold tracking-[0.22em] text-[#A9BAD3]">
                    CAPABILITY
                  </div>
                </motion.div>

                {[
                  {
                    title: 'LEARN',
                    x: '50%',
                    y: '5%',
                    color: 'white',
                  },
                  {
                    title: 'PRACTICE',
                    x: '78%',
                    y: '50%',
                    color: 'blue',
                  },
                  {
                    title: 'APPLY',
                    x: '50%',
                    y: '85%',
                    color: 'white',
                  },
                  {
                    title: 'REFLECT',
                    x: '22%',
                    y: '50%',
                    color: 'gold',
                  },
                ].map((item, index) => (
                  <motion.div
                    key={item.title}
                    className={`absolute flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-center shadow-[0_20px_50px_rgba(13,33,71,.1)] ${
                      item.color === 'blue'
                        ? 'bg-[#2859D9] text-white'
                        : item.color === 'gold'
                        ? 'bg-[#D6B77A] text-[#0D2147]'
                        : 'border border-[#DCE5F0] bg-white text-[#0D2147]'
                    }`}
                    style={{
                      left: item.x,
                      top: item.y,
                    }}
                    animate={{
                      y: [-5, 5, -5],
                      rotateZ:
                        index % 2 === 0 ? [-1, 1, -1] : [1, -1, 1],
                    }}
                    transition={{
                      duration: 4 + index * 0.5,
                      repeat: Infinity,
                      ease: 'easeInOut',
                      delay: index * 0.2,
                    }}
                    whileHover={{
                      scale: 1.1,
                    }}
                  >
                    <div>
                      <div className="text-[10px] font-bold tracking-[0.18em]">
                        {item.title}
                      </div>
                      <div className="mx-auto mt-3 h-1 w-1 rounded-full bg-current opacity-60" />
                    </div>
                  </motion.div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>


      {/* ======================================================
          06 — ROADMAP
          ====================================================== */}

      <section className="relative overflow-hidden bg-[#0D2147] py-24 text-white sm:py-36">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(40,89,217,.22),transparent_35%)]" />

        <div className="relative z-10 mx-auto max-w-[1350px] px-5 sm:px-8 lg:px-12">
          <Reveal>
            {/* <SectionLabel light>
              FROM PARTNERSHIP TO PROGRESS
            </SectionLabel> */}

            <h2 className="mt-7 max-w-4xl text-[clamp(2.8rem,5.5vw,6rem)] font-semibold leading-[0.9] tracking-[-0.06em]">
              A clear path from
              <br />
              first conversation to
              <br />
              <span className="font-serif italic font-normal text-[#6EA3FF]">
                measurable capability.
              </span>
            </h2>
          </Reveal>

          {/* desktop roadmap */}
          <div className="relative mt-20 hidden lg:block">
            <div className="absolute left-0 right-0 top-[35px] h-px bg-white/10" />

            <div className="grid grid-cols-7 gap-4">
              {roadmapStages.map((stage, index) => (
                <Reveal key={stage.number} delay={index * 0.07} y={30}>
                  <motion.div
                    whileHover={{
                      y: -12,
                    }}
                    transition={{
                      duration: 0.35,
                    }}
                    className="relative"
                  >
                    <div className="relative z-10 flex h-[70px] w-[70px] items-center justify-center rounded-full border border-[#6EA3FF]/30 bg-[#0D2147] text-sm font-bold text-[#6EA3FF] shadow-[0_0_0_10px_#0D2147]">
                      {stage.number}
                    </div>

                    <h3 className="mt-8 text-sm font-bold uppercase tracking-[0.12em]">
                      {stage.title}
                    </h3>

                    <p className="mt-3 pr-3 text-xs leading-5 text-[#8195B3]">
                      {stage.desc}
                    </p>
                  </motion.div>
                </Reveal>
              ))}
            </div>
          </div>

          {/* mobile / tablet roadmap */}
          <div className="mt-14 space-y-3 lg:hidden">
            {roadmapStages.map((stage, index) => (
              <Reveal key={stage.number} delay={index * 0.04} y={20}>
                <div className="flex gap-5 rounded-[24px] border border-white/10 bg-white/[0.035] p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#6EA3FF]/30 bg-[#102A55] text-xs font-bold text-[#6EA3FF]">
                    {stage.number}
                  </div>

                  <div>
                    <h3 className="font-semibold">
                      {stage.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-[#8195B3]">
                      {stage.desc}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>


      {/* ======================================================
          07 — IMPLEMENTATION
          ====================================================== */}

      <section className="relative overflow-hidden bg-[#F4F7FB] py-24 sm:py-32">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
          <div className="grid items-center gap-16 lg:grid-cols-[1fr_1fr]">
            <Reveal>
              {/* <SectionLabel>
                INSIDE THE SCHOOL
              </SectionLabel> */}

              <h2 className="mt-7 text-[clamp(2.8rem,5vw,5.4rem)] font-semibold leading-[0.92] tracking-[-0.06em]">
                Built to fit the
                <br />
                <span className="font-serif italic font-normal text-[#2859D9]">
                  timetable.
                </span>
              </h2>

              <p className="mt-7 max-w-xl text-base leading-7 text-[#64748B] sm:text-lg">
                Skilvyn is designed to work with your academic system rather
                than fighting against it.
              </p>
            </Reveal>

            <div className="relative">
              <div className="absolute left-7 top-8 bottom-8 w-px bg-[#DCE5F0]" />

              {[
                ['WEEKLY', 'Structured practical-learning session', Brain],
                ['MONTHLY', 'Project or applied activity', Wrench],
                ['PERIODIC', 'Capability assessment', Target],
                ['TERM END', 'Progress & outcome reporting', BarChart3],
              ].map(([label, text, Icon], index) => {
                const IconComponent = Icon as React.ComponentType<{
                  className?: string;
                }>;

                return (
                  <Reveal
                    key={label as string}
                    delay={index * 0.08}
                    x={35}
                    className="relative mb-4 last:mb-0"
                  >
                    <motion.div
                      whileHover={{
                        x: 8,
                      }}
                      className="relative flex items-center gap-5 rounded-[25px] border border-[#DCE5F0] bg-white p-5 shadow-[0_10px_30px_rgba(13,33,71,.035)]"
                    >
                      <div className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0D2147] text-white shadow-lg">
                        <IconComponent className="h-5 w-5" />
                      </div>

                      <div>
                        <div className="text-[9px] font-bold tracking-[0.2em] text-[#2859D9]">
                          {label as string}
                        </div>
                        <div className="mt-1 font-semibold text-[#0D2147]">
                          {text as string}
                        </div>
                      </div>
                    </motion.div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </div>
      </section>


      {/* ======================================================
          08 — SCHOOL + SKILVYN
          ====================================================== */}

      <section className="relative overflow-hidden bg-white py-24 sm:py-32">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8 lg:px-12">
          <Reveal>
            <div className="text-center">
              {/* <SectionLabel>
                WHO DOES WHAT
              </SectionLabel> */}

              <h2 className="mx-auto mt-7 max-w-4xl text-[clamp(2.7rem,5vw,5.5rem)] font-semibold leading-[0.92] tracking-[-0.06em]">
                Minimal operational
                <br />
                <span className="font-serif italic font-normal text-[#2859D9]">
                  disruption.
                </span>
              </h2>
            </div>
          </Reveal>

          <div className="mt-16 grid gap-5 lg:grid-cols-2">
            <Reveal x={-35}>
              <motion.div
                whileHover={{
                  y: -8,
                  rotateY: -2,
                }}
                className="h-full rounded-[32px] border border-[#DCE5F0] bg-[#F4F7FB] p-7 sm:p-9"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0D2147] text-white">
                    <Building2 className="h-5 w-5" />
                  </div>

                  <div>
                    <div className="text-[9px] font-bold tracking-[0.2em] text-[#64748B]">
                      THE SCHOOL
                    </div>
                    <h3 className="mt-1 text-2xl font-semibold">
                      Provides the environment.
                    </h3>
                  </div>
                </div>

                <div className="mt-8 space-y-3">
                  {[
                    'Student cohorts',
                    'Suitable timetable allocation',
                    'Institutional coordination',
                    'Required physical / digital access',
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-sm text-[#64748B]"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2859D9]" />
                      {item}
                    </div>
                  ))}
                </div>
              </motion.div>
            </Reveal>

            <Reveal x={35} delay={0.1}>
              <motion.div
                whileHover={{
                  y: -8,
                  rotateY: 2,
                }}
                className="relative h-full overflow-hidden rounded-[32px] bg-[#0D2147] p-7 text-white sm:p-9"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#2859D9]/25 blur-3xl" />

                <div className="relative z-10">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2859D9] text-white">
                      <Sparkles className="h-5 w-5" />
                    </div>

                    <div>
                      <div className="text-[9px] font-bold tracking-[0.2em] text-[#6EA3FF]">
                        SKILVYN
                      </div>
                      <h3 className="mt-1 text-2xl font-semibold">
                        Provides the system.
                      </h3>
                    </div>
                  </div>

                  <div className="mt-8 space-y-3">
                    {[
                      'Program structure',
                      'Practical learning content',
                      'Projects & activities',
                      'Learning resources',
                      'Implementation support',
                      'Capability tracking',
                      'Outcome reporting',
                    ].map((item) => (
                      <div
                        key={item}
                        className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.045] px-4 py-3 text-sm text-[#C7D3E3]"
                      >
                        <Check className="h-4 w-4 shrink-0 text-[#6EA3FF]" />
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </Reveal>
          </div>
        </div>
      </section>


      {/* ======================================================
          09 — VALUE
          ====================================================== */}

      <section className="relative overflow-hidden bg-[#F4F7FB] py-24 sm:py-32">
        <div className="mx-auto max-w-[1250px] px-5 sm:px-8 lg:px-12">
          <Reveal>
            {/* <SectionLabel>
              INSTITUTIONAL VALUE
            </SectionLabel> */}

            <div className="mt-7 grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
              <h2 className="text-[clamp(2.8rem,5vw,5.4rem)] font-semibold leading-[0.92] tracking-[-0.06em]">
                What does the
                <br />
                school
                <br />
                <span className="font-serif italic font-normal text-[#2859D9]">
                  actually gain?
                </span>
              </h2>

              <p className="max-w-2xl self-end text-base leading-7 text-[#64748B] sm:text-lg">
                A practical-learning layer that gives students more to show,
                schools more to measure and parents a clearer view of student
                development.
              </p>
            </div>
          </Reveal>

          <div className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['01', 'School differentiation', Award],
              ['02', 'Parent value proposition', Users],
              ['03', 'Demonstrable outcomes', TrendingUp],
              ['04', 'Student engagement', Zap],
              ['05', 'Technology exposure', Globe2],
              ['06', 'Institutional brand value', Sparkles],
              ['07', 'Reduced development burden', ClockIcon],
              ['08', 'Measurable reporting', BarChart3],
            ].map(([number, title, Icon], index) => {
              const IconComponent = Icon as React.ComponentType<{
                className?: string;
              }>;

              return (
                <Reveal key={title as string} delay={index * 0.04} y={25}>
                  <motion.div
                    whileHover={{
                      y: -7,
                    }}
                    className="group rounded-[24px] border border-[#DCE5F0] bg-white p-5 shadow-[0_10px_30px_rgba(13,33,71,.025)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold tracking-[0.18em] text-[#94A3B8]">
                        {number as string}
                      </span>

                      <IconComponent className="h-4 w-4 text-[#2859D9]" />
                    </div>

                    <div className="mt-9 text-sm font-semibold text-[#0D2147]">
                      {title as string}
                    </div>

                    <div className="mt-5 h-1 overflow-hidden rounded-full bg-[#EEF2F7]">
                      <motion.div
                        className="h-full rounded-full bg-[#2859D9]"
                        initial={{ width: 0 }}
                        whileInView={{
                          width: `${45 + index * 6}%`,
                        }}
                        viewport={{
                          once: true,
                        }}
                        transition={{
                          duration: 1,
                          delay: 0.15 + index * 0.04,
                        }}
                      />
                    </div>
                  </motion.div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>


      {/* ======================================================
          10 — OUTPUTS
          ====================================================== */}

      <section className="relative overflow-hidden bg-white py-24 sm:py-36">
        <div className="mx-auto max-w-[1250px] px-5 sm:px-8 lg:px-12">
          <div className="grid gap-14 lg:grid-cols-[0.75fr_1.25fr]">
            <Reveal>
              <SectionLabel>
                TANGIBLE OUTPUTS
              </SectionLabel>

              <h2 className="mt-7 text-[clamp(2.8rem,5vw,5.4rem)] font-semibold leading-[0.92] tracking-[-0.06em]">
                Don't just
                <br />
                tell parents.
                <br />
                <span className="font-serif italic font-normal text-[#2859D9]">
                  Show them.
                </span>
              </h2>

              <p className="mt-8 max-w-xl text-base leading-7 text-[#64748B]">
                Practical experiences can lead to projects, prototypes,
                presentations, research and other visible student outputs.
              </p>
            </Reveal>

            <div className="grid gap-3 sm:grid-cols-2">
              {outputs.map((item, index) => (
                <Reveal
                  key={item}
                  delay={index * 0.045}
                  x={index % 2 === 0 ? 25 : -25}
                >
                  <motion.div
                    whileHover={{
                      x: 7,
                      backgroundColor: '#F4F7FB',
                    }}
                    className="flex items-center justify-between rounded-[20px] border border-[#DCE5F0] bg-white p-5 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0D2147] text-[9px] font-bold text-[#6EA3FF]">
                        {String(index + 1).padStart(2, '0')}
                      </div>

                      <span className="text-sm font-semibold text-[#0D2147]">
                        {item}
                      </span>
                    </div>

                    <ArrowRight className="h-4 w-4 text-[#94A3B8]" />
                  </motion.div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>


      {/* ======================================================
          11 — REPORTING DASHBOARD
          ====================================================== */}

      <section className="relative overflow-hidden bg-[#0D2147] py-24 text-white sm:py-36">
        <div className="absolute right-0 top-0 h-full w-[45%] bg-[radial-gradient(circle_at_70%_40%,rgba(40,89,217,.28),transparent_60%)]" />

        <div className="relative z-10 mx-auto max-w-[1250px] px-5 sm:px-8 lg:px-12">
          <div className="grid items-center gap-16 lg:grid-cols-[0.8fr_1.2fr]">
            <Reveal>
              {/* <SectionLabel light>
                SEE THE IMPACT
              </SectionLabel> */}

              <h2 className="mt-7 text-[clamp(2.8rem,5vw,5.4rem)] font-semibold leading-[0.92] tracking-[-0.06em]">
                Your school
                <br />
                should be able to
                <br />
                <span className="font-serif italic font-normal text-[#6EA3FF]">
                  see progress.
                </span>
              </h2>

              <p className="mt-8 max-w-xl text-base leading-7 text-[#A9BAD3] sm:text-lg">
                Structured visibility into participation, activities,
                demonstrated capabilities and outcomes.
              </p>
            </Reveal>

            <Reveal delay={0.15} y={30}>
              <motion.div
                whileHover={{
                  rotateX: 2,
                  rotateY: -2,
                  y: -5,
                }}
                className="rounded-[30px] border border-white/10 bg-[#102A55]/80 p-5 shadow-[0_35px_100px_rgba(0,0,0,.25)] backdrop-blur-xl sm:p-7"
                style={{
                  transformStyle: 'preserve-3d',
                }}
              >
                {/* fake dashboard header */}
                <div className="flex items-center justify-between border-b border-white/10 pb-5">
                  <div>
                    {/* <div className="text-[9px] font-bold tracking-[0.2em] text-[#6EA3FF]">
                      SCHOOL OVERVIEW
                    </div> */}
                    <div className="mt-1 text-lg font-semibold">
                      Practical capability
                    </div>
                  </div>

                  <div className="rounded-full border border-white/10 px-3 py-1 text-[9px] font-bold text-[#8195B3]">
                    2026
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ['824', 'Students'],
                    ['186', 'Projects'],
                    ['87%', 'Participation'],
                    ['10', 'Areas'],
                  ].map(([value, label]) => (
                    <div
                      key={label}
                      className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"
                    >
                      <div className="text-xl font-semibold">
                        {value}
                      </div>
                      <div className="mt-1 text-[9px] uppercase tracking-[0.16em] text-[#8195B3]">
                        {label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* chart */}
                <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold">
                      Capability progression
                    </div>
                    <TrendingUp className="h-4 w-4 text-[#6EA3FF]" />
                  </div>

                  <div className="mt-7 flex h-[180px] items-end gap-2">
                    {[38, 52, 44, 67, 58, 74, 82, 77, 91, 86, 95, 98].map(
                      (height, index) => (
                        <motion.div
                          key={index}
                          className="flex-1 rounded-t-md bg-gradient-to-t from-[#2859D9] to-[#6EA3FF]"
                          initial={{
                            height: 0,
                          }}
                          whileInView={{
                            height: `${height}%`,
                          }}
                          viewport={{
                            once: true,
                          }}
                          transition={{
                            duration: 0.9,
                            delay: index * 0.045,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        />
                      )
                    )}
                  </div>
                </div>

                {/* mini metrics */}
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {[
                    'Projects completed',
                    'Student presentations',
                    'Outcome summary',
                  ].map((item, index) => (
                    <div
                      key={item}
                      className="rounded-2xl border border-white/10 bg-white/[0.025] p-4"
                    >
                      <div className="text-[9px] uppercase tracking-[0.14em] text-[#8195B3]">
                        {item}
                      </div>

                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          className="h-full rounded-full bg-[#D6B77A]"
                          initial={{ width: 0 }}
                          whileInView={{
                            width: `${62 + index * 11}%`,
                          }}
                          viewport={{ once: true }}
                          transition={{
                            duration: 1,
                            delay: 0.2 + index * 0.1,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </Reveal>
          </div>
        </div>
      </section>


      {/* ======================================================
          12 — PILOT FORM
          ====================================================== */}

      <section
        id="school-pilot-form"
        className="relative overflow-hidden bg-[#F4F7FB] py-24 sm:py-36"
      >
        <motion.div
          className="absolute -left-32 top-20 h-80 w-80 rounded-full bg-[#2859D9]/10 blur-3xl"
          animate={{
            x: [0, 50, 0],
            y: [0, 30, 0],
          }}
          transition={{
            duration: 9,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        <motion.div
          className="absolute -right-32 bottom-20 h-80 w-80 rounded-full bg-[#D6B77A]/10 blur-3xl"
          animate={{
            x: [0, -40, 0],
            y: [0, -20, 0],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        <div className="relative z-10 mx-auto max-w-[900px] px-5 sm:px-8">
          <Reveal>
            <div className="overflow-hidden rounded-[35px] border border-[#DCE5F0] bg-white shadow-[0_30px_100px_rgba(13,33,71,.08)]">
              <div className="relative overflow-hidden bg-[#0D2147] p-7 text-white sm:p-10">
                <div className="absolute right-[-80px] top-[-120px] h-72 w-72 rounded-full bg-[#2859D9]/30 blur-3xl" />

                <div className="relative z-10">
                  <SectionLabel light>
                    START WITH A PILOT
                  </SectionLabel>

                  <h2 className="mt-6 max-w-2xl text-[clamp(2.2rem,5vw,4.6rem)] font-semibold leading-[0.92] tracking-[-0.055em]">
                    Begin with a defined
                    <br />
                    <span className="font-serif italic font-normal text-[#6EA3FF]">
                      student cohort.
                    </span>
                  </h2>

                  <p className="mt-6 max-w-xl text-sm leading-6 text-[#A9BAD3] sm:text-base">
                    Evaluate implementation and outcomes, then decide how far
                    you want to scale.
                  </p>
                </div>
              </div>

              <div className="p-7 sm:p-10">
                {formSubmitted ? (
                  <motion.div
                    initial={{
                      opacity: 0,
                      scale: 0.96,
                    }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                    }}
                    className="rounded-[25px] border border-emerald-200 bg-emerald-50 p-7"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-white">
                        <Check className="h-5 w-5" />
                      </div>

                      <div>
                        <div className="font-semibold text-[#0D2147]">
                          Inquiry logged
                        </div>

                        <div className="mt-1 text-sm text-[#64748B]">
                          Thank you, {formData.contactName || 'there'}.
                        </div>
                      </div>
                    </div>

                    <p className="mt-6 text-sm leading-6 text-[#64748B]">
                      Your school pilot request has been recorded.
                    </p>

                    <button
                      onClick={() => {
                        setFormSubmitted(false);
                        setFormError(null);
                      }}
                      className="mt-6 text-xs font-bold uppercase tracking-[0.15em] text-[#2859D9]"
                    >
                      Submit another inquiry
                    </button>
                  </motion.div>
                ) : (
                  <form
                    onSubmit={handleFormSubmit}
                    className="space-y-5"
                  >
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field
                        label="School Name"
                        required
                        value={formData.institutionName}
                        placeholder="e.g. St. Jude Academy"
                        onChange={(value) =>
                          setFormData({
                            ...formData,
                            institutionName: value,
                          })
                        }
                      />

                      <Field
                        label="Your Full Name"
                        required
                        value={formData.contactName}
                        placeholder="e.g. Dr. Eleanor Vance"
                        onChange={(value) =>
                          setFormData({
                            ...formData,
                            contactName: value,
                          })
                        }
                      />
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field
                        label="Official Email"
                        required
                        type="email"
                        value={formData.email}
                        placeholder="principal@school.edu"
                        onChange={(value) =>
                          setFormData({
                            ...formData,
                            email: value,
                          })
                        }
                      />

                      <div>
                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-[#64748B]">
                          Target Student Cohorts
                        </label>

                        <select
                          value={formData.targetGrades}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              targetGrades: e.target.value,
                            })
                          }
                          className="h-[52px] w-full rounded-2xl border border-[#DCE5F0] bg-[#F8FAFC] px-4 text-sm text-[#0D2147] outline-none transition-all focus:border-[#2859D9] focus:bg-white focus:ring-4 focus:ring-[#2859D9]/10"
                        >
                          <option>Grades 6–8</option>
                          <option>Grades 9–10</option>
                          <option>Grades 11–12</option>
                          <option>All Secondary Cohorts</option>
                        </select>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={formSubmitting}
                      className="group mt-2 inline-flex w-full items-center justify-center gap-3 rounded-full bg-[#2859D9] px-7 py-4 text-xs font-bold uppercase tracking-[0.15em] text-white shadow-[0_15px_40px_rgba(40,89,217,.18)] transition-all duration-300 hover:-translate-y-1 hover:bg-[#1D4ED8] hover:shadow-[0_22px_50px_rgba(40,89,217,.28)] disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {formSubmitting ? 'Submitting...' : 'Request a school pilot'}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </button>
                    {formError ? (
                      <p className="text-sm text-red-600">{formError}</p>
                    ) : null}
                  </form>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </section>


      {/* ======================================================
          13 — FAQ
          ====================================================== */}

      <section className="relative overflow-hidden bg-white py-24 sm:py-36">
        <div className="mx-auto max-w-[1000px] px-5 sm:px-8">
          <Reveal>
            <div className="text-center">
              <SectionLabel>
                FAQ 
              </SectionLabel>

              <h2 className="mt-7 text-[clamp(2.8rem,5vw,5.4rem)] font-semibold leading-[0.92] tracking-[-0.06em]">
                Before you
                <br />
                <span className="font-serif italic font-normal text-[#2859D9]">
                  begin.
                </span>
              </h2>
            </div>
          </Reveal>

          <div className="mt-14 space-y-3">
            {faqs.map((faq, index) => {
              const open = activeFaq === index;

              return (
                <Reveal
                  key={faq.q}
                  delay={index * 0.035}
                  y={20}
                >
                  <div className="overflow-hidden rounded-[22px] border border-[#DCE5F0] bg-[#F8FAFC]">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveFaq(open ? null : index)
                      }
                      className="flex w-full items-center justify-between gap-5 px-5 py-5 text-left sm:px-7 sm:py-6"
                    >
                      <div className="flex items-center gap-4">
                        <span className="text-[9px] font-bold tracking-[0.18em] text-[#2859D9]">
                          {String(index + 1).padStart(2, '0')}
                        </span>

                        <span className="text-sm font-semibold text-[#0D2147] sm:text-base">
                          {faq.q}
                        </span>
                      </div>

                      <motion.span
                        animate={{
                          rotate: open ? 45 : 0,
                        }}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DCE5F0] bg-white text-[#2859D9]"
                      >
                        <span className="text-xl font-light leading-none">
                          +
                        </span>
                      </motion.span>
                    </button>

                    <motion.div
                      initial={false}
                      animate={{
                        height: open ? 'auto' : 0,
                        opacity: open ? 1 : 0,
                      }}
                      transition={{
                        duration: 0.35,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-[#DCE5F0] px-5 pb-6 pt-5 sm:px-7">
                        <p className="max-w-3xl text-sm leading-7 text-[#64748B]">
                          {faq.a}
                        </p>
                      </div>
                    </motion.div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>


      {/* ======================================================
          14 — FINAL CTA
          ====================================================== */}

      <section className="relative overflow-hidden bg-[#0D2147] py-28 text-white sm:py-40">
        {/* diagonal light */}
        <motion.div
          className="absolute -left-[35%] bottom-[-25%] h-[80%] w-[130%] rotate-[-13deg] bg-[#2859D9]/20 blur-2xl"
          animate={{
            x: ['-5%', '5%', '-5%'],
          }}
          transition={{
            duration: 12,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        <motion.div
          className="absolute right-[8%] top-[15%] h-3 w-3 rounded-full bg-[#D6B77A]"
          animate={{
            y: [-15, 15, -15],
            opacity: [0.4, 1, 0.4],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
          }}
        />

        <motion.div
          className="absolute left-[12%] top-[30%] h-2 w-2 rounded-full bg-[#6EA3FF]"
          animate={{
            y: [12, -12, 12],
          }}
          transition={{
            duration: 5,
            repeat: Infinity,
          }}
        />

        <div className="relative z-10 mx-auto max-w-[1100px] px-5 text-center sm:px-8">
          <Reveal>
            {/* <SectionLabel light>
              READY WHEN YOU ARE
            </SectionLabel> */}

            <h2 className="mt-8 text-[clamp(3rem,7vw,7.5rem)] font-semibold leading-[0.87] tracking-[-0.07em]">
              Your students
              <br />
              already learn.
              <br />
              <span className="font-serif italic font-normal text-[#6EA3FF]">
                Let's help them apply it.
              </span>
            </h2>

            <p className="mx-auto mt-9 max-w-2xl text-base leading-7 text-[#A9BAD3] sm:text-lg">
              Build a practical-learning layer into the school experience
              without rebuilding the academic system you already have.
            </p>

            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              <a
                href="#school-pilot-form"
                className="group inline-flex items-center justify-center gap-3 rounded-full bg-[#2859D9] px-8 py-4 text-xs font-bold uppercase tracking-[0.15em] text-white shadow-[0_20px_50px_rgba(40,89,217,.25)] transition-all duration-300 hover:-translate-y-1 hover:bg-[#3970ED]"
              >
                Partner with Skilvyn
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>

              <Link
                to="/contact"
                className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.04] px-8 py-4 text-xs font-bold uppercase tracking-[0.15em] text-white transition-all duration-300 hover:-translate-y-1 hover:border-white/30 hover:bg-white/[0.08]"
              >
                Talk to us
              </Link>
            </div>
          </Reveal>
        </div>
      </section>


      {/* ======================================================
          LOCAL CSS
          ====================================================== */}

      <style>{`
        html {
          scroll-behavior: smooth;
        }

        #for-schools-page {
          isolation: isolate;
        }

        #for-schools-page *,
        #for-schools-page *::before,
        #for-schools-page *::after {
          box-sizing: border-box;
        }

        #for-schools-page button,
        #for-schools-page a,
        #for-schools-page input,
        #for-schools-page select {
          -webkit-tap-highlight-color: transparent;
        }

        #for-schools-page input::placeholder {
          color: #94A3B8;
        }

        @media (prefers-reduced-motion: reduce) {
          #for-schools-page *,
          #for-schools-page *::before,
          #for-schools-page *::after {
            scroll-behavior: auto !important;
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }

        @media (max-width: 640px) {
          #for-schools-page {
            overflow-x: hidden;
          }

          #for-schools-page h1,
          #for-schools-page h2 {
            text-wrap: balance;
          }

          #for-schools-page p {
            text-wrap: pretty;
          }
        }
      `}</style>
    </main>
  );
};


// ============================================================
// FORM FIELD
// ============================================================

const Field = ({
  label,
  value,
  placeholder,
  onChange,
  required = false,
  type = 'text',
}: {
  label: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
}) => (
  <div>
    <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-[#64748B]">
      {label}
      {required ? ' *' : ''}
    </label>

    <input
      type={type}
      required={required}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="h-[52px] w-full rounded-2xl border border-[#DCE5F0] bg-[#F8FAFC] px-4 text-sm text-[#0D2147] outline-none transition-all focus:border-[#2859D9] focus:bg-white focus:ring-4 focus:ring-[#2859D9]/10"
    />
  </div>
);


// ============================================================
// SMALL ICON FALLBACK
// ============================================================

const ClockIcon = ({
  className = '',
}: {
  className?: string;
}) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);


export default ForSchoolsPage;