"use client";

import { useEffect, useState } from "react";

/** How long an overlay takes to leave: matches `animate-*-out` in theme.css. */
export const EXIT_MS = 180;

/**
 * Keeps an overlay mounted for its exit animation after `open` turns false. `closing` is true
 * during that window: render the `-out` animation and make the surface inert, so a second
 * click cannot land on something that is already leaving.
 */
export function usePresence(open: boolean): { mounted: boolean; closing: boolean } {
  const [mounted, setMounted] = useState(open);
  // Opening mounts in the same render; closing waits for the exit to play.
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (open || !mounted) return;
    const timer = window.setTimeout(() => setMounted(false), EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [open, mounted]);

  return { mounted: open || mounted, closing: !open && mounted };
}
