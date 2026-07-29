import Link from "next/link";

// Route title (audit BL-32): suffixed by the root layout template.
export const metadata = { title: "Legal notice" };

const items = [
  {
    title: "Planning analysis",
    body: "ARCHITECT compares routes for work planning. It does not replace professional judgment.",
  },
  {
    title: "No professional advice",
    body: "The product does not provide legal, financial, tax, accounting, employment, or compliance advice.",
  },
  {
    title: "Your responsibility",
    body: "Your organization is responsible for decisions, policies, data inputs, and use of exported reports.",
  },
  {
    title: "Talk to counsel",
    body: "Review important staffing, financial, employment, and compliance decisions with qualified professionals.",
  },
];

export default function LegalNoticePage() {
  return (
    <div className="min-h-screen bg-background px-4 py-stack-lg text-on-surface">
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-3xl focus:outline-none">
        <Link
          href="/dashboard"
          className="font-plan-sans text-body-sm text-gold underline-offset-4 hover:underline"
        >
          Back to ARCHITECT
        </Link>
        <header className="mt-stack-md border-b border-outline-variant pb-stack-md">
          <p className="font-plan-sans text-label-caps uppercase tracking-widest text-gold">
            Legal
          </p>
          <h1 className="mt-2 font-display text-headline-lg">
            Legal notice
          </h1>
          <p className="mt-2 font-plan-sans text-body-md text-on-surface-variant">
            A short notice for using ARCHITECT in real planning workflows.
          </p>
        </header>

        <section className="mt-stack-md grid gap-stack-sm">
          {items.map((item) => (
            <article
              key={item.title}
              className="rounded-plan-lg border border-outline-variant bg-surface p-stack-md"
            >
              <h2 className="font-display text-headline-md">{item.title}</h2>
              <p className="mt-2 font-plan-sans text-body-sm text-on-surface-variant">
                {item.body}
              </p>
            </article>
          ))}
        </section>

        <p className="mt-stack-md font-plan-sans text-body-sm text-on-surface-variant">
          This notice is informational. It may need adjustment for your company,
          jurisdiction, contracts, and deployment model.
        </p>
      </main>
    </div>
  );
}
