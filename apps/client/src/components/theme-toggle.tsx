"use client";

import type { CSSProperties } from "react";
import { useEffect, useState } from "react";

import {
  applyTheme,
  getCurrentTheme,
  getPreferredTheme,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "@/lib/theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemePreference>("dark");

  useEffect(() => {
    const sync = () => setTheme(getCurrentTheme());
    sync();

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onMediaChange = () => {
      if (window.localStorage.getItem(THEME_STORAGE_KEY)) return;
      const next = getPreferredTheme();
      applyTheme(next);
      setTheme(next);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) sync();
    };

    media.addEventListener("change", onMediaChange);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", onMediaChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const nextTheme: ThemePreference = theme === "dark" ? "light" : "dark";

  function toggleTheme() {
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    applyTheme(nextTheme);
    setTheme(nextTheme);
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={theme === "dark"}
      aria-label={`Switch to ${nextTheme} mode`}
      title={`Switch to ${nextTheme} mode`}
      onClick={toggleTheme}
      className="relative inline-flex h-8 w-16 items-center rounded-full border border-outline-variant bg-surface-container-low p-1 text-on-surface transition-colors hover:border-gold focus:outline-none focus:ring-2 focus:ring-gold/40"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-2 block h-4 w-4 bg-current"
        style={iconMask("/icons/sun.png")}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2 block h-4 w-4 bg-current"
        style={iconMask("/icons/moon.png")}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none h-6 w-6 rounded-full bg-gold shadow-sm transition-transform duration-200 ${
          theme === "dark" ? "translate-x-8" : "translate-x-0"
        }`}
      >
        <span
          className="mx-auto mt-1 block h-4 w-4 bg-black"
          style={iconMask(theme === "dark" ? "/icons/moon.png" : "/icons/sun.png")}
        />
      </span>
    </button>
  );
}

function iconMask(url: string): CSSProperties {
  return {
    maskImage: `url(${url})`,
    WebkitMaskImage: `url(${url})`,
    maskPosition: "center",
    WebkitMaskPosition: "center",
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskSize: "contain",
    WebkitMaskSize: "contain",
  };
}
