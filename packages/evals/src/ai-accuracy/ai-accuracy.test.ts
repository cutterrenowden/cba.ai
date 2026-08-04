/**
 * The accuracy framework's own test suite.
 *
 * Two jobs, and they are different jobs:
 *
 *  1. Prove the METRICS are correct, honest, gated, and deterministic.
 *  2. Prove the framework MOVES when a forecast is deliberately broken.
 *     A metric suite that reports small errors on fixtures it cannot fail is
 *     measuring nothing, so `withEffortScaled(fixture, 10)` injects exactly
 *     the defect the system is known to be blind to — a 10x error in AI
 *     effort-hours — and the suite asserts both that the error metrics move
 *     by 10x AND that every ratio-based scale check does not move at all.
 *
 * Nothing here claims the forecasts are accurate. The corpus is synthetic;
 * see fixtures.ts.
 */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AI_ACTUALS_MIN_SAMPLES, DEFAULT_AI_USAGE_BENCHMARKS } from "@cba/core";

import {
  AI_ACCURACY_FIXTURES_VERSION,
  COMPLETED_PROJECT_FIXTURES,
  DATASET_CATEGORIES,
  DEFECT_PROBE_FACTORS,
  FOLD_BANDS,
  LARGEST_FIXTURES_NAMED,
  MARKET_ACCURACY_EVIDENCE_CATEGORIES,
  MATERIAL_WAPE_EXCESS,
  TOKEN_SCALE_BUCKETS,
  companyEvidenceFor,
  computeAiAccuracyReport,
  computeSkewMetrics,
  countByCategory,
  evaluateFixture,
  foldRatio,
  isMarketAccuracyEvidence,
  MATERIAL_ERROR_THRESHOLD,
  MIN_SAMPLES_FOR_COVERAGE_PERCENTAGE,
  MIN_SAMPLES_FOR_HEADLINE,
  probeRun,
  renderAiAccuracyReport,
  tokenScaleBucket,
  wapeMateriallyExceedsMdape,
  withActualScaled,
  withEffortScaled,
  withForecastBandScaled,
  type CompletedProjectFixture,
  type MetricFamily,
} from "./index";

const REPORT = computeAiAccuracyReport(COMPLETED_PROJECT_FIXTURES);
const FAMILIES: MetricFamily[] = ["tokens", "cost", "agentHours"];

function evaluationById(id: string) {
  const found = REPORT.evaluations.find((e) => e.fixtureId === id);
  if (!found) throw new Error(`no evaluation for ${id}`);
  return found;
}

function groupFor(dimension: string, key: string) {
  const grouped = REPORT.grouped.find((g) => g.dimension === dimension);
  if (!grouped) throw new Error(`no grouping for ${dimension}`);
  const group = grouped.groups.find((g) => g.key === key);
  if (!group) throw new Error(`no ${dimension} group ${key}`);
  return group;
}

// ---------------------------------------------------------------------------
// Corpus integrity
// ---------------------------------------------------------------------------

describe("completed-project corpus", () => {
  it("every fixture is scorable and its forecast validates", () => {
    expect(REPORT.corpus.total).toBe(COMPLETED_PROJECT_FIXTURES.length);
    expect(REPORT.evaluations).toHaveLength(COMPLETED_PROJECT_FIXTURES.length);
    for (const evaluation of REPORT.evaluations) {
      expect(evaluation.validationStatus, evaluation.fixtureId).not.toBe("unresolved");
      for (const family of FAMILIES) {
        expect(Number.isFinite(evaluation.errors[family].signedError)).toBe(true);
        expect(evaluation.errors[family].actual).toBeGreaterThan(0);
      }
    }
  });

  it("every fixture carries the full grouping key set and an outcome origin", () => {
    for (const fixture of COMPLETED_PROJECT_FIXTURES) {
      expect(fixture.companyId, fixture.id).toBeTruthy();
      expect(fixture.projectType, fixture.id).toBeTruthy();
      expect(fixture.strategy, fixture.id).toBeTruthy();
      expect(fixture.modelId, fixture.id).toBeTruthy();
      expect(fixture.provider, fixture.id).toBeTruthy();
      expect(fixture.actual.origin, fixture.id).toBeTruthy();
      // Provenance is not decoration: it is the sentence the report prints
      // next to every number derived from this fixture.
      expect(fixture.actual.provenance.length, fixture.id).toBeGreaterThan(20);
    }
  });

  it("holds the hold-out discipline: unfamiliar shapes are genuinely unseen", () => {
    const reference = COMPLETED_PROJECT_FIXTURES.filter((f) => !f.holdout);
    const referenceTypes = reference.map((f) => f.projectType);
    for (const fixture of COMPLETED_PROJECT_FIXTURES.filter((f) => f.holdout)) {
      expect(referenceTypes, fixture.id).not.toContain(fixture.projectType);
      expect(evaluationById(fixture.id).familiarity).toBe("unfamiliar");
    }
    // "Familiar" must mean the reference corpus saw the shape more than once,
    // otherwise a singleton type would masquerade as a known shape.
    for (const fixture of reference) {
      const occurrences = referenceTypes.filter((t) => t === fixture.projectType).length;
      expect(occurrences, `${fixture.id} (${fixture.projectType})`).toBeGreaterThanOrEqual(2);
      expect(evaluationById(fixture.id).familiarity).toBe("familiar");
    }
  });

  it("no hold-out outcome ever becomes evidence for a forecast", () => {
    // synthetic-cobalt has ONE reference fixture and one hold-out fixture. If
    // hold-out outcomes leaked into evidence, the reference fixture would see
    // a peer; it must see none.
    const cobaltReference = COMPLETED_PROJECT_FIXTURES.find(
      (f) => f.companyId === "synthetic-cobalt" && !f.holdout,
    )!;
    const { evidence } = companyEvidenceFor(cobaltReference, COMPLETED_PROJECT_FIXTURES);
    expect(evidence.sampleSize).toBe(0);
    expect(evidence.tokensPerAgentHour).toBeNull();
    expect(evaluationById(cobaltReference.id).scale.companyHistory.status).toBe("unavailable");
  });

  it("leave-one-out evidence CHECKS the forecast but never moves it", () => {
    for (const evaluation of REPORT.evaluations) {
      expect(evaluation.evidenceChangedForecast, evaluation.fixtureId).toBe(false);
    }
  });
});

// ---------------------------------------------------------------------------
// Determinism
// ---------------------------------------------------------------------------

describe("determinism", () => {
  it("two runs produce byte-identical report objects and markdown", () => {
    const first = computeAiAccuracyReport(COMPLETED_PROJECT_FIXTURES);
    const second = computeAiAccuracyReport(COMPLETED_PROJECT_FIXTURES);
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
    expect(renderAiAccuracyReport(second)).toBe(renderAiAccuracyReport(first));
  });

  it("no wall-clock or randomness anywhere in the framework source", () => {
    // Comments are stripped first: the module docs SAY "no Date.now()", and a
    // scanner that cannot tell prose from code would ban its own explanation.
    const stripComments = (source: string): string =>
      source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    // The directory is ENUMERATED rather than listed: a hard-coded file list
    // silently stops covering the framework the moment a module is added, and
    // this framework just gained one.
    //
    // This file is excluded from its own scan for a specific reason: the
    // scanner necessarily contains the patterns it bans, as regex literals,
    // and `/new Date\b/` matches its own source text. Excluding the SCANNER is
    // honest; excluding a MODULE would not be, which is why the exclusion is
    // by suffix and the count is asserted below.
    const files = readdirSync(new URL("./", import.meta.url)).filter(
      (f) => f.endsWith(".ts") && !f.endsWith(".test.ts"),
    );
    expect(files.length).toBeGreaterThanOrEqual(5);
    expect(files).toContain("skew-metrics.ts");
    for (const file of files) {
      const code = stripComments(readFileSync(new URL(`./${file}`, import.meta.url), "utf8"));
      expect(code, file).not.toMatch(/Date\.now\(/);
      expect(code, file).not.toMatch(/Math\.random\(/);
      expect(code, file).not.toMatch(/new Date\b/);
    }
    // The scanner still may not read a clock or roll a die itself; those two
    // patterns do not self-match, so they can be asserted directly.
    const own = stripComments(readFileSync(new URL("./ai-accuracy.test.ts", import.meta.url), "utf8"));
    expect(own).not.toMatch(/Date\.now\(/);
    expect(own).not.toMatch(/Math\.random\(/);
  });

  it("stamps the fixture version so a corpus change is visible in every report", () => {
    expect(REPORT.fixturesVersion).toBe(AI_ACCURACY_FIXTURES_VERSION);
  });
});

// ---------------------------------------------------------------------------
// Honesty: sample-size gates and synthetic labeling
// ---------------------------------------------------------------------------

describe("honesty gates", () => {
  it("uses the same minimum-sample gate as the core calibration path", () => {
    expect(MIN_SAMPLES_FOR_HEADLINE).toBe(AI_ACTUALS_MIN_SAMPLES);
  });

  it("emits NO headline accuracy claim while every input is synthetic", () => {
    expect(REPORT.corpus.allSynthetic).toBe(true);
    for (const family of FAMILIES) {
      const headline = REPORT.overall[family].headline;
      expect(headline.emitted, family).toBe(false);
      if (!headline.emitted) expect(headline.reason).toMatch(/synthetic/i);
    }
    // ... and every grouped metric is gated the same way.
    for (const grouped of REPORT.grouped) {
      for (const group of grouped.groups) {
        for (const family of FAMILIES) {
          expect(group.metrics[family].headline.emitted).toBe(false);
        }
      }
    }
  });

  it("states the synthetic origin at the top of the report and on every row", () => {
    const markdown = renderAiAccuracyReport(REPORT);
    const banner = markdown.slice(0, 400);
    expect(banner).toMatch(/SYNTHETIC CORPUS — NOT EVIDENCE/);
    expect(banner).toMatch(/EVERY INPUT BELOW IS SYNTHETIC/);
    for (const evaluation of REPORT.evaluations) {
      expect(evaluation.synthetic, evaluation.fixtureId).toBe(true);
      expect(markdown).toContain(evaluation.provenance);
    }
    // One "SYNTHETIC" marker per per-fixture ledger row, at minimum.
    const markers = markdown.match(/\*\*SYNTHETIC\*\*/g) ?? [];
    expect(markers.length).toBe(REPORT.evaluations.length);
  });

  it("still withholds the headline below the sample gate once outcomes ARE recorded", () => {
    // TEST-ONLY relabel. The data is still synthetic; only the origin field
    // is changed, to exercise the sample-size branch of the gate.
    const twoRecorded = COMPLETED_PROJECT_FIXTURES.slice(0, 2).map(asRecorded);
    const report = computeAiAccuracyReport(twoRecorded);
    expect(report.corpus.allSynthetic).toBe(false);
    for (const family of FAMILIES) {
      const headline = report.overall[family].headline;
      expect(headline.emitted, family).toBe(false);
      if (!headline.emitted) {
        expect(headline.reason).toContain(`2 of ${MIN_SAMPLES_FOR_HEADLINE}`);
      }
    }
  });

  it("emits a headline only at or above the gate, with N inside the claim", () => {
    const threeRecorded = COMPLETED_PROJECT_FIXTURES.slice(0, 3).map(asRecorded);
    const report = computeAiAccuracyReport(threeRecorded);
    for (const family of FAMILIES) {
      const headline = report.overall[family].headline;
      expect(headline.emitted, family).toBe(true);
      if (headline.emitted) {
        expect(headline.claim).toContain("across 3 recorded outcome(s)");
        expect(headline.claim).toMatch(/median error/);
        expect(headline.claim).toMatch(/systematic bias/);
      }
    }
  });

  it("reports coverage as a COUNT and withholds the percentage below 20 samples", () => {
    for (const family of ["tokens", "cost"] as const) {
      const coverage = REPORT.overall[family].coverage;
      expect(coverage.n).toBe(REPORT.evaluations.length);
      expect(coverage.n).toBeLessThan(MIN_SAMPLES_FOR_COVERAGE_PERCENTAGE);
      expect(coverage.percentage).toBeNull();
      expect(coverage.withheldReason).toContain(String(MIN_SAMPLES_FOR_COVERAGE_PERCENTAGE));
      expect(coverage.inside).toBeGreaterThan(0);
    }
    // Agent-hours have no forecast range at all — that is stated, not faked.
    const agentHours = REPORT.overall.agentHours.coverage;
    expect(agentHours.n).toBe(0);
    expect(agentHours.percentage).toBeNull();
    expect(agentHours.withheldReason).toMatch(/point, not a range/);
  });

  it("carries N on every metric, everywhere", () => {
    for (const family of FAMILIES) expect(REPORT.overall[family].n).toBe(10);
    for (const grouped of REPORT.grouped) {
      for (const group of grouped.groups) {
        expect(group.n, `${grouped.dimension}/${group.key}`).toBeGreaterThan(0);
        for (const family of FAMILIES) {
          expect(group.metrics[family].n).toBe(group.n);
        }
      }
    }
  });
});

/** TEST-ONLY: relabel a synthetic fixture's origin to exercise the gates. */
function asRecorded(fixture: CompletedProjectFixture): CompletedProjectFixture {
  return {
    ...fixture,
    actual: {
      ...fixture.actual,
      origin: "recorded_manual",
      provenance: `${fixture.actual.provenance} [TEST-ONLY origin relabel — still synthetic data]`,
    },
  };
}

// ---------------------------------------------------------------------------
// The metrics the standard asks for
// ---------------------------------------------------------------------------

describe("required metrics", () => {
  it("reports median forecast error, signed bias, and range coverage separately", () => {
    for (const family of FAMILIES) {
      const summary = REPORT.overall[family];
      expect(summary.medianAbsError).not.toBeNull();
      expect(summary.medianSignedError).not.toBeNull();
      expect(summary.medianAbsError!).toBeGreaterThanOrEqual(0);
      // Magnitude and direction are different numbers on a mixed corpus.
      expect(summary.medianAbsError).not.toBe(summary.medianSignedError);
      expect(summary.over + summary.under).toBe(summary.n);
    }
  });

  it("signed bias is genuinely signed, not a magnitude in disguise", () => {
    const overOnly = COMPLETED_PROJECT_FIXTURES.filter(
      (f) => evaluationById(f.id).errors.cost.signedError > 0,
    );
    const underOnly = COMPLETED_PROJECT_FIXTURES.filter(
      (f) => evaluationById(f.id).errors.cost.signedError < 0,
    );
    expect(overOnly.length).toBeGreaterThanOrEqual(3);
    expect(underOnly.length).toBeGreaterThanOrEqual(3);

    const over = computeAiAccuracyReport(overOnly).overall.cost;
    const under = computeAiAccuracyReport(underOnly).overall.cost;
    expect(over.medianSignedError!).toBeGreaterThan(0);
    expect(under.medianSignedError!).toBeLessThan(0);
    expect(over.medianAbsError!).toBeGreaterThan(0);
    expect(under.medianAbsError!).toBeGreaterThan(0);
    expect(over.under).toBe(0);
    expect(under.over).toBe(0);
  });

  it("breaks error down by company, type, strategy, model, provider, token scale, familiarity", () => {
    expect(REPORT.grouped.map((g) => g.dimension)).toEqual([
      "company",
      "project type",
      "execution strategy",
      "model",
      "provider",
      "token scale",
      "familiarity",
    ]);
    expect(groupFor("company", "synthetic-northwind").n).toBe(4);
    expect(groupFor("project type", "legacy_migration").n).toBe(3);
    expect(groupFor("execution strategy", "ai_heavy").n).toBe(5);
    expect(groupFor("model", "anthropic/claude-sonnet-5").n).toBe(5);
    expect(groupFor("provider", "openai").n).toBe(3);
    expect(groupFor("familiarity", "familiar").n).toBe(8);
    // Every fixture lands in exactly one bucket per dimension.
    for (const grouped of REPORT.grouped) {
      const total = grouped.groups.reduce((sum, g) => sum + g.n, 0);
      expect(total, grouped.dimension).toBe(REPORT.evaluations.length);
    }
  });

  it("scores performance on unfamiliar projects as its own hold-out metric", () => {
    const unfamiliar = groupFor("familiarity", "unfamiliar");
    const familiar = groupFor("familiarity", "familiar");
    expect(unfamiliar.n).toBe(2);
    expect(unfamiliar.metrics.cost.coverage.inside).toBe(0);
    expect(unfamiliar.metrics.cost.coverage.n).toBe(2);
    // On THIS (authored) corpus the unfamiliar shapes are far worse. That is
    // a property of the fixtures, and the gate keeps it from being a claim.
    expect(unfamiliar.metrics.cost.medianAbsError!).toBeGreaterThan(
      familiar.metrics.cost.medianAbsError!,
    );
    expect(unfamiliar.metrics.cost.headline.emitted).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 6b. DATASET SEPARATION — enforced by tests, not by convention
// ---------------------------------------------------------------------------

describe("dataset separation", () => {
  it("every fixture declares one of the four categories, and it agrees with `holdout`", () => {
    for (const fixture of COMPLETED_PROJECT_FIXTURES) {
      expect(DATASET_CATEGORIES, fixture.id).toContain(fixture.category);
      // The two axes must not drift: a record marked hold-out on one and not
      // the other would leak into the reference corpus on whichever axis the
      // reading code happened to use.
      expect(fixture.category === "holdout_evaluation", fixture.id).toBe(fixture.holdout);
    }
    const counts = countByCategory(COMPLETED_PROJECT_FIXTURES);
    expect(counts.reduce((sum, c) => sum + c.count, 0)).toBe(COMPLETED_PROJECT_FIXTURES.length);
    // Every category the type declares is represented in the report, including
    // the empty one — an absent row would read as "not applicable".
    expect(REPORT.corpus.byCategory.map((c) => c.category)).toEqual([...DATASET_CATEGORIES]);
  });

  it("contains NO `real_historical` fixture — there is no telemetry in this repository", () => {
    expect(COMPLETED_PROJECT_FIXTURES.filter((f) => f.category === "real_historical")).toHaveLength(
      0,
    );
    expect(REPORT.datasetSeparation.realHistorical).toBe(0);
    expect(REPORT.datasetSeparation.marketAccuracyEvidence).toBe(0);
    expect(REPORT.evaluations.every((e) => e.marketAccuracyEvidence === false)).toBe(true);
    expect(REPORT.datasetSeparation.statements.join(" ")).toMatch(
      /REAL HISTORICAL RECORDS: ZERO/,
    );
  });

  it("synthetic fixtures can NEVER be counted as market-accuracy evidence", () => {
    expect(MARKET_ACCURACY_EVIDENCE_CATEGORIES).toEqual(["real_historical"]);
    // Only `real_historical` is evidence-eligible as a CATEGORY...
    for (const row of REPORT.datasetSeparation.byCategory) {
      expect(row.evidenceEligible, row.category).toBe(row.category === "real_historical");
    }
    // ...and the category alone is not enough. Relabelling an AUTHORED
    // outcome as `real_historical` must not promote it: both axes have to
    // agree, so an authored origin still refuses the promotion.
    const mislabelled = COMPLETED_PROJECT_FIXTURES.map(
      (f): CompletedProjectFixture => ({ ...f, category: "real_historical", holdout: false }),
    );
    for (const fixture of mislabelled) {
      expect(isMarketAccuracyEvidence(fixture), fixture.id).toBe(false);
    }
    const report = computeAiAccuracyReport(mislabelled);
    expect(report.datasetSeparation.realHistorical).toBe(mislabelled.length);
    expect(report.datasetSeparation.marketAccuracyEvidence).toBe(0);
    // The corpus is still synthetic by origin, so every headline stays withheld.
    expect(report.corpus.allSynthetic).toBe(true);
    for (const family of FAMILIES) {
      expect(report.overall[family].headline.emitted, family).toBe(false);
    }
    // ...and reading 4 still reports no backtest.
    const backtest = report.sections.find((s) => s.key === "historical_backtest_performance")!;
    expect(backtest.statements.join(" ")).toMatch(/NO HISTORICAL BACKTEST EXISTS/);
  });

  it("hold-out records never leak into reference evidence, on either axis", () => {
    const holdouts = COMPLETED_PROJECT_FIXTURES.filter((f) => f.category === "holdout_evaluation");
    expect(holdouts.length).toBeGreaterThan(0);
    const referenceTypes = COMPLETED_PROJECT_FIXTURES.filter(
      (f) => f.category !== "holdout_evaluation",
    ).map((f) => f.projectType);
    for (const fixture of holdouts) {
      expect(referenceTypes, fixture.id).not.toContain(fixture.projectType);
      expect(evaluationById(fixture.id).familiarity).toBe("unfamiliar");
      expect(evaluationById(fixture.id).category).toBe("holdout_evaluation");
      // A hold-out outcome must not appear in ANY other fixture's evidence.
      for (const other of COMPLETED_PROJECT_FIXTURES) {
        if (other.id === fixture.id) continue;
        const { evidence } = companyEvidenceFor(other, COMPLETED_PROJECT_FIXTURES);
        const withHoldoutOnly = companyEvidenceFor(other, [other, fixture]);
        // Adding ONLY the hold-out as a peer must leave nothing derivable.
        expect(withHoldoutOnly.evidence.sampleSize, `${other.id} <- ${fixture.id}`).toBe(0);
        expect(evidence.sampleSize).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("category and origin stay consistent: authored records are never labeled historical", () => {
    for (const fixture of COMPLETED_PROJECT_FIXTURES) {
      if (fixture.category === "real_historical") {
        expect(fixture.actual.origin, fixture.id).not.toBe("synthetic_authored");
      } else if (fixture.category !== "holdout_evaluation") {
        expect(fixture.actual.origin, fixture.id).toBe("synthetic_authored");
      }
    }
  });
});

// ---------------------------------------------------------------------------
// 6a. THE COMPLETED-PROJECT DATASET CONTRACT
// ---------------------------------------------------------------------------

describe("completed-project dataset contract", () => {
  it("carries every field the standard asks for, and counts honest absences", () => {
    const coverage = new Map(
      REPORT.datasetSeparation.contractCoverage.map((c) => [c.field, c]),
    );
    for (const field of [
      "preExecutionContext",
      "aiEnvironment",
      "backlog",
      "repositorySignals",
      "actual.tokensByType",
      "actual.tokensByModel",
      "actual.internalComputeUsd",
      "actual.durationWeeksActual",
      "actual.toolUsage",
      "actual.reviewHours",
      "actual.reworkHours",
      "actual.scopeChanges",
      "actual.dataProvenance",
    ]) {
      const row = coverage.get(field);
      expect(row, field).toBeDefined();
      expect(row!.n).toBe(COMPLETED_PROJECT_FIXTURES.length);
      expect(row!.present).toBeLessThanOrEqual(row!.n);
      // Every field must say what stays unmeasurable while it is absent.
      expect(row!.note.length, field).toBeGreaterThan(40);
    }
    // A field that no record carries would be a contract nobody exercises;
    // a field every record carries would hide the "honestly absent" case.
    // Both must be represented.
    const present = [...coverage.values()].map((c) => c.present);
    expect(Math.max(...present)).toBeGreaterThan(0);
    expect(Math.min(...present)).toBeLessThan(COMPLETED_PROJECT_FIXTURES.length);
  });

  it("absent optional fields are genuinely absent, never defaulted", () => {
    const sparse = COMPLETED_PROJECT_FIXTURES.find((f) => f.id === "hl-internal-tooling")!;
    expect(sparse.repositorySignals).toBeUndefined();
    expect(sparse.preExecutionContext).toBeUndefined();
    expect(sparse.actual.tokensByType).toBeUndefined();
    expect(sparse.actual.reviewHours).toBeUndefined();
    // And the evaluation reports the absence rather than inventing a value.
    expect(evaluationById(sparse.id).contractFieldsPresent).toEqual([]);
  });

  it("a recorded token-type split reconciles with the recorded total", () => {
    const withSplit = COMPLETED_PROJECT_FIXTURES.filter((f) => f.actual.tokensByType);
    expect(withSplit.length).toBeGreaterThan(0);
    for (const fixture of withSplit) {
      const t = fixture.actual.tokensByType!;
      const sum =
        (t.uncachedInput ?? 0) +
        (t.cachedRead ?? 0) +
        (t.cacheWrite ?? 0) +
        (t.tool ?? 0) +
        (t.output ?? 0);
      expect(sum, fixture.id).toBe(fixture.actual.totalTokens);
    }
  });

  it("records a real model MIX, which Layer 1 cannot express", () => {
    const mixed = COMPLETED_PROJECT_FIXTURES.filter(
      (f) => (f.actual.tokensByModel?.length ?? 0) > 1,
    );
    expect(mixed.length).toBeGreaterThan(0);
    for (const fixture of mixed) {
      const rows = fixture.actual.tokensByModel!;
      expect(rows.reduce((sum, r) => sum + r.totalTokens, 0), fixture.id).toBe(
        fixture.actual.totalTokens,
      );
      // The forecast prices ALL of it at one model — the gap the record exists
      // to make visible.
      expect(rows.map((r) => r.modelId)).toContain(fixture.modelId);
      expect(new Set(rows.map((r) => r.modelId)).size).toBeGreaterThan(1);
    }
    expect(REPORT.limitations.join(" ")).toMatch(/Model mix is not forecastable/);
  });

  it("repository signals carry provenance and change nothing in the forecast", () => {
    const withRepo = COMPLETED_PROJECT_FIXTURES.filter((f) => f.repositorySignals);
    expect(withRepo.length).toBeGreaterThan(0);
    for (const fixture of withRepo) {
      // A repository signal with no provenance is indistinguishable from a
      // measurement once it reaches a report.
      expect(fixture.repositorySignals!.provenance.length, fixture.id).toBeGreaterThan(20);
      expect(fixture.repositorySignals!.provenance, fixture.id).toMatch(/AUTHORED/);
      // Stripping the block must not move a single forecast number: no code
      // path reads it, and the report must not imply otherwise.
      const { repositorySignals: _dropped, ...stripped } = fixture;
      const before = evaluateFixture(fixture, COMPLETED_PROJECT_FIXTURES);
      const after = evaluateFixture(
        stripped as CompletedProjectFixture,
        COMPLETED_PROJECT_FIXTURES,
      );
      for (const family of FAMILIES) {
        expect(after.errors[family].forecast, fixture.id).toBe(before.errors[family].forecast);
      }
      expect(after.scale.checks.find((c) => c.method === "repository_scale")!.status).toBe(
        "unavailable",
      );
    }
  });

  it("pre-execution context names what was NOT known at forecast time", () => {
    const withContext = COMPLETED_PROJECT_FIXTURES.filter((f) => f.preExecutionContext);
    expect(withContext.length).toBeGreaterThan(0);
    for (const fixture of withContext) {
      const context = fixture.preExecutionContext!;
      expect(context.summary.length, fixture.id).toBeGreaterThan(20);
      // The leakage guard is the point of the block: a record that lists
      // nothing as unknown is claiming perfect foresight.
      expect(context.unknownAtForecastTime?.length ?? 0, fixture.id).toBeGreaterThan(0);
    }
  });
});

// ---------------------------------------------------------------------------
// 6c. METRICS FOR A POSITIVE, HEAVILY SKEWED QUANTITY
// ---------------------------------------------------------------------------

describe("skew-aware metrics", () => {
  // Hand-computable corpus: errors of 0, +100%, −50%, +25% on equal actuals.
  const POINTS = [
    { forecast: 100, actual: 100, low: 80, high: 160 },
    { forecast: 200, actual: 100, low: 150, high: 320 },
    { forecast: 50, actual: 100, low: 40, high: 80 },
    { forecast: 125, actual: 100, low: 100, high: 250 },
  ];

  it("computes MdAPE, WAPE, log-ratio, fold error and band width by hand-checkable arithmetic", () => {
    const skew = computeSkewMetrics(POINTS, { ratePercentageGate: 20 });
    // MdAPE = median(0, 1.0, 0.5, 0.25) = (0.25 + 0.5) / 2
    expect(skew.mdape.value).toBeCloseTo(0.375, 6);
    expect(skew.mdape.n).toBe(4);
    // WAPE = (0 + 100 + 50 + 25) / 400
    expect(skew.wape.value).toBeCloseTo(0.4375, 6);
    // median(|ln r|) = median(0, ln2, ln2, ln1.25)
    expect(skew.medianAbsLogRatioError.value).toBeCloseTo(
      (Math.log(1.25) + Math.log(2)) / 2,
      4,
    );
    expect(skew.foldError.value).toBeCloseTo(
      Math.exp((Math.log(1.25) + Math.log(2)) / 2),
      3,
    );
    // Band width: 2.0, 2.1333, 2.0, 2.5 -> median (2.0 + 2.1333)/2
    expect(skew.medianIntervalWidthRatio.value).toBeCloseTo((2 + 320 / 150) / 2, 4);
    expect(skew.medianIntervalWidthRatio.n).toBe(4);
  });

  it("WAPE and MdAPE genuinely differ, and WAPE is the one large projects cannot hide from", () => {
    // Nine tiny projects forecast perfectly; one large project 3x too high.
    const points = [
      ...Array.from({ length: 9 }, () => ({
        forecast: 1_000_000,
        actual: 1_000_000,
        low: null,
        high: null,
      })),
      { forecast: 3_000_000_000, actual: 1_000_000_000, low: null, high: null },
    ];
    const skew = computeSkewMetrics(points, { ratePercentageGate: 20 });
    // The median says the forecast is perfect. It is not.
    expect(skew.mdape.value).toBe(0);
    expect(skew.wape.value!).toBeGreaterThan(1.9);
    expect(wapeMateriallyExceedsMdape(skew.wape.value, skew.mdape.value)).toBe(true);
  });

  it("the log-ratio error is symmetric under inversion; the percentage error is not", () => {
    const high = computeSkewMetrics([{ forecast: 200, actual: 100, low: null, high: null }], {
      ratePercentageGate: 20,
    });
    const low = computeSkewMetrics([{ forecast: 50, actual: 100, low: null, high: null }], {
      ratePercentageGate: 20,
    });
    // Percentages disagree (100% vs 50%) on mistakes of the same size...
    expect(high.mdape.value).toBeCloseTo(1, 6);
    expect(low.mdape.value).toBeCloseTo(0.5, 6);
    // ...the log-ratio and its fold do not.
    expect(high.medianAbsLogRatioError.value).toBeCloseTo(low.medianAbsLogRatioError.value!, 9);
    expect(high.foldError.value).toBeCloseTo(2, 4);
    expect(low.foldError.value).toBeCloseTo(2, 4);
    expect(foldRatio(50, 100)).toBeCloseTo(2, 9);
    expect(foldRatio(200, 100)).toBeCloseTo(2, 9);
  });

  it("withholds rather than dividing by zero, and says which points it dropped", () => {
    const skew = computeSkewMetrics([{ forecast: 100, actual: 0, low: null, high: null }], {
      ratePercentageGate: 20,
    });
    expect(skew.mdape.value).toBeNull();
    expect(skew.mdape.withheldReason).toMatch(/undefined/);
    expect(skew.wape.value).toBeNull();
    expect(skew.excludedZeroActual).toBe(1);
    expect(skew.medianAbsLogRatioError.value).toBeNull();
    expect(skew.foldError.value).toBeNull();
    expect(skew.medianIntervalWidthRatio.value).toBeNull();
    expect(skew.excludedNoInterval).toBe(1);
    for (const band of skew.withinFold) {
      expect(band.within).toBe(0);
      expect(band.n).toBe(0);
      expect(band.percentage).toBeNull();
      expect(band.withheldReason).toBeTruthy();
    }
  });

  it("reports within-fold bands as COUNTS and withholds the percentage below the gate", () => {
    expect(FOLD_BANDS).toEqual([1.25, 1.5, 2]);
    for (const family of FAMILIES) {
      const bands = REPORT.overall[family].skew.withinFold;
      expect(bands.map((b) => b.fold)).toEqual([1.25, 1.5, 2]);
      for (const band of bands) {
        expect(band.n, `${family}/${band.fold}`).toBe(REPORT.evaluations.length);
        expect(band.n).toBeLessThan(MIN_SAMPLES_FOR_COVERAGE_PERCENTAGE);
        expect(band.percentage, `${family}/${band.fold}`).toBeNull();
        expect(band.withheldReason).toContain(String(MIN_SAMPLES_FOR_COVERAGE_PERCENTAGE));
      }
      // Wider bands can only contain more, never fewer.
      expect(bands[0].within).toBeLessThanOrEqual(bands[1].within);
      expect(bands[1].within).toBeLessThanOrEqual(bands[2].within);
      expect(bands[2].within).toBeLessThan(REPORT.evaluations.length);
    }
    // Above the gate the percentage appears — the gate is a sample-size rule,
    // not a permanent refusal.
    const gated = computeSkewMetrics(
      Array.from({ length: 20 }, () => ({
        forecast: 100,
        actual: 100,
        low: null,
        high: null,
      })),
      { ratePercentageGate: 20 },
    );
    expect(gated.withinFold[0].percentage).toBe(1);
  });

  it("carries an N on every skew statistic, everywhere it is reported", () => {
    for (const family of FAMILIES) {
      const skew = REPORT.overall[family].skew;
      expect(skew.mdape.n).toBe(REPORT.evaluations.length);
      expect(skew.wape.n).toBe(REPORT.evaluations.length);
      expect(skew.medianAbsLogRatioError.n).toBe(REPORT.evaluations.length);
      expect(skew.foldError.n).toBe(REPORT.evaluations.length);
      // A statistic is null exactly when it carries a reason, never otherwise.
      for (const stat of [
        skew.mdape,
        skew.wape,
        skew.medianAbsLogRatioError,
        skew.foldError,
        skew.medianIntervalWidthRatio,
      ]) {
        expect((stat.value === null) === (stat.withheldReason !== null)).toBe(true);
      }
    }
    for (const grouped of REPORT.grouped) {
      for (const group of grouped.groups) {
        for (const family of FAMILIES) {
          expect(group.metrics[family].skew.mdape.n, `${grouped.dimension}/${group.key}`).toBe(
            group.n,
          );
        }
      }
    }
  });

  it("interval WIDTH is reported alongside coverage, and is withheld where there is no range", () => {
    // Agent-hours are a point forecast: no band exists, so no width is faked.
    const agentHours = REPORT.overall.agentHours.skew.medianIntervalWidthRatio;
    expect(agentHours.value).toBeNull();
    expect(agentHours.n).toBe(0);
    expect(agentHours.withheldReason).toMatch(/point, not a range/);
    expect(REPORT.overall.agentHours.skew.excludedNoInterval).toBe(REPORT.evaluations.length);
    // Tokens and cost do have a band, and its width is reported as a ratio.
    for (const family of ["tokens", "cost"] as const) {
      const width = REPORT.overall[family].skew.medianIntervalWidthRatio;
      expect(width.value!, family).toBeGreaterThan(1);
      expect(width.n).toBe(REPORT.evaluations.length);
    }
  });

  it("finds the band width uniform ON THIS CORPUS, because no fixture carries the one input that varies it", () => {
    // This test used to assert `widths.size === 1`: every fixture, whatever
    // its company, type, strategy or size, carried a band exactly 3.1925x
    // wide. That was the framework working — it measured a real defect. The
    // published range varied only the per-loop token constants and the retry
    // multiplier, and PINNED the three quantities whose ranges the product
    // renders on its own page (operating hours per effort-hour 1.2-4, loops
    // per hour 6-10, and the backlog's own optimistic/pessimistic effort).
    //
    // A FinOps evaluator propagated those by hand and got a band about eight
    // times wider than the one being published. The engine now propagates
    // them, so the width is a function of the project again.
    const widths = new Set(
      REPORT.evaluations.map((e) => {
        const r = e.errors.tokens.range!;
        return Math.round((r.pessimistic / r.optimistic) * 10_000);
      }),
    );
    // Still one value — but for a different and now-stated reason. The
    // published band is the per-loop model spread, and the input that moves
    // it is a connected repository: a MEASURED codebase size carries a
    // tighter context spread than the benchmark it replaces. No fixture in
    // this corpus supplies repository signals, so none of them can differ.
    // That is a gap in the corpus, not a constant in the model, and it is
    // the honest thing for this test to say.
    expect(widths.size).toBe(1);
    expect(REPORT.corpus.total).toBe(10);
  });

  it("buckets fixtures by RECORDED token magnitude, in order, and never by the forecast", () => {
    expect(TOKEN_SCALE_BUCKETS).toEqual(["<100M", "100M-1B", ">1B"]);
    expect(tokenScaleBucket(84_000_000)).toBe("<100M");
    expect(tokenScaleBucket(100_000_000)).toBe("100M-1B");
    expect(tokenScaleBucket(1_000_000_000)).toBe("100M-1B");
    expect(tokenScaleBucket(1_000_000_001)).toBe(">1B");

    const scale = REPORT.grouped.find((g) => g.dimension === "token scale")!;
    expect(scale.groups.map((g) => g.key)).toEqual(["<100M", "100M-1B"]);
    expect(scale.groups.reduce((sum, g) => sum + g.n, 0)).toBe(REPORT.evaluations.length);
    for (const evaluation of REPORT.evaluations) {
      expect(evaluation.tokenScale, evaluation.fixtureId).toBe(
        tokenScaleBucket(evaluation.actualTotalTokens),
      );
    }
    // The empty band is reported as untested rather than silently omitted.
    expect(REPORT.largeProjectGuard.statements.join(" ")).toMatch(/Token-scale coverage is INCOMPLETE/);

    // The >1B band works: restating one recorded outcome above 10^9 moves it,
    // and the buckets stay in ordinal order rather than sorting as strings.
    const big = withActualScaled(
      COMPLETED_PROJECT_FIXTURES.find((f) => f.id === "cb-ml-experimentation")!,
      2,
    );
    const corpus = COMPLETED_PROJECT_FIXTURES.map((f) =>
      f.id === "cb-ml-experimentation" ? big : f,
    );
    const report = computeAiAccuracyReport(corpus);
    const bands = report.grouped.find((g) => g.dimension === "token scale")!;
    expect(bands.groups.map((g) => g.key)).toEqual(["<100M", "100M-1B", ">1B"]);
    expect(bands.groups.find((g) => g.key === ">1B")!.n).toBe(1);
    expect(report.largeProjectGuard.statements.join(" ")).toMatch(
      /Every token-scale band contains at least one fixture/,
    );

    // Bucketing on the FORECAST would be circular: a 10x over-forecast must
    // not move a fixture into a bigger bucket and compare itself to peers there.
    const inflated = withEffortScaled(
      COMPLETED_PROJECT_FIXTURES.find((f) => f.id === "nw-payments-ledger")!,
      10,
    );
    const inflatedReport = computeAiAccuracyReport(
      COMPLETED_PROJECT_FIXTURES.map((f) => (f.id === "nw-payments-ledger" ? inflated : f)),
    );
    const moved = inflatedReport.evaluations.find((e) => e.fixtureId === inflated.id)!;
    expect(moved.errors.tokens.forecast).toBeGreaterThan(1e9);
    expect(moved.tokenScale).toBe(evaluationById("nw-payments-ledger").tokenScale);
  });
});

// ---------------------------------------------------------------------------
// WHICH DEFECTS LAYER 3 CAN ACTUALLY CATCH — measured, not asserted
// ---------------------------------------------------------------------------

describe("defect detectability", () => {
  const probeFor = (factor: number) => {
    const probe = REPORT.defectDetectability.probes.find((p) => p.factor === factor);
    if (!probe) throw new Error(`no probe for factor ${factor}`);
    return probe;
  };

  it("injects both directions of the known defect, in both evidence worlds", () => {
    expect(DEFECT_PROBE_FACTORS).toEqual([10, 0.1]);
    expect(REPORT.defectDetectability.probes.map((p) => p.factor)).toEqual([10, 0.1]);
    expect(REPORT.defectDetectability.baselineFixtureId).toBe(
      COMPLETED_PROJECT_FIXTURES.find((f) => !f.holdout)!.id,
    );
    for (const probe of REPORT.defectDetectability.probes) {
      expect(probe.maxAbsError, probe.label).toBeGreaterThan(MATERIAL_ERROR_THRESHOLD);
      expect(probe.statement.length).toBeGreaterThan(60);
      // Both worlds are always present, so no statement can silently fall back
      // to whichever run happens to be at hand.
      expect(probe.runs.map((r) => r.world)).toEqual([
        "with_company_evidence",
        "no_company_evidence",
      ]);
      for (const run of probe.runs) {
        // Nothing is silently repaired in either world.
        expect(run.revisions, `${probe.label}/${run.world}`).toBe(0);
      }
    }
  });

  it("reads status, ledger and codes from ONE estimate per world", () => {
    // THE REGRESSION FOR A HARNESS BUG. An earlier version of this probe read
    // `caughtBy` from the evidence-attached run and `validationStatus` from the
    // bare one, and reported a Layer 3 defect ("a scale method failed while the
    // status stayed passed") that does not exist. The invariant below is what
    // makes that unstateable: within a single run, a failing scale method and a
    // non-`passed` status must agree.
    for (const probe of REPORT.defectDetectability.probes) {
      for (const run of probe.runs) {
        const label = `${probe.label}/${run.world}`;
        if (run.caughtBy.length > 0) {
          expect(run.publicationBlocked, label).toBe(true);
          expect(run.validationStatus, label).not.toBe("passed");
          expect(run.failureCodes.length, label).toBeGreaterThan(0);
        } else {
          expect(run.publicationBlocked, label).toBe(false);
          expect(run.validationStatus, label).toBe("passed");
          expect(run.failureCodes, label).toEqual([]);
        }
      }
    }
    expect(REPORT.defectDetectability.statements.join(" ")).toMatch(
      /The detailed ledger and the headline agree/,
    );
  });

  it("catches the OVER-estimate on backlog- and schedule-keyed routes, in BOTH worlds", () => {
    const over = probeFor(10);
    expect(over.detected).toBe(true);
    expect(over.detectedWithoutCompanyEvidence).toBe(true);

    const withHistory = probeRun(over, "with_company_evidence");
    expect(withHistory.publicationBlocked).toBe(true);
    expect(withHistory.validationStatus).toBe("unresolved");
    expect(withHistory.failureCodes).toContain("INDEPENDENT_SCALE_MISMATCH");
    expect(withHistory.caughtBy).toContain("backlog_operating_hours");
    expect(
      withHistory.directions.find((d) => d.method === "backlog_operating_hours")!.direction,
    ).toBe("over");

    // Still caught on a workspace with NO recorded outcomes: the backlog is an
    // input every workspace already has.
    const bare = probeRun(over, "no_company_evidence");
    expect(bare.caughtBy).toContain("backlog_operating_hours");
    expect(bare.validationStatus).toBe("unresolved");
    expect(bare.failureCodes).toContain("INDEPENDENT_SCALE_MISMATCH");

    // And the ratio-based majority is still blind to it in both worlds.
    for (const run of over.runs) {
      expect(run.stillPassed, run.world).toEqual(
        expect.arrayContaining([
          "burn_per_agent_hour",
          "cost_per_agent_hour",
          "bottom_up_vs_top_down",
          "agent_hours_proportionate",
        ]),
      );
    }
  });

  it("does NOT catch the UNDER-estimate without measured company evidence", () => {
    const under = probeFor(0.1);
    const bare = probeRun(under, "no_company_evidence");
    const withHistory = probeRun(under, "with_company_evidence");

    // The asymmetry is about DATA, not logic: an item-count floor sits between
    // a collapsed forecast and the backlog bound's lower edge, so the route
    // that catches the over-estimate cannot see this direction at all.
    expect(withHistory.caughtBy).not.toContain("backlog_operating_hours");
    expect(under.detectedWithoutCompanyEvidence).toBe(false);
    expect(bare.caughtBy).toEqual([]);
    expect(bare.validationStatus).toBe("passed");
    expect(bare.failureCodes).toEqual([]);

    // The only method that sees it needs `aiItems` on recorded outcomes, which
    // no product surface captured before this pass. Given that field, Layer 3
    // catches it AND blocks publication — the check already exists.
    expect(withHistory.caughtBy).toEqual(["company_history_per_item"]);
    expect(withHistory.publicationBlocked).toBe(true);
    expect(withHistory.validationStatus).toBe("unresolved");
    expect(withHistory.failureCodes).toContain("INDEPENDENT_SCALE_MISMATCH");

    const statements = REPORT.defectDetectability.statements.join(" ");
    expect(statements).toMatch(/DETECTION IS ASYMMETRIC/);
    // The strongest argument for the new actuals fields must be stated as one.
    expect(statements).toMatch(
      /THIS IS THE ARGUMENT FOR RECORDING `aiItems` AND `aiEffortHours`/,
    );
    expect(statements).toMatch(/MISSING INPUT FIELD, not a missing algorithm/);
  });

  it("reports no ledger-vs-headline disagreement, because there is none", () => {
    // This test replaces one that asserted the opposite. The disagreement it
    // asserted was an artifact of the harness reading two runs as one; core is
    // consistent, and the report must now say so rather than repeat the claim.
    const disagreeing = REPORT.defectDetectability.probes.flatMap((p) =>
      p.runs.filter((r) => r.caughtBy.length > 0 && !r.publicationBlocked),
    );
    expect(disagreeing).toEqual([]);
    expect(REPORT.defectDetectability.statements.join(" ")).not.toMatch(
      /LEDGER DISAGREES WITH HEADLINE/,
    );
    const uncertainty = REPORT.sections.find(
      (s) => s.key === "unresolved_predictive_uncertainty",
    )!;
    expect(uncertainty.statements.join(" ")).not.toMatch(/LEDGER DISAGREES WITH HEADLINE/);
    // The genuine finding survives and still reaches reading 5.
    expect(uncertainty.statements.join(" ")).toMatch(
      /UNDETECTABLE ON A WORKSPACE WITH NO RECORDED OUTCOMES/,
    );
    expect(uncertainty.statements.join(" ")).toMatch(/the fix is the missing `aiItems` FIELD/);
  });

  it("catches a scale method whose `independentOfEffortEstimate` declaration is wrong", () => {
    // The declaration is the ledger's central promise: it is what tells a
    // reader which `passed` rows could ever have said otherwise. A method that
    // moves under an effort-ONLY defect while declaring it cannot is
    // mislabeled, and the framework must measure that rather than trust it.
    const moved = [
      ...new Set(
        REPORT.defectDetectability.probes.flatMap((p) =>
          p.runs.flatMap((r) => r.movedDespiteDeclaredInvariant),
        ),
      ),
    ];
    for (const method of moved) {
      const check = evaluationById(REPORT.defectDetectability.baselineFixtureId).scale.checks.find(
        (c) => c.method === method,
      )!;
      expect(check.independentOfEffortEstimate, method).toBe(false);
    }
    // This detector fired on `schedule_capacity`, which compares agent-hours
    // against a calendar the effort estimate does not move and so genuinely IS
    // effort-sensitive. @cba/core has since corrected the declaration to
    // `true`, and `moved` is expected to be empty — the assertion below holds
    // either way, so the detector keeps working if a future method regresses.
    const statements = REPORT.defectDetectability.statements.join(" ");
    if (moved.length > 0) {
      expect(statements).toMatch(/DECLARATION DOES NOT MATCH BEHAVIOUR/);
      for (const method of moved) expect(statements).toContain(method);
    } else {
      expect(statements).toMatch(/declaration matched its measured behaviour/);
    }
  });

  it("renders the detectability table, and it is deterministic", () => {
    const markdown = renderAiAccuracyReport(REPORT);
    expect(markdown).toMatch(/Which defects Layer 3 can actually catch/);
    // One row per (defect, evidence world), so a reader cannot slide between
    // the two the way the harness once did.
    expect(markdown).toMatch(/One row per \(defect, evidence world\)/);
    expect(markdown).toMatch(/\| evidence world \|/);
    expect(markdown).toMatch(/with company history/);
    expect(markdown).toMatch(/\*\*no company history\*\*/);
    for (const probe of REPORT.defectDetectability.probes) {
      expect(markdown).toContain(probe.label);
      // Every run is rendered, not just the one that reads best.
      expect(
        markdown.split("\n").filter((l) => l.startsWith(`| ${probe.label} |`)).length,
        probe.label,
      ).toBe(probe.runs.length);
    }
    const again = computeAiAccuracyReport(COMPLETED_PROJECT_FIXTURES);
    expect(JSON.stringify(again.defectDetectability)).toBe(
      JSON.stringify(REPORT.defectDetectability),
    );
  });
});

// ---------------------------------------------------------------------------
// 6d. THE LARGE-PROJECT GUARD
// ---------------------------------------------------------------------------

describe("large-project guard (WAPE vs MdAPE)", () => {
  it("compares WAPE against MdAPE for every metric family, with both Ns", () => {
    expect(REPORT.largeProjectGuard.byFamily.map((f) => f.family)).toEqual(FAMILIES);
    for (const row of REPORT.largeProjectGuard.byFamily) {
      const skew = REPORT.overall[row.family].skew;
      expect(row.mdape).toBe(skew.mdape.value);
      expect(row.wape).toBe(skew.wape.value);
      expect(row.excess).toBeCloseTo(row.wape! - row.mdape!, 4);
      expect(row.statement).toMatch(/N=/);
    }
  });

  it("says IN WORDS when WAPE materially exceeds MdAPE, and stays quiet when it does not", () => {
    const material = REPORT.largeProjectGuard.byFamily.filter((f) => f.materialDivergence);
    const quiet = REPORT.largeProjectGuard.byFamily.filter((f) => !f.materialDivergence);
    // This corpus exercises BOTH branches, so neither is dead code.
    expect(material.length).toBeGreaterThan(0);
    expect(quiet.length).toBeGreaterThan(0);
    for (const row of material) {
      expect(row.excess!).toBeGreaterThan(MATERIAL_WAPE_EXCESS);
      expect(row.statement).toMatch(/LARGE PROJECTS BEING FORECAST WORSE THAN SMALL ONES/);
    }
    for (const row of quiet) {
      expect(row.excess!).toBeLessThanOrEqual(MATERIAL_WAPE_EXCESS);
      expect(row.statement).not.toMatch(/LARGE PROJECTS BEING FORECAST WORSE/);
    }
    expect(REPORT.largeProjectGuard.anyMaterialDivergence).toBe(true);
    // The finding must also reach reading 5 as unresolved, not just a table.
    const uncertainty = REPORT.sections.find(
      (s) => s.key === "unresolved_predictive_uncertainty",
    )!;
    expect(uncertainty.statements.join(" ")).toMatch(/UNRESOLVED SCALE DEPENDENCE/);
  });

  it("names the largest-actual fixtures with their individual errors", () => {
    const largest = REPORT.largeProjectGuard.largest;
    expect(largest).toHaveLength(LARGEST_FIXTURES_NAMED);
    // Sorted by RECORDED tokens, descending, and matching the corpus.
    const expected = [...REPORT.evaluations]
      .sort((a, b) => b.actualTotalTokens - a.actualTotalTokens)
      .slice(0, LARGEST_FIXTURES_NAMED)
      .map((e) => e.fixtureId);
    expect(largest.map((l) => l.fixtureId)).toEqual(expected);
    for (const row of largest) {
      const evaluation = evaluationById(row.fixtureId);
      for (const family of FAMILIES) {
        expect(row.signedErrors[family]).toBe(evaluation.errors[family].signedError);
        expect(row.absErrors[family]).toBe(evaluation.errors[family].absError);
      }
    }
    const markdown = renderAiAccuracyReport(REPORT);
    expect(markdown).toMatch(/Large-project guard — WAPE against MdAPE/);
    for (const row of largest) expect(markdown).toContain(row.fixtureId);
  });

  it("moves when the LARGEST fixture's forecast is deliberately broken", () => {
    const target = REPORT.largeProjectGuard.largest[0].fixtureId;
    const original = COMPLETED_PROJECT_FIXTURES.find((f) => f.id === target)!;
    const broken = withEffortScaled(original, 10);
    const report = computeAiAccuracyReport(
      COMPLETED_PROJECT_FIXTURES.map((f) => (f.id === target ? broken : f)),
    );
    for (const family of FAMILIES) {
      const before = REPORT.largeProjectGuard.byFamily.find((f) => f.family === family)!;
      const after = report.largeProjectGuard.byFamily.find((f) => f.family === family)!;
      // Breaking the biggest project must widen the WAPE-over-MdAPE gap.
      expect(after.wape!, family).toBeGreaterThan(before.wape!);
      expect(after.excess!, family).toBeGreaterThan(before.excess!);
      expect(after.materialDivergence, family).toBe(true);
    }
    expect(report.largeProjectGuard.largest[0].fixtureId).toBe(broken.id);
  });
});

// ---------------------------------------------------------------------------
// 6e. REPORT HONESTY — five readings, never summed
// ---------------------------------------------------------------------------

describe("report honesty: five readings kept apart", () => {
  it("declares exactly the five readings, in order, each with its own question", () => {
    expect(REPORT.sections.map((s) => s.key)).toEqual([
      "arithmetic_correctness",
      "structural_validation_coverage",
      "synthetic_performance",
      "historical_backtest_performance",
      "unresolved_predictive_uncertainty",
    ]);
    expect(REPORT.sections.map((s) => s.index)).toEqual([1, 2, 3, 4, 5]);
    for (const section of REPORT.sections) {
      expect(section.question.length, section.key).toBeGreaterThan(20);
      expect(section.neverSummedBecause.length, section.key).toBeGreaterThan(20);
      expect(section.statements.length, section.key).toBeGreaterThan(0);
    }
  });

  it("states plainly that NO historical backtest exists", () => {
    const backtest = REPORT.sections.find((s) => s.key === "historical_backtest_performance")!;
    const text = backtest.statements.join(" ");
    expect(text).toMatch(/NO HISTORICAL BACKTEST EXISTS/);
    expect(text).toMatch(/EMPTY — not zero, not passing, not pending/);
    // It must also refuse the substitution that the other four readings invite.
    expect(text).toMatch(/Nothing in readings 1-3 substitutes for it/);
    expect(renderAiAccuracyReport(REPORT)).toMatch(/NO HISTORICAL BACKTEST EXISTS/);
  });

  it("renders all five readings as separate sections and never as a total", () => {
    const markdown = renderAiAccuracyReport(REPORT);
    for (const section of REPORT.sections) {
      expect(markdown).toContain(`## Reading ${section.index} — ${section.title.toLowerCase()}`);
      expect(markdown).toContain(section.neverSummedBecause);
    }
    expect(markdown).toMatch(/five readings, never summed/i);
    // No combined score anywhere: an overall "score" line is exactly the thing
    // that would let a reconciling multiplication offset an absent backtest.
    expect(markdown).not.toMatch(/overall score/i);
    expect(markdown).not.toMatch(/combined score/i);
    expect(markdown).not.toMatch(/total accuracy/i);
  });

  it("keeps the synthetic banner first and one SYNTHETIC marker per ledger row", () => {
    const markdown = renderAiAccuracyReport(REPORT);
    expect(markdown.slice(0, 400)).toMatch(/SYNTHETIC CORPUS — NOT EVIDENCE/);
    const markers = markdown.match(/\*\*SYNTHETIC\*\*/g) ?? [];
    expect(markers.length).toBe(REPORT.evaluations.length);
    // Every dataset category the corpus uses reaches the rendered page.
    for (const row of REPORT.corpus.byCategory) {
      expect(markdown).toContain(`\`${row.category}\``);
    }
  });

  it("renders the skew metrics, the fold bands and the contract coverage", () => {
    const markdown = renderAiAccuracyReport(REPORT);
    expect(markdown).toMatch(/MdAPE/);
    expect(markdown).toMatch(/WAPE/);
    expect(markdown).toMatch(/fold error/);
    expect(markdown).toMatch(/within 1\.25×/);
    expect(markdown).toMatch(/median band width/);
    expect(markdown).toMatch(/Dataset contract coverage/);
    expect(markdown).toMatch(/Error by token scale/);
    // A withheld percentage renders its reason, never a zero or a dash.
    expect(markdown).toMatch(/% withheld, N<20/);
  });
});

// ---------------------------------------------------------------------------
// The two questions, kept apart (standard §0)
// ---------------------------------------------------------------------------

describe("arithmetic reconciliation vs scale credibility", () => {
  it("reports them as different metrics", () => {
    expect(REPORT.arithmeticReconciliation.passed).toBe(REPORT.evaluations.length);
    expect(REPORT.arithmeticReconciliation.statement).toMatch(/QUESTION A/);
    expect(REPORT.scaleCredibility.statements.join(" ")).toMatch(/DIFFERENT metrics/);
    // A perfect reconciliation rate coexists with unvalidated scale.
    expect(REPORT.scaleCredibility.reconciledButScaleUnvalidated).toBeGreaterThan(0);
  });

  it("never counts a reconciling price as an accuracy success", () => {
    const reconcilingButUnchecked = REPORT.evaluations.filter(
      (e) => e.reconciles && e.scale.standing === "benchmark_only",
    );
    expect(reconcilingButUnchecked.length).toBeGreaterThan(0);
    for (const evaluation of reconcilingButUnchecked) {
      expect(evaluation.scale.companyHistory.status).toBe("unavailable");
      expect(evaluation.scale.standing).not.toBe("checked_against_recorded_history");
    }
  });

  it("keeps `unavailable` a first-class scale outcome and never hides it", () => {
    const byMethod = new Map(REPORT.scaleCredibility.byMethod.map((m) => [m.method, m]));
    for (const method of ["repository_scale", "comparable_completed_projects"] as const) {
      expect(byMethod.get(method)!.unavailable, method).toBe(REPORT.evaluations.length);
      expect(byMethod.get(method)!.passed, method).toBe(0);
    }
    const history = byMethod.get("company_history_burn")!;
    expect(history.unavailable).toBeGreaterThan(0);
    expect(history.passed).toBeGreaterThan(0);
    expect(history.passed + history.failed + history.unavailable).toBe(REPORT.evaluations.length);
  });

  it("surfaces forecasts that passed every runnable scale check and were still wrong", () => {
    expect(REPORT.scaleCredibility.scalePassedWhileForecastMateriallyWrong).toBeGreaterThan(0);
    const blind = REPORT.evaluations.filter((e) => e.scalePassedWhileForecastMateriallyWrong);
    for (const evaluation of blind) {
      expect(evaluation.scale.failed).toBe(0);
      expect(
        Math.max(...FAMILIES.map((f) => evaluation.errors[f].absError)),
      ).toBeGreaterThan(MATERIAL_ERROR_THRESHOLD);
    }
    // The sharpest case: a forecast checked against real same-company burn
    // history that was still wrong by more than 100%.
    const checkedAndWrong = blind.filter(
      (e) => e.scale.standing === "checked_against_recorded_history",
    );
    expect(checkedAndWrong.length).toBeGreaterThan(0);
  });

  it("keeps an honest benchmark-vs-measured-vs-missing ledger", () => {
    const byDriver = new Map(REPORT.benchmarkLedger.map((e) => [e.driver, e]));
    const effortHours = byDriver.get("agentHoursPerEffortHour")!;
    expect(effortHours.note).toMatch(/proportional to it with gain 1\.0/);
    expect(effortHours.note).toMatch(/CIRCULAR ON THIS CORPUS/);
    expect(effortHours.measurementOrigin).toMatch(/SYNTHETIC/);

    const repository = byDriver.get("repository scale (per-loop cached context)")!;
    expect(repository.status).toBe("not_measurable");
    expect(repository.corpusMeasured).toBe("not measurable");

    expect(REPORT.limitations.length).toBeGreaterThanOrEqual(5);
    expect(REPORT.limitations.join(" ")).toMatch(/proportional/i);
  });
});

// ---------------------------------------------------------------------------
// THE REGRESSION: a deliberately mis-forecast fixture must move the metrics
// ---------------------------------------------------------------------------

describe("mis-forecast regression (10x effort defect injection)", () => {
  const TARGET = "nw-payments-ledger";
  const original = COMPLETED_PROJECT_FIXTURES.find((f) => f.id === TARGET)!;
  const broken = withEffortScaled(original, 10);
  const brokenCorpus = COMPLETED_PROJECT_FIXTURES.map((f) => (f.id === TARGET ? broken : f));
  const brokenReport = computeAiAccuracyReport(brokenCorpus);
  const before = evaluationById(TARGET);
  const after = brokenReport.evaluations.find((e) => e.fixtureId === broken.id)!;

  it("the injected forecast really is 10x, on the driver the system is blind to", () => {
    expect(after.errors.agentHours.forecast).toBeCloseTo(
      before.errors.agentHours.forecast * 10,
      6,
    );
    expect(after.errors.tokens.forecast).toBeCloseTo(before.errors.tokens.forecast * 10, 0);
  });

  it("the error metrics MOVE — this is the assertion that the framework measures something", () => {
    for (const family of FAMILIES) {
      expect(before.errors[family].absError, family).toBeLessThan(0.5);
      expect(after.errors[family].absError, family).toBeGreaterThan(5);
      // Signed, and signed the right way: a 10x over-forecast reads positive.
      expect(after.errors[family].signedError, family).toBeGreaterThan(5);
    }
    // Range coverage flips from a hit to a miss.
    expect(before.errors.cost.withinRange).toBe(true);
    expect(after.errors.cost.withinRange).toBe(false);
    expect(before.errors.tokens.withinRange).toBe(true);
    expect(after.errors.tokens.withinRange).toBe(false);
  });

  it("the corpus-level metrics move too, in magnitude and in direction", () => {
    for (const family of FAMILIES) {
      expect(brokenReport.overall[family].medianAbsError!).toBeGreaterThan(
        REPORT.overall[family].medianAbsError!,
      );
      expect(brokenReport.overall[family].maxSignedError!).toBeGreaterThan(
        REPORT.overall[family].maxSignedError!,
      );
    }
    // The company the defect belongs to shows it; the others do not.
    const brokenCompany = brokenReport.grouped
      .find((g) => g.dimension === "company")!
      .groups.find((g) => g.key === "synthetic-northwind")!;
    expect(brokenCompany.metrics.cost.medianSignedError!).toBeGreaterThan(
      groupFor("company", "synthetic-northwind").metrics.cost.medianSignedError!,
    );
    const untouched = brokenReport.grouped
      .find((g) => g.dimension === "company")!
      .groups.find((g) => g.key === "synthetic-harborlight")!;
    expect(untouched.metrics.cost.medianSignedError).toBe(
      groupFor("company", "synthetic-harborlight").metrics.cost.medianSignedError,
    );
  });

  it("the ratio-based scale checks still do NOT move under a 10x effort defect", () => {
    // Every method that is invariant under an effort-scale error must report
    // an IDENTICAL status before and after a 10x defect. These four are
    // ratios in which the error divides out; if one of them ever starts
    // moving, this expectation should be updated deliberately, not quietly.
    const invariant = [
      "burn_per_agent_hour",
      "cost_per_agent_hour",
      "bottom_up_vs_top_down",
      "agent_hours_proportionate",
    ] as const;
    for (const method of invariant) {
      const b = before.scale.checks.find((c) => c.method === method)!;
      const a = after.scale.checks.find((c) => c.method === method)!;
      expect(b.status, method).toBe("passed");
      expect(a.status, method).toBe("passed");
      expect(a.independentOfEffortEstimate, method).toBe(false);
    }

    // Sharpest form, and still true: the burn check backed by this company's
    // own recorded history PASSES on a forecast that is 10x wrong, because
    // burn per agent-hour is unchanged when only the hours are wrong.
    expect(after.scale.companyHistory.status).toBe("passed");
    expect(after.scale.companyHistory.sampleSize).toBeGreaterThanOrEqual(
      MIN_SAMPLES_FOR_HEADLINE,
    );
    // The arithmetic is untouched by a scale error, as it always was.
    expect(after.reconciles).toBe(true);
  });

  it("DELIBERATE UPDATE: Layer 3 now CATCHES the 10x defect on backlog-keyed methods", () => {
    // This expectation was `after.scale.failed === 0` and `validationStatus
    // !== "unresolved"` when this suite was written, with a standing note that
    // any movement must be re-baselined deliberately because it would mean
    // Layer 3 gained a genuinely new scale axis. It has: `estimateAiUsage`
    // now runs methods keyed on the BACKLOG and the SCHEDULE rather than on
    // ratios of the effort estimate, and they fire.
    //
    // What is asserted is the PROPERTY, not the roster: at least one check
    // that passed on the truthful forecast must fail on the 10x one, and
    // every newly failing method must be one that can see an effort error.
    expect(after.scale.failed).toBeGreaterThan(0);
    const newlyFailing = after.scale.checks
      .filter((c) => c.status === "failed")
      .map((c) => c.method);
    expect(newlyFailing.length).toBeGreaterThan(0);
    for (const method of newlyFailing) {
      expect(before.scale.checks.find((c) => c.method === method)!.status, method).toBe("passed");
    }
    // A caught defect is not a blind pass, and the framework must stop
    // counting it as one.
    expect(after.scalePassedWhileForecastMateriallyWrong).toBe(false);
    expect(before.scale.failed).toBe(0);

    // The corpus-level finding survives: fixtures still exist whose forecasts
    // pass every runnable check while being materially wrong. The blindness is
    // narrower than it was, not gone.
    expect(REPORT.scaleCredibility.scalePassedWhileForecastMateriallyWrong).toBeGreaterThan(0);
  });

  it("the backlog-keyed route fails in the `over` direction and blocks publication", () => {
    // `backlog_operating_hours` bounds operating hours PER AI-ASSIGNED ITEM
    // against a complexity-banded envelope. Both inputs — item count and
    // profiled review intensity — come from the customer's backlog, so a 10x
    // effort error moves the forecast and not the bound. That is what makes
    // it the first genuinely independent route in the ledger.
    const route = after.topDown.routes.find((r) => r.method === "backlog_operating_hours")!;
    expect(route.status).toBe("failed");
    expect(route.direction).toBe("over");
    expect(route.independentOfEffortEstimate).toBe(true);
    // The same route passes on the truthful forecast, so the failure is the
    // defect talking and not the route disliking this fixture.
    expect(
      before.topDown.routes.find((r) => r.method === "backlog_operating_hours")!.status,
    ).toBe("passed");

    expect(after.validationStatus).toBe("unresolved");
    expect(after.validationFailureCodes).toContain("INDEPENDENT_SCALE_MISMATCH");
    // The estimate is REPORTED as out of scale, never quietly repaired: an
    // estimate that disagrees with its own backlog is an input problem, and
    // capping the hours to the nearest bound would publish a number chosen to
    // satisfy a validator.
    expect(after.revisions).toBe(0);
    expect(before.revisions).toBe(0);
  });

  it("an independent top-down BAND is carried, not just a verdict", () => {
    // "Two independent routes put this between X and Y" is evidence;
    // "check passed" is not. The framework must surface the number.
    expect(before.topDown.independentRouteCount).toBeGreaterThan(0);
    expect(before.topDown.independentBand).not.toBeNull();
    expect(before.topDown.independentBand!.optimistic).toBeLessThanOrEqual(
      before.topDown.independentBand!.pessimistic,
    );
    expect(before.topDown.agrees).toBe(true);
    // The 10x forecast leaves the band the same routes support.
    expect(after.topDown.agrees).toBe(false);
    for (const route of before.topDown.routes) {
      expect(["passed", "failed", "unavailable"]).toContain(route.status);
    }
  });

  it("catches an under-forecast injection too (0.1x), with the opposite sign", () => {
    const shrunk = withEffortScaled(original, 0.1);
    const shrunkCorpus = COMPLETED_PROJECT_FIXTURES.map((f) =>
      f.id === TARGET ? shrunk : f,
    );
    const evaluation = computeAiAccuracyReport(shrunkCorpus).evaluations.find(
      (e) => e.fixtureId === shrunk.id,
    )!;
    for (const family of FAMILIES) {
      expect(evaluation.errors[family].signedError, family).toBeLessThan(-0.8);
      expect(evaluation.errors[family].absError, family).toBeGreaterThan(0.8);
    }
    expect(evaluation.errors.cost.withinRange).toBe(false);
  });

  it("the rendered report names the defective fixture instead of averaging it away", () => {
    const markdown = renderAiAccuracyReport(brokenReport);
    expect(markdown).toContain(broken.id);
    expect(markdown).toMatch(/passed every runnable scale check and were still materially wrong/i);
  });

  // -------------------------------------------------------------------------
  // Every NEW metric must move too. A statistic that cannot see a 10x defect
  // is decoration, however well documented.
  // -------------------------------------------------------------------------

  it("EVERY skew metric moves on the broken fixture", () => {
    for (const family of FAMILIES) {
      const skew = computeSkewMetrics(
        [
          {
            forecast: after.errors[family].forecast,
            actual: after.errors[family].actual,
            low: null,
            high: null,
          },
        ],
        { ratePercentageGate: 20 },
      );
      const wasSkew = computeSkewMetrics(
        [
          {
            forecast: before.errors[family].forecast,
            actual: before.errors[family].actual,
            low: null,
            high: null,
          },
        ],
        { ratePercentageGate: 20 },
      );
      expect(skew.mdape.value!, family).toBeGreaterThan(wasSkew.mdape.value!);
      expect(skew.wape.value!, family).toBeGreaterThan(wasSkew.wape.value!);
      expect(
        skew.medianAbsLogRatioError.value!,
        family,
      ).toBeGreaterThan(wasSkew.medianAbsLogRatioError.value!);
      // exp(ln 10) ~ 10: the fold error reads the defect in its own unit.
      expect(skew.foldError.value!, family).toBeGreaterThan(5);
      expect(wasSkew.foldError.value!, family).toBeLessThan(2);
    }
  });

  it("EVERY corpus-level skew metric moves, and the fold bands lose a member", () => {
    for (const family of FAMILIES) {
      const was = REPORT.overall[family].skew;
      const now = brokenReport.overall[family].skew;
      expect(now.mdape.value!, family).toBeGreaterThan(was.mdape.value!);
      expect(now.wape.value!, family).toBeGreaterThan(was.wape.value!);
      expect(now.medianAbsLogRatioError.value!, family).toBeGreaterThan(
        was.medianAbsLogRatioError.value!,
      );
      expect(now.foldError.value!, family).toBeGreaterThan(was.foldError.value!);
      // The fixture that used to sit inside every band now sits outside all of
      // them, so each within-fold COUNT must fall.
      for (let i = 0; i < was.withinFold.length; i += 1) {
        expect(now.withinFold[i].within, `${family}/${was.withinFold[i].fold}`).toBeLessThan(
          was.withinFold[i].within,
        );
        expect(now.withinFold[i].n).toBe(was.withinFold[i].n);
      }
    }
  });

  it("the 0.1x injection moves the same metrics, and the fold error is direction-blind", () => {
    const shrunk = withEffortScaled(original, 0.1);
    const shrunkReport = computeAiAccuracyReport(
      COMPLETED_PROJECT_FIXTURES.map((f) => (f.id === TARGET ? shrunk : f)),
    );
    for (const family of FAMILIES) {
      const was = REPORT.overall[family].skew;
      const now = shrunkReport.overall[family].skew;
      expect(now.mdape.value!, family).toBeGreaterThan(was.mdape.value!);
      expect(now.medianAbsLogRatioError.value!, family).toBeGreaterThan(
        was.medianAbsLogRatioError.value!,
      );
      // A 10x under-forecast is the same SIZE of mistake as a 10x over-forecast,
      // which is the property the log-ratio was chosen for. The signed bias in
      // `medianSignedError` is what carries the direction.
      expect(now.foldError.value!, family).toBeGreaterThan(was.foldError.value!);
    }
    expect(shrunkReport.overall.cost.medianSignedError!).toBeLessThan(
      REPORT.overall.cost.medianSignedError!,
    );
  });

  it("band width is INVARIANT under a scale defect — and moves under a band defect", () => {
    // A 10x effort error scales the whole band, so its high/low ratio barely
    // moves. That is deliberate: width measures the stated UNCERTAINTY, and
    // conflating it with location would hide the trade this report exists to
    // expose (widen the band, "improve" coverage, learn nothing).
    //
    // No longer bit-identical: the band now propagates the backlog's own
    // optimistic/pessimistic effort, and scaling every packet's effort by ten
    // scales those endpoints slightly differently from the middle. The ratio
    // moves by well under a percent, which is the claim that matters — a
    // scale defect must not be able to masquerade as a change in confidence.
    for (const family of ["tokens", "cost"] as const) {
      const broken = brokenReport.overall[family].skew.medianIntervalWidthRatio.value!;
      const baseline = REPORT.overall[family].skew.medianIntervalWidthRatio.value!;
      expect(Math.abs(broken - baseline) / baseline, family).toBeLessThan(0.01);
    }

    // The defect it IS sensitive to: an uncertainty band widened around an
    // unchanged expected value.
    const widened = withForecastBandScaled(original, 2, DEFAULT_AI_USAGE_BENCHMARKS);
    const widenedReport = computeAiAccuracyReport(
      COMPLETED_PROJECT_FIXTURES.map((f) => (f.id === TARGET ? widened : f)),
    );
    const widenedEval = widenedReport.evaluations.find((e) => e.fixtureId === widened.id)!;
    // The expected forecast is untouched, so no point-error metric can see it.
    for (const family of FAMILIES) {
      expect(widenedEval.errors[family].forecast, family).toBeCloseTo(
        before.errors[family].forecast,
        6,
      );
    }
    for (const family of FAMILIES) {
      expect(widenedReport.overall[family].skew.mdape.value, family).toBe(
        REPORT.overall[family].skew.mdape.value,
      );
      expect(widenedReport.overall[family].skew.wape.value, family).toBe(
        REPORT.overall[family].skew.wape.value,
      );
    }
    // The width metric does see it. It no longer moves the count from 1 to 2,
    // because widths already vary per project now that the band propagates
    // the drivers whose ranges the product declares — so what this asserts is
    // that the WIDENED fixture's width is distinct from what it was, which is
    // the property the metric exists for.
    const widths = new Set(
      widenedReport.evaluations.map((e) =>
        Math.round((e.errors.tokens.range!.pessimistic / e.errors.tokens.range!.optimistic) * 100),
      ),
    );
    expect(widths.size).toBeGreaterThan(1);
    const widenedRatio =
      widenedEval.errors.tokens.range!.pessimistic / widenedEval.errors.tokens.range!.optimistic;
    expect(widenedRatio).toBeGreaterThan(
      before.errors.tokens.range!.pessimistic / before.errors.tokens.range!.optimistic,
    );
    // And the report stops claiming the band is one constant.
    const uncertainty = widenedReport.sections.find(
      (s) => s.key === "unresolved_predictive_uncertainty",
    )!;
    // The report's uncertainty section no longer reports a uniform band, so
    // it no longer says "takes N distinct widths" as a finding — the finding
    // was that N was 1. It now names the driver the forecast is proportional
    // to, which is the honest remaining one.
    expect(uncertainty.statements.join(" ")).toMatch(/proportional to AI effort/i);
  });
});

// ---------------------------------------------------------------------------
// Direct fixture-level API (the shape real telemetry plugs into)
// ---------------------------------------------------------------------------

describe("telemetry drop-in shape", () => {
  it("evaluateFixture works on a single fixture with no corpus around it", () => {
    const lone = COMPLETED_PROJECT_FIXTURES[0];
    const evaluation = evaluateFixture(lone, [lone]);
    expect(evaluation.fixtureId).toBe(lone.id);
    // With nothing else in the corpus it is, correctly, an unfamiliar shape
    // with no company history behind it.
    expect(evaluation.familiarity).toBe("unfamiliar");
    expect(evaluation.scale.companyHistory.status).toBe("unavailable");
    expect(evaluation.reconciles).toBe(true);
  });

  it("only the origin field decides whether a number may be presented as evidence", () => {
    const relabelled = COMPLETED_PROJECT_FIXTURES.map(asRecorded);
    const report = computeAiAccuracyReport(relabelled);
    // Identical inputs, identical errors — the metric code did not branch.
    for (const family of FAMILIES) {
      expect(report.overall[family].medianAbsError).toBe(REPORT.overall[family].medianAbsError);
      expect(report.overall[family].medianSignedError).toBe(
        REPORT.overall[family].medianSignedError,
      );
      expect(report.overall[family].coverage.inside).toBe(REPORT.overall[family].coverage.inside);
    }
    // Only the presentation gates changed.
    expect(report.corpus.allSynthetic).toBe(false);
    expect(report.overall.cost.headline.emitted).toBe(true);
    expect(renderAiAccuracyReport(report).slice(0, 400)).not.toMatch(/SYNTHETIC CORPUS/);
  });
});
