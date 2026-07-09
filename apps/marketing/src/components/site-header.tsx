"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const nav = [
  { href: "/product", label: "Models" },
  { href: "/product", label: "Integrations" },
  { href: "/use-cases", label: "Case Studies" },
];

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 50);
    }
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 z-50 flex h-20 w-full items-center justify-between border-b border-outline-variant px-margin-mobile backdrop-blur-md transition-colors md:px-margin-desktop ${
        scrolled ? "bg-black" : "bg-black/40"
      }`}
    >
      <div className="mx-auto flex w-full max-w-container-max items-center justify-between">
        <div className="flex items-center gap-12">
          <Link
            href="/"
            className="font-display text-headline-md font-bold tracking-tighter text-white"
          >
            ARCHITECT
          </Link>
          <nav
            aria-label="Primary"
            className="hidden items-center gap-stack-md md:flex"
          >
            {nav.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant transition-colors hover:text-gold"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <Link
          href="/request-demo"
          className="border border-white/20 bg-transparent px-stack-md py-stack-sm font-sans text-label-caps uppercase tracking-widest transition-colors hover:border-gold"
        >
          Request Access
        </Link>
      </div>
    </header>
  );
}
