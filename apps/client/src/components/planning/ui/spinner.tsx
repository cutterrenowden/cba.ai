"use client";

import { useEffect, useState } from "react";
import { DotIcon } from "./icons";

/**
 * Small inline spinner. Respects prefers-reduced-motion: shows a static dot
 * glyph instead of a spinning animation when the user has that preference
 * set. Needs "use client" for the useEffect/matchMedia check.
 */
export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(query.matches);
    const listener = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  }, []);

  if (reducedMotion) {
    return (
      <span role="status" aria-label="Loading">
        <DotIcon className={className} />
      </span>
    );
  }

  return (
    <svg
      className={`animate-spin ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      role="status"
      aria-label="Loading"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeOpacity="0.25"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
