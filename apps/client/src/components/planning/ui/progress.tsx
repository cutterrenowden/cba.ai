/**
 * Simple determinate progress bar. Gold fill on a surface-container-high
 * track by default; `rose` variant for error/at-risk progress (e.g. usage
 * approaching a hard limit).
 *
 * `label` is the progressbar's accessible name (audit BL-30 / WCAG 4.1.2):
 * every caller should say what the bar measures ("Coding agents
 * utilization", "Context completeness", …).
 */
export function ProgressBar({
  value,
  variant = "gold",
  label,
}: {
  /** 0-1. */
  value: number;
  variant?: "gold" | "rose";
  /** Accessible name for the progressbar. */
  label?: string;
}) {
  const pct = Math.min(1, Math.max(0, value)) * 100;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 w-full overflow-hidden rounded-plan bg-surface-container-high"
    >
      <div
        className={`h-full transition-[width] ${variant === "gold" ? "bg-gold" : "bg-rose"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/**
 * Horizontal range/triplet visualization for an optimistic/expected/
 * pessimistic cost or duration range: a shaded bar from optimistic to
 * pessimistic with a marker + label at "expected". Usable for both currency
 * and duration values via the `format` prop.
 */
export function TripletBar({
  optimistic,
  expected,
  pessimistic,
  format = (n: number) => String(n),
}: {
  optimistic: number;
  expected: number;
  pessimistic: number;
  format?: (n: number) => string;
}) {
  const span = pessimistic - optimistic;
  const fraction = span > 0 ? (expected - optimistic) / span : 0.5;
  const markerPct = Math.min(100, Math.max(0, fraction * 100));

  return (
    <div className="w-full">
      <div className="relative h-2 rounded-plan bg-surface-container-high">
        <div className="absolute inset-0 rounded-plan bg-gold/20" aria-hidden="true" />
        <div
          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-black bg-gold"
          style={{ left: `${markerPct}%` }}
          aria-hidden="true"
        />
      </div>
      <div className="relative mt-2 h-4 font-plan-sans text-body-sm text-on-surface-variant">
        <span className="absolute left-0">{format(optimistic)}</span>
        <span
          className="absolute -translate-x-1/2 font-semibold text-on-surface"
          style={{ left: `${markerPct}%` }}
        >
          {format(expected)}
        </span>
        <span className="absolute right-0">{format(pessimistic)}</span>
      </div>
    </div>
  );
}
