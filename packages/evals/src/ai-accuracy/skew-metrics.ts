/**
 * SKEW-AWARE ERROR STATISTICS for positive, heavy-tailed usage quantities.
 *
 * Pure and deterministic: no clock, no randomness, no I/O. Every function
 * here is a fold over an array of `SkewPoint`s and returns the same value for
 * the same input on every machine.
 *
 * ---------------------------------------------------------------------------
 * WHY THESE, AND NOT A MEAN
 * ---------------------------------------------------------------------------
 *
 * AI token consumption is strictly positive and spans orders of magnitude
 * inside one corpus: a small internal tool burns ~10^8 tokens, a large
 * migration ~10^9, and a runaway agent more than either. Three consequences
 * shape the statistics below.
 *
 * 1. A MEAN absolute percentage error is dominated by whichever fixture had
 *    the smallest actual, because dividing by a small denominator inflates a
 *    modest absolute miss. `mdape` (the MEDIAN of the same ratios) is the
 *    robust reading, and it is the one reported.
 *
 * 2. A median treats a 10^9-token project and a 10^8-token project as one
 *    observation each — so a forecast that is excellent on the many small
 *    projects and terrible on the few large ones still reports a small
 *    median. `wape` (Σ|forecast−actual| / Σactual) weights every token
 *    equally instead of every project equally, so a large project cannot
 *    hide inside a favourable median. WAPE materially above MdAPE is the
 *    SIGNATURE of large projects being forecast worse than small ones, and
 *    the report says so in words rather than leaving the reader to compare
 *    two numbers.
 *
 * 3. On a multiplicative quantity, "2× too high" and "2× too low" are the
 *    same size of mistake, but as percentages they are +100% and −50%.
 *    `medianAbsLogRatioError` = median(|ln(forecast/actual)|) is symmetric
 *    under inversion, and `foldError` = exp(that) restates it in the unit an
 *    engineering leader actually reasons in: "typically wrong by a factor of
 *    1.4×".
 *
 * `withinFold` counts how many forecasts landed inside 1.25×, 1.5× and 2× of
 * the actual — the practical question ("how often is this usable?") that a
 * central-tendency number cannot answer.
 *
 * `medianIntervalWidthRatio` measures the WIDTH of the forecast band
 * (high/low), not its location. A framework that reports interval coverage
 * without interval width can be gamed by widening the band until everything
 * falls inside it; reporting both makes that trade visible.
 *
 * ---------------------------------------------------------------------------
 * GATES
 * ---------------------------------------------------------------------------
 *
 * Every statistic carries its own N, which is NOT always the number of
 * fixtures: MdAPE drops points whose actual is zero (the ratio is undefined),
 * the log-ratio drops points whose forecast or actual is non-positive, and
 * the interval statistics drop points with no forecast range. Each drop is
 * counted and reported rather than silently shrinking a denominator.
 *
 * A statistic that cannot be computed is `null` with a `withheldReason` — the
 * same mechanism the coverage percentage already uses. Never a zero, never a
 * dash. The RATE-style statistics (within-fold percentages) additionally obey
 * the caller's sample gate: a "3 of 4 inside 1.5×" observation is an honest
 * count and a dishonest percentage.
 */

/** One forecast/actual pair, plus the forecast band when the quantity has one. */
export interface SkewPoint {
  /** The expected (point) forecast. */
  forecast: number;
  /** The recorded outcome. */
  actual: number;
  /** Low edge of the forecast band; null when the quantity is a point forecast. */
  low: number | null;
  /** High edge of the forecast band; null when the quantity is a point forecast. */
  high: number | null;
}

/** A statistic that is either computable, or null with the reason it is not. */
export interface GatedStatistic {
  value: number | null;
  /** Points that actually contributed. Never assume it equals the fixture count. */
  n: number;
  /** Non-null exactly when `value` is null. */
  withheldReason: string | null;
}

/** How often the forecast landed inside a multiplicative band of the actual. */
export interface FoldBand {
  /** 1.25, 1.5, 2 — the band edge, as a multiple. */
  fold: number;
  label: string;
  /** COUNT of forecasts inside the band. Always honest. */
  within: number;
  n: number;
  /** Withheld below the caller's rate gate — null, never 0. */
  percentage: number | null;
  withheldReason: string | null;
}

export interface SkewMetrics {
  /** Median absolute percentage error over points with a nonzero actual. */
  mdape: GatedStatistic;
  /** Points dropped from MdAPE/WAPE because their actual was zero or invalid. */
  excludedZeroActual: number;
  /** Σ|forecast−actual| / Σactual — every token weighted equally. */
  wape: GatedStatistic;
  /** median(|ln(forecast/actual)|) — symmetric under inversion. */
  medianAbsLogRatioError: GatedStatistic;
  /** exp(medianAbsLogRatioError) — the same number as a fold ("1.4× out"). */
  foldError: GatedStatistic;
  /** Counts (always) and gated percentages (above the rate gate) per band. */
  withinFold: FoldBand[];
  /** Median forecast-band width as high/low. Null when nothing has a band. */
  medianIntervalWidthRatio: GatedStatistic;
  /** Points dropped from the interval statistics for having no usable band. */
  excludedNoInterval: number;
}

/** The multiplicative bands reported, smallest first. */
export const FOLD_BANDS: readonly number[] = [1.25, 1.5, 2];

export interface SkewMetricOptions {
  /**
   * Samples required before a within-fold COUNT may be rendered as a
   * PERCENTAGE. Supplied by the caller so this module does not own a second
   * copy of the framework's sample gates.
   */
  ratePercentageGate: number;
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function positive(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function withheld(n: number, reason: string): GatedStatistic {
  return { value: null, n, withheldReason: reason };
}

function reported(value: number, n: number): GatedStatistic {
  return { value: round4(value), n, withheldReason: null };
}

/**
 * The ratio a fold band is measured on: how many times out the forecast was,
 * in whichever direction. 2× too high and 2× too low both read as 2.
 */
export function foldRatio(forecast: number, actual: number): number | null {
  if (!positive(actual) || !positive(forecast)) return null;
  const ratio = forecast / actual;
  return ratio >= 1 ? ratio : 1 / ratio;
}

export function computeSkewMetrics(
  points: SkewPoint[],
  options: SkewMetricOptions,
): SkewMetrics {
  // --- MdAPE and WAPE: defined wherever the actual is a positive number. ---
  const scorable = points.filter((p) => positive(p.actual) && Number.isFinite(p.forecast));
  const excludedZeroActual = points.length - scorable.length;

  const mdape =
    scorable.length > 0
      ? reported(
          median(scorable.map((p) => Math.abs(p.forecast - p.actual) / p.actual)),
          scorable.length,
        )
      : withheld(
          0,
          "No point has a positive recorded actual, so an absolute PERCENTAGE error is undefined (division by zero is not an accuracy figure).",
        );

  const wape = (() => {
    if (scorable.length === 0) {
      return withheld(
        0,
        "No point has a positive recorded actual, so the weighted absolute percentage error has no denominator.",
      );
    }
    const absSum = scorable.reduce((sum, p) => sum + Math.abs(p.forecast - p.actual), 0);
    const actualSum = scorable.reduce((sum, p) => sum + p.actual, 0);
    return actualSum > 0
      ? reported(absSum / actualSum, scorable.length)
      : withheld(scorable.length, "Total recorded actual is zero; WAPE has no denominator.");
  })();

  // --- Log-ratio: needs BOTH sides positive. A zero forecast has no log. ---
  const logScorable = points.filter((p) => positive(p.actual) && positive(p.forecast));
  const logRatios = logScorable.map((p) => Math.abs(Math.log(p.forecast / p.actual)));
  const medianLog = logRatios.length > 0 ? median(logRatios) : null;

  const medianAbsLogRatioError =
    medianLog !== null
      ? reported(medianLog, logScorable.length)
      : withheld(
          0,
          "A log-ratio error needs both a positive forecast and a positive actual; no point supplies both.",
        );
  const foldError =
    medianLog !== null
      ? reported(Math.exp(medianLog), logScorable.length)
      : withheld(
          0,
          "Fold error is exp(median absolute log-ratio error) and is withheld for the same reason that statistic is.",
        );

  // --- Within-fold bands: COUNTS always, percentages only above the gate. ---
  const ratios = points
    .map((p) => foldRatio(p.forecast, p.actual))
    .filter((r): r is number => r !== null);
  const withinFold: FoldBand[] = FOLD_BANDS.map((fold) => {
    const within = ratios.filter((r) => r <= fold + 1e-9).length;
    const gateMet = ratios.length >= options.ratePercentageGate;
    return {
      fold,
      label: `within ${fold}x`,
      within,
      n: ratios.length,
      percentage: gateMet && ratios.length > 0 ? round4(within / ratios.length) : null,
      withheldReason: gateMet
        ? null
        : ratios.length === 0
          ? "No point has both a positive forecast and a positive actual, so no fold ratio exists."
          : `${ratios.length} of ${options.ratePercentageGate} outcomes needed before a within-band COUNT becomes a PERCENTAGE.`,
    };
  });

  // --- Interval width: high/low, only where a real band exists. ---
  const banded = points.filter((p) => positive(p.low) && positive(p.high));
  const excludedNoInterval = points.length - banded.length;
  const medianIntervalWidthRatio =
    banded.length > 0
      ? reported(
          median(banded.map((p) => (p.high as number) / (p.low as number))),
          banded.length,
        )
      : withheld(
          0,
          "This quantity is forecast as a point, not a range — there is no low-high band whose width could be measured.",
        );

  return {
    mdape,
    excludedZeroActual,
    wape,
    medianAbsLogRatioError,
    foldError,
    withinFold,
    medianIntervalWidthRatio,
    excludedNoInterval,
  };
}

/**
 * How far WAPE exceeds MdAPE before the report must say, in words, that large
 * projects are being forecast worse than small ones.
 *
 * Expressed in error-percentage POINTS rather than as a relative multiple: at
 * a small MdAPE a relative rule fires on noise (12% vs 10% is a 20% relative
 * gap and nothing at all), while at a large MdAPE it never fires. 5 points of
 * error is the smallest gap that is legible to a reader looking at the two
 * numbers side by side.
 */
export const MATERIAL_WAPE_EXCESS = 0.05;

/** Does the token-weighted error materially exceed the per-project median? */
export function wapeMateriallyExceedsMdape(
  wape: number | null,
  mdape: number | null,
): boolean {
  if (wape === null || mdape === null) return false;
  return wape - mdape > MATERIAL_WAPE_EXCESS;
}
