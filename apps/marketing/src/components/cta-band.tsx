import Link from "next/link";

export function CtaBand({
  title = "See how structured decision support works",
  body = "Try an illustrative sample analysis, or request a demo of the authenticated client platform.",
}: {
  title?: string;
  body?: string;
}) {
  return (
    <section className="section">
      <div className="container-page">
        <div className="rounded-3xl bg-brand-950 px-6 py-10 text-white shadow-soft sm:px-10">
          <h2 className="max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
            {title}
          </h2>
          <p className="mt-3 max-w-2xl text-brand-100">{body}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/sample-analysis"
              className="inline-flex rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-brand-950 hover:bg-brand-50"
            >
              Try sample analysis
            </Link>
            <Link
              href="/request-demo"
              className="inline-flex rounded-lg border border-white/30 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              Request demo
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
