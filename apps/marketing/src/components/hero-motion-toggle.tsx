"use client";

import { useEffect, useState } from "react";

/**
 * Pause/resume control for the hero's auto-playing motion (WCAG 2.2.2):
 * toggles `data-hero-motion="paused"` on <html>, which pauses the
 * "absorb" gradient headline (globals.css) and stops the AbsorptionFlow
 * canvas loop (it observes the same attribute). Hidden under
 * `prefers-reduced-motion: reduce`, where no hero motion runs at all.
 */
export function HeroMotionToggle() {
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(query.matches);
    const onChange = (event: MediaQueryListEvent) =>
      setReducedMotion(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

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

  if (reducedMotion) return null;

  return (
    <button
      type="button"
      aria-pressed={paused}
      onClick={toggle}
      className="mt-stack-md inline-flex items-center py-1.5 font-sans text-label-caps uppercase tracking-widest text-on-surface-variant transition-colors hover:text-gold"
    >
      {paused ? "Play animation" : "Pause animation"}
    </button>
  );
}
