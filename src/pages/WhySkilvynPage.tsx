import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Sparkles, Building2 } from 'lucide-react';
import { Card3DTilt } from '../components/Card3DTilt';
import { ScrollReveal } from '../components/ScrollReveal';

export const WhySkilvynPage: React.FC = () => {
  const contrasts = [
    {
      domain: 'Communication',
      exam: 'Writing essays graded primarily on syntax and length.',
      realWorld: 'Delivering concise verbal pitches, defending ideas under pressure, and active listening.'
    },
    {
      domain: 'Problem Solving',
      exam: 'Searching for a single pre-calculated textbook answer.',
      realWorld: 'Navigating ill-defined problems with incomplete data and evaluating trade-offs.'
    },
    {
      domain: 'Finance & Capital',
      exam: 'Calculating theoretical interest numbers on test sheets.',
      realWorld: 'Budgeting, managing personal cash flow, and understanding debt hazards.'
    },
    {
      domain: 'Teamwork',
      exam: 'Group projects where one student works while others passively spectate.',
      realWorld: 'Role contracts, psychological safety, and distributed team accountability.'
    }
  ];

  return (
    <div className="pt-28 pb-24 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-16" id="why-skilvyn-page">
      
      {/* Hero Header */}
      <ScrollReveal direction="up" distance={20} duration={600}>
        <div className="max-w-3xl space-y-4">
          <h1 className="text-4xl sm:text-5xl font-bold text-white font-sans-main leading-tight">
            Academic knowledge matters.
            <span className="block font-editorial italic font-normal text-[#D4AF37] text-3xl sm:text-4xl mt-2">
              Students also need to know what to do with it.
            </span>
          </h1>

          <p className="text-base text-[#94A3B8] leading-relaxed">
            Skilvyn does not view traditional education as broken. Academic rigor trains intellectual stamina. But examinations alone cannot prepare students for the ambiguities of modern life.
          </p>
        </div>
      </ScrollReveal>

      {/* Institutional Perspective Banner */}
      <ScrollReveal direction="up" distance={30} duration={650}>
        <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-r from-[#091533] via-[#060D20] to-[#080E1E] border border-[#1C2F5C] space-y-4">
          <span className="text-xs uppercase tracking-widest text-[#D4AF37] font-semibold">
            The Institutional Mission
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-white font-sans-main max-w-2xl">
            Bridging the gap between academic achievement and human agency.
          </h2>
          <p className="text-sm text-[#CBD5E1] max-w-3xl leading-relaxed">
            When deep scholastic mastery is paired with clear articulation, information discernment, and economic literacy, students thrive in top universities and dynamic career paths.
          </p>
        </div>
      </ScrollReveal>

      {/* 4 Contrast Cards */}
      <div className="space-y-6">
        <ScrollReveal direction="up" distance={20}>
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-widest text-[#60A5FA] font-semibold">
              The Structural Difference
            </span>
            <h2 className="text-2xl font-bold text-white font-sans-main">
              Exams vs. Real-World Capability
            </h2>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {contrasts.map((c, i) => (
            <ScrollReveal key={i} direction="up" distance={24} delay={i * 100} duration={500}>
              <Card3DTilt className="p-6 rounded-2xl bg-[#080E1E] border border-[#162443] space-y-4 h-full">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white font-sans-main">
                    {c.domain}
                  </h3>
                  <span className="text-xs font-mono text-[#D4AF37]">0{i + 1}</span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-xl bg-[#060B18] border border-[#142038] text-[#94A3B8]">
                    <span className="text-[10px] uppercase font-bold text-[#64748B] block mb-1">Exam Mode</span>
                    {c.exam}
                  </div>

                  <div className="p-3 rounded-xl bg-[#0B1736] border border-[#2563EB]/40 text-[#E2E8F0] font-medium">
                    <span className="text-[10px] uppercase font-bold text-[#60A5FA] block mb-1">Skilvyn Real-World</span>
                    {c.realWorld}
                  </div>
                </div>
              </Card3DTilt>
            </ScrollReveal>
          ))}
        </div>
      </div>

      {/* CTA */}
      <ScrollReveal direction="up" distance={20}>
        <div className="text-center pt-8 border-t border-[#142038] space-y-4">
          <h3 className="text-2xl font-bold text-white font-sans-main">
            Bring practical capability to your institution
          </h3>
          <div className="flex justify-center gap-4">
            <Link
              to="/for-schools"
              className="px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              Explore School Model
            </Link>
            <Link
              to="/contact"
              className="px-6 py-3 rounded-xl bg-[#0A1226] border border-[#1E2E56] text-[#CBD5E1] hover:text-white text-xs font-semibold uppercase tracking-wider transition-colors"
            >
              Contact Team
            </Link>
          </div>
        </div>
      </ScrollReveal>

    </div>
  );
};
