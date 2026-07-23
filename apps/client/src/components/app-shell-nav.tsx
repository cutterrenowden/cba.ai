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
    <nav
      aria-label="Primary"
      className="flex flex-wrap items-center gap-x-2 gap-y-2"
    >
      {links.map((link) => {
        const active = isActive(pathname, link);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-plan px-3 py-2 font-plan-sans text-sm transition-colors ${
              active
                ? "bg-surface-container-low text-gold ring-1 ring-outline-variant"
                : "text-on-surface hover:bg-surface-container-low hover:text-gold"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
