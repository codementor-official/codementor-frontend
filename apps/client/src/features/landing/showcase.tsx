"use client";

import { useMotionValueEvent, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { SPRING } from "@/components/motion/tokens";
import { useMediaQuery } from "@/components/motion/use-media-query";
import s from "./landing.module.css";

/** Laid back at the top of the page, turned almost to face the reader once it is mid-screen. */
const LAID_BACK = { x: 30, y: -12, z: -6, lift: 6 };
const FACING = { x: 9, y: -3.5, z: -1.75, lift: 0 };
const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
const pose = (t: number) =>
  `rotateX(${lerp(LAID_BACK.x, FACING.x, t).toFixed(3)}deg) rotateY(${lerp(LAID_BACK.y, FACING.y, t).toFixed(3)}deg) ` +
  `rotateZ(${lerp(LAID_BACK.z, FACING.z, t).toFixed(3)}deg) translate3d(0, ${lerp(LAID_BACK.lift, FACING.lift, t).toFixed(3)}%, 0)`;

/**
 * The hero capture's plane. On load it settles into its laid-back pose (CSS, so it plays before
 * any script); as the visitor scrolls, it turns toward them, and back again on the way up. The
 * scroll pose is written straight to the element through a spring, never through React state.
 *
 * Desktop with motion allowed only: on narrow screens the plane keeps its gentler fixed tilt
 * (the verdicts must stay legible), and with reduced motion it simply stays where it settled.
 */
export function Showcase({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const plane = useRef<HTMLDivElement>(null);
  /** Scroll distance over which the plane turns: until the stage is centred in the viewport. */
  const span = useRef(1);
  const live = useMediaQuery("(min-width: 761px) and (prefers-reduced-motion: no-preference)");

  const { scrollY } = useScroll();
  const progress = useSpring(useTransform(scrollY, (y) => Math.min(1, Math.max(0, y / span.current))), SPRING.scroll);

  useEffect(() => {
    const measure = () => {
      const el = stage.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      span.current = Math.max(240, top + el.offsetHeight / 2 - window.innerHeight / 2);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const apply = (t: number | null) => {
    plane.current?.style.setProperty("transform", t === null ? "" : pose(t));
    if (t === null) stage.current?.style.removeProperty("--turn");
    else stage.current?.style.setProperty("--turn", t.toFixed(4));
  };
  useMotionValueEvent(progress, "change", (t) => { if (live) apply(t); });
  useEffect(() => {
    apply(live ? progress.get() : null);
  }, [live, progress]);

  return (
    <div ref={stage} className={s.stage}>
      <div ref={plane} className={s.plane}>
        <div className={s.settle}>{children}</div>
      </div>
    </div>
  );
}
