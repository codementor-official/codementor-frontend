"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ElementType, type HTMLAttributes } from "react";

/**
 * Built-in reveal variants, drawn by globals.css (Motion vocabulary). A surface may define its
 * own variant name and style `[data-reveal="<name>"][data-state="hidden"]` itself, as the
 * landing does for the loop track and the roadmap ladder.
 *
 * - `up`: rises 24px and fades in. Body blocks.
 * - `fade`: opacity only. Quiet blocks such as the footer.
 * - `scale`: rises and grows from 97%. Captures, so they arrive with some depth.
 * - `mask`: wiped in from the top while it rises. Headings.
 * - `stagger`: each child rises in turn. Lists.
 * - `stagger-x`: each child slides in from the right in turn. Lists beside a capture.
 */
export type RevealVariant = "up" | "fade" | "scale" | "mask" | "stagger" | "stagger-x";

/**
 * Reveal once on scroll, never hide what was already seen.
 *
 * The server renders the content visible, so a page whose script fails or is still loading
 * reads normally. After hydration, an element that is still below the fold is put in its
 * hidden state (it is off screen, so nothing visibly disappears) and revealed when it scrolls
 * in; an element already on screen, or above it, is left alone. With reduced motion nothing is
 * hidden at all. Revealed content stays revealed when the visitor scrolls back up.
 */
export function Reveal({
  as: Tag = "div",
  variant = "up",
  delay,
  className,
  style,
  children,
  ...rest
}: HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  variant?: RevealVariant | (string & {});
  /** Extra delay in ms, to sequence a block after the one before it. */
  delay?: number;
}) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    Array.from(el.children).forEach((child, index) => (child as HTMLElement).style.setProperty("--i", String(index)));
    el.dataset.state = "hidden";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.state = "shown";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      data-reveal={variant}
      className={className}
      style={delay ? ({ ...style, "--reveal-delay": `${delay}ms` } as CSSProperties) : style}
      {...rest}
    >
      {children}
    </Tag>
  );
}
