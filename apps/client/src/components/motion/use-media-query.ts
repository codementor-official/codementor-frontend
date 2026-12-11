"use client";

import { useSyncExternalStore } from "react";

/**
 * A media query as state. The server, and the hydrating render, see `false`, so markup never
 * differs between the two; the real answer arrives on the next render.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Scroll-linked effects run only where they read well: wide screens, motion allowed. */
export const SCROLL_MOTION_QUERY = "(min-width: 900px) and (prefers-reduced-motion: no-preference)";
