"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Top-of-window progress bar shown while a link navigation is in flight.
 *
 * A route segment's own `loading.tsx` cannot cover the whole wait: the router
 * has to fetch (and, under `next dev`, compile) that segment before the
 * boundary can paint at all, which is why a first visit to an uncompiled route
 * looks frozen for several seconds. This lives in the root layout, which is
 * always already loaded, so it can react to the click itself.
 *
 * Appearance is delayed slightly so that the many navigations that resolve in
 * a few milliseconds do not flash a bar.
 */
const SHOW_AFTER_MS = 120;

function isPlainLeftClick(event: MouseEvent): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    !event.defaultPrevented
  );
}

/** The path this click will navigate to, or null when it is not an in-app nav. */
function targetPath(event: MouseEvent, currentPath: string): string | null {
  if (!isPlainLeftClick(event)) return null;

  const anchor = (event.target as Element | null)?.closest?.("a");
  if (!anchor) return null;

  const href = anchor.getAttribute("href");
  if (!href || anchor.hasAttribute("download")) return null;

  const target = anchor.getAttribute("target");
  if (target && target !== "_self") return null;

  let url: URL;
  try {
    url = new URL(href, window.location.href);
  } catch {
    return null;
  }

  if (url.origin !== window.location.origin) return null;
  // Same page (or a pure hash change): the router will not swap the segment.
  if (url.pathname === currentPath) return null;

  return url.pathname;
}

export function NavigationProgress() {
  const pathname = usePathname();
  const [pending, setPending] = useState(false);
  const showTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearShowTimer = () => {
    if (showTimer.current !== null) {
      clearTimeout(showTimer.current);
      showTimer.current = null;
    }
  };

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (targetPath(event, window.location.pathname) === null) return;
      clearShowTimer();
      showTimer.current = setTimeout(() => setPending(true), SHOW_AFTER_MS);
    };

    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      clearShowTimer();
    };
  }, []);

  // The destination has rendered; whatever was in flight is done.
  useEffect(() => {
    clearShowTimer();
    setPending(false);
  }, [pathname]);

  return (
    <>
      <div
        aria-hidden="true"
        data-testid="navigation-progress"
        data-pending={pending ? "true" : "false"}
        className={`pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 bg-gold transition-opacity duration-150 ${
          pending ? "animate-pulse opacity-100" : "opacity-0"
        }`}
      />
      <span role="status" aria-live="polite" className="sr-only">
        {pending ? "Loading page" : ""}
      </span>
    </>
  );
}
