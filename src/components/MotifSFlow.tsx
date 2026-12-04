import React from 'react';
import { motion } from 'motion/react';

interface MotifSFlowProps {
  className?: string;
  variant?: 'hero' | 'subtle' | 'compact';
}

export const MotifSFlow: React.FC<MotifSFlowProps> = ({
  className = '',
  variant = 'hero'
}) => {
  if (variant === 'subtle') {
    return (
      <div className={`relative pointer-events-none opacity-40 ${className}`} aria-hidden="true">
        <svg viewBox="0 0 400 600" className="w-full h-full" fill="none">
          <path
            d="M280 60 C380 180, 20 260, 160 420 C220 480, 280 540, 200 580"
            stroke="url(#subtle-s-gradient)"
            strokeWidth="2"
            strokeDasharray="4 6"
          />
          <defs>
            <linearGradient id="subtle-s-gradient" x1="280" y1="60" x2="200" y2="580" gradientUnits="userSpaceOnUse">
              <stop stopColor="#3B82F6" stopOpacity="0.6" />
              <stop offset="0.5" stopColor="#1E3A8A" stopOpacity="0.2" />
              <stop offset="1" stopColor="#D4AF37" stopOpacity="0.4" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    );
  }

  return (
    <div className={`relative flex items-center justify-center ${className}`} id="skilvyn-s-flow">
      {/* Background ambient lighting */}
      <div className="absolute w-72 h-72 rounded-full bg-blue-600/10 blur-3xl pointer-events-none" />
      <div className="absolute w-56 h-56 rounded-full bg-[#D4AF37]/5 blur-2xl pointer-events-none translate-x-12 translate-y-12" />

      {/* SVG Spatial Ribbon */}
      <svg
        viewBox="0 0 500 650"
        className="w-full h-auto max-w-[420px] drop-shadow-2xl"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Academic Foundation Base Layer */}
        <motion.path
          d="M 360 80 C 440 180, 80 240, 180 390 C 260 500, 390 540, 250 600"
          stroke="#111C38"
          strokeWidth="38"
          strokeLinecap="round"
          initial={{ pathLength: 0.8, opacity: 0.5 }}
          animate={{ opacity: [0.5, 0.7, 0.5] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* The Guided S-Ribbon Path */}
        <motion.path
          d="M 360 80 C 440 180, 80 240, 180 390 C 260 500, 390 540, 250 600"
          stroke="url(#hero-s-gradient)"
          strokeWidth="20"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
        />

        {/* Luminous Inner Core Vector */}
        <motion.path
          d="M 360 80 C 440 180, 80 240, 180 390 C 260 500, 390 540, 250 600"
          stroke="url(#core-s-gradient)"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Milestones along the S-Journey */}
        {/* 1. Academic Knowledge */}
        <g transform="translate(360, 80)">
          <circle r="16" fill="#0A1128" stroke="#3B82F6" strokeWidth="2.5" />
          <circle r="6" fill="#60A5FA" />
        </g>

        {/* 2. Practical Capability */}
        <g transform="translate(142, 335)">
          <circle r="18" fill="#0A1128" stroke="#2563EB" strokeWidth="3" />
          <circle r="7" fill="#3B82F6" />
        </g>

        {/* 3. Real-World Exposure */}
        <g transform="translate(250, 600)">
          <circle r="18" fill="#0A1128" stroke="#D4AF37" strokeWidth="3" />
          <circle r="7" fill="#F3E8CB" />
        </g>

        <defs>
          <linearGradient id="hero-s-gradient" x1="360" y1="80" x2="250" y2="600" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="45%" stopColor="#2563EB" />
            <stop offset="75%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#D4AF37" />
          </linearGradient>

          <linearGradient id="core-s-gradient" x1="360" y1="80" x2="250" y2="600" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="50%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#FDE68A" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};
