"use client";

import { useEffect, useState } from "react";

/**
 * Pause/resume control for the hero's auto-playing motion (WCAG 2.2.2):
 * toggles `data-hero-motion="paused"` on <html>, which pauses the
 * "absorb" gradient headline (globals.css) and stops the AbsorptionFlow
 * canvas loop (it observes the same attribute).
 *
 * Rendered server-side and hidden with the CSS `motion-reduce` media
 * variant rather than a post-hydration `matchMedia` check (audit
 * 08-performance-motion-11): the old client-only mount added the button
 * after hydration, growing the hero column and shifting the whole page on
 * every home load (CLS 0.0005 → 0.0066). With SSR the slot exists from the
 * first paint, and reduced-motion users — for whom no hero motion runs at
 * all — never see the control, exactly as before.
 */
export function HeroMotionToggle() {
  const [paused, setPaused] = useState(false);

  // Clear the attribute when the hero unmounts so other routes never
  // inherit a stale paused state.
  useEffect(() => {
    return () => {
      delete document.documentElement.dataset.heroMotion;
    };
  }, []);

  function toggle() {
    const next = !paused;
    if (next) {
      document.documentElement.dataset.heroMotion = "paused";
    } else {
      delete document.documentElement.dataset.heroMotion;
    }
    setPaused(next);
  }

  return (
    <button
      type="button"
      aria-pressed={paused}
      onClick={toggle}
      className="mt-stack-md inline-flex items-center py-1.5 font-sans text-label-caps uppercase tracking-widest text-on-surface-variant transition-colors hover:text-gold motion-reduce:hidden"
    >
      {paused ? "Play animation" : "Pause animation"}
    </button>
  );
}
