"use client";

import { useEffect, useState } from "react";

/**
 * Completion feedback for a recompute (audit BL-13). The recompute action
 * redirects to the new version's page with `?recomputed=1`; when that
 * marker is present this component moves focus to the lineage banner
 * region (`id="recomputed"`, rendered by the page with tabIndex={-1}) so
 * keyboard users land in the result rather than at a scrolled-to-top
 * `<body>`, announces the update through a polite live region, and cleans
 * the marker from the URL. Ordinary visits render nothing observable.
 */
export function RecomputeArrival({ active }: { active: boolean }) {
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    if (!active) return;
    const target = document.getElementById("recomputed");
    target?.focus();
    // Set after mount so the live region observes a mutation and announces.
    setAnnouncement("Analysis updated — recomputed version loaded.");
    // Drop the one-shot marker so reload/back does not re-announce.
    const url = new URL(window.location.href);
    url.searchParams.delete("recomputed");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }, [active]);

  return (
    <p aria-live="polite" className="sr-only">
      {announcement}
    </p>
  );
}
