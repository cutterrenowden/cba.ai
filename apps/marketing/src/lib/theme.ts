export const THEME_STORAGE_KEY = "architect-theme";
export type ThemePreference = "light" | "dark";

export const THEME_TRANSITION_MS = 250;
export const THEME_TRANSITION_CLASS = "theme-transitioning";

export const themeInitScript = `
(function () {
  try {
    var key = "architect-theme";
    var stored = window.localStorage.getItem(key);
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var theme = stored === "light" || stored === "dark" ? stored : prefersDark ? "dark" : "light";
    var root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.dataset.theme = theme;
  } catch (_) {
    document.documentElement.classList.remove("dark");
    document.documentElement.dataset.theme = "light";
  }
})();
`;

let themeTransitionTimeout: ReturnType<typeof setTimeout> | undefined;

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark";
}

export function getPreferredTheme(): ThemePreference {
  if (typeof window === "undefined") return "dark";
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (isThemePreference(stored)) return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function getCurrentTheme(): ThemePreference {
  if (typeof document === "undefined") return "dark";
  const current = document.documentElement.dataset.theme;
  return isThemePreference(current) ? current : getPreferredTheme();
}

export function applyTheme(theme: ThemePreference) {
  const root = document.documentElement;
  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (themeTransitionTimeout !== undefined) {
    clearTimeout(themeTransitionTimeout);
    themeTransitionTimeout = undefined;
  }

  if (!reduceMotion) {
    root.classList.add(THEME_TRANSITION_CLASS);
    // Force a style flush so the upcoming token change animates from the
    // previous computed colors instead of batching with the class add.
    void root.offsetHeight;
    themeTransitionTimeout = setTimeout(() => {
      root.classList.remove(THEME_TRANSITION_CLASS);
      themeTransitionTimeout = undefined;
    }, THEME_TRANSITION_MS);
  } else {
    root.classList.remove(THEME_TRANSITION_CLASS);
  }

  root.classList.toggle("dark", theme === "dark");
  root.dataset.theme = theme;
}
