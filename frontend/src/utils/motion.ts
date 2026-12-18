import type { Transition, Variants } from 'motion/react';

// Shared GPT-Astra-inspired motion curves tuned for NIGHT SHIELD
export const NS_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const NS_TRANSITION_FAST: Transition = {
  duration: 0.18,
  ease: NS_EASE,
};

export const NS_TRANSITION_SMOOTH: Transition = {
  duration: 0.28,
  ease: NS_EASE,
};

export const pageTransitionVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.26, ease: NS_EASE },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.16, ease: NS_EASE },
  },
};

export const cardEntranceVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: NS_EASE },
  },
};

export const listItemVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: NS_EASE },
  },
};

export const modalBackdropVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.18 } },
  exit: { opacity: 0, transition: { duration: 0.14 } },
};

export const modalPanelVariants: Variants = {
  initial: { opacity: 0, y: 12, scale: 0.985 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: NS_EASE },
  },
  exit: {
    opacity: 0,
    y: 8,
    scale: 0.985,
    transition: { duration: 0.15, ease: NS_EASE },
  },
};
