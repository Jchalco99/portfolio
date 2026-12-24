import type { Transition, ViewportOptions } from "motion/react";

/** Critically damped spring for tabs, active pills, tap feedback, and UI controls. */
export const SPRING_SNAPPY: Transition = {
  type: "spring",
  bounce: 0,
  duration: 0.32,
};

/** Critically damped spring for larger surfaces, header morphing, and drawers. */
export const SPRING_FLUID: Transition = {
  type: "spring",
  bounce: 0,
  duration: 0.4,
};

/** Under-damped spring reserved for momentum/flick gesture releases. */
export const SPRING_MOMENTUM: Transition = {
  type: "spring",
  bounce: 0.2,
  duration: 0.35,
};

export const EASE_PRECISE: readonly [number, number, number, number] = [
  0.22, 1, 0.36, 1,
];

export const REVEAL_VIEWPORT: ViewportOptions = {
  once: true,
  amount: 0.2,
};
