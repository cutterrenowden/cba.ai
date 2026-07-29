import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { NavigationProgress } from "@/components/navigation-progress";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  // Per-route titles (audit BL-32 / WCAG 2.4.2): every route exports a
  // plain `metadata.title` (or generateMetadata for dynamic goals) that
  // this template suffixes, so each page announces where the user is.
  title: {
    default: "ARCHITECT",
    template: "%s | ARCHITECT",
  },
  description:
    "ARCHITECT compares AI, team, and hybrid routes for project staffing.",
};

// Fonts for the new /planning + /account dark design system (mirrors
// apps/marketing's loading pattern). Exposed as CSS variables only; the
// existing default Tailwind `sans` stack used by legacy pages is untouched.
// New planning components opt in via the `font-plan-sans`/`font-display`
// Tailwind tokens (see tailwind.config.ts) instead.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* First tabbable element on every page (WCAG 2.4.1 — audit BL-45).
            Each page's shell renders <main id="main-content" tabIndex={-1}>. */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:border focus:border-gold focus:bg-surface focus:px-4 focus:py-3 focus:font-plan-sans focus:text-label-caps focus:uppercase focus:tracking-widest focus:text-on-surface"
        >
          Skip to content
        </a>
        <NavigationProgress />
        {children}
      </body>
    </html>
  );
}
