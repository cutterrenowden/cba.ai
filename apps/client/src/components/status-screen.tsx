import type { ReactNode } from "react";

/**
 * Full-page branded screen for states rendered outside the authenticated
 * shell: not-found and error boundaries. Those states cannot rely on
 * `AppShell` because they may render before (or instead of) a session being
 * resolved, so this carries the black/gold identity on its own.
 */
export function StatusScreen({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background px-4 text-on-surface">
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center focus:outline-none"
      >
        <p className="text-center font-display text-3xl tracking-wide text-on-surface">
          ARCHITECT
        </p>

        <div className="mt-stack-md rounded-plan-lg border border-outline-variant bg-surface p-stack-md text-center">
          <p className="font-plan-sans text-label-caps uppercase tracking-widest text-gold">
            {eyebrow}
          </p>
          <h1 className="mt-2 font-display text-headline-md text-on-surface">
            {title}
          </h1>
          <p className="mx-auto mt-stack-sm max-w-sm font-plan-sans text-body-sm text-on-surface-variant">
            {description}
          </p>
          {children ? (
            <div className="mt-stack-md flex flex-col justify-center gap-3 sm:flex-row">
              {children}
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}

export const statusPrimaryAction =
  "rounded-plan bg-gold px-6 py-2 font-plan-sans text-label-caps font-bold uppercase tracking-widest text-black transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

export const statusSecondaryAction =
  "rounded-plan border border-outline-variant px-6 py-2 font-plan-sans text-label-caps uppercase tracking-widest text-on-surface transition-colors hover:border-gold hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface";
