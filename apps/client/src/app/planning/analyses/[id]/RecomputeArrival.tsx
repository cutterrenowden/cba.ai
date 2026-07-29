"use client";

import { useEffect, useState } from "react";

/**
 * Completion feedback for a recompute (audit BL-13). The recompute action
 * redirects to the new version's page with the `#recomputed` fragment;
 * on arrival this component moves focus to the lineage banner region
 * (`id="recomputed"`, rendered by the page with tabIndex={-1}) so keyboard
 * users land in the result rather than at a scrolled-to-top `<body>`, and
 * announces the update through a polite live region. Ordinary visits
 * (no fragment) render nothing observable.
 */
export function RecomputeArrival() {
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    if (window.location.hash !== "#recomputed") return;
    const target = document.getElementById("recomputed");
    target?.focus();
    // Set after mount so the live region observes a mutation and announces.
    setAnnouncement("Analysis updated — recomputed version loaded.");
  }, []);

  return (
    <p aria-live="polite" className="sr-only">
      {announcement}
    </p>
  );
}
