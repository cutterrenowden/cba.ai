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
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AI_ACTUALS_MIN_SAMPLES } from "@cba/core";

import {
  AI_ACCURACY_FIXTURES_VERSION,
  COMPLETED_PROJECT_FIXTURES,
  companyEvidenceFor,
  computeAiAccuracyReport,
  evaluateFixture,
  MATERIAL_ERROR_THRESHOLD,
  MIN_SAMPLES_FOR_COVERAGE_PERCENTAGE,
  MIN_SAMPLES_FOR_HEADLINE,
  renderAiAccuracyReport,
  withEffortScaled,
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
    for (const file of ["fixtures.ts", "metrics.ts", "report.ts", "index.ts"]) {
      const code = stripComments(readFileSync(new URL(`./${file}`, import.meta.url), "utf8"));
      expect(code, file).not.toMatch(/Date\.now\(/);
      expect(code, file).not.toMatch(/Math\.random\(/);
      expect(code, file).not.toMatch(/new Date\b/);
    }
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

  it("breaks error down by company, project type, strategy, model, provider, familiarity", () => {
    expect(REPORT.grouped.map((g) => g.dimension)).toEqual([
      "company",
      "project type",
      "execution strategy",
      "model",
      "provider",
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

  it("and the ratio-based scale checks do NOT move — which is the whole point", () => {
    // Every method that is invariant under an effort-scale error must report
    // an IDENTICAL status before and after a 10x defect. If one of these ever
    // starts moving, this expectation should be updated deliberately, not
    // quietly: it would mean Layer 3 gained a genuinely new scale axis.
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
    // Layer 3 as a whole never noticed: no check failed, and the estimate
    // still "passed". Only the forecast-vs-actual metrics caught it.
    expect(after.scale.failed).toBe(0);
    expect(after.validationStatus).not.toBe("unresolved");
    expect(after.reconciles).toBe(true);
    expect(after.scalePassedWhileForecastMateriallyWrong).toBe(true);

    // Sharpest form: the burn check backed by this company's own recorded
    // history passed on a forecast that is 10x wrong, because burn per
    // agent-hour is unchanged when only the hours are wrong.
    expect(after.scale.companyHistory.status).toBe("passed");
    expect(after.scale.companyHistory.sampleSize).toBeGreaterThanOrEqual(
      MIN_SAMPLES_FOR_HEADLINE,
    );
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
