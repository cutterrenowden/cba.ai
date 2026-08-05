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
  CHAIN_CLOSURE_TOLERANCE,
  COMPLETED_PROJECT_FIXTURES,
  DATASET_CATEGORIES,
  DEFECT_PROBE_FACTORS,
  ERROR_SOURCES,
  FIXTURE_AUTHORING_LABEL,
  FOLD_BANDS,
  LARGEST_FIXTURES_NAMED,
  MARKET_ACCURACY_EVIDENCE_CATEGORIES,
  MATERIAL_LOG_RATIO,
  MATERIAL_WAPE_EXCESS,
  TOKEN_SCALE_BUCKETS,
  attributionEvidenceRecords,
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
  type ErrorSource,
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
    // Every fixture must carry the marker on a line that names it — an
    // assertion per RECORD rather than a total, because the report gained a
    // second per-record reading (the error attribution) and a fixed count
    // would have failed for the crime of labelling more, not less.
    const lines = markdown.split("\n");
    for (const evaluation of REPORT.evaluations) {
      const labelled = lines.filter(
        (line) => line.includes(`\`${evaluation.fixtureId}\``) && line.includes("**SYNTHETIC**"),
      );
      expect(labelled.length, evaluation.fixtureId).toBeGreaterThanOrEqual(1);
    }
    const markers = markdown.match(/\*\*SYNTHETIC\*\*/g) ?? [];
    expect(markers.length).toBeGreaterThanOrEqual(REPORT.evaluations.length);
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

  it("keeps the synthetic banner first and a SYNTHETIC marker on every record's rows", () => {
    const markdown = renderAiAccuracyReport(REPORT);
    expect(markdown.slice(0, 400)).toMatch(/SYNTHETIC CORPUS — NOT EVIDENCE/);
    const markers = markdown.match(/\*\*SYNTHETIC\*\*/g) ?? [];
    // At least one per record. Counted as a floor rather than an exact total:
    // each per-record READING must be labelled, and the report now carries
    // more than one of them per record.
    expect(markers.length).toBeGreaterThanOrEqual(REPORT.evaluations.length);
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

// ---------------------------------------------------------------------------
// ERROR-SOURCE ATTRIBUTION — which link in the chain carried the error
//
// A single error number per family cannot say WHY a forecast was wrong. These
// tests hold the decomposition to three standards:
//
//   1. It is EXACT. The measured factors' log-ratios sum to the terminal's, to
//      floating-point tolerance, on every record. If they ever stop summing,
//      the shares stop being an accounting and become an opinion.
//   2. It MOVES to whichever link is broken. A decomposition that always names
//      the same culprit is a constant wearing a diagnosis, so each link is
//      broken in turn and the named culprit must follow.
//   3. It never INFERS a missing link. Removing an intermediate actual must
//      produce `unavailable` and an open residual — not a value back-solved
//      from the total, which would make the attribution close by construction
//      while carrying no information.
// ---------------------------------------------------------------------------

/** TEST-ONLY: restate a fixture's recorded outcome, leaving the forecast alone. */
function withRecordedOutcome(
  fixture: CompletedProjectFixture,
  patch: Partial<CompletedProjectFixture["actual"]>,
  label: string,
): CompletedProjectFixture {
  return {
    ...fixture,
    id: `${fixture.id}@${label}`,
    actual: {
      ...fixture.actual,
      ...patch,
      provenance: `${fixture.actual.provenance} [TEST-ONLY: outcome restated to isolate ${label}]`,
    },
  };
}

/** TEST-ONLY: make a record evidence-eligible on BOTH axes. */
function asEvidenceRecord(fixture: CompletedProjectFixture): CompletedProjectFixture {
  return {
    ...fixture,
    category: fixture.holdout ? fixture.category : "real_historical",
    actual: {
      ...fixture.actual,
      origin: "recorded_manual",
      provenance: `${fixture.actual.provenance} [TEST-ONLY origin+category relabel — still synthetic data]`,
    },
  };
}

function attributionFor(id: string) {
  return evaluationById(id).attribution;
}

function chainFor(id: string, terminal: "tokens" | "cost") {
  const chain = attributionFor(id).chains.find((c) => c.terminal === terminal);
  if (!chain) throw new Error(`no ${terminal} chain for ${id}`);
  return chain;
}

function levelFor(id: string, source: ErrorSource) {
  const level = attributionFor(id).levels.find((l) => l.source === source);
  if (!level) throw new Error(`no ${source} level for ${id}`);
  return level;
}

/** The probe fixture every isolation case is built on. */
const PROBE_BASE = COMPLETED_PROJECT_FIXTURES.find((f) => f.id === "nw-payments-ledger")!;

/**
 * Its bare forecast, read off the attribution rather than recomputed. A probe
 * that authors an outcome EQUAL to the forecast on a given link is how each
 * link is isolated, so those predicted values have to come from the estimate
 * itself and not from a number copied into this file.
 */
const PROBE_FORECAST = (() => {
  const chain = chainFor(PROBE_BASE.id, "tokens");
  const factor = (key: string) => chain.factors.find((f) => f.factor === key)!;
  const agentHours = levelFor(PROBE_BASE.id, "active_agent_hours").predicted as number;
  return {
    aiEffortHours: levelFor(PROBE_BASE.id, "engineering_effort").predicted as number,
    agentHours,
    loops: (factor("loops_per_agent_hour").predicted as number) * agentHours,
    totalTokens: chain.predicted,
    tokensPerLoop: factor("tokens_per_loop").predicted as number,
  };
})();

describe("error-source attribution: the eight quantities", () => {
  it("evaluates all eight quantities separately, in order, on every record", () => {
    expect(ERROR_SOURCES).toHaveLength(8);
    for (const evaluation of REPORT.evaluations) {
      const sources = evaluation.attribution.levels.map((l) => l.source);
      expect(sources, evaluation.fixtureId).toEqual([...ERROR_SOURCES]);
      for (const level of evaluation.attribution.levels) {
        // Every level says what its "actual" side IS, and what would close it.
        expect(level.basis.length, `${evaluation.fixtureId}/${level.source}`).toBeGreaterThan(40);
        expect(level.question.length).toBeGreaterThan(20);
        // A withheld level prints its reason, never a zero.
        if (level.status === "unavailable") {
          expect(level.actual, `${evaluation.fixtureId}/${level.source}`).toBeNull();
          expect(level.logRatio).toBeNull();
          expect(level.unavailableReason!.length).toBeGreaterThan(20);
          expect(level.requiredFields.length).toBeGreaterThan(0);
        } else {
          expect(level.unavailableReason).toBeNull();
        }
      }
    }
    // And the corpus rollup carries one row per quantity, with its own N.
    expect(REPORT.errorAttribution.bySource.map((r) => r.source)).toEqual([...ERROR_SOURCES]);
    for (const row of REPORT.errorAttribution.bySource) {
      expect(row.n, row.source).toBe(COMPLETED_PROJECT_FIXTURES.length);
      expect(row.comparedOn + row.unavailableOn + row.comparedAgainstInputOn).toBe(row.n);
    }
  });

  it("reads each level off the recorded field it names — hand-checkable", () => {
    // nw-payments-ledger: forecast 240 AI effort-hours, 480 agent-hours;
    // recorded 235, 410, 268,000,000 tokens.
    const effort = levelFor("nw-payments-ledger", "engineering_effort");
    expect(effort.predicted).toBe(240);
    expect(effort.actual).toBe(235);
    expect(effort.logRatio).toBeCloseTo(Math.log(240 / 235), 5);

    const hours = levelFor("nw-payments-ledger", "active_agent_hours");
    expect(hours.predicted).toBe(480);
    expect(hours.actual).toBe(410);
    expect(hours.logRatio).toBeCloseTo(Math.log(480 / 410), 5);

    const burn = levelFor("nw-payments-ledger", "token_burn_per_agent_hour");
    const tokens = levelFor("nw-payments-ledger", "final_tokens");
    expect(burn.predicted).toBeCloseTo((tokens.predicted as number) / 480, 2);
    expect(burn.actual).toBeCloseTo(268_000_000 / 410, 2);
    // Burn is a ratio of two RECORDED quantities, not an inference from the total.
    expect(burn.basis).toMatch(/not an inference from the total/);
  });

  it("classification is categorical and never enters the multiplicative attribution", () => {
    for (const evaluation of REPORT.evaluations) {
      const level = evaluation.attribution.levels.find(
        (l) => l.source === "project_classification",
      )!;
      expect(level.logRatio, evaluation.fixtureId).toBeNull();
      expect(level.parts.map((p) => p.part)).toEqual([
        "operating_strategy",
        "complexity_band",
        "repository_scale_class",
      ]);
      // Nothing records how the agents were actually operated, or what
      // repository they read.
      expect(level.parts[0].status).toBe("unavailable");
      expect(level.parts[2].status).toBe("unavailable");
    }
    // Where a backlog was declared, the complexity band is compared against an
    // INPUT — an internal-consistency check that can never be an accuracy
    // reading, and the report says exactly that.
    const withBacklog = REPORT.evaluations.filter((e) =>
      e.attribution.levels.some(
        (l) => l.source === "project_classification" && l.status === "compared_against_input",
      ),
    );
    expect(withBacklog.length).toBeGreaterThan(0);
    const rollup = REPORT.errorAttribution.bySource.find(
      (r) => r.source === "project_classification",
    )!;
    expect(rollup.comparedOn).toBe(0);
    expect(rollup.comparedAgainstInputOn).toBe(withBacklog.length);
    expect(rollup.statement).toMatch(/can never be an accuracy reading/);

    // The estimator's proxy and the customer's declared backlog do NOT always
    // agree — the finding this comparison exists to surface.
    const bands = REPORT.evaluations
      .flatMap((e) => e.attribution.levels)
      .filter((l) => l.source === "project_classification")
      .flatMap((l) => l.parts)
      .filter((p) => p.part === "complexity_band" && p.agrees !== null);
    expect(bands.length).toBeGreaterThan(0);
    expect(bands.some((p) => p.agrees === false)).toBe(true);
  });

  it("says which fixtures the item-count comparison cannot speak for", () => {
    const decomposition = REPORT.errorAttribution.bySource.find(
      (r) => r.source === "phase_task_decomposition",
    )!;
    // The counts match on every record — because the author set them from the
    // same packet list the estimator counts. Reporting the zero error without
    // that caveat would read as a validated decomposition.
    expect(decomposition.comparedOn).toBe(COMPLETED_PROJECT_FIXTURES.length);
    expect(decomposition.medianAbsLogRatio).toBe(0);
    for (const evaluation of REPORT.evaluations) {
      const level = evaluation.attribution.levels.find(
        (l) => l.source === "phase_task_decomposition",
      )!;
      expect(level.authoringCaveat, evaluation.fixtureId).toMatch(
        /cannot distinguish a correct decomposition from a copied one/,
      );
      // Phase decomposition has no recorded counterpart at all.
      expect(level.parts.find((p) => p.part === "phase_count")!.status).toBe("unavailable");
    }
  });
});

describe("error-source attribution: the log-space decomposition is exact", () => {
  it("the measured factors' log-ratios sum to the terminal's, on every record", () => {
    for (const evaluation of REPORT.evaluations) {
      for (const chain of evaluation.attribution.chains) {
        const summed = chain.factors
          .filter((f) => f.logRatio !== null)
          .reduce((sum, f) => sum + (f.logRatio as number), 0);
        expect(
          Math.abs(summed - chain.totalLogRatio),
          `${evaluation.fixtureId}/${chain.terminal}`,
        ).toBeLessThanOrEqual(CHAIN_CLOSURE_TOLERANCE);
        expect(chain.closes, `${evaluation.fixtureId}/${chain.terminal}`).toBe(true);
        expect(chain.unexplainedFactors).toEqual([]);
        expect(Math.abs(chain.residualLogRatio)).toBeLessThanOrEqual(CHAIN_CLOSURE_TOLERANCE);
      }
    }
    expect(REPORT.errorAttribution.chainsThatDoNotClose).toEqual([]);
  });

  it("each level's log-ratio is the sum of the factors beneath it", () => {
    for (const evaluation of REPORT.evaluations) {
      const chain = evaluation.attribution.chains.find((c) => c.terminal === "tokens")!;
      const costChain = evaluation.attribution.chains.find((c) => c.terminal === "cost")!;
      const f = (key: string) => chain.factors.find((row) => row.factor === key)!.logRatio as number;
      const level = (source: ErrorSource) =>
        evaluation.attribution.levels.find((l) => l.source === source)!.logRatio as number;

      // agent-hours = effort x (operating hours per effort-hour)
      expect(level("active_agent_hours"), evaluation.fixtureId).toBeCloseTo(
        f("ai_effort_hours") + f("agent_hours_per_effort_hour"),
        5,
      );
      // burn = (loops per agent-hour) x (tokens per loop)
      expect(level("token_burn_per_agent_hour"), evaluation.fixtureId).toBeCloseTo(
        f("loops_per_agent_hour") + f("tokens_per_loop"),
        5,
      );
      // tokens = agent-hours x burn
      expect(level("final_tokens"), evaluation.fixtureId).toBeCloseTo(
        level("active_agent_hours") + level("token_burn_per_agent_hour"),
        5,
      );
      expect(level("final_tokens")).toBeCloseTo(chain.totalLogRatio, 5);
      expect(level("final_cost")).toBeCloseTo(costChain.totalLogRatio, 5);
    }
  });

  it("shares are a magnitude accounting: they sum to one across the measured factors", () => {
    for (const evaluation of REPORT.evaluations) {
      for (const chain of evaluation.attribution.chains) {
        const shares = chain.factors
          .map((f) => f.shareOfExplainedMagnitude)
          .filter((s): s is number => s !== null);
        expect(shares.length, `${evaluation.fixtureId}/${chain.terminal}`).toBe(
          chain.factors.length,
        );
        expect(shares.reduce((sum, s) => sum + s, 0)).toBeCloseTo(1, 3);
        // The named culprit really is the largest share in its own row.
        expect(chain.dominant).not.toBeNull();
        expect(chain.dominant!.share).toBeCloseTo(Math.max(...shares), 4);
      }
    }
  });

  it("derives its material threshold from the framework's existing one, rather than inventing a second", () => {
    expect(MATERIAL_LOG_RATIO).toBeCloseTo(Math.log(1 + MATERIAL_ERROR_THRESHOLD), 12);
    for (const evaluation of REPORT.evaluations) {
      for (const chain of evaluation.attribution.chains) {
        expect(chain.materiallyWrong, `${evaluation.fixtureId}/${chain.terminal}`).toBe(
          Math.abs(chain.totalLogRatio) > MATERIAL_LOG_RATIO,
        );
      }
    }
  });
});

describe("error-source attribution: it moves to whichever link is broken", () => {
  it("names the operating-hours driver on the committed corpus, because that is where the error is", () => {
    // The corpus predicts a flat 2.0 operating hours per effort-hour on every
    // record while the authored outcomes range far wider, so the attribution
    // keeps landing on that link. That is a reading of the AUTHORING.
    const hours = REPORT.errorAttribution.dominantFactorCounts.find(
      (d) => d.factor === "agent_hours_per_effort_hour",
    );
    expect(hours).toBeDefined();
    expect(hours!.records).toBeGreaterThan(COMPLETED_PROJECT_FIXTURES.length / 2);
    expect(chainFor("hl-embedded-firmware", "tokens").dominant!.factor).toBe(
      "agent_hours_per_effort_hour",
    );
  });

  it("follows a 10x EFFORT defect to the effort link, and off the hours link", () => {
    const injected = withEffortScaled(PROBE_BASE, 10);
    const corpus = COMPLETED_PROJECT_FIXTURES.map((f) => (f.id === PROBE_BASE.id ? injected : f));
    const chain = evaluateFixture(injected, corpus).attribution.chains.find(
      (c) => c.terminal === "tokens",
    )!;
    // Undamaged, this fixture's error is carried by the hours-per-effort-hour
    // link. Scaling the effort estimate must move the culprit, not the label.
    expect(chainFor(PROBE_BASE.id, "tokens").dominant!.factor).toBe("agent_hours_per_effort_hour");
    expect(chain.dominant!.factor).toBe("ai_effort_hours");
    expect(chain.dominant!.share).toBeGreaterThan(0.5);
    expect(chain.closes).toBe(true);
  });

  it("follows a per-loop context defect to the tokens-per-loop link", () => {
    // Everything above tokens-per-loop is authored to match the forecast
    // exactly, so the whole error must land on the one link that moved.
    const probe = withRecordedOutcome(
      PROBE_BASE,
      {
        aiEffortHours: PROBE_FORECAST.aiEffortHours,
        agentHours: PROBE_FORECAST.agentHours,
        loops: PROBE_FORECAST.loops,
        totalTokens: PROBE_FORECAST.totalTokens * 1.5,
        tokensByType: undefined,
      },
      "per-loop-context",
    );
    const chain = evaluateFixture(probe, [probe]).attribution.chains.find(
      (c) => c.terminal === "tokens",
    )!;
    const factor = (key: string) => chain.factors.find((f) => f.factor === key)!;
    expect(factor("ai_effort_hours").logRatio).toBe(0);
    expect(factor("agent_hours_per_effort_hour").logRatio).toBe(0);
    expect(factor("loops_per_agent_hour").logRatio).toBe(0);
    expect(chain.dominant!.factor).toBe("tokens_per_loop");
    expect(chain.dominant!.share).toBeCloseTo(1, 3);
    expect(factor("tokens_per_loop").logRatio!).toBeCloseTo(Math.log(1 / 1.5), 5);
  });

  it("the sentence follows the numbers — a different broken link produces a different sentence", () => {
    const contextProbe = withRecordedOutcome(
      PROBE_BASE,
      {
        aiEffortHours: PROBE_FORECAST.aiEffortHours,
        agentHours: PROBE_FORECAST.agentHours,
        loops: PROBE_FORECAST.loops,
        totalTokens: PROBE_FORECAST.totalTokens * 1.5,
        tokensByType: undefined,
      },
      "context",
    );
    const contextSentence = evaluateFixture(contextProbe, [contextProbe]).attribution.statements[0];
    const hoursSentence = attributionFor("hl-embedded-firmware").statements[0];

    expect(hoursSentence).toMatch(/Final tokens ran HIGH/);
    expect(hoursSentence).toMatch(/operating hours per effort-hour/);
    expect(contextSentence).toMatch(/Final tokens ran LOW/);
    expect(contextSentence).toMatch(/tokens per loop/);
    // Same code, same template, different culprit: nothing here is selected
    // from a list of pre-written phrases.
    expect(contextSentence).not.toBe(hoursSentence);
  });
});

describe("error-source attribution: the statements the report can produce", () => {
  it('says "final tokens were high because agent-hours were overestimated"', () => {
    const statements = attributionFor("hl-embedded-firmware").statements.join(" ");
    expect(statements).toMatch(/Final tokens ran HIGH by 2\.\d\dx/);
    expect(statements).toMatch(
      /the link that carried it is operating hours per effort-hour at 9\d\.\d%/,
    );
    expect(statements).toMatch(/agent operating hours carried the token error/);
  });

  it('says "agent-hours were accurate, but token burn per hour was underestimated"', () => {
    const probe = withRecordedOutcome(
      PROBE_BASE,
      {
        aiEffortHours: PROBE_FORECAST.aiEffortHours,
        agentHours: PROBE_FORECAST.agentHours,
        loops: PROBE_FORECAST.loops,
        totalTokens: PROBE_FORECAST.totalTokens * 1.5,
        tokensByType: undefined,
      },
      "burn",
    );
    const attribution = evaluateFixture(probe, [probe]).attribution;
    const hours = attribution.levels.find((l) => l.source === "active_agent_hours")!;
    const burn = attribution.levels.find((l) => l.source === "token_burn_per_agent_hour")!;
    expect(hours.logRatio).toBe(0);
    expect(burn.logRatio!).toBeCloseTo(Math.log(1 / 1.5), 5);
    expect(attribution.statements.join(" ")).toMatch(
      /Agent operating hours were exact and token burn per agent-hour was LOW by 1\.50x; of the two, token burn per agent-hour carried the token error \(hours hold 0\.0% of the combined magnitude\)/,
    );
  });

  it('says "repository-context usage was underestimated"', () => {
    // Recorded per-loop repository context authored at exactly 2x the modeled
    // 56k, with the rest of the invoice split summing to the recorded total.
    const loops = PROBE_FORECAST.loops;
    const repositoryTokens = 112_000 * loops;
    const total = PROBE_FORECAST.totalTokens * 1.5;
    const remainder = total - repositoryTokens;
    const probe = withRecordedOutcome(
      PROBE_BASE,
      {
        aiEffortHours: PROBE_FORECAST.aiEffortHours,
        agentHours: PROBE_FORECAST.agentHours,
        loops,
        totalTokens: total,
        tokensByType: {
          uncachedInput: remainder / 2,
          cachedRead: repositoryTokens * 0.9,
          cacheWrite: repositoryTokens * 0.1,
          tool: remainder / 4,
          output: remainder / 4,
        },
      },
      "repo-context",
    );
    const attribution = evaluateFixture(probe, [probe]).attribution;
    const repository = attribution.perLoop.components.find(
      (c) => c.component === "repository_context",
    )!;
    expect(repository.status).toBe("measured");
    expect(repository.predictedPerLoop).toBe(56_000);
    expect(repository.actualPerLoop).toBeCloseTo(112_000, 4);
    expect(repository.direction).toBe("low");
    expect(attribution.statements.join(" ")).toMatch(
      /Per-loop repository context \(cached read \+ cache write\) was LOW by 2\.00x against the recorded split/,
    );
  });

  it('says "retry volume caused the majority of the error"', () => {
    // Every link above tokens-per-loop authored to match the forecast, and the
    // recorded total authored at EXACTLY the retry counterfactual: the modeled
    // retry factor is then the only term that moved, so it must explain all of
    // the remaining error.
    const benchmarks = DEFAULT_AI_USAGE_BENCHMARKS;
    const nonCachedPerLoop =
      (benchmarks.perLoopTokens.uncachedInput.expected +
        benchmarks.perLoopTokens.tool.expected +
        benchmarks.perLoopTokens.output.expected) *
      benchmarks.reviewIterationMultiplier.expected;
    const cachedPerLoop =
      benchmarks.perLoopTokens.cachedRead.expected *
      (1 + benchmarks.cacheWriteFractionOfCachedRead);
    const counterfactualPerLoop = cachedPerLoop + nonCachedPerLoop;
    const probe = withRecordedOutcome(
      PROBE_BASE,
      {
        aiEffortHours: PROBE_FORECAST.aiEffortHours,
        agentHours: PROBE_FORECAST.agentHours,
        loops: PROBE_FORECAST.loops,
        // retriesObserved: 0 => a recorded retry factor of exactly 1.0.
        retriesObserved: 0,
        totalTokens: counterfactualPerLoop * PROBE_FORECAST.loops,
        tokensByType: undefined,
      },
      "retry",
    );
    const attribution = evaluateFixture(probe, [probe]).attribution;
    const retry = attribution.perLoop.retry;
    expect(retry.status).toBe("measured");
    expect(retry.recordedRetryFactor).toBe(1);
    expect(retry.predictedRetryFactor).toBe(benchmarks.retryDebugMultiplier.expected);
    expect(retry.signedShareOfTokenError!).toBeCloseTo(1, 3);
    expect(retry.majorityOfTokenError).toBe(true);
    expect(attribution.statements.join(" ")).toMatch(
      /Retry volume caused the MAJORITY of the token error/,
    );
    // And it says which half of the iteration term it could NOT speak to.
    expect(attribution.statements.join(" ")).toMatch(
      /review-iteration multiplier has no recorded counterpart/,
    );
  });

  it("the retry counterfactual self-checks the composition it depends on", () => {
    for (const evaluation of REPORT.evaluations) {
      const check = evaluation.attribution.perLoop.retry.recompositionCheck;
      expect(check.reproduces, evaluation.fixtureId).toBe(true);
      expect(check.relativeDifference).toBeLessThanOrEqual(CHAIN_CLOSURE_TOLERANCE);
      expect(check.recomposed).toBeCloseTo(check.reference, 2);
    }
  });
});

describe("error-source attribution: `unavailable` is a result, never an inference", () => {
  it("reports the AI-addressable share unavailable on every record, and names the missing field", () => {
    const rollup = REPORT.errorAttribution.bySource.find(
      (r) => r.source === "ai_addressable_share",
    )!;
    expect(rollup.comparedOn).toBe(0);
    expect(rollup.unavailableOn).toBe(COMPLETED_PROJECT_FIXTURES.length);
    expect(rollup.medianLogRatio).toBeNull();
    expect(rollup.foldError).toBeNull();
    expect(rollup.requiredFields.join(" ")).toMatch(/totalEffortHours/);
    // Named refusals: neither the plan's own total nor the review/rework hours
    // may stand in for the missing denominator.
    expect(rollup.unavailableReasons.join(" ")).toMatch(/NOT inferred from the plan's own total/);
    expect(rollup.unavailableReasons.join(" ")).toMatch(/reviewHours/);

    // The two links whose PRODUCT is recorded are carried as an unresolved
    // split on the factor, not silently collapsed into it.
    const split = chainFor("nw-payments-ledger", "tokens").factors.find(
      (f) => f.factor === "ai_effort_hours",
    )!.unresolvedSplit;
    expect(split.map((p) => p.part)).toEqual([
      "total_delivered_engineering_effort",
      "ai_addressable_share",
    ]);
    for (const part of split) {
      expect(part.status).toBe("unavailable");
      expect(part.actual).toBeNull();
    }
  });

  it("leaves an OPEN residual when an intermediate actual goes missing, rather than back-solving it", () => {
    // Strip the one field that makes the top two factors measurable. The total
    // error is unchanged, so a framework that inferred the missing link would
    // still close at 100% — while reporting a number it invented.
    const stripped = withRecordedOutcome(PROBE_BASE, { aiEffortHours: 0 }, "no-effort");
    const chain = evaluateFixture(stripped, [stripped]).attribution.chains.find(
      (c) => c.terminal === "tokens",
    )!;
    const intact = chainFor(PROBE_BASE.id, "tokens");

    expect(chain.totalLogRatio).toBeCloseTo(intact.totalLogRatio, 5);
    expect(chain.unexplainedFactors).toEqual(["ai_effort_hours", "agent_hours_per_effort_hour"]);
    expect(chain.closes).toBe(false);
    // The residual is REPORTED, and it is the size of the links that vanished.
    expect(Math.abs(chain.residualLogRatio)).toBeGreaterThan(CHAIN_CLOSURE_TOLERANCE);
    expect(chain.explainedLogRatio).not.toBeCloseTo(chain.totalLogRatio, 5);
    for (const factor of chain.factors.filter((f) => f.status === "unavailable")) {
      expect(factor.logRatio).toBeNull();
      expect(factor.shareOfExplainedMagnitude).toBeNull();
      expect(factor.actual).toBeNull();
      expect(factor.unavailableReason!.length).toBeGreaterThan(10);
    }
    // Shares of what SURVIVED still sum to one — they are a share of the
    // EXPLAINED magnitude, and the report names the links missing from it.
    const shares = chain.factors
      .map((f) => f.shareOfExplainedMagnitude)
      .filter((s): s is number => s !== null);
    expect(shares.reduce((sum, s) => sum + s, 0)).toBeCloseTo(1, 3);
  });

  it("withholds a per-loop category on records that carry no invoice split", () => {
    const without = REPORT.evaluations.filter(
      (e) => !e.contractFieldsPresent.includes("actual.tokensByType"),
    );
    const withSplit = REPORT.evaluations.filter((e) =>
      e.contractFieldsPresent.includes("actual.tokensByType"),
    );
    expect(without.length).toBeGreaterThan(0);
    expect(withSplit.length).toBeGreaterThan(0);
    for (const evaluation of without) {
      expect(evaluation.attribution.perLoop.comparableComponents, evaluation.fixtureId).toBe(0);
      for (const component of evaluation.attribution.perLoop.components) {
        expect(component.actualPerLoop).toBeNull();
        expect(component.shareOfPerLoopDiscrepancy).toBeNull();
        expect(component.unavailableReason).toMatch(/tokensByType/);
      }
      expect(evaluation.attribution.statements.join(" ")).toMatch(
        /Per-loop category split: UNAVAILABLE/,
      );
    }
    for (const evaluation of withSplit) {
      expect(evaluation.attribution.perLoop.comparableComponents, evaluation.fixtureId).toBe(4);
      const shares = evaluation.attribution.perLoop.components
        .map((c) => c.shareOfPerLoopDiscrepancy)
        .filter((s): s is number => s !== null);
      expect(shares.reduce((sum, s) => sum + s, 0)).toBeCloseTo(1, 3);
    }
  });
});

describe("error-source attribution: synthetic fixtures can never become evidence", () => {
  it("labels every intermediate reading as fixture authoring, in the same sentence as the number", () => {
    expect(REPORT.corpus.allSynthetic).toBe(true);
    const readings = [
      ...REPORT.errorAttribution.statements,
      ...REPORT.errorAttribution.bySource.map((r) => r.statement),
      ...REPORT.errorAttribution.answerability.map((r) => r.canAnswer),
      ...REPORT.evaluations.flatMap((e) => e.attribution.statements),
    ];
    expect(readings.length).toBeGreaterThan(50);
    for (const reading of readings) {
      if (/\d/.test(reading)) {
        expect(reading, reading.slice(0, 90)).toContain(FIXTURE_AUTHORING_LABEL);
      }
    }
    // METHOD sentences are the only unlabelled ones, and they carry no
    // measurement — which is why they are a separate field rather than an
    // exemption inside `statements`.
    expect(REPORT.errorAttribution.method.length).toBeGreaterThan(0);
    for (const sentence of REPORT.errorAttribution.method) {
      expect(sentence).not.toContain(FIXTURE_AUTHORING_LABEL);
    }
    // Every per-record reading carries its standing as a noun phrase too, so a
    // table row lifted out of the report keeps it.
    for (const evaluation of REPORT.evaluations) {
      expect(evaluation.attribution.standing).toMatch(/fixture authoring/);
      expect(evaluation.attribution.syntheticAuthoring).toBe(true);
    }
  });

  it("hands the claim path a FILTERED array, so no synthetic record can be counted", () => {
    const attributions = REPORT.evaluations.map((e) => e.attribution);
    expect(attributionEvidenceRecords(attributions)).toEqual([]);
    expect(REPORT.errorAttribution.evidenceRecords).toBe(0);
    expect(REPORT.errorAttribution.evidenceRecordIds).toEqual([]);
    expect(REPORT.errorAttribution.claim.emitted).toBe(false);
    if (!REPORT.errorAttribution.claim.emitted) {
      expect(REPORT.errorAttribution.claim.reason).toMatch(/every outcome is authored/);
    }
    // BOTH axes are required. Relabelling the ORIGIN alone does not promote a
    // record whose CATEGORY still says it was authored to drive metric code.
    const originOnly = computeAiAccuracyReport(COMPLETED_PROJECT_FIXTURES.map(asRecorded));
    expect(originOnly.corpus.allSynthetic).toBe(false);
    expect(originOnly.overall.cost.headline.emitted).toBe(true);
    expect(originOnly.errorAttribution.evidenceRecords).toBe(0);
    expect(originOnly.errorAttribution.claim.emitted).toBe(false);
  });

  it("relabelling both axes changes ONLY the presentation gates, never a number", () => {
    const relabelled = computeAiAccuracyReport(COMPLETED_PROJECT_FIXTURES.map(asEvidenceRecord));

    // Identical arithmetic, record by record and link by link.
    for (const before of REPORT.evaluations) {
      const after = relabelled.evaluations.find((e) => e.fixtureId === before.fixtureId)!;
      for (const terminal of ["tokens", "cost"] as const) {
        const a = before.attribution.chains.find((c) => c.terminal === terminal)!;
        const b = after.attribution.chains.find((c) => c.terminal === terminal)!;
        expect(b.totalLogRatio, before.fixtureId).toBe(a.totalLogRatio);
        expect(b.dominant!.factor).toBe(a.dominant!.factor);
        expect(b.dominant!.share).toBe(a.dominant!.share);
        expect(b.factors.map((f) => f.logRatio)).toEqual(a.factors.map((f) => f.logRatio));
      }
      expect(after.attribution.levels.map((l) => l.logRatio)).toEqual(
        before.attribution.levels.map((l) => l.logRatio),
      );
    }
    for (const source of ERROR_SOURCES) {
      const a = REPORT.errorAttribution.bySource.find((r) => r.source === source)!;
      const b = relabelled.errorAttribution.bySource.find((r) => r.source === source)!;
      expect(b.medianLogRatio, source).toBe(a.medianLogRatio);
      expect(b.foldError).toBe(a.foldError);
      expect(b.comparedOn).toBe(a.comparedOn);
      expect(b.unavailableOn).toBe(a.unavailableOn);
    }

    // Only the gates moved: the reference records become evidence-eligible,
    // the claim is emitted, and the authoring label disappears everywhere.
    expect(relabelled.errorAttribution.evidenceRecords).toBe(
      COMPLETED_PROJECT_FIXTURES.filter((f) => !f.holdout).length,
    );
    expect(relabelled.errorAttribution.claim.emitted).toBe(true);
    const sentences = [
      ...relabelled.errorAttribution.statements,
      ...relabelled.errorAttribution.bySource.map((r) => r.statement),
      ...relabelled.errorAttribution.answerability.map((r) => r.canAnswer),
      ...relabelled.evaluations.flatMap((e) => e.attribution.statements),
    ];
    for (const sentence of sentences) {
      expect(sentence).not.toContain(FIXTURE_AUTHORING_LABEL);
    }
    // A hold-out record is still never evidence, on either axis.
    expect(relabelled.errorAttribution.evidenceRecordIds).not.toContain("cb-ml-experimentation");
  });

  it("states what the corpus can and cannot answer for each of the eight quantities", () => {
    const answers = REPORT.errorAttribution.answerability;
    expect(answers.map((a) => a.source)).toEqual([...ERROR_SOURCES]);
    for (const answer of answers) {
      expect(answer.canAnswer.length, answer.source).toBeGreaterThan(30);
      expect(answer.cannotAnswer.length, answer.source).toBeGreaterThan(30);
      // While every record is authored, the evidential answer is the same one
      // eight times — and it is stated eight times rather than once.
      expect(answer.evidentialStanding).toBe("none_every_record_authored");
      expect(answer.cannotAnswer).toMatch(/authored/);
    }
    const byKey = new Map(answers.map((a) => [a.source, a]));
    expect(byKey.get("final_tokens")!.comparability).toBe("compared_on_every_record");
    expect(byKey.get("ai_addressable_share")!.comparability).toBe("never_comparable");
    expect(byKey.get("project_classification")!.comparability).toBe("compared_against_input_only");
  });
});

describe("error-source attribution: rendering", () => {
  it("renders the attribution, with every row carrying what it measures", () => {
    const markdown = renderAiAccuracyReport(REPORT);
    expect(markdown).toContain("### Error attribution — which link in the chain carried it");
    expect(markdown).toContain("#### The eight quantities, evaluated separately");
    expect(markdown).toContain("#### What this corpus can and cannot answer, per quantity");
    expect(markdown).toContain("#### Per-fixture attribution of the token error");
    expect(markdown).toContain("#### Inside `tokens per loop`");
    for (const source of ERROR_SOURCES) {
      expect(markdown, source).toContain(`\`${source}\``);
    }
    // Every per-fixture attribution row names the fixture AND what the row's
    // numbers are a reading of, in the row itself.
    for (const evaluation of REPORT.evaluations) {
      const rows = markdown
        .split("\n")
        .filter((line) => line.startsWith(`| \`${evaluation.fixtureId}\` |`));
      expect(
        rows.filter((line) => line.includes("fixture authoring")).length,
        evaluation.fixtureId,
      ).toBeGreaterThanOrEqual(2);
    }
    // The report says, in words, why log space and what an absent link does.
    expect(markdown).toMatch(/decomposed in LOG SPACE/);
    expect(markdown).toMatch(/A link with no recorded actual is reported `unavailable`/);
  });

  it("stays byte-identical across two runs, attribution included", () => {
    const first = computeAiAccuracyReport(COMPLETED_PROJECT_FIXTURES);
    const second = computeAiAccuracyReport(COMPLETED_PROJECT_FIXTURES);
    expect(JSON.stringify(second.errorAttribution)).toBe(JSON.stringify(first.errorAttribution));
    expect(JSON.stringify(second.evaluations.map((e) => e.attribution))).toBe(
      JSON.stringify(first.evaluations.map((e) => e.attribution)),
    );
    expect(renderAiAccuracyReport(second)).toBe(renderAiAccuracyReport(first));
  });
});
