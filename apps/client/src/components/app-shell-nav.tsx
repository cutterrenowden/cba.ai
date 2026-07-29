"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavLink = {
  href: string;
  label: string;
  match: string[];
};

function isActive(pathname: string, link: NavLink): boolean {
  return link.match.some((prefix) =>
    prefix === link.href ? pathname === prefix : pathname.startsWith(prefix),
  );
}

export function AppShellNav({ links }: { links: NavLink[] }) {
  const pathname = usePathname();

  return (
    // flex-wrap matters below ~400px: five links plus the header's own padding
    // are wider than the viewport, and flex items will not shrink under their
    // content width, so without wrapping the nav pushes the whole document
    // into a horizontal scroll on every page.
    <nav
      aria-label="Primary"
      className="order-3 flex w-full flex-wrap items-center gap-x-1 gap-y-1 sm:order-none sm:w-auto"
    >
      {links.map((link) => {
        const active = isActive(pathname, link);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-plan border-b-2 px-2 py-1.5 font-plan-sans text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
              active
                ? "border-gold text-gold"
                : "border-transparent text-on-surface-variant hover:border-outline-variant hover:text-on-surface active:bg-surface-container-low"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
