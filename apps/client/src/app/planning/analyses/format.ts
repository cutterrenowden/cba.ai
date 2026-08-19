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

// ---------------------------------------------------------------------------
// Readable working time (pass 3). ONE conversion rule everywhere: a week is
// 5 working days; decimals round HALF-UP to whole working days ONCE, and
// weeks/days re-derive from that day count — never from the raw decimal a
// second time. Decimal weeks ("3.82w") remain only in collapsed advanced
// evidence (formatWeeks above).
// ---------------------------------------------------------------------------

export function workingDaysFromWeeks(weeks: number): number {
  return Math.round(weeks * 5);
}

function workingParts(weeks: number): { w: number; d: number; totalDays: number } {
  const totalDays = workingDaysFromWeeks(weeks);
  return { w: Math.floor(totalDays / 5), d: totalDays % 5, totalDays };
}

/** "3 weeks and 4 working days" / "4 working days" / "3 weeks". */
export function formatWorkingDuration(weeks: number): string {
  const { w, d, totalDays } = workingParts(weeks);
  if (totalDays === 0) return "less than 1 working day";
  const weekPart = w > 0 ? `${w} ${w === 1 ? "week" : "weeks"}` : "";
  const dayPart = d > 0 ? `${d} working ${d === 1 ? "day" : "days"}` : "";
  return weekPart && dayPart ? `${weekPart} and ${dayPart}` : weekPart || dayPart;
}

/** Compact form for bar captions and range sub-lines: "3w 4d" / "4d" / "3w". */
export function formatWorkingCompact(weeks: number): string {
  const { w, d, totalDays } = workingParts(weeks);
  if (totalDays === 0) return "<1d";
  if (w > 0 && d > 0) return `${w}w ${d}d`;
  return w > 0 ? `${w}w` : `${d}d`;
}

/** "about 3 weeks and 4 working days (3 weeks to 5 weeks and 1 working day)". */
export function formatWorkingDurationRange(
  optimistic: number,
  expected: number,
  pessimistic: number,
): string {
  return `about ${formatWorkingDuration(expected)} (${formatWorkingDuration(optimistic)} to ${formatWorkingDuration(pessimistic)})`;
}

/** Delta prose for late/under wording: "about 2 weeks and 1 working day". */
export function formatWorkingDelta(weeks: number): string {
  return `about ${formatWorkingDuration(weeks)}`;
}

/**
 * Rewrites DECIMAL week mentions inside engine prose ("11.65 weeks",
 * "4.61w") into working-duration prose. Integer mentions ("10-week
 * deadline", "12 weeks") are already readable and stay untouched.
 */
export function humanizeWeekMentions(text: string): string {
  return text.replace(/\b(\d+\.\d+)\s*(?:weeks?|w)\b/g, (_match, num: string) =>
    formatWorkingDuration(Number(num)),
  );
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
