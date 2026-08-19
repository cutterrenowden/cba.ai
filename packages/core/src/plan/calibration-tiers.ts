/**
 * Evidence tiers: how a benchmark becomes a measurement, and what it is
 * allowed to be called on the way.
 *
 * THE PROBLEM THIS SOLVES
 *
 * `deriveAiCalibrationFromOutcomes` already turns recorded outcomes into a
 * measured burn rate, gates it on a minimum sample count, and refuses
 * implausible values. What it cannot do is say WHICH KIND of evidence a number
 * rests on, and that distinction is the whole of the honesty problem:
 * "measured on your last four projects" and "an engine default that applies to
 * everyone" are both single numbers, and a surface that renders them
 * identically is lying by omission.
 *
 * It also cannot express confidence in the number's WIDTH. Three observations
 * and thirty observations produce the same median and deserve very different
 * ranges, and a forecast whose interval does not widen when the evidence thins
 * is a forecast that will be confidently wrong.
 *
 * WHAT THIS ADDS
 *
 * A tier, a sample count, a recency window, and a range that widens as the
 * evidence weakens — attached to every calibrated value, so a driver can carry
 * its own standing rather than a caller having to remember it.
 *
 * THREE RULES THAT KEEP IT HONEST
 *
 * 1. NEVER CLAIM COMPANY HISTORY WITHOUT COMPANY OBSERVATIONS. A tier is
 *    earned by the count of real observations at that tier, never asserted by
 *    a caller. Below the minimum, the value falls to the next tier down and
 *    says so.
 *
 * 2. ONE PROJECT IS AN ANECDOTE. The minimum is deliberately above one, and
 *    there is a test that a single completed project cannot move a benchmark —
 *    the most tempting and most damaging form of overfitting available here,
 *    because the first customer to record anything would otherwise reshape the
 *    model around themselves.
 *
 * 3. RECENT EVIDENCE OUTRANKS OLD EVIDENCE, BUT DOES NOT ERASE IT. Weighting
 *    is exponential in age rather than a hard cutoff: a fourteen-month-old
 *    project still counts, at about a third of the weight of last month's.
 *    A cutoff would throw away the only evidence most workspaces have.
 *
 * PURITY: no clock. Ages arrive as numbers from the caller, because reading
 * `Date.now()` here would make every estimate non-reproducible and break the
 * determinism the golden corpus depends on.
 */
import type { Triplet } from "@cba/contracts";

/**
 * Where a value stands, strongest first. The ordering is load-bearing:
 * `bestTier` picks a winner and the surfaces sort by it.
 */
export const EVIDENCE_TIERS = [
  /** This company, inside the recency window, at or above the sample floor. */
  "recent_measured",
  /** This team within the company. Narrower and usually thinner than company. */
  "team",
  /** This company, all time. */
  "company",
  /** Projects of this type across companies. Not this company's own. */
  "project_type",
  /** The engine default. Applies to everyone equally and says nothing about you. */
  "global_benchmark",
] as const;

export type EvidenceTier = (typeof EVIDENCE_TIERS)[number];

/** Tiers that describe THIS company rather than everyone. */
const COMPANY_TIERS: ReadonlySet<EvidenceTier> = new Set<EvidenceTier>([
  "recent_measured",
  "team",
  "company",
]);

export function isCompanyEvidence(tier: EvidenceTier): boolean {
  return COMPANY_TIERS.has(tier);
}

/**
 * Observations below this count never earn a measured tier. Deliberately equal
 * to `AI_ACTUALS_MIN_SAMPLES` and asserted equal by test, so the two gates
 * cannot drift apart and let a value be calibrated by one path and uncalibrated
 * by the other.
 */
export const MIN_OBSERVATIONS_FOR_TIER = 3;

/** Observations inside this many days count as `recent_measured`. */
export const RECENCY_WINDOW_DAYS = 180;

/**
 * Age at which an observation carries half the weight of a fresh one.
 * Exponential, so nothing is ever discarded outright — which matters because
 * most workspaces will have three observations in total and cannot afford to
 * lose one to an arbitrary boundary.
 */
export const WEIGHT_HALF_LIFE_DAYS = 270;

/**
 * How much the range widens when evidence is thin. The band is
 * `value × (1 ± SPREAD_AT_FLOOR / sqrt(n))`, so three observations give a
 * visibly wide interval and thirty a tight one, and the width is a function of
 * the evidence rather than a constant that looks like precision.
 */
const SPREAD_AT_FLOOR = 0.75;
/** Never narrower than this, whatever the sample count. */
const MIN_RELATIVE_SPREAD = 0.15;

export interface Observation {
  value: number;
  /** Days before "now", supplied by the caller. Absent = treated as fresh. */
  ageDays?: number;
  /** Team this observation came from, when the workspace tracks teams. */
  teamId?: string;
}

export interface CalibratedValue {
  /** The point estimate a caller should use. */
  value: number;
  /** Low/expected/high, widened as the evidence thins. */
  range: Triplet;
  tier: EvidenceTier;
  /** Observations behind it. 0 for a benchmark. */
  sampleSize: number;
  /** Age of the newest observation, in days. Null for a benchmark. */
  freshestAgeDays: number | null;
  /** True exactly when the tier describes this company. Derived, never set. */
  companySpecific: boolean;
  /** One sentence a customer can read. Never overstates what was measured. */
  reason: string;
}

export interface CalibrationSources {
  /** This company's own recorded outcomes. */
  company?: Observation[];
  /** Projects of this type across companies, when such a corpus exists. */
  projectType?: Observation[];
  /** The engine default. Always present — it is the floor. */
  benchmark: { value: number; range: Triplet; label: string };
  /** Restrict the company tier to one team, when the caller knows it. */
  teamId?: string;
  /** Reject values outside this band as mis-logged. */
  plausible?: { min: number; max: number };
}

/**
 * Resolve one quantity across the available tiers, strongest first.
 *
 * A tier is TAKEN only when it has enough observations AND its weighted
 * median is plausible. Otherwise the search falls through to the next tier
 * down, which is what makes "company history" impossible to claim on a
 * workspace that has none.
 */
export function calibrateValue(
  quantity: string,
  sources: CalibrationSources,
): CalibratedValue {
  const company = sources.company ?? [];
  const team = sources.teamId
    ? company.filter((o) => o.teamId === sources.teamId)
    : [];
  const recent = company.filter((o) => (o.ageDays ?? 0) <= RECENCY_WINDOW_DAYS);

  const candidates: Array<{ tier: EvidenceTier; observations: Observation[] }> = [
    { tier: "recent_measured", observations: recent },
    { tier: "team", observations: team },
    { tier: "company", observations: company },
    { tier: "project_type", observations: sources.projectType ?? [] },
  ];

  for (const candidate of candidates) {
    if (candidate.observations.length < MIN_OBSERVATIONS_FOR_TIER) continue;
    const value = weightedMedian(candidate.observations);
    if (value === null) continue;
    if (sources.plausible && (value < sources.plausible.min || value > sources.plausible.max)) {
      // Reported by the caller's own ledger; not silently substituted. A
      // mis-logged export must never become the forecast.
      continue;
    }
    const n = candidate.observations.length;
    const freshest = Math.min(...candidate.observations.map((o) => o.ageDays ?? 0));
    return {
      value,
      range: widenedRange(value, n),
      tier: candidate.tier,
      sampleSize: n,
      freshestAgeDays: freshest,
      companySpecific: isCompanyEvidence(candidate.tier),
      reason: reasonFor(quantity, candidate.tier, n, freshest),
    };
  }

  return {
    value: sources.benchmark.value,
    range: sources.benchmark.range,
    tier: "global_benchmark",
    sampleSize: 0,
    freshestAgeDays: null,
    companySpecific: false,
    reason: `${quantity} is ${sources.benchmark.label}. Nothing measured on your own delivered work stands behind it — ${MIN_OBSERVATIONS_FOR_TIER} completed projects with recorded AI usage would replace it with a figure from your own history.`,
  };
}

/**
 * Weighted median with exponential recency decay. Median rather than mean for
 * the same reason the rest of this system uses medians: one mis-logged export
 * off by a factor of a thousand must not move the answer, and with three
 * observations a mean would let it.
 */
function weightedMedian(observations: Observation[]): number | null {
  const usable = observations.filter(
    (o) => Number.isFinite(o.value) && o.value > 0,
  );
  if (usable.length === 0) return null;

  const weighted = usable
    .map((o) => ({
      value: o.value,
      weight: Math.pow(0.5, (o.ageDays ?? 0) / WEIGHT_HALF_LIFE_DAYS),
    }))
    .sort((a, b) => a.value - b.value);

  const total = weighted.reduce((sum, w) => sum + w.weight, 0);
  if (total <= 0) return null;

  let cumulative = 0;
  for (const entry of weighted) {
    cumulative += entry.weight;
    if (cumulative >= total / 2) return entry.value;
  }
  return weighted[weighted.length - 1].value;
}

/** Range that narrows as observations accumulate, and never past a floor. */
function widenedRange(value: number, sampleSize: number): Triplet {
  const spread = Math.max(MIN_RELATIVE_SPREAD, SPREAD_AT_FLOOR / Math.sqrt(sampleSize));
  return {
    optimistic: value * (1 - Math.min(0.9, spread)),
    expected: value,
    pessimistic: value * (1 + spread),
  };
}

function reasonFor(
  quantity: string,
  tier: EvidenceTier,
  sampleSize: number,
  freshestAgeDays: number,
): string {
  const projects = `${sampleSize} completed project${sampleSize === 1 ? "" : "s"}`;
  switch (tier) {
    case "recent_measured":
      return `${quantity} is measured from ${projects} your team completed in the last ${Math.round(RECENCY_WINDOW_DAYS / 30)} months, the most recent ${freshestAgeDays} day(s) ago. Recent work is weighted more heavily than older work.`;
    case "team":
      return `${quantity} is measured from ${projects} this team completed.`;
    case "company":
      return `${quantity} is measured from ${projects} your company completed, none of them recent enough to weight as current.`;
    case "project_type":
      return `${quantity} comes from ${projects} of this type across other companies, not from your own delivery.`;
    default:
      return `${quantity} is an engine default.`;
  }
}

/**
 * What this workspace could calibrate today, and what it is still missing.
 *
 * Rendered rather than computed into a number, because the useful output is
 * "record these two fields and three of these nine become measured", not a
 * completeness percentage. Every entry names the field that would unlock it,
 * so the answer to "how do I make this more accurate" is a list of things a
 * customer can actually do.
 */
export interface CalibrationCoverage {
  quantity: string;
  tier: EvidenceTier;
  sampleSize: number;
  /** The recorded field that would move this to a measured tier. */
  needs: string | null;
}

export function summariseCoverage(entries: CalibrationCoverage[]): string {
  const measured = entries.filter((e) => isCompanyEvidence(e.tier));
  const missing = entries.filter((e) => !isCompanyEvidence(e.tier) && e.needs !== null);
  if (measured.length === 0) {
    const fields = [...new Set(missing.map((e) => e.needs))].filter(Boolean);
    return `None of the ${entries.length} operating assumptions behind this forecast is measured on your own work yet. Recording ${fields.slice(0, 3).join(", ")} against completed analyses is what changes that.`;
  }
  if (missing.length === 0) {
    return `All ${entries.length} operating assumptions behind this forecast are measured on your own completed work.`;
  }
  const fields = [...new Set(missing.map((e) => e.needs))].filter(Boolean);
  return `${measured.length} of ${entries.length} operating assumptions are measured on your own completed work. The rest are engine defaults; recording ${fields.slice(0, 3).join(", ")} would replace them.`;
}
