import type { ReactNode } from "react";

/**
 * Top-of-page header for every /planning/** (and /account) page. Mirrors
 * apps/marketing's PageHeader pattern (see apps/marketing/src/components/
 * marketing/page-header.tsx) — eyebrow, display headline, short description.
 */
export function PlanningPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="border-b border-outline-variant bg-background pb-stack-md pt-stack-md">
      <div className="flex flex-col gap-stack-sm md:flex-row md:items-end md:justify-between">
        <div>
          {eyebrow ? (
            <p className="font-plan-sans text-label-caps uppercase tracking-widest text-gold">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="mt-2 font-display text-headline-lg text-on-surface">
            {title}
          </h1>
          {description ? (
            <p className="mt-2 max-w-2xl font-plan-sans text-body-sm text-on-surface-variant">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 items-center gap-stack-sm">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}
