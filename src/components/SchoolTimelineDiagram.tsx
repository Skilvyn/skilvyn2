import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Clock, Calendar, CheckCircle, BookCheck, ShieldAlert, Sparkles, Building2 } from 'lucide-react';

export const SchoolTimelineDiagram: React.FC = () => {
  const [activeStage, setActiveStage] = useState<number>(0);

  const integrationStages = [
    {
      title: 'Academic Core Remains Untouched',
      subtitle: 'Monday – Friday (Standard Syllabi)',
      badge: 'Academic Foundation',
      badgeColor: 'bg-[#1E293B] text-[#94A3B8] border-[#334155]',
      description: 'Your math, science, history, and language classes proceed normally. Skilvyn never competes with your school board or exam deadlines.',
      mechanism: 'Teachers continue their standard subject syllabus with zero syllabus displacement.',
      studentOutput: 'Core academic marks and theoretical rigor preserved.'
    },
    {
      title: 'Dedicated Practical Lab Block',
      subtitle: '1 Session Weekly (60–75 minutes)',
      badge: 'Integrated Lab',
      badgeColor: 'bg-[#172554] text-[#93C5FD] border-[#2563EB]/40',
      description: 'During a scheduled weekly enrichment or activity block, students dive into structured Skilvyn practical frameworks (e.g. PREP articulation or First-Principles reasoning).',
      mechanism: 'Turnkey facilitator guides provided by Skilvyn; zero grading burden on school subject teachers.',
      studentOutput: 'Immediate spoken practice, debate simulations, and case deconstruction.'
    },
    {
      title: 'Self-Guided Digital Notes & Reflection',
      subtitle: 'Bi-Weekly Async Exploration',
      badge: 'Personalised Pace',
      badgeColor: 'bg-[#1E1B4B] text-[#C7D2FE] border-[#4F46E5]/40',
      description: 'Students access bite-sized, structured practical notes on their student portal. They complete a 5-minute personal reflection and practical challenge log.',
      mechanism: 'Automated competency logging without tedious administrative homework marking.',
      studentOutput: 'A living portfolio of student thoughts, decisions, and real-world exercises.'
    },
    {
      title: 'Term-End Applied Showcase',
      subtitle: 'End of Term 1 & 2',
      badge: 'Real-World Exposure',
      badgeColor: 'bg-[#2E2006] text-[#FDE68A] border-[#D4AF37]/40',
      description: 'Students present an applied project (e.g., budget architecture simulation or community field investigation) to teachers, peers, and parents.',
      mechanism: 'Demonstrates tangible growth in confidence, teamwork, and poise.',
      studentOutput: 'Competency growth report delivered to parents and school leadership.'
    }
  ];

  return (
    <div className="relative w-full py-6" id="school-timeline-diagram">
      {/* Visual Timeline Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {integrationStages.map((stage, idx) => {
          const isActive = idx === activeStage;
          return (
            <button
              key={idx}
              onClick={() => setActiveStage(idx)}
              className={`text-left p-4 rounded-xl transition-all duration-200 border relative ${
                isActive
                  ? 'bg-[#0E1B3D] border-[#2563EB] text-white shadow-lg'
                  : 'bg-[#080E1E] border-[#162033] hover:border-[#1E2E56] text-[#94A3B8]'
              }`}
              id={`timeline-step-${idx}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono text-[#64748B] uppercase">
                  Step 0{idx + 1}
                </span>
                <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-[#D4AF37]' : 'bg-[#1E293B]'}`} />
              </div>
              <h4 className={`text-xs sm:text-sm font-semibold line-clamp-1 ${isActive ? 'text-white' : 'text-[#CBD5E1]'}`}>
                {stage.title}
              </h4>
              <p className="text-[11px] text-[#64748B] mt-0.5">
                {stage.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Dynamic Detail Card */}
      <motion.div
        key={activeStage}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="p-6 sm:p-8 rounded-2xl bg-[#091124] border border-[#1E2E56] relative overflow-hidden"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#162443]">
          <div>
            <span className="text-xs uppercase tracking-widest text-[#60A5FA] font-semibold block mb-1">
              {integrationStages[activeStage].badge}
            </span>
            <h3 className="text-xl sm:text-2xl font-bold text-white font-sans-main">
              {integrationStages[activeStage].title}
            </h3>
            <p className="text-xs text-[#94A3B8] mt-1 font-mono">
              Timing: {integrationStages[activeStage].subtitle}
            </p>
          </div>
        </div>

        <div className="pt-5 grid grid-cols-1 md:grid-cols-12 gap-6 text-sm">
          <div className="md:col-span-6 space-y-3">
            <h4 className="text-xs uppercase tracking-wider text-[#D4AF37] font-semibold">
              The Integration Principle
            </h4>
            <p className="text-[#CBD5E1] leading-relaxed">
              {integrationStages[activeStage].description}
            </p>
          </div>

          <div className="md:col-span-6 space-y-3">
            <div className="p-3.5 rounded-xl bg-[#060B18] border border-[#142038]">
              <span className="text-[11px] uppercase tracking-wider text-[#60A5FA] font-bold block mb-1">
                Institutional Workload Impact
              </span>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                {integrationStages[activeStage].mechanism}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#060B18] border border-[#142038]">
              <span className="text-[11px] uppercase tracking-wider text-[#93C5FD] font-bold block mb-1">
                Observable Student Outcome
              </span>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                {integrationStages[activeStage].studentOutput}
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
