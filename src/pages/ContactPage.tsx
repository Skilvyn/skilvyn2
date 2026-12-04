// ============================================================
// FILE: src/pages/ContactPage.tsx
// ============================================================

import React, { useState } from 'react';
import {
  Mail,
  Building2,
  MapPin,
  Phone,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  GraduationCap,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Send,
  Clock3,
  Users,
  Globe2,
  CircleDot,
  MoveUpRight,
} from 'lucide-react';
import { motion, AnimatePresence, useMotionValue, useSpring } from 'motion/react';
import { ScrollReveal } from '../components/ScrollReveal';
import { SKILVYN_CONTACT_EMAIL } from '../lib/constants';
import { submitContactInquiry } from '../services/contactService';

// ============================================================
// TYPES
// ============================================================

interface FormData {
  name: string;
  email: string;
  role: string;
  organization: string;
  inquiryType: string;
  cohort: string;
  phone: string;
  message: string;
}

// ============================================================
// FLOATING AMBIENT ORBS
// ============================================================

const AmbientOrb: React.FC<{
  className?: string;
  delay?: number;
}> = ({ className = '', delay = 0 }) => (
  <motion.div
    className={`absolute rounded-full blur-3xl pointer-events-none ${className}`}
    animate={{
      x: [0, 25, -15, 0],
      y: [0, -20, 20, 0],
      scale: [1, 1.08, 0.95, 1],
      opacity: [0.25, 0.4, 0.25, 0.25],
    }}
    transition={{
      duration: 12,
      repeat: Infinity,
      delay,
      ease: 'easeInOut',
    }}
  />
);

// ============================================================
// CONNECTION VISUAL
// ============================================================

const ConnectionVisual: React.FC = () => {
  return (
    <div className="relative w-full max-w-[560px] aspect-square mx-auto select-none">
      {/* outer glow */}
      <motion.div
        className="absolute inset-[14%] rounded-full bg-blue-600/10 blur-3xl"
        animate={{
          scale: [1, 1.12, 1],
          opacity: [0.25, 0.5, 0.25],
        }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* orbital rings */}
      {[0, 1, 2].map((ring) => (
        <motion.div
          key={ring}
          className="absolute rounded-full border border-blue-400/[0.12]"
          style={{
            inset: `${14 + ring * 9}%`,
          }}
          animate={{ rotate: ring % 2 === 0 ? 360 : -360 }}
          transition={{
            duration: 28 + ring * 9,
            repeat: Infinity,
            ease: 'linear',
          }}
        />
      ))}

      {/* connecting lines */}
      <svg
        viewBox="0 0 500 500"
        className="absolute inset-0 w-full h-full overflow-visible"
      >
        <motion.path
          d="M250 250 L115 145 M250 250 L390 145 M250 250 L410 350 M250 250 L90 360"
          fill="none"
          stroke="rgba(59,130,246,0.25)"
          strokeWidth="1"
          strokeDasharray="5 8"
          animate={{ strokeDashoffset: [0, -40] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
        />

        <motion.circle
          cx="250"
          cy="250"
          r="105"
          fill="none"
          stroke="rgba(37,99,235,0.2)"
          strokeWidth="1"
          strokeDasharray="3 12"
          animate={{ rotate: 360 }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: '250px 250px' }}
        />
      </svg>

      {/* central core */}
      <motion.div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        animate={{
          y: [-6, 6, -6],
          rotate: [-2, 2, -2],
        }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="relative">
          <div className="absolute inset-[-20px] rounded-[32px] bg-blue-500/20 blur-2xl" />

          <div className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-[32px] border border-blue-400/30 bg-[#0A1428]/90 backdrop-blur-xl shadow-[0_25px_80px_rgba(0,0,0,0.5)] flex items-center justify-center">
            <div className="absolute inset-3 rounded-[25px] border border-white/[0.05]" />

            <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-[0_12px_35px_rgba(37,99,235,0.4)]">
              <MessageSquare className="w-7 h-7 text-white" />
            </div>
          </div>
        </div>
      </motion.div>

      {/* satellite nodes */}
      {[
        {
          x: '13%',
          y: '24%',
          icon: Building2,
          label: 'Schools',
          delay: 0,
        },
        {
          x: '77%',
          y: '24%',
          icon: GraduationCap,
          label: 'Educators',
          delay: 0.8,
        },
        {
          x: '81%',
          y: '69%',
          icon: Users,
          label: 'Students',
          delay: 1.6,
        },
        {
          x: '9%',
          y: '70%',
          icon: Globe2,
          label: 'Partners',
          delay: 2.4,
        },
      ].map((node) => {
        const Icon = node.icon;

        return (
          <motion.div
            key={node.label}
            className="absolute"
            style={{ left: node.x, top: node.y }}
            animate={{
              y: [-5, 5, -5],
            }}
            transition={{
              duration: 4.5,
              repeat: Infinity,
              delay: node.delay,
              ease: 'easeInOut',
            }}
          >
            <div className="relative group">
              <div className="absolute inset-[-10px] rounded-2xl bg-blue-500/10 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />

              <div className="relative px-3 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-[#081225]/90 border border-[#294273]/50 backdrop-blur-xl shadow-xl flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-400/20 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-blue-400" />
                </div>

                <span className="text-xs sm:text-sm font-semibold text-slate-200">
                  {node.label}
                </span>
              </div>
            </div>
          </motion.div>
        );
      })}

      {/* moving pulse */}
      <motion.div
        className="absolute w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_18px_rgba(96,165,250,0.9)]"
        animate={{
          left: ['23%', '50%', '77%', '50%', '23%'],
          top: ['29%', '50%', '29%', '70%', '29%'],
          opacity: [0, 1, 1, 1, 0],
        }}
        transition={{
          duration: 6,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
    </div>
  );
};

// ============================================================
// CONTACT PATH CARD
// ============================================================

const ContactPathCard: React.FC<{
  icon: React.ElementType;
  title: string;
  description: string;
  action: string;
  href: string;
  accent: string;
  index: number;
}> = ({
  icon: Icon,
  title,
  description,
  action,
  href,
  accent,
  index,
}) => {
  const [hovered, setHovered] = useState(false);

  return (
    <ScrollReveal direction="up" distance={35} delay={index * 90} duration={650}>
      <motion.a
        href={href}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        whileHover={{ y: -8 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="group relative block h-full overflow-hidden rounded-[28px] border border-[#1B315A]/70 bg-[#07101F]/90 p-6 sm:p-7"
      >
        {/* hover glow */}
        <motion.div
          className={`absolute -right-16 -top-16 h-40 w-40 rounded-full blur-3xl ${accent}`}
          animate={{
            opacity: hovered ? 0.3 : 0.08,
            scale: hovered ? 1.25 : 1,
          }}
          transition={{ duration: 0.4 }}
        />

        {/* top line */}
        <div className="absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

        <div className="relative">
          <div className="flex items-start justify-between">
            <div className="w-12 h-12 rounded-2xl bg-[#0B1930] border border-[#294273]/60 flex items-center justify-center shadow-lg">
              <Icon className="w-5 h-5 text-blue-400" />
            </div>

            <motion.div
              animate={{
                x: hovered ? 3 : 0,
                y: hovered ? -3 : 0,
              }}
            >
              <MoveUpRight className="w-5 h-5 text-slate-600 group-hover:text-blue-400 transition-colors" />
            </motion.div>
          </div>

          <h3 className="mt-7 text-xl font-bold text-white">
            {title}
          </h3>

          <p className="mt-3 text-sm leading-6 text-slate-400">
            {description}
          </p>

          <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-400 group-hover:text-blue-300 transition-colors">
            {action}
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </motion.a>
    </ScrollReveal>
  );
};

// ============================================================
// FAQ ITEM
// ============================================================

const FAQItem: React.FC<{
  question: string;
  answer: string;
  index: number;
  active: boolean;
  onClick: () => void;
}> = ({ question, answer, index, active, onClick }) => (
  <ScrollReveal direction="up" distance={18} delay={index * 50} duration={450}>
    <div
      className={`overflow-hidden rounded-2xl border transition-all duration-500 ${
        active
          ? 'border-blue-500/40 bg-[#0A172B] shadow-[0_15px_50px_rgba(37,99,235,0.08)]'
          : 'border-[#182B4D] bg-[#07101D] hover:border-[#294273]'
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        className="w-full px-5 sm:px-6 py-5 flex items-center gap-4 text-left"
      >
        <span
          className={`shrink-0 text-xs font-mono transition-colors ${
            active ? 'text-blue-400' : 'text-slate-600'
          }`}
        >
          0{index + 1}
        </span>

        <span className="flex-1 text-sm sm:text-base font-semibold text-white">
          {question}
        </span>

        <span
          className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center border transition-all ${
            active
              ? 'border-blue-500/30 bg-blue-500/10 text-blue-400'
              : 'border-[#1D3153] bg-[#0A1527] text-slate-500'
          }`}
        >
          {active ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </span>
      </button>

      <AnimatePresence initial={false}>
        {active && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            <div className="px-5 sm:px-6 pb-6 pl-[3.25rem] sm:pl-[3.75rem]">
              <div className="h-px bg-[#1A2D4E] mb-5" />

              <p className="text-sm leading-7 text-slate-400">
                {answer}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  </ScrollReveal>
);

// ============================================================
// MAIN PAGE
// ============================================================

export const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    role: 'School Principal / Leadership',
    organization: '',
    inquiryType: 'School Partnership / Pilot Program',
    cohort: 'Grades 9–10',
    phone: '',
    message: '',
  });

  // subtle mouse movement for hero
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, {
    stiffness: 70,
    damping: 20,
  });

  const smoothY = useSpring(mouseY, {
    stiffness: 70,
    damping: 20,
  });

  const handleHeroMouseMove = (
    e: React.MouseEvent<HTMLDivElement>
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();

    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;

    mouseX.set(x * 12);
    mouseY.set(y * 12);
  };

  const handleHeroMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.email || submitting) return;

    setSubmitting(true);
    setSubmitError(null);

    const { error } = await submitContactInquiry({
      source: 'contact_page',
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      role: formData.role,
      organization: formData.organization,
      inquiryType: formData.inquiryType,
      cohort: formData.cohort,
      message: formData.message,
    });

    setSubmitting(false);

    if (error) {
      setSubmitError(error);
      return;
    }

    setSubmitted(true);
  };

  const updateField = <K extends keyof FormData>(
    field: K,
    value: FormData[K]
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const faqs = [
    {
      q: 'How does a school partnership begin?',
      a: "A school partnership begins with an initial consultation to understand your student cohorts, timetable, and institutional goals. From there, we design a pilot program tailored to your school's specific context.",
    },
    {
      q: 'Can Skilvyn fit into an existing timetable?',
      a: "Yes. Skilvyn is designed to integrate into the school's available timetable without displacing core academic instruction. We work with your schedule, not against it.",
    },
    {
      q: 'Does the school need additional teachers?',
      a: 'No. Skilvyn provides turnkey facilitator dossiers, student notes, and live exercise prompts. Existing faculty can deliver the sessions with minimal additional preparation.',
    },
    {
      q: 'Which grades can participate?',
      a: 'Skilvyn is designed for secondary-school students, typically grades 6 through 12. Programs are adapted for age-appropriate content and complexity.',
    },
    {
      q: 'Can we start with a pilot?',
      a: 'Absolutely. Every partnership begins with a defined pilot cohort to evaluate engagement, feasibility, learning outcomes, and operational requirements before scaling.',
    },
    {
      q: 'How is the program implemented?',
      a: 'Implementation follows a structured roadmap: Discovery → Pilot → Design → Implementation → Measurement → Reporting → Scale. We guide you through every stage.',
    },
  ];

  return (
    <div
      id="contact-skilvyn-page"
      className="relative min-h-screen overflow-hidden bg-[#050A14] text-[#E2E8F0]"
    >
      {/* ======================================================
          AMBIENT BACKGROUND
          ====================================================== */}

      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <AmbientOrb
          className="w-[420px] h-[420px] bg-blue-600/10 left-[-180px] top-[10%]"
          delay={0}
        />

        <AmbientOrb
          className="w-[360px] h-[360px] bg-indigo-600/10 right-[-150px] top-[40%]"
          delay={2}
        />

        <AmbientOrb
          className="w-[300px] h-[300px] bg-blue-500/5 left-[30%] bottom-[-120px]"
          delay={4}
        />
      </div>

      {/* ======================================================
          1. HERO
          ====================================================== */}

      <section
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={handleHeroMouseLeave}
        className="relative min-h-[760px] lg:min-h-[820px] flex items-center px-4 sm:px-6 lg:px-8 pt-28 pb-20"
      >
        {/* grid */}
        <div
          className="absolute inset-0 opacity-[0.035] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(rgba(96,165,250,0.7) 1px, transparent 1px), linear-gradient(90deg, rgba(96,165,250,0.7) 1px, transparent 1px)',
            backgroundSize: '72px 72px',
            maskImage:
              'radial-gradient(circle at center, black, transparent 75%)',
            WebkitMaskImage:
              'radial-gradient(circle at center, black, transparent 75%)',
          }}
        />

        <div className="relative max-w-7xl mx-auto w-full">
          <div className="grid lg:grid-cols-[1fr_0.9fr] gap-10 lg:gap-4 items-center">
            {/* copy */}
            <motion.div
              style={{
                x: smoothX,
                y: smoothY,
              }}
              className="relative z-10 max-w-2xl"
            >
              <ScrollReveal direction="up" distance={30} duration={700}>
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-blue-400/20 bg-blue-500/[0.06] text-blue-300 text-xs font-semibold">
                  <span className="relative flex w-2 h-2">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-50 animate-ping" />
                    <span className="relative inline-flex rounded-full w-2 h-2 bg-blue-400" />
                  </span>

                  {/* Start a conversation */}
                </div>
              </ScrollReveal>

              <ScrollReveal direction="up" distance={35} delay={80} duration={750}>
                <h1 className="mt-7 text-5xl sm:text-6xl lg:text-[76px] font-bold tracking-[-0.045em] leading-[0.98] text-white">
                  Let's build
                  <br />
                  something
                  <br />
                  <span className="relative inline-block">
                    meaningful.
                    <motion.span
                      className="absolute left-0 bottom-[-8px] h-[3px] bg-gradient-to-r from-blue-500 to-transparent rounded-full"
                      initial={{ width: 0 }}
                      whileInView={{ width: '75%' }}
                      viewport={{ once: true }}
                      transition={{ duration: 1.1, delay: 0.5 }}
                    />
                  </span>
                </h1>
              </ScrollReveal>

              <ScrollReveal direction="up" distance={25} delay={180} duration={650}>
                <p className="mt-7 max-w-xl text-base sm:text-lg leading-8 text-slate-400">
                  Whether you're a school, educator, parent, student, or
                  potential partner, there's a place for your conversation
                  here.
                </p>
              </ScrollReveal>

              <ScrollReveal direction="up" distance={20} delay={280} duration={600}>
                <div className="mt-9 flex flex-wrap gap-3">
                  <motion.a
                    href="#contact-form"
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.98 }}
                    className="group inline-flex items-center gap-2.5 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-[0_12px_35px_rgba(37,99,235,0.25)] hover:bg-blue-500 transition-colors"
                  >
                    Start a conversation
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </motion.a>

                  <motion.a
                    href="#faqs"
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#22385E] bg-[#081225]/70 px-6 py-3.5 text-sm font-semibold text-slate-300 backdrop-blur-md hover:border-blue-400/30 hover:text-white transition-all"
                  >
                    See common questions
                  </motion.a>
                </div>
              </ScrollReveal>

              {/* tiny trust row */}
              <ScrollReveal direction="up" distance={15} delay={360} duration={500}>
                <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-slate-600">
                  <span className="flex items-center gap-2">
                    <CircleDot className="w-3.5 h-3.5 text-blue-500" />
                    Schools
                  </span>

                  <span className="flex items-center gap-2">
                    <CircleDot className="w-3.5 h-3.5 text-blue-500" />
                    Educators
                  </span>

                  <span className="flex items-center gap-2">
                    <CircleDot className="w-3.5 h-3.5 text-blue-500" />
                    Institutions
                  </span>
                </div>
              </ScrollReveal>
            </motion.div>

            {/* visual */}
            <ScrollReveal
              direction="right"
              distance={45}
              duration={900}
              className="relative"
            >
              <ConnectionVisual />
            </ScrollReveal>
          </div>
        </div>

        {/* bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-[#050A14] to-transparent pointer-events-none" />
      </section>

      {/* ======================================================
          2. CONTACT PATHS
          ====================================================== */}

      <section className="relative px-4 sm:px-6 lg:px-8 py-24">
        <div className="max-w-7xl mx-auto">
          <ScrollReveal direction="up" distance={25} duration={650}>
            <div className="max-w-2xl mb-12">
              {/* <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-blue-400">
                <span className="w-8 h-px bg-blue-500/60" />
                Choose your path
              </div> */}

              <h2 className="mt-5 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
                Different questions.
                <br />
                <span className="text-slate-500">One conversation.</span>
              </h2>

              {/* <p className="mt-5 max-w-xl text-sm sm:text-base leading-7 text-slate-400">
                Tell us what you're trying to accomplish and we'll point the
                conversation in the right direction.
              </p> */}
            </div>
          </ScrollReveal>

          <div className="grid md:grid-cols-3 gap-5">
            <ContactPathCard
              index={0}
              icon={Building2}
              title="School Partnerships"
              description="For schools and leadership teams exploring pilots, implementation, cohorts, and institutional adoption."
              action="Explore partnership"
              href="#school-partnership"
              accent="bg-blue-500"
            />

            <ContactPathCard
              index={1}
              icon={GraduationCap}
              title="Academic & Curriculum"
              description="For educators, academic coordinators, and curriculum teams looking to understand the learning model."
              action="Talk curriculum"
              href="#contact-form"
              accent="bg-indigo-500"
            />

            <ContactPathCard
              index={2}
              icon={MessageSquare}
              title="General Enquiries"
              description="Parents, students, collaborators, researchers, or anyone with a question about Skilvyn."
              action="Send a message"
              href="#contact-form"
              accent="bg-sky-500"
            />
          </div>
        </div>
      </section>

      {/* ======================================================
          3. SCHOOL PARTNERSHIP
          ====================================================== */}

      <section
        id="school-partnership"
        className="relative px-4 sm:px-6 lg:px-8 py-20"
      >
        <div className="max-w-7xl mx-auto">
          <ScrollReveal direction="up" distance={35} duration={750}>
            <div className="relative overflow-hidden rounded-[34px] border border-[#254273]/70 bg-gradient-to-br from-[#0A1934] via-[#071225] to-[#050A14] p-7 sm:p-10 lg:p-14">
              {/* decorative circles */}
              <motion.div
                className="absolute -right-28 -top-28 w-80 h-80 rounded-full border border-blue-400/10"
                animate={{ rotate: 360 }}
                transition={{
                  duration: 30,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />

              <motion.div
                className="absolute -right-12 -top-12 w-48 h-48 rounded-full border border-blue-400/[0.07]"
                animate={{ rotate: -360 }}
                transition={{
                  duration: 20,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />

              <div className="relative grid lg:grid-cols-[1fr_auto] gap-10 items-center">
                <div>
                  {/* <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-400">
                    <Sparkles className="w-4 h-4" />
                    School partnership
                  </div> */}

                  <h2 className="mt-5 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white max-w-3xl">
                    Thinking about bringing
                    <br />
                    practical learning into
                    <br />
                    <span className="text-blue-400">your school?</span>
                  </h2>

                  {/* <p className="mt-5 max-w-2xl text-sm sm:text-base leading-7 text-slate-400">
                    We can discuss implementation models, student cohorts,
                    timetable integration, program structure, faculty
                    involvement, and pilot programs.
                  </p> */}

                  <div className="mt-7 flex flex-wrap gap-2">
                    {[
                      'Implementation',
                      'Student cohorts',
                      'Timetable',
                      'Faculty',
                      'Pilot programs',
                      'Measurement',
                    ].map((item, index) => (
                      <motion.span
                        key={item}
                        initial={{ opacity: 0, y: 8 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{
                          delay: index * 0.06,
                          duration: 0.35,
                        }}
                        className="px-3 py-1.5 rounded-full border border-[#294273]/60 bg-[#09172D]/80 text-xs text-slate-400"
                      >
                        {item}
                      </motion.span>
                    ))}
                  </div>
                </div>

                <motion.a
                  href="#contact-form"
                  whileHover={{ scale: 1.04, y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  className="group shrink-0 inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-7 py-4 text-sm font-bold text-[#07101F] shadow-[0_15px_45px_rgba(255,255,255,0.08)]"
                >
                  Discuss a partnership
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </motion.a>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ======================================================
          4. CONTACT FORM
          ====================================================== */}

      <section
        id="contact-form"
        className="relative px-4 sm:px-6 lg:px-8 py-24"
      >
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-[1.35fr_0.65fr] gap-8 items-start">
            {/* FORM */}
            <ScrollReveal direction="up" distance={35} duration={750}>
              <div className="relative overflow-hidden rounded-[32px] border border-[#20385F] bg-[#07101E] shadow-[0_25px_90px_rgba(0,0,0,0.28)]">
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-500/70 to-transparent" />

                <div className="p-6 sm:p-9 lg:p-11">
                  {!submitted ? (
                    <form onSubmit={handleSubmit}>
                      <div className="flex items-start justify-between gap-6 mb-9">
                        <div>
                          {/* <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-blue-400">
                            <Send className="w-3.5 h-3.5" />
                            Inquiry
                          </div> */}

                          <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-white">
                            Tell us what you're working on.
                          </h2>

                          {/* <p className="mt-2 text-sm text-slate-500">
                            A few details help us make the first conversation
                            useful.
                          </p> */}
                        </div>

                        <div className="hidden sm:flex w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-400/20 items-center justify-center">
                          <MessageSquare className="w-5 h-5 text-blue-400" />
                        </div>
                      </div>

                      <div className="space-y-5">
                        {/* row 1 */}
                        <div className="grid sm:grid-cols-2 gap-5">
                          <Field
                            label="Full Name"
                            required
                            value={formData.name}
                            placeholder="Your name"
                            onChange={(value) =>
                              updateField('name', value)
                            }
                          />

                          <Field
                            label="Official Email"
                            required
                            type="email"
                            value={formData.email}
                            placeholder="you@school.org"
                            onChange={(value) =>
                              updateField('email', value)
                            }
                          />
                        </div>

                        {/* row 2 */}
                        <div className="grid sm:grid-cols-2 gap-5">
                          <SelectField
                            label="Your Role"
                            value={formData.role}
                            onChange={(value) =>
                              updateField('role', value)
                            }
                            options={[
                              'School Principal / Leadership',
                              'Academic Director / Coordinator',
                              'Teacher / Educator',
                              'Parent / Guardian',
                              'Educational Researcher',
                              'Other',
                            ]}
                          />

                          <Field
                            label="School / Institution"
                            value={formData.organization}
                            placeholder="Institution name"
                            onChange={(value) =>
                              updateField('organization', value)
                            }
                          />
                        </div>

                        {/* row 3 */}
                        <div className="grid sm:grid-cols-2 gap-5">
                          <Field
                            label="Phone Number"
                            value={formData.phone}
                            placeholder="Optional"
                            type="tel"
                            onChange={(value) =>
                              updateField('phone', value)
                            }
                          />

                          <SelectField
                            label="Student Cohort"
                            value={formData.cohort}
                            onChange={(value) =>
                              updateField('cohort', value)
                            }
                            options={[
                              'Grades 6–8 (Middle Years)',
                              'Grades 9–10 (Foundation)',
                              'Grades 11–12 (Leadership)',
                              'All Secondary Cohorts',
                              'Not applicable',
                            ]}
                          />
                        </div>

                        {/* inquiry */}
                        <SelectField
                          label="Nature of Inquiry"
                          value={formData.inquiryType}
                          onChange={(value) =>
                            updateField('inquiryType', value)
                          }
                          options={[
                            'School Partnership / Pilot Program',
                            'Curriculum Review & Sample Notes Request',
                            'Educational Research Collaboration',
                            'General Institutional Query',
                          ]}
                        />

                        {/* message */}
                        <div>
                          <label className="block mb-2 text-xs font-semibold text-slate-300">
                            Message / Details
                          </label>

                          <textarea
                            rows={5}
                            value={formData.message}
                            onChange={(e) =>
                              updateField('message', e.target.value)
                            }
                            placeholder="Tell us about your students, timetable, goals, or what you'd like to explore..."
                            className="w-full resize-none rounded-2xl border border-[#1A2F51] bg-[#050C18] px-4 py-3.5 text-sm text-white placeholder:text-slate-600 outline-none transition-all duration-300 focus:border-blue-500/60 focus:bg-[#071225] focus:shadow-[0_0_0_4px_rgba(37,99,235,0.07)]"
                          />
                        </div>

                        <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                          <motion.button
                            type="submit"
                            disabled={submitting}
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.98 }}
                            className="group inline-flex items-center justify-center gap-2.5 rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-bold text-white shadow-[0_12px_30px_rgba(37,99,235,0.2)] hover:bg-blue-500 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            {submitting ? 'Sending...' : 'Send inquiry'}
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                          </motion.button>

                          {submitError ? (
                            <span className="text-xs text-red-400">{submitError}</span>
                          ) : (
                          <span className="text-xs text-slate-600 flex items-center gap-2">
                            <Clock3 className="w-3.5 h-3.5" />
                            Typically replied to within 24 hours
                          </span>
                          )}
                        </div>
                      </div>
                    </form>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="min-h-[560px] flex items-center justify-center"
                    >
                      <div className="max-w-md text-center">
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{
                            type: 'spring',
                            stiffness: 180,
                            damping: 12,
                          }}
                          className="mx-auto w-20 h-20 rounded-[26px] bg-emerald-500/10 border border-emerald-400/20 flex items-center justify-center"
                        >
                          <CheckCircle2 className="w-9 h-9 text-emerald-400" />
                        </motion.div>

                        <h2 className="mt-7 text-3xl font-bold text-white">
                          Inquiry received.
                        </h2>

                        <p className="mt-4 text-sm leading-7 text-slate-400">
                          Thanks,{' '}
                          <span className="font-semibold text-white">
                            {formData.name}
                          </span>
                          . We've got your message and will reach out at{' '}
                          <span className="font-semibold text-white">
                            {formData.email}
                          </span>
                          .
                        </p>

                        <button
                          type="button"
                          onClick={() => {
                            setSubmitted(false);
                            setSubmitError(null);
                          }}
                          className="mt-8 text-sm font-semibold text-blue-400 hover:text-blue-300"
                        >
                          Send another inquiry
                        </button>
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>
            </ScrollReveal>

            {/* CONTACT INFO */}
            <div className="space-y-5">
              <ScrollReveal
                direction="right"
                distance={30}
                delay={100}
                duration={650}
              >
                <div className="rounded-[28px] border border-[#20385F] bg-[#07101E] p-6 sm:p-7">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-400/20 flex items-center justify-center">
                      <Mail className="w-4 h-4 text-blue-400" />
                    </div>

                    <div>
                      <h3 className="font-bold text-white">
                        Contact directly
                      </h3>
                      {/* <p className="text-xs text-slate-600">
                        Choose the most relevant inbox
                      </p> */}
                    </div>
                  </div>

                  <div className="mt-7 space-y-5">
                    <ContactEmail
                      label="School Partnerships"
                      email={SKILVYN_CONTACT_EMAIL}
                    />

                    <ContactEmail
                      label="Academic / Curriculum"
                      email={SKILVYN_CONTACT_EMAIL}
                    />

                    <ContactEmail
                      label="General Enquiries"
                      email={SKILVYN_CONTACT_EMAIL}
                    />
                  </div>
                </div>
              </ScrollReveal>

              <ScrollReveal
                direction="right"
                distance={30}
                delay={200}
                duration={650}
              >
                <div className="rounded-[28px] border border-[#1C3153] bg-gradient-to-br from-[#08162A] to-[#060D19] p-6 sm:p-7">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-400/20 flex items-center justify-center">
                      <Clock3 className="w-4 h-4 text-blue-400" />
                    </div>

                    <div>
                      <h3 className="font-bold text-white">
                        What happens next?
                      </h3>
                    </div>
                  </div>

                  <div className="mt-7 space-y-5">
                    {[
                      'We review your inquiry',
                      'The right person picks it up',
                      'We start with a focused conversation',
                    ].map((step, index) => (
                      <div
                        key={step}
                        className="flex gap-4 items-start"
                      >
                        <div className="shrink-0 w-7 h-7 rounded-lg bg-[#0C1B31] border border-[#294273] flex items-center justify-center text-[11px] font-mono text-blue-400">
                          0{index + 1}
                        </div>

                        <p className="pt-1 text-sm text-slate-400">
                          {step}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </ScrollReveal>

              <ScrollReveal
                direction="right"
                distance={30}
                delay={300}
                duration={650}
              >
                <div className="rounded-[28px] border border-[#1C3153] bg-[#07101E] p-6 sm:p-7">
                  <div className="flex items-start gap-4">
                    <MapPin className="w-5 h-5 shrink-0 text-blue-400 mt-0.5" />

                    <div>
                      <p className="text-xs uppercase tracking-widest text-slate-600">
                        Skilvyn
                      </p>

                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        Building practical capability for students,
                        educators, and institutions.
                      </p>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================
          5. FAQ
          ====================================================== */}

      <section
        id="faqs"
        className="relative px-4 sm:px-6 lg:px-8 py-24"
      >
        <div className="max-w-4xl mx-auto">
          <ScrollReveal direction="up" distance={30} duration={700}>
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-400">
                <span className="w-6 h-px bg-blue-500/60" />
                FAQ
                <span className="w-6 h-px bg-blue-500/60" />
              </div>

              <h2 className="mt-5 text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight">
                Before you{' '}
                <span className="text-slate-500">reach out.</span>
              </h2>

              <p className="mt-4 text-sm sm:text-base text-slate-400">
                A few answers to the questions we hear most often.
              </p>
            </div>
          </ScrollReveal>

          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <FAQItem
                key={faq.q}
                question={faq.q}
                answer={faq.a}
                index={index}
                active={activeFaq === index}
                onClick={() =>
                  setActiveFaq(activeFaq === index ? null : index)
                }
              />
            ))}
          </div>
        </div>
      </section>

      {/* ======================================================
          6. FINAL CTA
          ====================================================== */}

      <section className="relative px-4 sm:px-6 lg:px-8 pt-10 pb-28">
        <div className="max-w-6xl mx-auto">
          <ScrollReveal direction="up" distance={35} duration={750}>
            <div className="relative overflow-hidden rounded-[36px] border border-[#254273]/70 bg-[#071225] px-6 py-16 sm:px-12 sm:py-20 text-center">
              {/* animated rings */}
              <motion.div
                className="absolute left-1/2 top-1/2 w-[520px] h-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-400/[0.06]"
                animate={{ rotate: 360 }}
                transition={{
                  duration: 40,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />

              <motion.div
                className="absolute left-1/2 top-1/2 w-[360px] h-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-blue-400/[0.07]"
                animate={{ rotate: -360 }}
                transition={{
                  duration: 28,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />

              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(37,99,235,0.12),transparent_60%)]" />

              <div className="relative z-10">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-400/20 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-blue-400" />
                </div>

                <h2 className="mt-7 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
                  Have a question,
                  <br />
                  <span className="text-blue-400">an idea, or a school?</span>
                </h2>

                <p className="mt-5 max-w-xl mx-auto text-sm sm:text-base leading-7 text-slate-400">
                  The first conversation doesn't need to be complicated.
                  Tell us what you're trying to solve.
                </p>

                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <motion.a
                    href="#contact-form"
                    whileHover={{ y: -3, scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-bold text-white shadow-[0_15px_40px_rgba(37,99,235,0.22)] hover:bg-blue-500 transition-colors"
                  >
                    Start the conversation
                    <ArrowRight className="w-4 h-4" />
                  </motion.a>

                  <a
                    href={`mailto:${SKILVYN_CONTACT_EMAIL}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#294273] bg-[#081225] px-7 py-3.5 text-sm font-semibold text-slate-300 hover:border-blue-400/30 hover:text-white transition-all"
                  >
                    <Mail className="w-4 h-4" />
                    Email us
                  </a>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
};

// ============================================================
// FORM FIELD
// ============================================================

const Field: React.FC<{
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
}> = ({
  label,
  value,
  placeholder,
  onChange,
  required = false,
  type = 'text',
}) => (
  <div>
    <label className="block mb-2 text-xs font-semibold text-slate-300">
      {label}
      {required && <span className="ml-1 text-blue-400">*</span>}
    </label>

    <input
      type={type}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-2xl border border-[#1A2F51] bg-[#050C18] px-4 py-3.5 text-sm text-white placeholder:text-slate-600 outline-none transition-all duration-300 focus:border-blue-500/60 focus:bg-[#071225] focus:shadow-[0_0_0_4px_rgba(37,99,235,0.07)]"
    />
  </div>
);

// ============================================================
// SELECT FIELD
// ============================================================

const SelectField: React.FC<{
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}> = ({ label, value, options, onChange }) => (
  <div>
    <label className="block mb-2 text-xs font-semibold text-slate-300">
      {label}
    </label>

    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-2xl border border-[#1A2F51] bg-[#050C18] px-4 py-3.5 pr-11 text-sm text-white outline-none transition-all duration-300 focus:border-blue-500/60 focus:bg-[#071225] focus:shadow-[0_0_0_4px_rgba(37,99,235,0.07)]"
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>

      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
    </div>
  </div>
);

// ============================================================
// EMAIL CONTACT
// ============================================================

const ContactEmail: React.FC<{
  label: string;
  email: string;
}> = ({ label, email }) => (
  <a
    href={`mailto:${email}`}
    className="group block"
  >
    <span className="block text-[10px] uppercase tracking-[0.15em] font-semibold text-slate-600 group-hover:text-blue-400 transition-colors">
      {label}
    </span>

    <span className="mt-1.5 flex items-center gap-2 text-sm text-slate-400 group-hover:text-white transition-colors break-all">
      <Mail className="w-3.5 h-3.5 text-blue-500 shrink-0" />
      {email}
    </span>
  </a>
);

export default ContactPage;