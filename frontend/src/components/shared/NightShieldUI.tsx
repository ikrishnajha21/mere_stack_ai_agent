import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { modalBackdropVariants, modalPanelVariants } from '../../utils/motion';

// Primary CTA & Secondary Ghost Buttons matching the Landing Page identity
interface NSButtonProps {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
  className?: string;
  children?: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  title?: string;
  'aria-label'?: string;
}

export function NSButton({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  onClick,
  type = 'button',
  disabled,
  title,
  'aria-label': ariaLabel,
}: NSButtonProps) {
  const sizeCls = size === 'sm' ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2.5 text-xs';

  const variantCls =
    variant === 'primary'
      ? 'bg-white text-black border border-white hover:bg-transparent hover:text-white shadow-[0_0_24px_rgba(255,255,255,0.16)] font-bold tracking-[0.14em] uppercase'
      : variant === 'danger'
      ? 'bg-red-950/60 hover:bg-red-900/70 text-red-300 border border-red-900/40 font-bold tracking-[0.12em] uppercase'
      : variant === 'ghost'
      ? 'bg-transparent border border-transparent text-slate-400 hover:text-white hover:bg-white/5 font-medium'
      : 'bg-black/50 hover:bg-white/10 text-slate-200 hover:text-white border border-white/10 hover:border-white/25 font-mono tracking-[0.1em] uppercase';

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      className={`rounded-md font-mono transition-all duration-200 inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap ${sizeCls} ${variantCls} ${className}`}
    >
      {children}
    </button>
  );
}

// Glassmorphic Surface Card matching the Landing Page container treatment
interface NSCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  interactive?: boolean;
}

export function NSCard({ children, className = '', onClick, interactive = false }: NSCardProps) {
  return (
    <div
      onClick={onClick}
      className={`rounded-xl bg-black/60 backdrop-blur-lg border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.85)] ${
        interactive
          ? 'hover:bg-black/75 hover:border-white/25 transition-all duration-200 cursor-pointer'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

// Minimalist Night Shield Page Header
interface NSPageHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export function NSPageHeader({ title, subtitle, action }: NSPageHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-white/10">
      <div className="space-y-1">
        <h2 className="text-lg md:text-xl font-sans font-bold tracking-[-0.02em] uppercase text-white">
          {title}
        </h2>
        {subtitle && <p className="text-xs font-mono text-slate-400">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

// Animated Night Shield Modal
interface NSModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}

export function NSModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
}: NSModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#020205]/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            variants={modalPanelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidth} rounded-xl bg-[#05070e]/95 border border-white/15 shadow-[0_0_80px_rgba(0,0,0,0.95)] overflow-hidden`}
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                {subtitle && (
                  <div className="text-[10px] font-mono tracking-[0.2em] uppercase text-slate-400">
                    {subtitle}
                  </div>
                )}
                <h3 className="text-sm font-sans font-bold tracking-wide uppercase text-white truncate">
                  {title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Subtle AI Processing / Streaming Indicator
export function NSLoadingDots({ label = 'Processing' }: { label?: string }) {
  return (
    <div className="inline-flex items-center gap-2 text-xs font-mono text-slate-300">
      <span className="flex items-center gap-1">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            animate={{ opacity: [0.25, 1, 0.25], scale: [0.9, 1.15, 0.9] }}
            transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.18 }}
            className="w-1.5 h-1.5 rounded-full bg-blue-300"
          />
        ))}
      </span>
      <span className="tracking-wider uppercase text-[11px]">{label}</span>
    </div>
  );
}
