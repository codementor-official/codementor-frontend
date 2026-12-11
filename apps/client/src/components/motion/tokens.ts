/**
 * Motion tokens for the client app (DESIGN-SYSTEM.md → Motion). CSS reads the same values from
 * the `--duration-*` and `--ease-*` custom properties in globals.css; change both together.
 *
 * Durations are in seconds, the unit Motion takes.
 */
export const DURATION = {
  /** Press and hover feedback. */
  instant: 0.12,
  /** Routine state change: a tab, a badge, a status line. */
  fast: 0.18,
  /** Overlays, list moves, panel swaps. */
  base: 0.24,
  /** A counter or a bar reaching its value. */
  value: 0.9,
  /** Scroll reveal on the landing page. */
  reveal: 0.7,
} as const;

export const EASE = {
  /** Arrivals: fast start, long settle (`--ease-out-expo`). */
  out: [0.16, 1, 0.3, 1],
  /** State changes and exits (`--ease-standard`). */
  standard: [0.4, 0, 0.2, 1],
} as const;

export const SPRING = {
  /** Layout moves (a list reflowing, a pill sliding to the chosen option): no visible overshoot. */
  layout: { type: "spring", stiffness: 520, damping: 46, mass: 1 },
  /** Scroll-linked smoothing: a little weight behind the wheel, never lagging a reversal. */
  scroll: { stiffness: 170, damping: 34, restDelta: 0.0005 },
} as const;

/** Sibling stagger, and the cap that keeps a long list from making the last item wait. */
export const STAGGER = { step: 0.06, max: 0.42 } as const;
