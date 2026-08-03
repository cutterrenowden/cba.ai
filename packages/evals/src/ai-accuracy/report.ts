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
 * - A metric is never printed without its N.
 * - A withheld number prints the reason it was withheld, never a zero and
 *   never a dash.
 * - Question A (reconciliation) and question B (scale) get separate
 *   sections and are never combined into one score.
 */
import type {
  AiAccuracyReport,
  ErrorSummary,
  GroupedErrors,
  MetricFamily,
} from "./metrics";
import { METRIC_FAMILY_LABELS, METRIC_FAMILIES } from "./metrics";

function pct(value: number | null): string {
  if (value === null) return "n/a";
  const sign = value > 0 ? "+" : "";
  return `${sign}${(value * 100).toFixed(1)}%`;
}

function absPct(value: number | null): string {
  return value === null ? "n/a" : `${(value * 100).toFixed(1)}%`;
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
    `### Error by ${grouped.dimension}`,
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
        "bias (agent-hours)",
      ].join(" | ") +
      " |",
    "|---|---:|---:|---:|---|---:|---:|",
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
  );

  // ---- Headline gate ----
  lines.push("## Headline", "");
  for (const family of METRIC_FAMILIES) {
    lines.push(headlineLine(report.overall[family], family));
  }
  lines.push("");

  // ---- Overall metrics ----
  lines.push(
    "## Overall forecast error",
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

  // ---- Groupings ----
  lines.push("## Error breakdowns", "");
  for (const grouped of report.grouped) {
    lines.push(...groupTable(grouped));
  }

  // ---- Question A ----
  lines.push(
    "## Question A — does the price reconcile? (arithmetic)",
    "",
    report.arithmeticReconciliation.statement,
    "",
    `Reconciled: **${report.arithmeticReconciliation.passed} of ${report.arithmeticReconciliation.n}**.`,
    "",
  );

  // ---- Question B ----
  lines.push("## Question B — is the scale defensible? (independent methods)", "");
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
  lines.push(
    "",
    `Fixtures checked against same-company recorded history: **${report.scaleCredibility.checkedAgainstRecordedHistory}**. ` +
      `Benchmark-only: **${report.scaleCredibility.benchmarkOnly}**. Failed a scale check: **${report.scaleCredibility.failed}**.`,
    "",
    `Reconciled but scale unvalidated: **${report.scaleCredibility.reconciledButScaleUnvalidated}**. ` +
      `Passed every runnable scale check while materially mis-forecast: **${report.scaleCredibility.scalePassedWhileForecastMateriallyWrong}**.`,
    "",
  );

  // ---- Per-fixture ledger ----
  lines.push(
    "## Per-fixture ledger",
    "",
    "| fixture | origin | company | type | strategy | model | familiarity | cost err | tokens err | agent-hours err | in range (cost) | reconciles | scale standing |",
    "|---|---|---|---|---|---|---|---:|---:|---:|---|---|---|",
  );
  for (const e of report.evaluations) {
    lines.push(
      "| " +
        [
          `\`${e.fixtureId}\``,
          e.synthetic ? `**SYNTHETIC** (\`${e.origin}\`)` : `\`${e.origin}\``,
          e.companyId,
          e.projectType,
          e.strategy,
          e.modelId,
          e.familiarity + (e.holdout ? " (hold-out)" : ""),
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

  // ---- Honesty ledger ----
  lines.push(
    "## Honesty ledger — benchmark vs measured vs missing",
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
  lines.push("## What these numbers do NOT prove", "");
  for (const limitation of report.limitations) {
    lines.push(`- ${limitation}`);
  }
  lines.push("");

  // ---- Fixture provenance, one line each ----
  lines.push("## Fixture provenance", "");
  for (const e of report.evaluations) {
    lines.push(
      `- \`${e.fixtureId}\` — origin \`${e.origin}\`${e.synthetic ? " (SYNTHETIC — authored, not measured)" : ""}. ${e.provenance}`,
    );
  }
  lines.push("");

  return lines.join("\n");
}
