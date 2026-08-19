/**
 * Deterministic rendering of an `AiAccuracyReport` to Markdown.
 *
 * Pure formatting — no clock, no randomness, no I/O. The same report object
 * renders byte-identically every time, so the output can be committed and
 * diffed like the golden datasets.
 *
 * Rendering rules that are NOT cosmetic:
 * - The origin banner is the first thing on the page, and every fixture row
 *   carries its own origin. A reader who skims cannot miss that the corpus
 *   is synthetic.
 * - A metric is never printed without its N. Where a statistic's N differs
 *   from the fixture count (MdAPE drops zero actuals, the band statistics
 *   drop point forecasts), the statistic's OWN N is the one printed.
 * - A withheld number prints the reason it was withheld, never a zero and
 *   never a dash.
 * - The report is organised as FIVE READINGS that are never summed:
 *     1. arithmetic correctness
 *     2. structural validation coverage
 *     3. synthetic performance
 *     4. historical backtest performance
 *     5. unresolved predictive uncertainty
 *   Reading 4 is currently empty and says so in those words. A reader must
 *   not be able to assemble "the arithmetic reconciles" and "the errors look
 *   small on fixtures" into a claim that the product forecasts accurately.
 */
import type {
  AiAccuracyReport,
  ErrorSummary,
  GroupedErrors,
  MetricFamily,
} from "./metrics";
import { METRIC_FAMILY_LABELS, METRIC_FAMILIES, formatFailureCodes } from "./metrics";
import type { GatedStatistic } from "./skew-metrics";
import type { FixtureAttribution } from "./attribution";

function pct(value: number | null): string {
  if (value === null) return "n/a";
  const sign = value > 0 ? "+" : "";
  return `${sign}${(value * 100).toFixed(1)}%`;
}

function absPct(value: number | null): string {
  return value === null ? "n/a" : `${(value * 100).toFixed(1)}%`;
}

/** A gated statistic as a percentage, with its own N or its withheld marker. */
function gatedPct(stat: GatedStatistic): string {
  return stat.value === null ? "withheld" : `${(stat.value * 100).toFixed(1)}%`;
}

/** A gated statistic as a plain number (log-ratios, folds, band widths). */
function gatedNum(stat: GatedStatistic, digits: number, suffix = ""): string {
  return stat.value === null ? "withheld" : `${stat.value.toFixed(digits)}${suffix}`;
}

function tokensM(value: number): string {
  return `${Math.round(value / 1e6).toLocaleString("en-US")}M`;
}

function coverageCell(summary: ErrorSummary): string {
  const { coverage } = summary;
  if (coverage.n === 0) return "no range forecast";
  if (coverage.percentage !== null) {
    return `${coverage.inside}/${coverage.n} (${(coverage.percentage * 100).toFixed(0)}%)`;
  }
  return `${coverage.inside}/${coverage.n} (% withheld, N<20)`;
}

function headlineLine(summary: ErrorSummary, family: MetricFamily): string {
  return summary.headline.emitted
    ? `- **${summary.headline.claim}**`
    : `- ${METRIC_FAMILY_LABELS[family]}: headline claim WITHHELD — ${summary.headline.reason}`;
}

function groupTable(grouped: GroupedErrors): string[] {
  const lines: string[] = [
    `#### Error by ${grouped.dimension}`,
    "",
    `*${grouped.question}*`,
    "",
    "| " +
      [
        grouped.dimension,
        "N",
        "median abs err (cost)",
        "bias (cost)",
        "range coverage (cost)",
        "median abs err (tokens)",
        "MdAPE (tokens)",
        "WAPE (tokens)",
        "fold err (tokens)",
        "bias (agent-hours)",
      ].join(" | ") +
      " |",
    "|---|---:|---:|---:|---|---:|---:|---:|---:|---:|",
  ];
  for (const group of grouped.groups) {
    lines.push(
      "| " +
        [
          group.key,
          String(group.n),
          absPct(group.metrics.cost.medianAbsError),
          pct(group.metrics.cost.medianSignedError),
          coverageCell(group.metrics.cost),
          absPct(group.metrics.tokens.medianAbsError),
          gatedPct(group.metrics.tokens.skew.mdape),
          gatedPct(group.metrics.tokens.skew.wape),
          gatedNum(group.metrics.tokens.skew.foldError, 2, "x"),
          pct(group.metrics.agentHours.medianSignedError),
        ].join(" | ") +
        " |",
    );
  }
  lines.push("");
  const thin = grouped.groups.filter((g) => g.n < 3);
  if (thin.length > 0) {
    lines.push(
      `Below the 3-sample gate, so no claim is made for: ${thin
        .map((g) => `${g.key} (N=${g.n})`)
        .join(", ")}.`,
      "",
    );
  }
  return lines;
}

/** A log-ratio as the fold and direction an engineering leader reasons in. */
function foldCell(logRatio: number | null): string {
  if (logRatio === null) return "unavailable";
  if (logRatio === 0) return "exact";
  return `${logRatio > 0 ? "HIGH" : "LOW"} ${Math.exp(Math.abs(logRatio)).toFixed(2)}×`;
}

/**
 * A share, to ONE decimal. Two factors can hold 34.7% and 35.2% of the same
 * magnitude; at zero decimals both print "35%" while only one of them is named
 * in the `carried by` column, which reads as a rendering bug and is not one.
 */
function shareCell(share: number | null): string {
  return share === null ? "—" : `${(share * 100).toFixed(1)}%`;
}

/**
 * The error-source attribution, rendered inside reading 3.
 *
 * Rules that are NOT cosmetic here:
 * - Every table row carries a `measures` cell naming what that row's numbers
 *   are a reading OF. On an authored corpus that cell says "fixture authoring"
 *   next to the number, in the row, so a number lifted out of the table takes
 *   its standing with it.
 * - A link with no recorded actual prints `unavailable` and the field that
 *   would close it. It never prints a zero, a dash, or a value implied by the
 *   total.
 */
function attributionSection(report: AiAccuracyReport): string[] {
  const lines: string[] = [];
  const attribution = report.errorAttribution;
  const corpusStanding = report.corpus.allSynthetic
    ? "**fixture authoring**"
    : "mixed — read the row";

  lines.push(
    "### Error attribution — which link in the chain carried it",
    "",
    "A single error number per family cannot say WHY a forecast was wrong. A token total 2× too high because the agent-hours doubled and a token total 2× too high because the per-loop context doubled are the same percentage and two different defects.",
    "",
    "So the forecast is decomposed into the product it actually is:",
    "",
    "```",
    "tokens = aiEffortHours × (agentHours/aiEffortHours) × (loops/agentHours) × (tokens/loops)",
    "cost   = tokens × (cost/tokens)",
    "```",
    "",
    "**Method** — how the decomposition works. These three sentences carry no measurement:",
    "",
  );
  for (const sentence of attribution.method) {
    lines.push(`- ${sentence}`);
  }
  lines.push("", "**Readings** — every sentence below carries a measurement, and its standing with it:", "");
  for (const statement of attribution.statements) {
    lines.push(`- ${statement}`);
  }

  lines.push(
    "",
    "#### The eight quantities, evaluated separately",
    "",
    "| key | quantity | question | compared on | median error | typical fold | high / low | measures |",
    "|---|---|---|---|---|---:|---|---|",
  );
  for (const row of attribution.bySource) {
    lines.push(
      "| " +
        [
          `\`${row.source}\``,
          row.label,
          row.question,
          row.comparedOn > 0
            ? `${row.comparedOn} of ${row.n}`
            : row.comparedAgainstInputOn > 0
              ? `**input only** (${row.comparedAgainstInputOn} of ${row.n})`
              : `**0 of ${row.n}**`,
          foldCell(row.medianLogRatio),
          row.foldError === null ? "unavailable" : `${row.foldError.toFixed(2)}×`,
          row.comparedOn > 0 ? `${row.over} / ${row.under}` : "—",
          corpusStanding,
        ].join(" | ") +
        " |",
    );
  }
  lines.push("");
  for (const row of attribution.bySource) {
    lines.push(`- ${row.statement}`);
  }

  lines.push(
    "",
    "#### What this corpus can and cannot answer, per quantity",
    "",
    "Two different axes. **Comparability** is mechanical: does a record carry the field at all? **Evidential standing** is about the world, and on this corpus it is the same answer eight times.",
    "",
    "| quantity | comparability | can answer | cannot answer | would need |",
    "|---|---|---|---|---|",
  );
  for (const row of attribution.answerability) {
    lines.push(
      "| " +
        [
          row.label,
          `\`${row.comparability}\``,
          row.canAnswer,
          row.cannotAnswer,
          row.requiredFields.length > 0
            ? row.requiredFields.map((f) => `\`${f}\``).join(", ")
            : "nothing further",
        ].join(" | ") +
        " |",
    );
  }
  lines.push("");

  // ---- Per-fixture: the chain, factor by factor ----
  lines.push(
    "#### Per-fixture attribution of the token error",
    "",
    "Shares are of the log-space magnitude across the MEASURED factors. `closes` is true when every factor was measured and their log-ratios sum to the total within floating-point tolerance — i.e. when the shares are a complete accounting rather than a partial one.",
    "",
    "| fixture | tokens err | carried by | share | effort | hours/effort-hr | loops/agent-hr | tokens/loop | closes | measures |",
    "|---|---|---|---:|---|---|---|---|---|---|",
  );
  for (const evaluation of report.evaluations) {
    const chain = evaluation.attribution.chains.find((c) => c.terminal === "tokens");
    if (!chain) continue;
    const cell = (factor: string) => {
      const row = chain.factors.find((f) => f.factor === factor);
      if (!row) return "—";
      return row.logRatio === null
        ? "**unavailable**"
        : `${foldCell(row.logRatio)} (${shareCell(row.shareOfExplainedMagnitude)})`;
    };
    lines.push(
      "| " +
        [
          `\`${evaluation.fixtureId}\``,
          foldCell(chain.totalLogRatio),
          chain.dominant ? chain.dominant.label : "**nothing measurable**",
          chain.dominant ? shareCell(chain.dominant.share) : "—",
          cell("ai_effort_hours"),
          cell("agent_hours_per_effort_hour"),
          cell("loops_per_agent_hour"),
          cell("tokens_per_loop"),
          chain.closes ? "yes" : "**no**",
          evaluation.attribution.standing,
        ].join(" | ") +
        " |",
    );
  }
  lines.push("");

  // ---- Per-loop sub-diagnostics: repository context, tool ingestion, retry ----
  lines.push(
    "#### Inside `tokens per loop` — repository context, tool ingestion, retry volume",
    "",
    "Per-loop tokens are a SUM of billing categories, not a product, so the category shares below are computed in LINEAR space (each category's share of the summed absolute per-loop discrepancy). Mixing a log decomposition of a product with a log decomposition of a sum would produce shares that add up to nothing.",
    "",
    "Retry volume is isolated by COUNTERFACTUAL: tokens-per-loop is recomposed from the estimate's own resolved components with the recorded retry factor (`1 + retriesObserved / loops`, core's own definition) substituted for the modeled one, everything else held fixed. The review-iteration multiplier has no recorded counterpart and stays at its modeled value, so this isolates the retry half of the iteration term only.",
    "",
    "| fixture | repo context /loop | tool /loop | uncached /loop | output /loop | retry modeled → recorded | retry share of token error | measures |",
    "|---|---|---|---|---|---|---:|---|",
  );
  for (const evaluation of report.evaluations) {
    const perLoop = evaluation.attribution.perLoop;
    const component = (key: string) => {
      const row = perLoop.components.find((c) => c.component === key);
      if (!row) return "—";
      return row.status === "unavailable"
        ? "**unavailable**"
        : `${foldCell(row.logRatio)} (${shareCell(row.shareOfPerLoopDiscrepancy)})`;
    };
    const retry = perLoop.retry;
    lines.push(
      "| " +
        [
          `\`${evaluation.fixtureId}\``,
          component("repository_context"),
          component("tool_context"),
          component("uncached_input"),
          component("output"),
          retry.recordedRetryFactor === null
            ? "**unavailable**"
            : `${retry.predictedRetryFactor.toFixed(3)} → ${retry.recordedRetryFactor.toFixed(3)}`,
          retry.signedShareOfTokenError === null
            ? "unavailable"
            : `${(retry.signedShareOfTokenError * 100).toFixed(0)}%${retry.majorityOfTokenError ? " **(majority)**" : ""}`,
          evaluation.attribution.standing,
        ].join(" | ") +
        " |",
    );
  }
  lines.push("");

  // ---- The sentences, per fixture ----
  lines.push(
    "#### What the attribution says, per fixture",
    "",
    "Every sentence below is assembled from the numbers above — direction from the sign of a log-ratio, magnitude from its exponential, culprit from whichever factor holds the largest share. There is no list of candidate phrases to select from, so a corpus in which a different link carried the error produces a different sentence with no code change.",
    "",
  );
  for (const evaluation of report.evaluations) {
    const attributed: FixtureAttribution = evaluation.attribution;
    lines.push(
      `**\`${attributed.fixtureId}\`** — ${attributed.syntheticAuthoring ? "**SYNTHETIC**" : "recorded"}, reading measures ${attributed.standing}.`,
      "",
    );
    for (const statement of attributed.statements) {
      lines.push(`- ${statement}`);
    }
    lines.push("");
  }

  return lines;
}

export function renderAiAccuracyReport(report: AiAccuracyReport): string {
  const lines: string[] = [];

  lines.push("# AI-cost forecast accuracy report", "");

  // ---- Banner: first thing on the page, impossible to skim past. ----
  if (report.corpus.allSynthetic) {
    lines.push(
      "> ## ⚠ SYNTHETIC CORPUS — NOT EVIDENCE OF FORECAST ACCURACY",
      ">",
      `> ${report.corpus.originStatement}`,
      "",
    );
  } else {
    lines.push("> ## Mixed corpus — read the origin column", ">", `> ${report.corpus.originStatement}`, "");
  }

  lines.push(
    `Fixtures version \`${report.fixturesVersion}\` · ${report.corpus.total} completed projects ` +
      `(${report.corpus.reference} reference, ${report.corpus.holdout} hold-out).`,
    "",
    "Outcome origins: " +
      report.corpus.byOrigin.map((o) => `\`${o.origin}\` × ${o.count}`).join(", ") +
      ".",
    "",
    "Dataset categories: " +
      report.corpus.byCategory.map((c) => `\`${c.category}\` × ${c.count}`).join(", ") +
      ".",
    "",
  );

  // ---- The five readings, named up front so none can be mistaken for a total. ----
  lines.push(
    "## How to read this report — five readings, never summed",
    "",
    "Five different questions, answered with five different kinds of evidence. " +
      "They are reported separately and are **never combined into a single score**: " +
      "a perfect multiplication check does not offset an absent backtest, and small errors on authored fixtures are not evidence about anything.",
    "",
    "| # | reading | question | why it is never summed with the others |",
    "|---:|---|---|---|",
  );
  for (const section of report.sections) {
    lines.push(
      `| ${section.index} | **${section.title}** | ${section.question} | ${section.neverSummedBecause} |`,
    );
  }
  lines.push("");

  // ---- Headline gate ----
  lines.push("## Headline", "");
  for (const family of METRIC_FAMILIES) {
    lines.push(headlineLine(report.overall[family], family));
  }
  lines.push("");

  // ---- Dataset separation ----
  const sep = report.datasetSeparation;
  lines.push(
    "## Dataset separation — what each record may be used for",
    "",
    "| category | count | may be evidence? | purpose |",
    "|---|---:|---|---|",
  );
  for (const row of sep.byCategory) {
    // "yes" against a count of zero would read as though evidence existed.
    const eligibility = row.evidenceEligible
      ? row.count === 0
        ? "yes — but **none exist**"
        : "yes"
      : "**no**";
    lines.push(`| \`${row.category}\` | ${row.count} | ${eligibility} | ${row.purpose} |`);
  }
  lines.push("");
  for (const statement of sep.statements) {
    lines.push(`- ${statement}`);
  }
  lines.push(
    "",
    "### Dataset contract coverage",
    "",
    "What the standard asks a completed-project record to carry, and how much of it the corpus actually carries. " +
      "An absent field is absent — it is never defaulted to a benchmark, because a defaulted benchmark reads as a measurement two files later.",
    "",
    "| contract field | records carrying it | what stays unmeasurable without it |",
    "|---|---|---|",
  );
  for (const row of sep.contractCoverage) {
    lines.push(`| \`${row.field}\` | ${row.present} of ${row.n} | ${row.note} |`);
  }
  lines.push("");

  // ---- Reading 1 ----
  const section = (key: string) => report.sections.find((s) => s.key === key);
  const s1 = section("arithmetic_correctness");
  if (s1) {
    lines.push(`## Reading ${s1.index} — ${s1.title.toLowerCase()}`, "", `*${s1.question}*`, "");
    for (const statement of s1.statements) lines.push(`- ${statement}`);
    lines.push("");
  }

  // ---- Reading 2 ----
  const s2 = section("structural_validation_coverage");
  if (s2) {
    lines.push(`## Reading ${s2.index} — ${s2.title.toLowerCase()}`, "", `*${s2.question}*`, "");
    for (const statement of s2.statements) lines.push(`- ${statement}`);
    lines.push("");
    for (const statement of report.scaleCredibility.statements) {
      lines.push(`- ${statement}`);
    }
    lines.push(
      "",
      "| scale method | passed | failed | unavailable | moves under a 10× effort error? |",
      "|---|---:|---:|---:|---|",
    );
    for (const row of report.scaleCredibility.byMethod) {
      lines.push(
        `| \`${row.method}\` | ${row.passed} | ${row.failed} | ${row.unavailable} | ${row.independentOfEffortEstimate ? "yes" : "**no**"} |`,
      );
    }
    lines.push("");

    // Detectability: measured by injection, not asserted.
    const probes = report.defectDetectability.probes;
    if (probes.length > 0) {
      lines.push(
        "### Which defects Layer 3 can actually catch",
        "",
        `Measured by injecting a known effort defect into \`${report.defectDetectability.baselineFixtureId}\` and re-running Layer 3. ` +
          "A ledger of checks that all report `passed` means nothing unless something could have reported otherwise.",
        "",
        "**One row per (defect, evidence world).** Every column of a row is read from that row's single estimate — the ledger, the status, the codes and the revisions all describe the same run. " +
          "Comparing two rows tells you what measured company history buys; reading across a row tells you what Layer 3 did.",
        "",
      );
      for (const statement of report.defectDetectability.statements) {
        lines.push(`- ${statement}`);
      }
      lines.push(
        "",
        "| injected defect | evidence world | bare forecast error | Layer 3 status | blocked publication? | revisions | codes | caught by | still passed |",
        "|---|---|---:|---|---|---:|---|---|---:|",
      );
      for (const probe of probes) {
        for (const run of probe.runs) {
          lines.push(
            "| " +
              [
                probe.label,
                run.world === "with_company_evidence"
                  ? "with company history"
                  : "**no company history**",
                `${(probe.maxAbsError * 100).toFixed(0)}%`,
                run.publicationBlocked ? `**${run.validationStatus}**` : run.validationStatus,
                run.publicationBlocked ? "yes" : "**no**",
                String(run.revisions),
                formatFailureCodes(run.failureCodes),
                run.caughtBy.length > 0
                  ? run.caughtBy.map((m) => `\`${m}\``).join(", ")
                  : "**nothing**",
                String(run.stillPassed.length),
              ].join(" | ") +
              " |",
          );
        }
      }
      lines.push("");
      for (const probe of probes) lines.push(`- ${probe.statement}`);
      lines.push("");
    }

    const blind = report.evaluations.filter((e) => e.scalePassedWhileForecastMateriallyWrong);
    if (blind.length > 0) {
      lines.push(
        "### Forecasts that passed every runnable scale check and were still materially wrong",
        "",
      );
      for (const e of blind) {
        lines.push(
          `- \`${e.fixtureId}\` — cost error ${pct(e.errors.cost.signedError)}, agent-hours error ` +
            `${pct(e.errors.agentHours.signedError)}, scale standing \`${e.scale.standing}\`, ` +
            `${e.scale.passed} check(s) passed / ${e.scale.unavailable} unavailable / 0 failed.`,
        );
      }
      lines.push("");
    }
  }

  // ---- Reading 3 ----
  const s3 = section("synthetic_performance");
  if (s3) {
    lines.push(`## Reading ${s3.index} — ${s3.title.toLowerCase()}`, "", `*${s3.question}*`, "");
    lines.push(`> ${s3.neverSummedBecause}`, "");
    for (const statement of s3.statements) lines.push(`- ${statement}`);
    lines.push("");
  }

  lines.push(
    "### Central error and range coverage",
    "",
    "Signed error is `(forecast expected − actual) / actual`; positive means the forecast ran HIGH.",
    "",
    "| metric | N | median abs error | median signed error (bias) | over | under | min | max | range coverage |",
    "|---|---:|---:|---:|---:|---:|---:|---:|---|",
  );
  for (const family of METRIC_FAMILIES) {
    const s = report.overall[family];
    lines.push(
      "| " +
        [
          METRIC_FAMILY_LABELS[family],
          String(s.n),
          absPct(s.medianAbsError),
          pct(s.medianSignedError),
          String(s.over),
          String(s.under),
          pct(s.minSignedError),
          pct(s.maxSignedError),
          coverageCell(s),
        ].join(" | ") +
        " |",
    );
  }
  lines.push("");
  for (const family of METRIC_FAMILIES) {
    const reason = report.overall[family].coverage.withheldReason;
    if (reason) lines.push(`- ${METRIC_FAMILY_LABELS[family]} coverage: ${reason}`);
  }
  lines.push("");

  // ---- Skew-aware metrics ----
  lines.push(
    "### Error on a positive, heavily skewed quantity",
    "",
    "Token consumption is strictly positive and spans orders of magnitude, so one central number cannot describe it. " +
      "**MdAPE** weights every project equally. **WAPE** (`Σ|forecast−actual| / Σactual`) weights every token equally, so a large project cannot hide inside a favourable median. " +
      "The **log-ratio** error is symmetric under inversion — 2× too high and 2× too low are the same size of mistake — and its exponential is the **fold error**, the number an engineering leader actually reasons in.",
    "",
    "Each statistic carries its OWN N, which is not always the fixture count: MdAPE and WAPE drop points with a non-positive actual, the log-ratio drops points where either side is non-positive, and the band width drops point forecasts.",
    "",
    "MdAPE and the median absolute error above are the same statistic when every actual is positive; they can differ in the last displayed digit because MdAPE is taken over unrounded ratios and the median absolute error over per-fixture values already rounded to four places. MdAPE additionally states how many points it dropped, which the median absolute error does not.",
    "",
    "| metric | N (MdAPE) | MdAPE | WAPE | median &#124;ln(forecast/actual)&#124; | fold error | median band width (high/low) |",
    "|---|---:|---:|---:|---:|---:|---:|",
  );
  for (const family of METRIC_FAMILIES) {
    const k = report.overall[family].skew;
    lines.push(
      "| " +
        [
          METRIC_FAMILY_LABELS[family],
          String(k.mdape.n),
          gatedPct(k.mdape),
          gatedPct(k.wape),
          gatedNum(k.medianAbsLogRatioError, 3),
          gatedNum(k.foldError, 2, "×"),
          k.medianIntervalWidthRatio.value === null
            ? "withheld"
            : `${k.medianIntervalWidthRatio.value.toFixed(2)}× (N=${k.medianIntervalWidthRatio.n})`,
        ].join(" | ") +
        " |",
    );
  }
  lines.push("");
  for (const family of METRIC_FAMILIES) {
    const k = report.overall[family].skew;
    const reasons = [
      k.mdape.withheldReason ? `MdAPE — ${k.mdape.withheldReason}` : null,
      k.wape.withheldReason ? `WAPE — ${k.wape.withheldReason}` : null,
      k.medianAbsLogRatioError.withheldReason
        ? `log-ratio — ${k.medianAbsLogRatioError.withheldReason}`
        : null,
      k.medianIntervalWidthRatio.withheldReason
        ? `band width — ${k.medianIntervalWidthRatio.withheldReason}`
        : null,
    ].filter((r): r is string => r !== null);
    for (const reason of reasons) {
      lines.push(`- ${METRIC_FAMILY_LABELS[family]}: ${reason}`);
    }
    if (k.excludedZeroActual > 0) {
      lines.push(
        `- ${METRIC_FAMILY_LABELS[family]}: ${k.excludedZeroActual} point(s) excluded from MdAPE/WAPE for having no positive recorded actual.`,
      );
    }
  }
  lines.push("");

  // ---- Fold bands ----
  lines.push(
    "### How often the forecast landed within a fold of the actual",
    "",
    "Counts, always. Percentages only above the 20-outcome gate — a \"7 of 10\" observation is an honest count and a dishonest rate.",
    "",
    "| metric | " +
      (report.overall.tokens.skew.withinFold.map((b) => `within ${b.fold}×`).join(" | ") || "—") +
      " |",
    "|---|" + report.overall.tokens.skew.withinFold.map(() => "---|").join(""),
  );
  for (const family of METRIC_FAMILIES) {
    const bands = report.overall[family].skew.withinFold;
    lines.push(
      "| " +
        [
          METRIC_FAMILY_LABELS[family],
          ...bands.map((b) =>
            b.percentage !== null
              ? `${b.within}/${b.n} (${(b.percentage * 100).toFixed(0)}%)`
              : `${b.within}/${b.n} (% withheld, N<20)`,
          ),
        ].join(" | ") +
        " |",
    );
  }
  lines.push("");

  // ---- Large-project guard ----
  lines.push(
    "### Large-project guard — WAPE against MdAPE",
    "",
    "The check that a favourable median is not hiding badly forecast large projects. " +
      "Its summary sentences are the last bullets of this reading, above; the detail follows.",
    "",
    "| metric | MdAPE (per project) | WAPE (per token) | excess | verdict |",
    "|---|---:|---:|---:|---|",
  );
  for (const row of report.largeProjectGuard.byFamily) {
    lines.push(
      "| " +
        [
          METRIC_FAMILY_LABELS[row.family],
          absPct(row.mdape),
          absPct(row.wape),
          row.excess === null ? "n/a" : pct(row.excess),
          row.materialDivergence
            ? "**LARGE PROJECTS FORECAST WORSE**"
            : "no material divergence",
        ].join(" | ") +
        " |",
    );
  }
  lines.push("");
  for (const row of report.largeProjectGuard.byFamily) {
    lines.push(`- ${row.statement}`);
  }
  lines.push(
    "",
    "The largest-actual fixtures, named individually so the verdict above can be checked against the rows rather than taken on trust:",
    "",
    "| fixture | recorded tokens | scale band | tokens err | cost err | agent-hours err |",
    "|---|---:|---|---:|---:|---:|",
  );
  for (const row of report.largeProjectGuard.largest) {
    lines.push(
      "| " +
        [
          `\`${row.fixtureId}\``,
          tokensM(row.actualTotalTokens),
          row.tokenScale,
          pct(row.signedErrors.tokens),
          pct(row.signedErrors.cost),
          pct(row.signedErrors.agentHours),
        ].join(" | ") +
        " |",
    );
  }
  lines.push("");

  // ---- Error-source attribution ----
  lines.push(...attributionSection(report));

  // ---- Groupings ----
  lines.push("### Error breakdowns", "");
  for (const grouped of report.grouped) {
    lines.push(...groupTable(grouped));
  }

  // ---- Per-fixture ledger ----
  lines.push(
    "### Per-fixture ledger",
    "",
    "| fixture | origin | category | company | type | strategy | model | familiarity | scale band | cost err | tokens err | agent-hours err | in range (cost) | reconciles | scale standing |",
    "|---|---|---|---|---|---|---|---|---|---:|---:|---:|---|---|---|",
  );
  for (const e of report.evaluations) {
    lines.push(
      "| " +
        [
          `\`${e.fixtureId}\``,
          e.synthetic ? `**SYNTHETIC** (\`${e.origin}\`)` : `\`${e.origin}\``,
          `\`${e.category}\``,
          e.companyId,
          e.projectType,
          e.strategy,
          e.modelId,
          e.familiarity + (e.holdout ? " (hold-out)" : ""),
          e.tokenScale,
          pct(e.errors.cost.signedError),
          pct(e.errors.tokens.signedError),
          pct(e.errors.agentHours.signedError),
          e.errors.cost.withinRange === null ? "n/a" : e.errors.cost.withinRange ? "yes" : "**no**",
          e.reconciles ? "yes" : "**no**",
          e.scale.standing,
        ].join(" | ") +
        " |",
    );
  }
  lines.push("");

  // ---- Reading 4 ----
  const s4 = section("historical_backtest_performance");
  if (s4) {
    lines.push(`## Reading ${s4.index} — ${s4.title.toLowerCase()}`, "", `*${s4.question}*`, "");
    for (const statement of s4.statements) lines.push(`- ${statement}`);
    lines.push("");
  }

  // ---- Reading 5 ----
  const s5 = section("unresolved_predictive_uncertainty");
  if (s5) {
    lines.push(`## Reading ${s5.index} — ${s5.title.toLowerCase()}`, "", `*${s5.question}*`, "");
    for (const statement of s5.statements) lines.push(`- ${statement}`);
    lines.push("");
  }

  // ---- Honesty ledger ----
  lines.push(
    "### Honesty ledger — benchmark vs measured vs missing",
    "",
    "| driver | benchmark today | measured from this corpus | measurement origin | status |",
    "|---|---|---|---|---|",
  );
  for (const entry of report.benchmarkLedger) {
    lines.push(
      `| \`${entry.driver}\` | ${entry.benchmark} | ${entry.corpusMeasured} | ${entry.measurementOrigin} | \`${entry.status}\` |`,
    );
  }
  lines.push("");
  for (const entry of report.benchmarkLedger) {
    lines.push(`- **${entry.driver}** — ${entry.note}`);
  }
  lines.push("");

  // ---- Limitations ----
  lines.push("### What these numbers do NOT prove", "");
  for (const limitation of report.limitations) {
    lines.push(`- ${limitation}`);
  }
  lines.push("");

  // ---- Fixture provenance, one line each ----
  lines.push("## Fixture provenance", "");
  for (const e of report.evaluations) {
    lines.push(
      `- \`${e.fixtureId}\` — origin \`${e.origin}\`${e.synthetic ? " (SYNTHETIC — authored, not measured)" : ""}, category \`${e.category}\`. ${e.provenance}` +
        (e.contractFieldsPresent.length > 0
          ? ` Carries: ${e.contractFieldsPresent.map((f) => `\`${f}\``).join(", ")}.`
          : " Carries no optional dataset-contract block."),
    );
  }
  lines.push("");

  return lines.join("\n");
}
