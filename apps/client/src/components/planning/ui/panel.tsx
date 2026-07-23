import type { ReactNode } from "react";
import { LockIcon } from "./icons";

/**
 * Black/gold equivalent of @cba/ui's `Panel`. Mirrors apps/marketing's
 * `Card` (border-outline-variant bg-surface, no drop shadow, tight radius).
 * Deliberately does not import @cba/ui — see apps/client/STYLE.md.
 */
export function Panel({
  title,
  children,
  className = "",
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-plan-lg border border-outline-variant bg-surface p-stack-md ${className}`}
    >
      {title ? (
        <h2 className="mb-stack-sm font-display text-headline-md text-on-surface">
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}

/**
 * Small stat block. Mirrors marketing's card styling; used for at-a-glance
 * numbers (e.g. capacity utilization, pending review count).
 */
export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-plan-lg border border-outline-variant bg-surface p-stack-md">
      <p className="font-plan-sans text-label-caps uppercase tracking-widest text-on-surface-variant">
        {label}
      </p>
      <p className="mt-stack-sm font-display text-headline-lg text-on-surface">
        {value}
      </p>
      {hint ? (
        <p className="mt-1 font-plan-sans text-body-sm text-on-surface-variant">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Neutral, centered, minimal empty state per marketing's restrained style.
 */
export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="rounded-plan-lg border border-dashed border-outline-variant bg-surface px-stack-md py-stack-lg text-center">
      <p className="font-display text-headline-md text-on-surface">{title}</p>
      {description ? (
        <p className="mx-auto mt-stack-sm max-w-md font-plan-sans text-body-sm text-on-surface-variant">
          {description}
        </p>
      ) : null}
      {actionHref && actionLabel ? (
        <a
          href={actionHref}
          className="mt-stack-md inline-flex items-center justify-center rounded-plan bg-gold px-6 py-2 font-plan-sans text-label-caps uppercase tracking-widest text-black transition-colors hover:bg-white"
        >
          {actionLabel}
        </a>
      ) : null}
    </div>
  );
}

/**
 * Shown when a page-level RBAC check fails. No hard 404 — explains the
 * restriction in place.
 */
export function PermissionDenied({
  title = "Access restricted",
  description = "Your role does not have permission to view this page. Contact an administrator if you believe this is incorrect.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="rounded-plan-lg border border-outline-variant bg-surface px-stack-md py-stack-lg text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant text-on-surface-variant">
        <LockIcon className="h-5 w-5" />
      </div>
      <p className="mt-stack-sm font-display text-headline-md text-on-surface">
        {title}
      </p>
      <p className="mx-auto mt-2 max-w-md font-plan-sans text-body-sm text-on-surface-variant">
        {description}
      </p>
    </div>
  );
}
