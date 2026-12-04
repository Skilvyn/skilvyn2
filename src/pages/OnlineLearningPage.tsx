import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react';
import { SkilvynLogo } from '../components/SkilvynLogo';
import { ContactLinks } from '../components/ContactLinks';
import { fetchCourseSettings } from '../services/courseService';
import type { CourseSettings } from '../lib/course.types';
import { formatINR } from '../lib/course.types';
import {
  TECHSPHERE_META,
  TECHSPHERE_MODULES,
} from '../data/techSphereCurriculum';

const SITE_NAV = [
  { to: '/', label: 'Home' },
  { to: '/online-learning', label: 'TechSphere' },
  { to: '/for-schools', label: 'For Schools' },
  { to: '/about', label: 'About' },
  { to: '/skilvyn-tools', label: 'Skilvyn Tools' },
  { to: '/contact', label: 'Contact' },
];

export const OnlineLearningPage: React.FC = () => {
  const [settings, setSettings] = useState<CourseSettings | null>(null);
  const [expandedModule, setExpandedModule] = useState<string>(TECHSPHERE_MODULES[0].id);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const promo = searchParams.get('promo') || '';

  useEffect(() => {
    document.body.classList.add('portal-light');
    return () => {
      document.body.classList.remove('portal-light');
    };
  }, []);

  useEffect(() => {
    fetchCourseSettings()
      .then((s) => {
        if (s) setSettings(s);
      })
      .catch(() => undefined);
  }, []);

  const pricePaise = settings?.course_price_paise ?? 79900;
  const checkoutUrl = `/course/checkout${promo ? `?promo=${encodeURIComponent(promo)}` : ''}`;

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };


  return (
    <div className="techsphere-page portal-theme min-h-screen flex flex-col bg-skilvyn-ivory text-skilvyn-navy antialiased">
      <style>{`
        .techsphere-page {
          --ts-blue: #3978ed;
          --ts-lilac: #b8a7ff;
          --ts-peach: #ffd8c2;
          overflow: clip;
          background-image: radial-gradient(ellipse at 8% 8%, rgba(184,167,255,.13), transparent 28%), radial-gradient(ellipse at 92% 24%, rgba(255,216,194,.18), transparent 25%);
        }
        .techsphere-page main > section { position: relative; isolation: isolate; }
        .techsphere-page main > section:not(:first-child) { animation: ts-rise .75s both; }
        .techsphere-page main > section:nth-child(2) { animation-delay: .06s; }
        .techsphere-page main > section:nth-child(3) { animation-delay: .12s; }
        .techsphere-page main > section:nth-child(4) { animation-delay: .18s; }
        .techsphere-page header { box-shadow: 0 8px 30px rgba(14,28,64,.12); backdrop-filter: blur(14px); }
        .techsphere-page header a, .techsphere-page button, .techsphere-page .rounded-lg, .techsphere-page .rounded-md {
          transition: transform .28s cubic-bezier(.2,.8,.2,1), box-shadow .28s ease, background-color .25s ease, border-color .25s ease;
        }
        .techsphere-page main > section:first-child {
          background-image: radial-gradient(circle at 82% 18%, rgba(184,167,255,.24), transparent 18%), radial-gradient(circle at 94% 70%, rgba(255,216,194,.32), transparent 20%);
        }
        .techsphere-page main > section:first-child:before, .techsphere-page main > section:first-child:after {
          content: ''; position: absolute; z-index: -1; border-radius: 999px; pointer-events: none; filter: blur(.2px);
        }
        .techsphere-page main > section:first-child:before { width: 190px; height: 190px; right: 8%; top: 12%; border: 1px solid rgba(57,120,237,.17); background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.9), rgba(184,167,255,.2) 48%, rgba(57,120,237,.08)); box-shadow: inset -12px -14px 30px rgba(57,120,237,.12), 18px 28px 55px rgba(57,120,237,.12); animation: ts-float 7s ease-in-out infinite; }
        .techsphere-page main > section:first-child:after { width: 62px; height: 62px; right: 27%; top: 48%; background: linear-gradient(145deg,#fff,#ffe0ce); box-shadow: 10px 16px 28px rgba(206,139,110,.2); animation: ts-float 5s ease-in-out infinite reverse; }
        .techsphere-page h1 { text-wrap: balance; }
        .techsphere-page main > section:first-child h1 { text-shadow: 0 3px 0 rgba(57,120,237,.035); animation: ts-rise .8s both; }
        .techsphere-page main > section:first-child button, .techsphere-page main > section:first-child a, .techsphere-page #enroll-section a { box-shadow: 0 8px 0 rgba(27,65,145,.09), 0 13px 25px rgba(57,120,237,.14); }
        .techsphere-page main > section:first-child button:hover, .techsphere-page main > section:first-child a:hover, .techsphere-page #enroll-section a:hover { transform: translateY(-4px); box-shadow: 0 12px 0 rgba(27,65,145,.07), 0 18px 30px rgba(57,120,237,.2); }
        .techsphere-page .rounded-lg, .techsphere-page .rounded-md { transform-style: preserve-3d; }
        .techsphere-page .rounded-lg:hover { transform: translateY(-5px); box-shadow: 0 18px 38px rgba(29,48,88,.09); border-color: rgba(57,120,237,.28); }
        .techsphere-page .rounded-md:hover { border-color: rgba(57,120,237,.25); }
        .techsphere-page #curriculum-overview .rounded-lg > div, .techsphere-page #enroll-section .rounded-lg { transition: background .25s ease; }
        .techsphere-page #curriculum-overview .rounded-lg > div:hover { background: rgba(184,167,255,.09); }
        .techsphere-page button[aria-expanded] { position: relative; }
        .techsphere-page button[aria-expanded]:hover { background-color: rgba(184,167,255,.10); }
        .techsphere-page table tbody tr { transition: background .2s ease, transform .2s ease; }
        .techsphere-page table tbody tr:hover { background: rgba(184,167,255,.09); }
        .techsphere-page footer { background-image: radial-gradient(circle at 10% 10%, rgba(184,167,255,.10), transparent 24%); }
        .techsphere-page .bg-skilvyn-blue { box-shadow: 0 7px 0 rgba(27,65,145,.15), 0 12px 24px rgba(57,120,237,.17); }
        .techsphere-page .bg-skilvyn-blue:hover { transform: translateY(-3px); box-shadow: 0 9px 0 rgba(27,65,145,.12), 0 17px 28px rgba(57,120,237,.22); }
        @keyframes ts-float { 0%,100% { transform: translate3d(0,0,0) rotate(-7deg); } 50% { transform: translate3d(0,-17px,0) rotate(7deg); } }
        @keyframes ts-rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
        @media (max-width: 767px) { .techsphere-page main > section:first-child:before { width: 105px; height: 105px; right: 5%; top: 8%; opacity: .7; } .techsphere-page main > section:first-child:after { width: 35px; height: 35px; right: 28%; top: 34%; } }
        @media (prefers-reduced-motion: reduce) { .techsphere-page *, .techsphere-page *:before, .techsphere-page *:after { animation: none !important; transition: none !important; scroll-behavior: auto !important; } }
      `}</style>
<header className="sticky top-0 z-40 bg-skilvyn-navy text-white border-b border-white/10">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0 h-9 flex items-center" aria-label="Skilvyn Home">
            <SkilvynLogo variant="dark" />
          </Link>

          <nav aria-label="Primary site navigation" className="hidden lg:flex items-center gap-1">
            {SITE_NAV.map((item) => {
              const active = item.to === '/online-learning';
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap px-3 py-1.5 rounded-md text-[13px] font-medium transition-colors ${
                    active
                      ? 'text-white bg-white/12'
                      : 'text-white/70 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/student/auth"
              className="hidden sm:inline-flex items-center whitespace-nowrap px-3 py-1.5 rounded-md text-[13px] font-medium text-white/75 hover:text-white hover:bg-white/10 transition-colors"
            >
              Student Login
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('enroll-section')}
              className="hidden sm:inline-flex items-center whitespace-nowrap rounded-md bg-skilvyn-blue hover:bg-skilvyn-blue-hover px-4 py-2 text-[13px] font-semibold text-white transition-colors"
            >
              Enroll
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="lg:hidden p-2 rounded-md text-white/75 hover:text-white hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
{mobileMenuOpen && (
          <div className="lg:hidden bg-skilvyn-white text-skilvyn-navy border-b border-skilvyn-border px-4 py-4 space-y-4 shadow-lg">
            <div className="space-y-1">
              {SITE_NAV.map((item) => {
                const active = item.to === '/online-learning';
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block px-3 py-2.5 rounded-md text-[14px] font-medium ${
                      active
                        ? 'bg-skilvyn-blue-tint text-skilvyn-blue'
                        : 'text-skilvyn-slate hover:bg-skilvyn-ivory hover:text-skilvyn-navy'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
            <div className="pt-3 border-t border-skilvyn-border flex flex-col gap-2">
              <Link
                to="/student/auth"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center rounded-md border border-skilvyn-border px-4 py-2.5 text-[14px] font-medium text-skilvyn-navy"
              >
                Student Login
              </Link>
              <button
                type="button"
                onClick={() => scrollToSection('enroll-section')}
                className="w-full text-center rounded-md bg-skilvyn-blue px-4 py-2.5 text-[14px] font-semibold text-white"
              >
                View Tuition & Enroll
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
<section className="skilvyn-paper-grid border-b border-skilvyn-border">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-12 sm:pt-20 sm:pb-16">
            <div className="max-w-3xl">

              <h1 className="mt-0 text-[38px] sm:text-[54px] lg:text-[62px] font-extrabold tracking-[-0.035em] leading-[1.04] text-skilvyn-navy">
                {TECHSPHERE_META.tagline}.
                <span className="block font-editorial italic font-normal text-skilvyn-blue mt-1 text-[30px] sm:text-[42px] lg:text-[46px] tracking-[-0.02em]">
                  Learn it. Use it. Live it.
                </span>
              </h1>

              <p className="mt-6 text-[16px] sm:text-[17px] text-skilvyn-slate leading-[1.65] max-w-2xl">
                {TECHSPHERE_META.positioning}
              </p>

              <p className="mt-3 text-[14px] text-skilvyn-slate">
                No prior programming, electronics, or cybersecurity background required. Taught in
                clear, conversational{' '}
                <strong className="font-semibold text-skilvyn-navy">Hinglish</strong>.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('curriculum-overview')}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-skilvyn-blue hover:bg-skilvyn-blue-hover px-5 py-3 text-[14px] font-semibold text-white transition-colors"
                >
                  Explore 30-Day Curriculum
                  <ArrowDown className="w-4 h-4" />
                </button>
                <Link
                  to="/student/auth"
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-skilvyn-border bg-skilvyn-white hover:bg-skilvyn-ivory px-5 py-3 text-[14px] font-medium text-skilvyn-navy transition-colors"
                >
                  Already Enrolled? Student Login
                </Link>
              </div>
            </div>
<div className="mt-14 rounded-lg border border-skilvyn-border bg-skilvyn-white px-6 py-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-y-5 gap-x-6">
              {[
                { label: 'Program Duration', value: TECHSPHERE_META.duration },
                { label: 'Core Curriculum', value: '8 Domains' },
                { label: 'Instruction', value: 'Hinglish' },
                { label: 'Cohort Capacity', value: '100 Learners' },
                { label: 'Material Access', value: 'Lifetime' },
                { label: 'Credential', value: 'Certificate' },
              ].map((spec) => (
                <div key={spec.label}>
                  <p className="text-[12px] text-skilvyn-slate">{spec.label}</p>
                  <p className="mt-1 text-[16px] font-semibold tracking-[-0.01em] text-skilvyn-navy">
                    {spec.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
<section id="curriculum-overview" className="scroll-mt-20 border-b border-skilvyn-border">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <h2 className="mt-0 text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] text-skilvyn-navy">
                Designed for learners from every academic and career background.
              </h2>
            </div>

            <div className="lg:col-span-7 rounded-lg border border-skilvyn-border bg-skilvyn-white divide-y divide-skilvyn-border">
              {TECHSPHERE_META.targetAudience.map((aud, i) => (
                <div key={aud} className="px-5 py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <span className="text-[12px] font-mono text-skilvyn-slate w-6">
                      0{i + 1}
                    </span>
                    <span className="text-[15px] font-medium text-skilvyn-navy">{aud}</span>
                  </div>
                  <Check className="w-4 h-4 text-skilvyn-success shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </section>
<section className="border-b border-skilvyn-border bg-skilvyn-white">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
            <div className="max-w-2xl">
              <h2 className="mt-0 text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] text-skilvyn-navy">
                A disciplined four-part daily learning structure.
              </h2>
              <p className="mt-2 text-[14px] text-skilvyn-slate leading-relaxed">
                Every day of the 30-day curriculum follows a consistent rhythm combining conceptual
                clarity, simulation-based practice, applied tasks, and structured revision.
              </p>
            </div>

            <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 border-t border-skilvyn-border">
              {TECHSPHERE_META.dailyMethod.map((step, idx) => (
                <div
                  key={step.part}
                  className={`pt-6 pb-2 sm:pr-6 ${
                    idx > 0 ? 'lg:border-l lg:border-skilvyn-border lg:pl-6' : ''
                  }`}
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-skilvyn-gold-ink">
                    {step.part}
                  </p>
                  <h3 className="mt-2 text-[18px] font-semibold text-skilvyn-navy">{step.title}</h3>
                  <p className="mt-2 text-[13.5px] text-skilvyn-slate leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
<section className="border-b border-skilvyn-border">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
            <div className="max-w-3xl">
              <h2 className="mt-0 text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] text-skilvyn-navy">
                Live Google Meet Sessions & Direct WhatsApp Doubt Support
              </h2>
              <p className="mt-2.5 text-[14px] text-skilvyn-slate leading-relaxed">
                Learn through pre-recorded Hinglish lectures and join interactive live sessions
                with your cohort. You can also raise questions through the student doubt portal
                and WhatsApp support.
              </p>
            </div>

            <div className="mt-7 rounded-xl border border-skilvyn-border bg-skilvyn-white p-5 sm:p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-skilvyn-blue/10 text-skilvyn-blue">
                  <span className="text-xl" aria-hidden="true">✉</span>
                </div>
                <div>
                  <h3 className="text-[16px] font-semibold text-skilvyn-navy">
                    Your session schedule is shared by the Skilvyn team
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-skilvyn-slate">
                    After enrollment you get an enrollment confirmation email. Your class and
                    live-session schedule and links are then shared by the Skilvyn team, and
                    you can view your batch details anytime in your student portal.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
<section className="border-b border-skilvyn-border">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="mt-2 text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] text-skilvyn-navy">
                  Eight structured technology domains.
                </h2>
                <p className="mt-2 text-[14px] text-skilvyn-slate">
                  Balanced across computer fundamentals, hardware & IoT, workplace productivity,
                  AI, cybersecurity, networking, programming, and future technology. Select any
                  module to review exact topics and hands-on projects.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded bg-skilvyn-gold-tint border border-skilvyn-gold/40 px-2.5 py-1 text-[12px] font-semibold text-skilvyn-navy shrink-0 self-start sm:self-end">
                <span className="w-1.5 h-1.5 rounded-full bg-skilvyn-gold" />
                7 Mini Projects + 1 Final Capstone
              </span>
            </div>

            <div className="mt-10 rounded-lg border border-skilvyn-border bg-skilvyn-white divide-y divide-skilvyn-border">
              {TECHSPHERE_MODULES.map((mod) => {
                const isOpen = expandedModule === mod.id;
                return (
                  <div key={mod.id}>
                    <button
                      type="button"
                      onClick={() => setExpandedModule(isOpen ? '' : mod.id)}
                      aria-expanded={isOpen}
                      className="w-full px-5 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left hover:bg-skilvyn-ivory/50 transition-colors"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <span className="text-[12px] font-mono font-semibold text-skilvyn-slate pt-1 w-7 shrink-0">
                          0{mod.number}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-[16px] sm:text-[17px] font-semibold text-skilvyn-navy">
                            {mod.title}
                          </h3>
                          <p className="mt-0.5 text-[13.5px] text-skilvyn-slate">
                            {mod.objective}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-5 shrink-0 pl-11 sm:pl-0">
                        <span className="text-[12.5px] font-medium text-skilvyn-slate tabular-nums">
                          {mod.dayRange}
                        </span>
                        <span className="text-[12.5px] font-semibold text-skilvyn-blue inline-flex items-center gap-1">
                          {isOpen ? 'Hide' : 'Syllabus'}
                          <ChevronDown
                            className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                          />
                        </span>
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-5 sm:px-6 pb-7 pt-2 bg-skilvyn-ivory/45 border-t border-skilvyn-border">
                        <div className="grid lg:grid-cols-12 gap-8 pt-4 sm:pl-11">
                          <div className="lg:col-span-7">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-skilvyn-slate">
                              Topics Covered
                            </p>
                            <ul className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
                              {mod.topics.map((topic) => (
                                <li
                                  key={topic}
                                  className="flex items-start gap-2.5 text-[13.5px] text-skilvyn-navy leading-snug"
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-skilvyn-blue mt-1.5 shrink-0" />
                                  <span>{topic}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="lg:col-span-5 space-y-5">
                            <div>
                              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-skilvyn-slate">
                                Practical Activities
                              </p>
                              <ul className="mt-2.5 space-y-1.5 text-[13px] text-skilvyn-slate">
                                {mod.practicalActivities.map((act) => (
                                  <li key={act} className="flex items-start gap-2">
                                    <span className="text-skilvyn-navy">—</span>
                                    <span>{act}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="rounded-md border border-skilvyn-border bg-skilvyn-white p-4">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-skilvyn-gold-ink">
                                Academic Milestone · Mini Project
                              </p>
                              <p className="mt-1 text-[14px] font-semibold text-skilvyn-navy">
                                {mod.miniProject.title}
                              </p>
                              <p className="mt-1 text-[13px] text-skilvyn-slate leading-relaxed">
                                {mod.miniProject.description}
                              </p>
                            </div>
                          </div>
                        </div>

                        {mod.note && (
                          <p className="mt-5 sm:ml-11 text-[12.5px] text-skilvyn-gold-ink bg-skilvyn-gold-tint border border-skilvyn-gold/40 rounded-md px-4 py-2.5">
                            Academic Note: {mod.note}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
<section className="border-b border-skilvyn-border">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
            <div className="grid md:grid-cols-3 gap-6">
              <div className="rounded-lg border border-skilvyn-border bg-skilvyn-white p-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-skilvyn-gold-ink">
                  Applied Portfolio
                </p>
                <h3 className="mt-2 text-[18px] font-semibold text-skilvyn-navy">
                  7 Mini Projects + Final Capstone
                </h3>
                <p className="mt-2 text-[13.5px] text-skilvyn-slate leading-relaxed">
                  Build a structured digital workspace, IoT sensor simulation, office portfolio, AI
                  workflow, personal security audit, network architecture, interactive portfolio
                  website, and a real-world Final Capstone.
                </p>
              </div>

              <div className="rounded-lg border border-skilvyn-border bg-skilvyn-white p-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-skilvyn-slate">
                  Reference Archive
                </p>
                <h3 className="mt-2 text-[18px] font-semibold text-skilvyn-navy">
                  Lifetime Study Vault
                </h3>
                <p className="mt-2 text-[13.5px] text-skilvyn-slate leading-relaxed">
                  Module-wise Skilvyn PDF notes, daily practical worksheets, terminology reference,
                  and recorded Hinglish lectures remain accessible inside your student workspace for
                  life.
                </p>
              </div>

              <div className="rounded-lg border border-skilvyn-border bg-skilvyn-white p-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-skilvyn-gold-ink">
                  Credential
                </p>
                <h3 className="mt-2 text-[18px] font-semibold text-skilvyn-navy">
                  Verified Completion Certificate
                </h3>
                <p className="mt-2 text-[13.5px] text-skilvyn-slate leading-relaxed">
                  Receive an official Skilvyn TechSphere Course Completion Certificate upon
                  completing the curriculum lessons, practical tasks, and Final Capstone review.
                </p>
              </div>
            </div>
          </div>
        </section>
<section className="border-b border-skilvyn-border bg-skilvyn-white">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-skilvyn-slate">
                Enrollment Process
              </p>
              <h2 className="mt-2 text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] text-skilvyn-navy">
                How cohort allotment and live access work.
              </h2>
            </div>

            <div className="mt-10 grid md:grid-cols-3 gap-8">
              {[
                {
                  step: '01',
                  title: 'Enroll & Authorize Your Gmail',
                  text: 'Create your student account, complete one-time enrollment, and register your unique Gmail address in your student profile.',
                },
                {
                  step: '02',
                  title: 'Allotted to a 100-Student Cohort',
                  text: 'You are assigned to a cohort and receive your private student portal details by email. Your class and live-session schedule is shared by the Skilvyn team and is also available in your portal.',
                },
                {
                  step: '03',
                  title: 'Learn, Attend Live Sessions & Ask Doubts',
                  text: 'Access your course materials in the student workspace, attend live Google Meet sessions as per the schedule shared with you, and submit doubts through the portal or WhatsApp.',
                },
              ].map((item) => (
                <div key={item.step} className="pt-4 border-t border-skilvyn-border">
                  <span className="text-[12px] font-mono font-semibold text-skilvyn-blue">
                    STEP {item.step}
                  </span>
                  <h3 className="mt-2 text-[16px] font-semibold text-skilvyn-navy">{item.title}</h3>
                  <p className="mt-2 text-[13.5px] text-skilvyn-slate leading-relaxed">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
<section id="enroll-section" className="scroll-mt-20 bg-skilvyn-ivory">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
            <div className="grid lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-7">
                <h2 className="mt-0 text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-skilvyn-navy">
                  Enroll in Tech for Everyone
                </h2>
                <p className="mt-3 text-[14.5px] text-skilvyn-slate leading-relaxed max-w-xl">
                  A single one-time enrollment provides lifetime access to the complete 30-day
                  Hinglish curriculum, all downloadable materials, live Google Meet doubt sessions,
                  WhatsApp mentor support, and your completion certificate.
                </p>

                <ul className="mt-7 grid sm:grid-cols-2 gap-x-6 gap-y-3 text-[13.5px] text-skilvyn-navy">
                  {[
                    '30-day structured Hinglish curriculum',
                    '8 domains · 7 mini projects + Capstone',
                    '4 live interactive Google Meet sessions',
                    '100-student capped Batch assignment',
                    'Day-wise PDF library + HD recordings',
                    'Direct WhatsApp doubt resolution',
                    'Lifetime access to all course updates',
                    'Verified completion certificate',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-skilvyn-success shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-5 rounded-lg border border-skilvyn-border bg-skilvyn-white overflow-hidden">
                <div className="bg-skilvyn-navy text-white px-7 py-4 flex items-center justify-between border-b-2 border-skilvyn-gold">
                  <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-white/80">
                    Program Tuition
                  </span>
                  <span className="inline-flex items-center rounded bg-skilvyn-gold px-2 py-0.5 text-[11px] font-semibold text-skilvyn-navy">
                    One-Time Fee
                  </span>
                </div>

                <div className="p-7">
                  <p className="text-[40px] font-bold tracking-[-0.03em] text-skilvyn-navy leading-none tabular-nums">
                    {formatINR(pricePaise)}
                  </p>
                  <p className="mt-1.5 text-[12.5px] text-skilvyn-slate">
                    All-inclusive · Lifetime student workspace access
                  </p>

                  <dl className="mt-6 pt-5 border-t border-skilvyn-border space-y-2.5 text-[13px]">
                    <div className="flex justify-between">
                      <dt className="text-skilvyn-slate">Access</dt>
                      <dd className="font-semibold text-skilvyn-navy">Lifetime</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-skilvyn-slate">Cohort Size</dt>
                      <dd className="font-semibold text-skilvyn-navy">Max 100 students</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-skilvyn-slate">Payment Gateway</dt>
                      <dd className="font-semibold text-skilvyn-navy">Cashfree Secure Checkout</dd>
                    </div>
                    {promo && (
                      <div className="flex justify-between pt-2 border-t border-skilvyn-border">
                        <dt className="text-skilvyn-success font-semibold">Promo Applied</dt>
                        <dd className="font-mono font-semibold text-skilvyn-success">{promo}</dd>
                      </div>
                    )}
                  </dl>

                  <Link
                    to={checkoutUrl}
                    className="mt-7 w-full inline-flex items-center justify-center gap-2 rounded-md bg-skilvyn-blue hover:bg-skilvyn-blue-hover px-5 py-3 text-[14px] font-semibold text-white transition-colors"
                  >
                    Proceed to Enrollment
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    to="/student/auth"
                    className="mt-3.5 block text-center text-[13px] font-medium text-skilvyn-slate hover:text-skilvyn-navy transition-colors"
                  >
                    Already enrolled? Open Student Workspace →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
<footer className="border-t border-skilvyn-border bg-skilvyn-white">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-skilvyn-border">
            <div>
              <div className="h-8 flex items-center">
                <SkilvynLogo variant="light" />
              </div>
              <p className="mt-2 text-[13px] text-skilvyn-slate">
                SKILVYN: Learn it. Use it. Live it.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-medium text-skilvyn-slate">
              <Link to="/" className="hover:text-skilvyn-navy transition-colors">
                Home
              </Link>
              <Link to="/for-schools" className="hover:text-skilvyn-navy transition-colors">
                For Schools
              </Link>
              <Link to="/about" className="hover:text-skilvyn-navy transition-colors">
                About
              </Link>
              <Link to="/skilvyn-tools" className="hover:text-skilvyn-navy transition-colors">
                Skilvyn Tools
              </Link>
              <Link to="/earn" className="hover:text-skilvyn-navy transition-colors">
                Earn with us
              </Link>
              <Link to="/contact" className="hover:text-skilvyn-navy transition-colors">
                Contact
              </Link>
            </div>
          </div>

          <ContactLinks className="py-5 border-b border-skilvyn-border" />

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-skilvyn-slate">
            <p>
              © {new Date().getFullYear()} {TECHSPHERE_META.company} · {TECHSPHERE_META.productName}
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <Link to="/legal#privacy-policy" className="hover:text-skilvyn-navy transition-colors">
                Privacy
              </Link>
              <Link to="/legal#terms-of-use" className="hover:text-skilvyn-navy transition-colors">
                Terms
              </Link>
              <Link to="/legal#cookies" className="hover:text-skilvyn-navy transition-colors">
                Cookies
              </Link>
              <Link to="/legal#grievance" className="hover:text-skilvyn-navy transition-colors">
                Grievance
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default OnlineLearningPage;

