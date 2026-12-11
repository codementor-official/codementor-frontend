import type { CSSProperties } from 'react';

/**
 * Progress drawn the way a judge run reads: a row of tests, filled as they pass. A course at
 * 42% shows 4 of 10 passed ticks — the count is legible at a glance, unlike a smooth bar.
 */
export function TickTrack({ value, ticks = 10, label, className = '' }: {
  value: number;
  ticks?: number;
  /** Accessible name, e.g. "Tiến độ khóa Python cơ bản". */
  label: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  // A started item shows at least one tick; only a true 0 shows none.
  const filled = clamped === 0 ? 0 : Math.max(1, Math.round((clamped / 100) * ticks));
  const on = 'bg-primary';
  const off = 'bg-border';
  return <div
    role="progressbar"
    aria-label={label}
    aria-valuenow={Math.round(clamped)}
    aria-valuemin={0}
    aria-valuemax={100}
    className={`flex items-center gap-0.5 ${className}`}
  >
    {/* A newly filled tick passes like a test in a judge run, one after another (`animate-tick-pass`). */}
    {Array.from({ length: ticks }, (_, index) => <span key={index} style={{ '--i': index } as CSSProperties} className={`h-2 min-w-0 flex-1 rounded-[1px] ${index < filled ? `${on} animate-tick-pass` : off}`} />)}
  </div>;
}
