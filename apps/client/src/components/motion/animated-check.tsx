/**
 * A success mark that draws itself: the ring, then the tick. Use it only for an outcome the
 * server has confirmed, never optimistically. `animate={false}` renders it finished, for a state
 * that was already true when the view opened. Same 24-unit box and 1.5 stroke as the icon set.
 */
export function AnimatedCheck({ animate = true, className = "" }: { animate?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`${animate ? "check-draw" : ""} ${className}`}>
      <circle cx="12" cy="12" r="9" pathLength={1} />
      <path d="m8.25 12.25 2.5 2.5 5-5.25" pathLength={1} />
    </svg>
  );
}
