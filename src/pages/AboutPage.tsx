// ============================================================
// FILE: src/pages/AboutPage.tsx
// ============================================================

import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';

import {
  ArrowRight,
  Brain,
  Bot,
  Wifi,
  Shield,
  Code,
  Briefcase,
  DollarSign,
  MessageSquare,
  Search,
  Lightbulb,
  BookOpen,
  GraduationCap,
  Target,
  Sparkles,
  Users,
  Rocket,
  Cpu,
  Eye,
  CheckCircle2,
} from 'lucide-react';

// ============================================================
// TYPES
// ============================================================

type IconType = React.ComponentType<{
  size?: number;
  className?: string;
}>;

// ============================================================
// DATA
// ============================================================

const capabilities: {
  icon: IconType;
  title: string;
  short: string;
  accent: string;
}[] = [
  {
    icon: Brain,
    title: 'Artificial Intelligence',
    short: 'Understand intelligent systems.',
    accent: '#2563EB',
  },
  {
    icon: Bot,
    title: 'Robotics',
    short: 'Turn ideas into machines.',
    accent: '#F4B51C',
  },
  {
    icon: Wifi,
    title: 'Internet of Things',
    short: 'Connect the physical world.',
    accent: '#3B82F6',
  },
  {
    icon: Shield,
    title: 'Cybersecurity',
    short: 'Think safely in a digital world.',
    accent: '#60A5FA',
  },
  {
    icon: Code,
    title: 'Programming',
    short: 'Build instead of just consume.',
    accent: '#2563EB',
  },
  {
    icon: Briefcase,
    title: 'Entrepreneurship',
    short: 'Move ideas toward reality.',
    accent: '#F4B51C',
  },
  {
    icon: DollarSign,
    title: 'Financial Literacy',
    short: 'Understand money and decisions.',
    accent: '#3B82F6',
  },
  {
    icon: MessageSquare,
    title: 'Communication',
    short: 'Express ideas with clarity.',
    accent: '#60A5FA',
  },
  {
    icon: Search,
    title: 'Critical Thinking',
    short: 'Question before accepting.',
    accent: '#2563EB',
  },
  {
    icon: Lightbulb,
    title: 'Problem Solving',
    short: 'Work through real situations.',
    accent: '#F4B51C',
  },
];

const beliefs = [
  {
    number: '01',
    title: 'Academic foundations matter.',
    desc: 'Traditional academic knowledge remains essential. Practical education should complement it, not replace it.',
  },
  {
    number: '02',
    title: 'Learning should become action.',
    desc: 'Students need opportunities to use what they learn through projects, experiments, problem solving and real situations.',
  },
  {
    number: '03',
    title: 'Technology should be understood.',
    desc: 'Students should understand how technology works, how it can be used and where its limits are.',
  },
  {
    number: '04',
    title: 'Capability must be demonstrable.',
    desc: 'A student should be able to show what they can do — not merely say that they studied something.',
  },
  {
    number: '05',
    title: 'Education should preserve humanity.',
    desc: 'Judgement, curiosity, ethics, communication, collaboration and independent thinking remain essential.',
  },
];

// ============================================================
// SMALL COMPONENTS
// ============================================================

const Reveal = ({
  children,
  delay = 0,
  y = 40,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) => (
  <motion.div
    initial={{ opacity: 0, y }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.15 }}
    transition={{
      duration: 0.75,
      delay,
      ease: [0.22, 1, 0.36, 1],
    }}
    className={className}
  >
    {children}
  </motion.div>
);

const SectionLabel = ({
  number,
  children,
}: {
  number: string;
  children: React.ReactNode;
}) => (
  <div className="flex items-center gap-3 mb-7">
    <span className="h-px w-9 bg-[#3B82F6]" />
    <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#6F94D7]">
      {number} · {children}
    </span>
  </div>
);

const MagneticButton = ({
  children,
  to,
  primary = true,
}: {
  children: React.ReactNode;
  to: string;
  primary?: boolean;
}) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, { stiffness: 260, damping: 18 });
  const springY = useSpring(y, { stiffness: 260, damping: 18 });

  return (
    <motion.div
      style={{ x: springX, y: springY }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - rect.left - rect.width / 2) * 0.12);
        y.set((e.clientY - rect.top - rect.height / 2) * 0.12);
      }}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      <Link
        to={to}
        className={`group inline-flex items-center gap-3 rounded-full px-6 py-3.5 text-xs font-bold uppercase tracking-[0.14em] transition-all ${
          primary
            ? 'bg-[#2563EB] text-white shadow-[0_14px_40px_rgba(37,99,235,0.25)] hover:bg-[#3475F2]'
            : 'border border-[#263654] bg-[#0D172A] text-[#CBD5E1] hover:border-[#4168A7] hover:text-white'
        }`}
      >
        {children}
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-full ${
            primary ? 'bg-white/10' : 'bg-white/[0.04]'
          }`}
        >
          <ArrowRight
            size={14}
            className="transition-transform duration-300 group-hover:translate-x-0.5"
          />
        </span>
      </Link>
    </motion.div>
  );
};

// ============================================================
// 3D TILT CARD
// ============================================================

const TiltCard = ({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  const ref = useRef<HTMLDivElement>(null);

  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);

  const springX = useSpring(rotateX, {
    stiffness: 180,
    damping: 20,
  });

  const springY = useSpring(rotateY, {
    stiffness: 180,
    damping: 20,
  });

  return (
    <motion.div
      ref={ref}
      style={{
        rotateX: springX,
        rotateY: springY,
        transformPerspective: 1200,
      }}
      onMouseMove={(e) => {
        if (!ref.current) return;

        const rect = ref.current.getBoundingClientRect();

        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;

        rotateY.set((px - 0.5) * 8);
        rotateX.set((0.5 - py) * 8);
      }}
      onMouseLeave={() => {
        rotateX.set(0);
        rotateY.set(0);
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

// ============================================================
// ORBIT SYSTEM
// ============================================================

const CapabilityOrbit = () => {
  const nodes = [
    { label: 'LEARN', x: '50%', y: '3%' },
    { label: 'PRACTICE', x: '91%', y: '50%' },
    { label: 'APPLY', x: '50%', y: '97%' },
    { label: 'REFLECT', x: '9%', y: '50%' },
  ];

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[560px]">
      {/* ambient glow */}
      <motion.div
        animate={{
          scale: [0.9, 1.06, 0.9],
          opacity: [0.12, 0.22, 0.12],
        }}
        transition={{
          duration: 6,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute left-1/2 top-1/2 h-[52%] w-[52%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2563EB] blur-[80px]"
      />

      {/* orbit rings */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{
          duration: 40,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="absolute inset-[7%] rounded-full border border-[#223452]"
      />

      <motion.div
        animate={{ rotate: -360 }}
        transition={{
          duration: 30,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="absolute inset-[19%] rounded-full border border-dashed border-[#263957]"
      />

      {/* orbital dots */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{
          duration: 14,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="absolute inset-[7%]"
      >
        <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#F4B51C] shadow-[0_0_18px_rgba(244,181,28,0.55)]" />
      </motion.div>

      {/* center */}
      <motion.div
        animate={{
          y: [0, -8, 0],
          boxShadow: [
            '0 25px 70px rgba(0,0,0,.25)',
            '0 35px 90px rgba(37,99,235,.22)',
            '0 25px 70px rgba(0,0,0,.25)',
          ],
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute left-1/2 top-1/2 flex h-[31%] w-[31%] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-[#344666] bg-[#0B1528] text-center"
      >
        <Cpu className="mb-2 text-[#F4B51C]" size={25} />
        <span className="text-[9px] font-bold uppercase tracking-[0.25em] text-[#7890B6]">
          CAPABILITY
        </span>
      </motion.div>

      {/* nodes */}
      {nodes.map((node, index) => (
        <motion.div
          key={node.label}
          initial={{ opacity: 0, scale: 0.7 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{
            duration: 0.7,
            delay: index * 0.12,
            ease: [0.22, 1, 0.36, 1],
          }}
          animate={{
            y: [0, index % 2 === 0 ? -5 : 5, 0],
          }}
          style={{
            left: node.x,
            top: node.y,
          }}
          className="absolute flex h-[20%] w-[20%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#DCE4EF] bg-[#F8FAFD] shadow-[0_20px_45px_rgba(15,23,42,.12)]"
        >
          <div className="text-center">
            <span className="text-[9px] font-bold tracking-[0.18em] text-[#16233A]">
              {node.label}
            </span>
            <span className="mx-auto mt-2 block h-1 w-1 rounded-full bg-[#F4B51C]" />
          </div>
        </motion.div>
      ))}
    </div>
  );
};

// ============================================================
// FLOW VISUAL
// ============================================================

const LearningFlow = () => {
  const steps = [
    { name: 'Knowledge', icon: BookOpen },
    { name: 'Understanding', icon: Brain },
    { name: 'Judgement', icon: Eye },
    { name: 'Action', icon: Rocket },
  ];

  return (
    <div className="relative">
      <div className="absolute left-[8%] right-[8%] top-1/2 hidden h-px bg-gradient-to-r from-transparent via-[#35517D] to-transparent md:block" />

      <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
        {steps.map((step, index) => {
          const Icon = step.icon;

          return (
            <Reveal key={step.name} delay={index * 0.08}>
              <TiltCard>
                <motion.div
                  whileHover={{ y: -8 }}
                  className="relative z-10 rounded-[24px] border border-[#263654] bg-[#0D172A] p-5 shadow-[0_20px_50px_rgba(0,0,0,.18)]"
                >
                  <div className="mb-7 flex items-center justify-between">
                    <span className="text-[9px] font-bold tracking-[0.2em] text-[#5576A9]">
                      0{index + 1}
                    </span>

                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#31415D] bg-[#111E34]">
                      <Icon size={16} className="text-[#F4B51C]" />
                    </div>
                  </div>

                  <h3 className="text-base font-semibold text-white">
                    {step.name}
                  </h3>

                  <div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-[#1B2940]">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${45 + index * 17}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, delay: index * 0.15 }}
                      className="h-full bg-[#2563EB]"
                    />
                  </div>
                </motion.div>
              </TiltCard>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================
// MAIN PAGE
// ============================================================

export const AboutPage: React.FC = () => {
  return (
    <div
      id="about-skilvyn-page"
      className="relative overflow-hidden bg-[#050A14] text-[#E8ECF2]"
    >
      {/* ======================================================
          GLOBAL BACKGROUND
      ====================================================== */}

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(82,113,157,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(82,113,157,.08) 1px, transparent 1px)',
            backgroundSize: '72px 72px',
          }}
        />

        <motion.div
          animate={{
            x: [0, 80, 0],
            y: [0, -40, 0],
          }}
          transition={{
            duration: 18,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute -left-40 top-[8%] h-[500px] w-[500px] rounded-full bg-[#164BA5]/10 blur-[120px]"
        />

        <motion.div
          animate={{
            x: [0, -70, 0],
            y: [0, 60, 0],
          }}
          transition={{
            duration: 22,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute right-[-180px] top-[32%] h-[520px] w-[520px] rounded-full bg-[#2563EB]/10 blur-[130px]"
        />

        <div className="absolute left-0 right-0 top-[19%] h-px bg-gradient-to-r from-transparent via-[#28456F]/40 to-transparent" />
        <div className="absolute left-0 right-0 top-[66%] h-px bg-gradient-to-r from-transparent via-[#28456F]/30 to-transparent" />
      </div>

      {/* ======================================================
          01 — HERO
      ====================================================== */}

      <section className="relative min-h-[92vh] overflow-hidden px-5 pb-24 pt-28 sm:px-8 lg:px-12 lg:pt-32">
        <div className="mx-auto grid max-w-[1450px] items-center gap-14 lg:grid-cols-[1.05fr_.95fr]">
          <Reveal y={55}>
            <div className="max-w-3xl">
              {/* <SectionLabel number="01">ABOUT SKILVYN</SectionLabel> */}

              <h1 className="text-[clamp(3rem,7vw,7.2rem)] font-semibold leading-[0.88] tracking-[-0.065em] text-white">
                Education
                <br />
                should create
                <br />
                <span className="font-serif italic font-normal text-[#3B6FE8]">
                  capability.
                </span>
              </h1>

              {/* <p className="mt-8 max-w-2xl text-base leading-7 text-[#8999B3] sm:text-lg">
                Skilvyn exists to help students turn academic knowledge into
                practical capability — through technology, problem solving,
                communication, entrepreneurship and real-world application.
              </p> */}

              <div className="mt-9 flex flex-wrap gap-4">
                <MagneticButton to="/for-schools">
                  For Schools
                </MagneticButton>

                <MagneticButton to="/contact" primary={false}>
                  Talk to us
                </MagneticButton>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.15} y={70}>
            <CapabilityOrbit />
          </Reveal>
        </div>

        {/* diagonal motion line */}
        <motion.div
          initial={{ x: '-20%', opacity: 0 }}
          animate={{ x: '120%', opacity: [0, 0.8, 0] }}
          transition={{
            duration: 5,
            repeat: Infinity,
            repeatDelay: 3,
            ease: 'easeInOut',
          }}
          className="pointer-events-none absolute bottom-[12%] left-[-10%] h-px w-[45%] rotate-[-17deg] bg-gradient-to-r from-transparent via-[#3B6FE8] to-transparent"
        />
      </section>

      {/* ======================================================
          02 — WHY
      ====================================================== */}

      <section className="relative px-5 py-28 sm:px-8 lg:px-12 lg:py-36">
        <div className="mx-auto grid max-w-[1250px] gap-16 lg:grid-cols-[.75fr_1.25fr] lg:items-start">
          <Reveal>
            {/* <SectionLabel number="02">WHY WE EXIST</SectionLabel> */}

            <h2 className="max-w-xl text-[clamp(2.6rem,5vw,5rem)] font-semibold leading-[0.92] tracking-[-0.055em] text-white">
              Knowing something
              <br />
              <span className="font-serif italic font-normal text-[#4C78E7]">
                isn't the same
              </span>
              <br />
              as knowing what
              <br />
              to do.
            </h2>
          </Reveal>

          <div>
            <Reveal delay={0.1}>
              <p className="max-w-2xl text-lg leading-8 text-[#94A4BC]">
                Students spend years learning concepts, preparing for
                examinations and accumulating academic knowledge. But the real
                world asks a different set of questions.
              </p>
            </Reveal>

            <div className="mt-12 grid gap-3 sm:grid-cols-2">
              {[
                'Can you solve a problem?',
                'Can you build something?',
                'Can you use technology?',
                'Can you communicate?',
                'Can you work with others?',
                'Can you make decisions?',
                'Can you understand money?',
                'Can you turn an idea into reality?',
              ].map((question, index) => (
                <Reveal key={question} delay={0.05 + index * 0.04} y={20}>
                  <motion.div
                    whileHover={{ x: 6 }}
                    className="group flex items-center gap-4 border-b border-[#1C2B43] py-4"
                  >
                    <span className="text-[10px] font-bold tracking-[0.2em] text-[#3B6FE8]">
                      0{index + 1}
                    </span>

                    <span className="text-sm text-[#CBD5E1] transition-colors group-hover:text-white">
                      {question}
                    </span>

                    <ArrowRight
                      size={13}
                      className="ml-auto text-[#3A4F70] transition-all group-hover:translate-x-1 group-hover:text-[#F4B51C]"
                    />
                  </motion.div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================
          03 — WHAT SKILVYN IS
      ====================================================== */}

      <section className="relative overflow-hidden bg-[#F3F6FA] px-5 py-28 text-[#101B2E] sm:px-8 lg:px-12 lg:py-36">
        <div className="absolute right-[-100px] top-[-100px] h-[350px] w-[350px] rounded-full bg-[#2563EB]/5 blur-[80px]" />

        <div className="relative mx-auto max-w-[1350px]">
          <Reveal>
            {/* <SectionLabel number="03">WHAT WE ARE</SectionLabel> */}

            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <h2 className="max-w-3xl text-[clamp(2.8rem,5vw,5.4rem)] font-semibold leading-[0.9] tracking-[-0.06em]">
                A practical layer
                <br />
                <span className="font-serif italic font-normal text-[#2563EB]">
                  alongside education.
                </span>
              </h2>

              <p className="max-w-md text-sm leading-7 text-[#718198]">
                Skilvyn is designed to complement academic education by giving
                students structured opportunities to apply what they know.
              </p>
            </div>
          </Reveal>

          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {capabilities.map((item, index) => {
              const Icon = item.icon;

              return (
                <Reveal key={item.title} delay={index * 0.045} y={35}>
                  <TiltCard>
                    <motion.div
                      whileHover={{
                        y: -10,
                        boxShadow: '0 25px 55px rgba(15,23,42,.12)',
                      }}
                      className="group h-full min-h-[220px] rounded-[25px] border border-[#DCE3EB] bg-white p-5"
                    >
                      <div className="flex items-start justify-between">
                        <div
                          className="flex h-11 w-11 items-center justify-center rounded-xl"
                          style={{
                            background: `${item.accent}12`,
                            color: item.accent,
                          }}
                        >
                          <Icon size={20} />
                        </div>

                        <span className="text-[9px] font-bold tracking-[0.2em] text-[#A2ADBC]">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                      </div>

                      <div className="mt-16">
                        <h3 className="text-sm font-bold leading-5">
                          {item.title}
                        </h3>

                        <p className="mt-2 text-xs leading-5 text-[#7C899B]">
                          {item.short}
                        </p>
                      </div>

                      <motion.div
                        initial={{ width: '20%' }}
                        whileHover={{ width: '65%' }}
                        className="mt-5 h-px bg-[#2563EB]"
                      />
                    </motion.div>
                  </TiltCard>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ======================================================
          04 — PHILOSOPHY
      ====================================================== */}

      <section className="relative px-5 py-28 sm:px-8 lg:px-12 lg:py-36">
        <div className="mx-auto max-w-[1250px]">
          <Reveal>
            {/* <SectionLabel number="04">THE PHILOSOPHY</SectionLabel> */}

            <div className="grid gap-12 lg:grid-cols-[.7fr_1.3fr] lg:items-center">
              <div>
                <h2 className="text-[clamp(2.8rem,5vw,5rem)] font-semibold leading-[0.92] tracking-[-0.06em] text-white">
                  Knowledge is
                  <br />
                  the foundation.
                  <br />
                  <span className="font-serif italic font-normal text-[#F4B51C]">
                    Capability is
                  </span>
                  <br />
                  the outcome.
                </h2>
              </div>

              <div>
                <LearningFlow />

                <p className="mt-10 max-w-2xl text-sm leading-7 text-[#8393AC]">
                  The goal is not simply to create students who know more. It
                  is to create students who can do more with what they know.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ======================================================
          05 — BELIEFS
      ====================================================== */}

      <section className="relative bg-[#0A1425] px-5 py-28 sm:px-8 lg:px-12 lg:py-36">
        <div className="mx-auto max-w-[1250px]">
          <Reveal>
            {/* <SectionLabel number="05">WHAT WE BELIEVE</SectionLabel> */}

            <div className="mb-16 flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
              <h2 className="max-w-3xl text-[clamp(2.8rem,5vw,5.2rem)] font-semibold leading-[0.9] tracking-[-0.06em] text-white">
                The principles
                <br />
                <span className="font-serif italic font-normal text-[#4B78E6]">
                  behind the work.
                </span>
              </h2>

              <p className="max-w-sm text-sm leading-6 text-[#7F90A9]">
                These principles guide how we think about practical education,
                technology and student capability.
              </p>
            </div>
          </Reveal>

          <div className="grid gap-3">
            {beliefs.map((belief, index) => (
              <Reveal key={belief.number} delay={index * 0.07} y={30}>
                <motion.div
                  whileHover={{ x: 8 }}
                  className="group grid gap-5 border-t border-[#1D2C43] py-7 md:grid-cols-[90px_1fr_1.1fr] md:items-center"
                >
                  <span className="font-mono text-xs font-bold tracking-[0.2em] text-[#3B6FE8]">
                    {belief.number}
                  </span>

                  <h3 className="max-w-md text-xl font-semibold text-white">
                    {belief.title}
                  </h3>

                  <p className="max-w-xl text-sm leading-6 text-[#8292AA] transition-colors group-hover:text-[#A8B5C8]">
                    {belief.desc}
                  </p>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ======================================================
          06 — THE MODEL
      ====================================================== */}

      <section className="relative overflow-hidden bg-[#F3F6FA] px-5 py-28 text-[#101B2E] sm:px-8 lg:px-12 lg:py-36">
        <div className="mx-auto max-w-[1250px]">
          <Reveal>
            {/* <SectionLabel number="06">THE MODEL</SectionLabel> */}

            <div className="grid gap-16 lg:grid-cols-[.8fr_1.2fr] lg:items-center">
              <div>
                <h2 className="text-[clamp(2.8rem,5vw,5rem)] font-semibold leading-[0.9] tracking-[-0.06em]">
                  Learn it.
                  <br />
                  <span className="font-serif italic font-normal text-[#2563EB]">
                    Use it.
                  </span>
                  <br />
                  Live it.
                </h2>

                <p className="mt-8 max-w-md text-sm leading-7 text-[#718198]">
                  Practical learning is not a separate universe from school.
                  It is the bridge between understanding something and being
                  able to use it.
                </p>
              </div>

              <div className="relative min-h-[470px]">
                {/* connecting path */}
                <svg
                  viewBox="0 0 600 470"
                  className="absolute inset-0 h-full w-full"
                  fill="none"
                >
                  <motion.path
                    d="M90 360 C160 160 240 390 315 210 C385 40 455 220 520 85"
                    stroke="#CBD7E5"
                    strokeWidth="2"
                    strokeDasharray="7 9"
                    initial={{ pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 2.2, ease: 'easeInOut' }}
                  />
                </svg>

                {[
                  {
                    title: 'LEARN',
                    text: 'Build the foundation.',
                    x: '5%',
                    y: '68%',
                    color: '#0B172A',
                  },
                  {
                    title: 'UNDERSTAND',
                    text: 'Connect the ideas.',
                    x: '31%',
                    y: '43%',
                    color: '#2563EB',
                  },
                  {
                    title: 'APPLY',
                    text: 'Use them in context.',
                    x: '57%',
                    y: '28%',
                    color: '#F4B51C',
                  },
                  {
                    title: 'REFLECT',
                    text: 'Learn from the result.',
                    x: '78%',
                    y: '7%',
                    color: '#0B172A',
                  },
                ].map((item, index) => (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, scale: 0.7 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.65,
                      delay: index * 0.18,
                    }}
                    animate={{
                      y: [0, index % 2 ? -7 : 7, 0],
                    }}
                    style={{
                      left: item.x,
                      top: item.y,
                    }}
                    className="absolute"
                  >
                    <TiltCard>
                      <div
                        className="w-[145px] rounded-[22px] p-5 text-white shadow-[0_25px_55px_rgba(15,23,42,.15)] sm:w-[180px]"
                        style={{ background: item.color }}
                      >
                        <div className="text-[9px] font-bold tracking-[0.2em] opacity-70">
                          0{index + 1}
                        </div>

                        <div className="mt-8 text-sm font-bold tracking-[0.08em]">
                          {item.title}
                        </div>

                        <p className="mt-2 text-xs leading-5 opacity-70">
                          {item.text}
                        </p>
                      </div>
                    </TiltCard>
                  </motion.div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ======================================================
          07 — APPROACH
      ====================================================== */}

      <section className="relative px-5 py-28 sm:px-8 lg:px-12 lg:py-36">
        <div className="mx-auto max-w-[1250px]">
          <Reveal>
            {/* <SectionLabel number="07">OUR APPROACH</SectionLabel> */}

            <h2 className="max-w-5xl text-[clamp(2.8rem,5.5vw,5.8rem)] font-semibold leading-[0.9] tracking-[-0.06em] text-white">
              From academic knowledge
              <br />
              to{' '}
              <span className="font-serif italic font-normal text-[#3B6FE8]">
                demonstrable capability.
              </span>
            </h2>
          </Reveal>

          <div className="mt-20">
            {[
              ['01', 'Academic knowledge', 'The foundation already exists.'],
              ['02', 'Practical exposure', 'Students encounter situations.'],
              ['03', 'Application', 'Knowledge becomes something usable.'],
              ['04', 'Demonstration', 'Students show what they can do.'],
              ['05', 'Confidence', 'Capability becomes part of them.'],
            ].map(([number, title, text], index) => (
              <Reveal key={number} delay={index * 0.06} y={25}>
                <motion.div
                  whileHover={{ paddingLeft: 18 }}
                  className="group flex flex-col gap-4 border-t border-[#1C2B43] py-7 transition-all md:grid md:grid-cols-[100px_1fr_1fr] md:items-center"
                >
                  <span className="font-mono text-xs tracking-[0.2em] text-[#F4B51C]">
                    {number}
                  </span>

                  <h3 className="text-xl font-semibold text-white">
                    {title}
                  </h3>

                  <div className="flex items-center gap-4 text-sm text-[#8192AC]">
                    <span>{text}</span>

                    <ArrowRight
                      size={15}
                      className="text-[#3B6FE8] transition-transform group-hover:translate-x-2"
                    />
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ======================================================
          08 — ROLE IN EDUCATION
      ====================================================== */}

      <section className="relative overflow-hidden bg-[#F3F6FA] px-5 py-28 text-[#101B2E] sm:px-8 lg:px-12 lg:py-36">
        <div className="mx-auto max-w-[1250px]">
          <Reveal>
            {/* <SectionLabel number="08">OUR ROLE</SectionLabel> */}

            <div className="mb-16 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
              <h2 className="max-w-3xl text-[clamp(2.8rem,5vw,5.2rem)] font-semibold leading-[0.9] tracking-[-0.06em]">
                We don't replace
                <br />
                the school.
                <br />
                <span className="font-serif italic font-normal text-[#2563EB]">
                  We extend it.
                </span>
              </h2>

              <p className="max-w-sm text-sm leading-7 text-[#718198]">
                Schools remain the foundation. Skilvyn adds a structured
                practical layer around that foundation.
              </p>
            </div>
          </Reveal>

          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                title: 'School',
                icon: GraduationCap,
                accent: '#0B172A',
                items: [
                  'Academic foundation',
                  'Curriculum',
                  'Teachers',
                  'Examinations',
                ],
              },
              {
                title: 'Skilvyn',
                icon: Target,
                accent: '#2563EB',
                items: [
                  'Practical learning',
                  'Technology exposure',
                  'Projects',
                  'Applied capability',
                ],
              },
              {
                title: 'Student',
                icon: Users,
                accent: '#F4B51C',
                items: [
                  'Knowledge',
                  'Capability',
                  'Confidence',
                  'Readiness',
                ],
              },
            ].map((item, index) => {
              const Icon = item.icon;

              return (
                <Reveal key={item.title} delay={index * 0.1}>
                  <TiltCard>
                    <motion.div
                      whileHover={{ y: -10 }}
                      className="relative h-full rounded-[28px] border border-[#D9E1EA] bg-white p-7 shadow-[0_18px_50px_rgba(15,23,42,.07)]"
                    >
                      <div
                        className="flex h-12 w-12 items-center justify-center rounded-2xl"
                        style={{
                          background: `${item.accent}10`,
                          color: item.accent,
                        }}
                      >
                        <Icon size={21} />
                      </div>

                      <h3 className="mt-10 text-xl font-bold">
                        {item.title}
                      </h3>

                      <div className="mt-7 space-y-3">
                        {item.items.map((point) => (
                          <div
                            key={point}
                            className="flex items-center gap-3 text-sm text-[#718198]"
                          >
                            <CheckCircle2
                              size={14}
                              className="shrink-0 text-[#2563EB]"
                            />
                            {point}
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  </TiltCard>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ======================================================
          09 — FUTURE
      ====================================================== */}

      <section className="relative overflow-hidden px-5 py-32 sm:px-8 lg:px-12 lg:py-44">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{
            duration: 70,
            repeat: Infinity,
            ease: 'linear',
          }}
          className="pointer-events-none absolute right-[-180px] top-1/2 h-[700px] w-[700px] -translate-y-1/2 rounded-full border border-[#1C3154]"
        />

        <motion.div
          animate={{ rotate: -360 }}
          transition={{
            duration: 48,
            repeat: Infinity,
            ease: 'linear',
          }}
          className="pointer-events-none absolute right-[-40px] top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full border border-dashed border-[#263E63]"
        />

        <div className="relative mx-auto max-w-[1250px]">
          <Reveal>
            {/* <SectionLabel number="09">THE FUTURE</SectionLabel> */}

            <div className="grid gap-16 lg:grid-cols-[1fr_.8fr] lg:items-center">
              <div>
                <h2 className="text-[clamp(3rem,6vw,6.5rem)] font-semibold leading-[0.88] tracking-[-0.065em] text-white">
                  Don't just
                  <br />
                  use the future.
                  <br />
                  <span className="font-serif italic font-normal text-[#3B6FE8]">
                    Understand it.
                  </span>
                </h2>

                <p className="mt-9 max-w-2xl text-base leading-7 text-[#8495AE]">
                  Students should not merely become users of technology. They
                  should understand it, question it, build with it and use it
                  responsibly.
                </p>
              </div>

              <div className="relative z-10 grid grid-cols-2 gap-3">
                {[
                  'AI',
                  'ROBOTICS',
                  'IOT',
                  'CYBERSECURITY',
                  'PROGRAMMING',
                  'RESEARCH',
                  'FINANCE',
                  'ENTREPRENEURSHIP',
                ].map((item, index) => (
                  <motion.div
                    key={item}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.06 }}
                    whileHover={{
                      y: -5,
                      scale: 1.02,
                    }}
                    className="rounded-2xl border border-[#233653] bg-[#0C172A]/90 px-4 py-5 backdrop-blur-md"
                  >
                    <span className="text-[9px] font-bold tracking-[0.18em] text-[#5D83C0]">
                      0{index + 1}
                    </span>

                    <div className="mt-5 text-xs font-bold tracking-[0.1em] text-white">
                      {item}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ======================================================
          10 — INTEGRITY
      ====================================================== */}

      <section className="relative bg-[#F3F6FA] px-5 py-28 text-[#101B2E] sm:px-8 lg:px-12 lg:py-36">
        <div className="mx-auto max-w-[1000px] text-center">
          <Reveal>
            {/* <SectionLabel number="10">OUR STANDARD</SectionLabel> */}

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{
                duration: 0.9,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative overflow-hidden rounded-[34px] border border-[#DCE4ED] bg-white p-9 shadow-[0_30px_80px_rgba(15,23,42,.08)] sm:p-16"
            >
              <div className="absolute left-1/2 top-0 h-1 w-32 -translate-x-1/2 bg-[#2563EB]" />

              <Sparkles
                size={25}
                className="mx-auto text-[#F4B51C]"
              />

              <h2 className="mt-7 text-[clamp(2.4rem,5vw,4.8rem)] font-semibold leading-[0.95] tracking-[-0.055em]">
                No shortcuts.
                <br />
                <span className="font-serif italic font-normal text-[#2563EB]">
                  No inflated promises.
                </span>
              </h2>

              <p className="mx-auto mt-7 max-w-2xl text-sm leading-7 text-[#718198]">
                We focus on observable learning, demonstrable student work,
                practical experience and steady capability development.
              </p>

              <div className="mx-auto mt-10 flex max-w-xl items-center justify-center gap-3">
                {['OBSERVE', 'BUILD', 'DEMONSTRATE'].map((item, index) => (
                  <React.Fragment key={item}>
                    <span className="rounded-full bg-[#F1F4F8] px-4 py-2 text-[9px] font-bold tracking-[0.16em] text-[#607087]">
                      {item}
                    </span>

                    {index < 2 && (
                      <ArrowRight
                        size={12}
                        className="text-[#B0BBC9]"
                      />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </motion.div>
          </Reveal>
        </div>
      </section>

      {/* ======================================================
          11 — VISION / CTA
      ====================================================== */}

      <section className="relative overflow-hidden px-5 py-32 sm:px-8 lg:px-12 lg:py-44">
        <div className="pointer-events-none absolute inset-0">
          <motion.div
            animate={{
              scale: [1, 1.12, 1],
              opacity: [0.08, 0.15, 0.08],
            }}
            transition={{
              duration: 7,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2563EB] blur-[120px]"
          />

          <motion.div
            animate={{ rotate: 360 }}
            transition={{
              duration: 45,
              repeat: Infinity,
              ease: 'linear',
            }}
            className="absolute left-1/2 top-1/2 h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#1E3151]"
          />

          <motion.div
            animate={{ rotate: -360 }}
            transition={{
              duration: 30,
              repeat: Infinity,
              ease: 'linear',
            }}
            className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#263E62]"
          />
        </div>

        <div className="relative mx-auto max-w-[1050px] text-center">
          <Reveal>
            {/* <SectionLabel number="11">THE VISION</SectionLabel> */}

            <h2 className="text-[clamp(3rem,7vw,7rem)] font-semibold leading-[0.86] tracking-[-0.07em] text-white">
              What if students
              <br />
              left school with
              <br />
              <span className="font-serif italic font-normal text-[#3B6FE8]">
                more than marks?
              </span>
            </h2>

            <p className="mx-auto mt-9 max-w-2xl text-base leading-7 text-[#8292AA]">
              A generation that knows not only what to learn, but what to do
              with what it learns.
            </p>

            <div className="mt-10 flex flex-wrap justify-center gap-4">
              <MagneticButton to="/for-schools">
                Explore for Schools
              </MagneticButton>

              <MagneticButton to="/contact" primary={false}>
                Start a conversation
              </MagneticButton>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ======================================================
          12 — FINAL STATEMENT
      ====================================================== */}

      <section className="relative border-t border-[#18273D] bg-[#07101E] px-5 py-24 sm:px-8 lg:px-12 lg:py-32">
        <div className="mx-auto max-w-[1250px]">
          <Reveal>
            <div className="grid gap-10 md:grid-cols-[1fr_auto] md:items-end">
              <div>
                <div className="flex items-center gap-3">
                  <div className="h-2 w-2 rounded-full bg-[#1cf435] shadow-[0_0_14px_rgba(244,181,28,.6)]" />

                  {/* <span className="text-[9px] font-bold tracking-[0.25em] text-[#6683AE]">
                    KNOWLEDGE → JUDGEMENT → ACTION
                  </span> */}
                </div>

                <h2 className="mt-7 max-w-4xl text-[clamp(2.5rem,5vw,5.4rem)] font-semibold leading-[0.9] tracking-[-0.06em] text-white">
                  Education gives students
                  <br />
                  knowledge.
                  <br />
                  <span className="font-serif italic font-normal text-[#F4B51C]">
                    Let's help them use it.
                  </span>
                </h2>
              </div>

              <motion.div
                animate={{
                  rotate: [0, 4, 0, -4, 0],
                }}
                transition={{
                  duration: 6,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="hidden h-28 w-28 items-center justify-center rounded-full border border-[#29405F] bg-[#0C182B] md:flex"
              >
                <Rocket size={25} className="text-[#3B6FE8]" />
              </motion.div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ======================================================
          LOCAL PAGE STYLES
      ====================================================== */}

      <style>{`
        #about-skilvyn-page {
          isolation: isolate;
        }

        #about-skilvyn-page ::selection {
          background: rgba(37, 99, 235, 0.28);
          color: white;
        }

        #about-skilvyn-page * {
          -webkit-tap-highlight-color: transparent;
        }

        @media (prefers-reduced-motion: reduce) {
          #about-skilvyn-page *,
          #about-skilvyn-page *::before,
          #about-skilvyn-page *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
};

export default AboutPage;