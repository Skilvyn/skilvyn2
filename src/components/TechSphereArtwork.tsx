import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface DomainNode {
  number: number;
  shortLabel: string;
  status: 'Completed' | 'In Progress' | 'Not Started';
}

interface TechSphereArtworkProps {
  activeModuleNumber: number;
  domains: DomainNode[];
  onSelectModule?: (moduleNumber: number) => void;
}

/**
 * Custom Skilvyn TechSphere architectural SVG composition.
 * Mirrors the Skilvyn homepage's circular geometric language in Midnight Navy,
 * Skilvyn Blue (#2357D5), Signature Gold (#E8B830), and Warm Ivory (#F6F5EE).
 * Each of the 8 orbital nodes represents one TechSphere learning domain.
 */
export const TechSphereArtwork: React.FC<TechSphereArtworkProps> = ({
  activeModuleNumber,
  domains,
  onSelectModule,
}) => {
  const prefersReducedMotion = useReducedMotion();

  // Place 8 nodes cleanly around an orbital ring (radius 108, center 160,150)
  const cx = 160;
  const cy = 150;
  const radius = 104;

  const nodes = domains.map((d, i) => {
    const angle = (-90 + i * 45) * (Math.PI / 180);
    return {
      ...d,
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
      labelX: cx + Math.cos(angle) * (radius + 26),
      labelY: cy + Math.sin(angle) * (radius + 26),
      isActive: d.number === activeModuleNumber,
    };
  });

  const activeNode = nodes.find((n) => n.isActive) ?? nodes[0];

  return (
    <div className="relative w-full max-w-[340px] mx-auto select-none">
      <svg
        viewBox="0 0 320 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`TechSphere 8-domain orbital map highlighting Module 0${activeModuleNumber}`}
      >
        {/* Subtle architectural crosshairs */}
        <line
          x1="28"
          y1={cy}
          x2="292"
          y2={cy}
          stroke="#F6F5EE"
          strokeOpacity="0.06"
          strokeWidth="1"
        />
        <line
          x1={cx}
          y1="22"
          x2={cx}
          y2="278"
          stroke="#F6F5EE"
          strokeOpacity="0.06"
          strokeWidth="1"
        />

        {/* Outer dashed reference orbit */}
        <circle
          cx={cx}
          cy={cy}
          r="128"
          stroke="#F6F5EE"
          strokeOpacity="0.07"
          strokeWidth="1"
          strokeDasharray="3 6"
        />

        {/* Main domain orbit */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          stroke="#F6F5EE"
          strokeOpacity="0.14"
          strokeWidth="1"
        />

        {/* Inner geometric ring */}
        <motion.circle
          cx={cx}
          cy={cy}
          r="64"
          stroke="#2357D5"
          strokeOpacity="0.45"
          strokeWidth="1"
          strokeDasharray="10 6"
          animate={prefersReducedMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: `${cx}px ${cy}px` }}
        />

        {/* Circuit spokes from center to each domain node */}
        {nodes.map((node) => (
          <line
            key={`spoke-${node.number}`}
            x1={cx}
            y1={cy}
            x2={node.x}
            y2={node.y}
            stroke={
              node.isActive
                ? '#2357D5'
                : node.status === 'Completed'
                ? '#E8B830'
                : '#F6F5EE'
            }
            strokeOpacity={
              node.isActive ? 0.85 : node.status === 'Completed' ? 0.42 : 0.08
            }
            strokeWidth={node.isActive ? 1.5 : 1}
          />
        ))}

        {/* Highlighted connection arc between adjacent completed / active nodes */}
        {activeNode && (
          <motion.circle
            cx={activeNode.x}
            cy={activeNode.y}
            r="16"
            stroke="#2357D5"
            strokeWidth="1.25"
            fill="none"
            animate={
              prefersReducedMotion
                ? { opacity: 0.55 }
                : { scale: [0.92, 1.18, 0.92], opacity: [0.65, 0.2, 0.65] }
            }
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: `${activeNode.x}px ${activeNode.y}px` }}
          />
        )}

        {/* Core TechSphere geometric emblem */}
        <circle
          cx={cx}
          cy={cy}
          r="42"
          fill="#181D2C"
          stroke="#F6F5EE"
          strokeOpacity="0.16"
          strokeWidth="1"
        />
        <circle
          cx={cx}
          cy={cy}
          r="30"
          fill="#2357D5"
          fillOpacity="0.16"
          stroke="#2357D5"
          strokeOpacity="0.6"
          strokeWidth="1"
        />
        <text
          x={cx}
          y={cy - 4}
          textAnchor="middle"
          fill="#E8B830"
          fontSize="9"
          fontWeight="600"
          letterSpacing="2"
          fontFamily="var(--font-sans)"
        >
          MODULE
        </text>
        <text
          x={cx}
          y={cy + 15}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="20"
          fontWeight="700"
          fontFamily="var(--font-display)"
          fontStyle="italic"
        >
          0{activeModuleNumber}
        </text>

        {/* 8 Interactive Domain Nodes */}
        {nodes.map((node) => {
          const isCompleted = node.status === 'Completed';
          const fill = node.isActive
            ? '#2357D5'
            : isCompleted
            ? '#E8B830'
            : '#181D2C';
          const stroke = node.isActive
            ? '#FFFFFF'
            : isCompleted
            ? '#E8B830'
            : '#687080';

          return (
            <g
              key={node.number}
              onClick={() => onSelectModule?.(node.number)}
              className={onSelectModule ? 'cursor-pointer' : undefined}
            >
              <circle
                cx={node.x}
                cy={node.y}
                r={node.isActive ? 10 : 7.5}
                fill={fill}
                stroke={stroke}
                strokeWidth={node.isActive ? 2 : 1.25}
              />
              {node.isActive && (
                <circle cx={node.x} cy={node.y} r="3" fill="#E8B830" />
              )}
              <text
                x={node.labelX}
                y={node.labelY + 3.5}
                textAnchor="middle"
                fill={
                  node.isActive
                    ? '#FFFFFF'
                    : isCompleted
                    ? '#E8B830'
                    : '#9BA3B4'
                }
                fontSize="10"
                fontWeight={node.isActive ? '700' : '500'}
                letterSpacing="0.8"
                fontFamily="var(--font-sans)"
              >
                M0{node.number}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
