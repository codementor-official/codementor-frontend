"use client";

import { animate } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import { DURATION, EASE } from "./tokens";

/**
 * A number that counts to its value: from 0 the first time it is shown, then from the old value
 * whenever the value changes (after a refresh). Re-renders with the same value do nothing, so a
 * sibling loading late never restarts the count.
 *
 * The visible digits are written straight to the DOM, outside React, once per frame; assistive
 * technology reads the final value from a hidden copy instead of every frame in between.
 */
export function AnimatedCounter({ value, format, className }: {
  value: number;
  format: (value: number) => string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef<number | null>(null);
  const formatRef = useRef(format);
  // Latest formatter for the frames already running; declared first so it updates before them.
  useLayoutEffect(() => { formatRef.current = format; });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const from = shown.current ?? 0;
    shown.current = value;
    let current = from;
    const write = (n: number) => { current = n; el.textContent = formatRef.current(n); };
    if (from === value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      write(value);
      return;
    }
    write(from);
    const controls = animate(from, value, { duration: DURATION.value, ease: EASE.out, onUpdate: write });
    // Interrupted by a newer value: the next count starts from the number on screen.
    return () => { controls.stop(); shown.current = current; };
  }, [value]);

  return (
    // `relative` keeps the absolutely positioned sr-only copy inside its scroll container; without
    // it, a counter below the fold made the whole document scrollable.
    <span className={`relative ${className ?? ""}`}>
      <span ref={ref} aria-hidden />
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
