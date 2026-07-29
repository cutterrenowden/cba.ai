import Link from "next/link";

const footerNav = [
  { href: "/product", label: "Product" },
  { href: "/sample-analysis", label: "Sample analysis" },
  { href: "/methodology", label: "Methodology" },
  { href: "/safety", label: "Trust controls" },
];

export function SiteFooter() {
  return (
    <footer className="w-full border-t border-outline-variant bg-background pb-stack-lg pt-24">
      <div className="container-page">
        <div className="flex flex-col items-center justify-between gap-stack-md md:flex-row">
          <div className="flex flex-col items-center gap-stack-sm md:items-start">
            <span className="font-sans text-label-caps font-bold uppercase tracking-widest text-on-surface">
              ARCHITECT
            </span>
            <p className="font-sans text-body-sm text-on-surface-variant">
              © {new Date().getFullYear()} ARCHITECT. ALL RIGHTS RESERVED.
            </p>
          </div>
          <nav
            aria-label="Footer"
            className="flex flex-wrap justify-center gap-stack-md"
          >
            {footerNav.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="inline-flex items-center py-1.5 font-sans text-label-caps uppercase tracking-widest text-on-surface-variant underline underline-offset-4 transition-colors hover:text-on-surface"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="mt-stack-md max-w-3xl font-sans text-xs leading-relaxed text-on-surface-variant">
          ARCHITECT provides product information and planning analysis, not
          legal, financial, tax, or employment advice. Review important
          decisions with qualified counsel.{" "}
          <Link
            href="/legal"
            className="text-gold underline underline-offset-4 hover:text-on-surface"
          >
            Legal notice
          </Link>
          .
        </p>
      </div>
    </footer>
  );
}
