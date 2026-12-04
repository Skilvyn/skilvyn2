import React from 'react';

interface SkilvynLogoProps {
  variant?: 'dark' | 'light';
}

export const SkilvynLogo: React.FC<SkilvynLogoProps> = ({ variant = 'dark' }) => {
  if (variant === 'light') {
    return (
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 160 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-auto"
        style={{ maxHeight: '100%' }}
      >
        <text
          x="0"
          y="30"
          fontFamily="'Georgia', 'Times New Roman', serif"
          fontSize="26"
          fontWeight="700"
          fill="#12151F"
          letterSpacing="3.5"
        >
          SKILVYN
        </text>
      </svg>
    );
  }

  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 160 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-auto"
      style={{ maxHeight: '100%' }}
    >
      <defs>
        {/* Silver gradient – premium, metallic */}
        <linearGradient id="silverGrad" x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0%" stopColor="#E8E8E8" />
          <stop offset="30%" stopColor="#C0C0C0" />
          <stop offset="60%" stopColor="#F0F0F0" />
          <stop offset="100%" stopColor="#A8A8A8" />
        </linearGradient>
        {/* Subtle shadow for depth */}
        <filter id="textShadow" x="-5%" y="-5%" width="110%" height="110%">
          <feDropShadow dx="0" dy="1" stdDeviation="1" floodColor="#000" floodOpacity="0.15" />
        </filter>
      </defs>

      {/* Pure wordmark – no icons, no decorations, just the brand name */}
      <text
        x="0"
        y="32"
        fontFamily="'Georgia', 'Times New Roman', serif"
        fontSize="28"
        fontWeight="700"
        fill="url(#silverGrad)"
        letterSpacing="4"
        filter="url(#textShadow)"
      >
        SKILVYN
      </text>
    </svg>
  );
};
