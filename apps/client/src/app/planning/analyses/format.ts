/**
 * Small formatting helpers shared by the analyses list, composer, and
 * detail pages. Deliberately dependency-free (no Intl locale config beyond
 * the default) to keep server/client rendering identical.
 */

export function formatUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatWeeks(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return `${rounded}w`;
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatPct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

// NOTE: the former formatAnalysisStatus helper was removed with audit
// BL-07: raw run status is no longer shown beside the review decision.
// Surfaces render the single derived lifecycle status from
// "@/lib/analysis-lifecycle" instead.
