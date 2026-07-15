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

const STATUS_LABEL: Record<string, string> = {
  complete: "Complete",
  review_required: "Review required",
  failed: "Failed",
};

export function formatAnalysisStatus(status: string): string {
  return STATUS_LABEL[status] ?? status;
}
