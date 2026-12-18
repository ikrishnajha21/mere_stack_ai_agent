import React from 'react';
import { motion } from 'motion/react';
import { VoiceState } from '../../types';

interface DarkynOrbProps {
  state?: VoiceState;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

const SIZE_MAP = {
  sm: { box: 'w-24 h-24', core: 'w-9 h-9', ring1: 'w-15 h-15', ring2: 'w-21 h-21' },
  md: { box: 'w-36 h-36', core: 'w-14 h-14', ring1: 'w-24 h-24', ring2: 'w-32 h-32' },
  lg: { box: 'w-56 h-56 sm:w-64 sm:h-64', core: 'w-20 h-20', ring1: 'w-36 h-36', ring2: 'w-48 h-48' },
};

const STATE_STYLES: Record<
  VoiceState,
  {
    coreBg: string;
    glow: string;
    ringColor: string;
    barColor: string;
    statusText: string;
    pulseScale: number[];
    duration: number;
  }
> = {
  idle: {
    coreBg: 'radial-gradient(circle at 35% 32%, #e2e8f0 0%, #64748b 38%, #080f1e 85%, #020205 100%)',
    glow: '0 0 36px rgba(147, 197, 253, 0.22), inset 0 0 18px rgba(255, 255, 255, 0.22)',
    ringColor: 'rgba(147, 197, 253, 0.28)',
    barColor: 'rgba(191, 219, 254, 0.75)',
    statusText: 'STANDBY',
    pulseScale: [1, 1.045, 1],
    duration: 4.2,
  },
  listening: {
    coreBg: 'radial-gradient(circle at 35% 32%, #ffffff 0%, #93c5fd 42%, #0f172a 90%, #020205 100%)',
    glow: '0 0 65px rgba(191, 219, 254, 0.52), inset 0 0 24px rgba(255, 255, 255, 0.45)',
    ringColor: 'rgba(191, 219, 254, 0.65)',
    barColor: '#ffffff',
    statusText: 'LISTENING',
    pulseScale: [1, 1.15, 0.98, 1.1, 1],
    duration: 1.5,
  },
  processing: {
    coreBg: 'radial-gradient(circle at 40% 35%, #dbeafe 0%, #60a5fa 45%, #080f1e 90%, #020205 100%)',
    glow: '0 0 54px rgba(147, 197, 253, 0.42), inset 0 0 20px rgba(191, 219, 254, 0.35)',
    ringColor: 'rgba(147, 197, 253, 0.58)',
    barColor: '#93c5fd',
    statusText: 'PROCESSING',
    pulseScale: [1, 0.93, 1.08, 1],
    duration: 1.1,
  },
  speaking: {
    coreBg: 'radial-gradient(circle at 35% 32%, #ffffff 0%, #bfdbfe 38%, #1e293b 85%, #020205 100%)',
    glow: '0 0 70px rgba(255, 255, 255, 0.38), 0 0 110px rgba(147, 197, 253, 0.28)',
    ringColor: 'rgba(255, 255, 255, 0.55)',
    barColor: '#bfdbfe',
    statusText: 'SPEAKING',
    pulseScale: [1, 1.14, 1.02, 1.17, 1],
    duration: 1.2,
  },
  error: {
    coreBg: 'radial-gradient(circle at 35% 32%, #fca5a5 0%, #dc2626 48%, #1c0507 90%, #020205 100%)',
    glow: '0 0 48px rgba(220, 38, 38, 0.42), inset 0 0 18px rgba(252, 165, 165, 0.3)',
    ringColor: 'rgba(220, 38, 38, 0.52)',
    barColor: '#f87171',
    statusText: 'ERROR',
    pulseScale: [1, 1.04, 1],
    duration: 2.0,
  },
};

export default function DarkynOrb({ state = 'idle', size = 'md', label }: DarkynOrbProps) {
  const dims = SIZE_MAP[size];
  const cfg = STATE_STYLES[state];

  const barCount = size === 'lg' ? 18 : size === 'md' ? 14 : 10;
  const activeBars = state === 'listening' || state === 'speaking' || state === 'processing';

  return (
    <div className="flex flex-col items-center justify-center select-none">
      <div className={`relative flex items-center justify-center ${dims.box}`}>
        {/* Outer rotating telemetry ring */}
        <motion.div
          animate={{ rotate: state === 'processing' ? -360 : 360 }}
          transition={{
            duration: state === 'processing' ? 4 : 22,
            repeat: Infinity,
            ease: 'linear',
          }}
          className="absolute inset-0 rounded-full border border-dashed"
          style={{ borderColor: cfg.ringColor }}
        />

        {/* Secondary counter-rotating Night Shield ring */}
        <motion.div
          animate={{
            rotate: state === 'processing' ? 360 : -360,
            scale: state === 'listening' || state === 'speaking' ? [1, 1.05, 1] : 1,
          }}
          transition={{
            rotate: { duration: state === 'processing' ? 3 : 14, repeat: Infinity, ease: 'linear' },
            scale: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' },
          }}
          className={`absolute ${dims.ring2} rounded-full border`}
          style={{
            borderColor: cfg.ringColor,
            boxShadow: `0 0 22px ${cfg.ringColor}`,
          }}
        />

        {/* Inner atmospheric halo */}
        <motion.div
          animate={{ scale: cfg.pulseScale }}
          transition={{ duration: cfg.duration, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute ${dims.ring1} rounded-full border border-white/15`}
          style={{
            background:
              state === 'error'
                ? 'radial-gradient(circle, rgba(220,38,38,0.12) 0%, transparent 70%)'
                : 'radial-gradient(circle, rgba(147,197,253,0.12) 0%, transparent 70%)',
          }}
        />

        {/* Metallic Obsidian Core Sphere */}
        <motion.div
          animate={{ scale: cfg.pulseScale }}
          transition={{ duration: cfg.duration, repeat: Infinity, ease: 'easeInOut' }}
          className={`relative ${dims.core} rounded-full flex items-center justify-center border border-white/25`}
          style={{
            background: cfg.coreBg,
            boxShadow: cfg.glow,
          }}
        >
          <div className="w-2/5 h-2/5 rounded-full bg-white/35 blur-[2px]" />
        </motion.div>
      </div>

      {/* Sound-wave visualizer */}
      <div className="flex items-center justify-center gap-1 h-6 mt-3">
        {Array.from({ length: barCount }).map((_, idx) => {
          const midOffset = 1 - Math.abs(idx - barCount / 2) / (barCount / 2);
          const minH = 4;
          const maxH = activeBars ? Math.round(8 + midOffset * 16) : Math.round(4 + midOffset * 4);

          return (
            <motion.span
              key={idx}
              animate={{
                height: activeBars ? [minH, maxH, minH] : [minH, minH + 2, minH],
                opacity: activeBars ? [0.45, 0.95, 0.45] : 0.3,
              }}
              transition={{
                duration: activeBars ? 0.55 + (idx % 4) * 0.12 : 2.6,
                repeat: Infinity,
                delay: idx * 0.05,
                ease: 'easeInOut',
              }}
              className="w-[2px] rounded-full"
              style={{ backgroundColor: cfg.barColor }}
            />
          );
        })}
      </div>

      {label !== undefined && (
        <span className="mt-1.5 text-[10px] font-mono tracking-[0.28em] uppercase text-slate-400">
          {label || cfg.statusText}
        </span>
      )}
    </div>
  );
}
