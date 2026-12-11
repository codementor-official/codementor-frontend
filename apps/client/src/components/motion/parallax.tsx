"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { SCROLL_MOTION_QUERY, useMediaQuery } from "./use-media-query";

/**
 * Drifts its content against the scroll, `distance` px in total, so a capture sits on a
 * slightly different plane from the text beside it. Wide screens with motion allowed only;
 * elsewhere it is a plain wrapper. The transform is written straight to the element, so
 * scrolling never re-renders React.
 */
export function Parallax({ children, distance = 48, className }: { children: ReactNode; distance?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const live = useMediaQuery(SCROLL_MOTION_QUERY);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });

  const apply = (progress: number) => {
    if (ref.current) ref.current.style.transform = `translate3d(0, ${((0.5 - progress) * distance).toFixed(2)}px, 0)`;
  };
  useMotionValueEvent(scrollYProgress, "change", (progress) => { if (live) apply(progress); });
  useEffect(() => {
    if (live) apply(scrollYProgress.get());
    else if (ref.current) ref.current.style.transform = "";
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `apply` only touches the ref
  }, [live, scrollYProgress]);

  return <div ref={ref} className={className}>{children}</div>;
}
