import Link from "next/link";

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
          {/* Also the nav fallback on small screens, where the header hides
              its links. */}
          <div className="flex flex-wrap justify-center gap-stack-md">
            {[
              ["/product", "Product"],
              ["/sample-analysis", "Sample analysis"],
              ["/methodology", "Methodology"],
              ["/safety", "Trust controls"],
              ["/request-demo", "Request demo"],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant transition-colors hover:text-on-surface"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
        <p className="mt-stack-md max-w-3xl font-sans text-xs leading-relaxed text-on-surface-variant">
          ARCHITECT provides product information and planning analysis, not
          legal, financial, tax, or employment advice. Review important
          decisions with qualified counsel.{" "}
          <Link
            href="/legal"
            className="text-gold underline-offset-4 hover:underline"
          >
            Legal notice
          </Link>
          .
        </p>
      </div>
    </footer>
  );
}
