import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "CBA Decision Support",
  description:
    "Intern-vs-AI cost-benefit decision support. Advisory only; human review required.",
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
        {children}
      </body>
    </html>
  );
}
