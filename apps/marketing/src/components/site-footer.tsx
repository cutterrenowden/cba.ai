import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="w-full border-t border-outline-variant bg-black py-stack-lg">
      <div className="container-page flex flex-col items-center justify-between gap-stack-md md:flex-row">
        <div className="flex flex-col items-center gap-stack-sm md:items-start">
          <span className="font-sans text-label-caps font-bold uppercase tracking-widest text-on-surface">
            ARCHITECT
          </span>
          <p className="font-sans text-body-sm text-on-surface-variant">
            © {new Date().getFullYear()} THE SILENT ARCHITECT. ALL RIGHTS
            RESERVED.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-stack-md">
          <Link
            href="/safety"
            className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant transition-colors hover:text-on-surface"
          >
            Legal
          </Link>
          <Link
            href="/safety"
            className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant transition-colors hover:text-on-surface"
          >
            Privacy
          </Link>
          <Link
            href="/request-demo"
            className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant transition-colors hover:text-on-surface"
          >
            Contact
          </Link>
          <Link
            href="/product"
            className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant transition-colors hover:text-on-surface"
          >
            Product
          </Link>
          <Link
            href="/sample-analysis"
            className="font-sans text-label-caps uppercase tracking-widest text-on-surface-variant transition-colors hover:text-on-surface"
          >
            Sample
          </Link>
        </div>
      </div>
    </footer>
  );
}
