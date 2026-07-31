import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Legacy light-theme tokens (untouched — used by /tasks, /projects,
        // /programs, /assumptions, /recommendations, /reviews, /reports,
        // /admin/*, /dashboard).
        ink: "#0f172a",
        panel: "#f8fafc",
        accent: "#1d4ed8",

        // New /planning + /account dark theme tokens, ported 1:1 from
        // apps/marketing/tailwind.config.ts so the two design systems stay
        // in sync. See apps/client/STYLE.md.
        gold: "rgb(var(--color-gold) / <alpha-value>)",
        background: "rgb(var(--color-background) / <alpha-value>)",
        surface: "rgb(var(--color-surface) / <alpha-value>)",
        "on-surface": "rgb(var(--color-on-surface) / <alpha-value>)",
        "on-surface-variant": "rgb(var(--color-on-surface-variant) / <alpha-value>)",
        "outline-variant": "rgb(var(--color-outline-variant) / <alpha-value>)",
        "surface-container-high": "rgb(var(--color-surface-container-high) / <alpha-value>)",
        "surface-container-low": "rgb(var(--color-surface-container-low) / <alpha-value>)",
        // Deliberate, restrained addition beyond marketing's palette: a
        // muted/desaturated red for hard error/rejected states on this
        // operational surface. Always paired with text + an icon, never
        // color alone. See apps/client/STYLE.md "Error color" section.
        rose: "rgb(var(--color-rose) / <alpha-value>)",
      },
      // `text-gold` / `text-rose` render with theme-aware ink tokens
      // (darkened for light mode so text meets WCAG 1.4.3 contrast — audit
      // BL-02/BL-15); bg/border/ring utilities keep the accent tokens.
      // Mirrors apps/marketing/tailwind.config.ts.
      textColor: {
        gold: "rgb(var(--color-gold-ink) / <alpha-value>)",
        rose: "rgb(var(--color-rose-ink) / <alpha-value>)",
      },
      spacing: {
        "container-max": "1440px",
        "margin-desktop": "64px",
        "margin-mobile": "20px",
        "stack-sm": "8px",
        "stack-md": "24px",
        "stack-lg": "48px",
        gutter: "24px",
      },
      maxWidth: {
        "container-max": "1440px",
      },
      fontFamily: {
        // NOTE: Tailwind's default `sans`/`display` families are left alone
        // (legacy pages rely on the default sans stack). New planning
        // components reference these fonts through the distinctly-named
        // `font-display`/`font-plan-sans` tokens below instead of
        // overriding `sans`.
        "plan-sans": [
          "var(--font-inter)",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        display: [
          "var(--font-playfair)",
          "Georgia",
          "Times New Roman",
          "serif",
        ],
      },
      fontSize: {
        "label-caps": [
          "12px",
          { lineHeight: "1", letterSpacing: "0.1em", fontWeight: "600" },
        ],
        "body-sm": ["14px", { lineHeight: "1.5", fontWeight: "400" }],
        "body-md": ["16px", { lineHeight: "1.5", fontWeight: "400" }],
        "body-lg": ["18px", { lineHeight: "1.6", fontWeight: "400" }],
        "headline-md": ["24px", { lineHeight: "1.3", fontWeight: "500" }],
        "headline-lg": [
          "32px",
          { lineHeight: "1.2", letterSpacing: "-0.01em", fontWeight: "600" },
        ],
        "headline-xl": [
          "48px",
          { lineHeight: "1.1", letterSpacing: "-0.02em", fontWeight: "700" },
        ],
        "mono-data": [
          "14px",
          { lineHeight: "1", letterSpacing: "0.02em", fontWeight: "500" },
        ],
      },
      // NOTE: we intentionally do NOT override the reserved `DEFAULT`/`lg`/
      // `xl` borderRadius keys the way apps/marketing does — legacy `.card`
      // (globals.css) uses `rounded-xl`, and overriding that key here would
      // silently change its rendered corner radius with no CSS line
      // changed, violating the "legacy pages pixel-identical" requirement.
      // Same token values are exposed under distinct `plan-*` keys instead;
      // new planning components use `rounded-plan`/`rounded-plan-lg`/
      // `rounded-plan-xl`.
      borderRadius: {
        plan: "0.125rem",
        "plan-lg": "0.25rem",
        "plan-xl": "0.5rem",
      },
    },
  },
  plugins: [],
};

export default config;
