import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="container-page grid gap-8 py-12 md:grid-cols-3">
        <div>
          <div className="font-semibold text-slate-900">CBA Decision Support</div>
          <p className="mt-2 text-sm text-slate-600">
            Advisory software for comparing intern, employee, contractor, AI,
            hybrid, defer, and do-not-perform options. Not an automated hiring
            system.
          </p>
        </div>
        <div>
          <div className="text-sm font-semibold text-slate-900">Explore</div>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>
              <Link href="/product">Product</Link>
            </li>
            <li>
              <Link href="/use-cases">Use cases</Link>
            </li>
            <li>
              <Link href="/safety">Safety & compliance</Link>
            </li>
            <li>
              <Link href="/sample-analysis">Sample analysis</Link>
            </li>
          </ul>
        </div>
        <div>
          <div className="text-sm font-semibold text-slate-900">Important</div>
          <p className="mt-3 text-sm text-slate-600">
            Decision support only. Human review is required for
            employment-affecting outputs. Legal review is required before
            deployment. This site is not legal advice.
          </p>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-500">
        Placeholder marketing copy — edit before public launch.
      </div>
    </footer>
  );
}
