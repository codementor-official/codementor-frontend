"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { DURATION, EASE } from "./tokens";

/**
 * One default for every Motion component in the app: the base duration on the arrival curve,
 * and the visitor's reduced-motion setting honoured (transforms and layout moves are skipped,
 * opacity still fades).
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: DURATION.base, ease: EASE.out }}>
      {children}
    </MotionConfig>
  );
}
