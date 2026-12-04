import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, 
  Compass, 
  Coins, 
  Search, 
  Users, 
  Cpu, 
  ArrowRight, 
  Sparkles, 
  BookOpen, 
  CheckCircle2 
} from 'lucide-react';
import { COMPETENCIES } from '../data/mockData';
import { Competency } from '../types';

const iconMap: Record<string, React.ElementType> = {
  MessageSquare,
  Compass,
  Coins,
  Search,
  Users,
  Cpu,
};

export const CompetencyUniverse: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const activeCompetency: Competency = COMPETENCIES[activeIndex];

  // Auto-advance every 6 seconds unless user is hovering/interacting
  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % COMPETENCIES.length);
    }, 6000);

    return () => clearInterval(interval);
  }, [isPaused]);

  const CurrentIcon = iconMap[activeCompetency.iconName] || Sparkles;

  return (
    <div 
      className="relative w-full py-8"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      id="competency-universe"
    >
      {/* Background ambient depth glow */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#080E21]/60 via-[#050A14] to-[#080E21]/80 rounded-3xl pointer-events-none -z-10" />

      {/* Main Interactive Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        
        {/* Left Column: Orbital / Spatial Competency Selector */}
        <div className="lg:col-span-5 flex flex-col gap-2">
          <div className="pb-3 border-b border-[#1E293B]">
            <h3 className="text-xs uppercase tracking-widest text-[#94A3B8] font-semibold">
              6 Core Practical Competencies
            </h3>
          </div>

          <div className="flex flex-col gap-1.5 pt-2">
            {COMPETENCIES.map((comp, idx) => {
              const isActive = idx === activeIndex;
              const CompIcon = iconMap[comp.iconName] || Sparkles;

              return (
                <button
                  key={comp.id}
                  onClick={() => {
                    setActiveIndex(idx);
                    setIsPaused(true);
                  }}
                  className={`w-full text-left p-3 rounded-xl transition-all duration-300 flex items-center justify-between group relative overflow-hidden ${
                    isActive
                      ? 'bg-[#0D1836] border border-[#2563EB]/60 text-white shadow-md'
                      : 'bg-[#070D1D]/70 border border-[#162033] hover:border-[#1E2E56] text-[#94A3B8] hover:text-[#E2E8F0]'
                  }`}
                  id={`competency-btn-${comp.id}`}
                >
                  {/* Active Progress Bar indicator */}
                  {isActive && !isPaused && (
                    <motion.div
                      className="absolute bottom-0 left-0 top-0 bg-[#2563EB]/15 pointer-events-none"
                      initial={{ width: '0%' }}
                      animate={{ width: '100%' }}
                      transition={{ duration: 6, ease: 'linear' }}
                      key={activeIndex}
                    />
                  )}

                  <div className="flex items-center gap-3 relative z-10">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                        isActive
                          ? 'bg-[#1E3A8A] text-[#93C5FD]'
                          : 'bg-[#0A1226] text-[#64748B] group-hover:text-[#94A3B8]'
                      }`}
                    >
                      <CompIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className={`text-sm font-semibold tracking-tight ${isActive ? 'text-white' : 'text-[#CBD5E1]'}`}>
                        {comp.name}
                      </h4>
                      <p className="text-[11px] text-[#64748B] line-clamp-1">
                        {comp.shortName} in practice
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 relative z-10">
                    <span className="text-[11px] font-mono text-[#64748B]">
                      0{idx + 1}
                    </span>
                    <span className={`w-1.5 h-1.5 rounded-full transition-all ${
                      isActive ? 'bg-[#D4AF37] scale-125' : 'bg-transparent'
                    }`} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Central Dynamic Active Showcase (No generic card grid!) */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCompetency.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="relative p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-[#091124] to-[#060B18] border border-[#1E2E56] shadow-xl overflow-hidden"
              id="active-competency-card"
            >
              {/* Subtle accent highlight */}
              <div 
                className="absolute top-0 right-0 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none"
                style={{ backgroundColor: activeCompetency.accentColor }}
              />

              {/* Header Info */}
              <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#172545]">
                <div>
                  <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-sans-main">
                    {activeCompetency.name}
                  </h3>
                  <p className="text-sm font-editorial italic text-[#D4AF37] mt-1 text-lg">
                    "{activeCompetency.tagline}"
                  </p>
                </div>
              </div>

              {/* Core Description */}
              <div className="py-5 flex flex-col gap-4 text-sm text-[#CBD5E1] leading-relaxed">
                <p>{activeCompetency.description}</p>

                {/* The Academic vs Real-World Contrast */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3.5 rounded-xl bg-[#070D1D] border border-[#17233D]">
                    <span className="text-[11px] uppercase tracking-wider text-[#94A3B8] font-bold block mb-1">
                      Conventional Exam Focus
                    </span>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      {activeCompetency.academicBridge.split(';')[0]}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#0B1530] border border-[#2563EB]/40">
                    <span className="text-[11px] uppercase tracking-wider text-[#60A5FA] font-bold block mb-1">
                      Skilvyn Real-World Capability
                    </span>
                    <p className="text-xs text-[#E2E8F0] leading-relaxed">
                      {activeCompetency.academicBridge.split(';')[1] || activeCompetency.realWorldChallenge}
                    </p>
                  </div>
                </div>

                {/* Core Applied Skills */}
                <div className="pt-2">
                  <span className="text-xs uppercase tracking-wider text-[#94A3B8] font-semibold block mb-2">
                    Applied Capabilities Developed:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {activeCompetency.coreSkills.map((skill, sIdx) => (
                      <span
                        key={sIdx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0C1736] border border-[#1B2D58] text-xs text-[#E2E8F0]"
                      >
                        <CheckCircle2 className="w-3 h-3 text-[#3B82F6]" />
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Footer CTA */}
              <div className="pt-4 border-t border-[#172545] flex items-center justify-between">
                <div className="text-xs text-[#94A3B8]">
                  Sample topics: <span className="text-[#CBD5E1]">{activeCompetency.sampleTopics.slice(0, 2).join(', ')}</span>
                </div>

                <Link
                  to={`/programs/${activeCompetency.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#93C5FD] hover:text-white transition-colors group"
                >
                  Explore curriculum & notes
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform text-[#D4AF37]" />
                </Link>
              </div>

            </motion.div>
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
};
