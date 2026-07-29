"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";

const nav = [
  { href: "/product", label: "Product" },
  { href: "/sample-analysis", label: "Sample Analysis" },
];

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 50);
    }
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header
      className={`fixed top-0 z-50 flex h-20 w-full items-center justify-between border-b border-outline-variant px-margin-mobile backdrop-blur-md transition-colors md:px-margin-desktop ${
        scrolled ? "bg-surface" : "bg-surface/70"
      }`}
    >
      <div className="mx-auto flex w-full max-w-container-max items-center justify-between gap-stack-sm">
        <div className="flex min-w-0 items-center gap-12">
          <Link
            href="/"
            aria-label="ARCHITECT"
            className="group flex items-center text-on-surface"
          >
            <span
              aria-hidden="true"
              className="inline-block h-6 w-6 shrink-0 bg-gold"
              style={{
                maskImage: "url('/logos/architect-a-mask.png')",
                WebkitMaskImage: "url('/logos/architect-a-mask.png')",
                maskMode: "alpha",
                WebkitMaskRepeat: "no-repeat",
                maskRepeat: "no-repeat",
                WebkitMaskPosition: "center",
                maskPosition: "center",
                WebkitMaskSize: "contain",
                maskSize: "contain",
              }}
            />
            {/* Monogram-only below sm so the 375px header never overflows. */}
            <span
              aria-hidden="true"
              className="hidden text-[28px] font-bold leading-none text-on-surface transition-colors group-hover:text-gold sm:inline-block"
              style={{ fontFamily: '"Times New Roman", Times, serif' }}
            >
              RCHITECT
            </span>
          </Link>
          <nav
            aria-label="Primary"
            className="hidden items-center gap-stack-md md:flex"
          >
            {nav.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="inline-flex items-center py-1.5 font-sans text-label-caps uppercase tracking-widest text-on-surface-variant transition-colors hover:text-gold"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-stack-sm">
          <ThemeToggle />
          <Link
            href="/request-demo"
            className="whitespace-nowrap border border-outline-variant bg-transparent px-3 py-stack-sm font-sans text-label-caps uppercase tracking-widest text-on-surface transition-colors hover:border-gold hover:text-gold md:px-stack-md"
          >
            Request Demo
          </Link>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-10 w-10 shrink-0 items-center justify-center border border-outline-variant text-on-surface transition-colors hover:border-gold hover:text-gold md:hidden"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              width={20}
              height={20}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="square"
              aria-hidden="true"
            >
              {menuOpen ? (
                <>
                  <path d="M6 6l12 12" />
                  <path d="M18 6 6 18" />
                </>
              ) : (
                <>
                  <path d="M4 7h16" />
                  <path d="M4 12h16" />
                  <path d="M4 17h16" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>
      {/* Always in the DOM (hidden when closed) so aria-controls resolves. */}
      <nav
        id="mobile-nav"
        aria-label="Menu"
        hidden={!menuOpen}
        className="absolute inset-x-0 top-20 border-b border-outline-variant bg-surface md:hidden"
      >
        <ul>
          {nav.map((item) => (
            <li key={item.label} className="border-t border-outline-variant">
              <Link
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="block px-margin-mobile py-4 font-sans text-label-caps uppercase tracking-widest text-on-surface-variant transition-colors hover:text-gold"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
