/**
 * RENDER THE FORECAST-VERSUS-MEASURED COMPARISON.
 *
 *   pnpm --filter @cba/evals run benchmark:chart
 *
 * Reads the benchmark store, keeps only records that are measured evidence,
 * and writes one self-contained HTML file. Makes no network request, executes
 * no agent, and bills nothing.
 *
 * With zero measured executions — which is where this repository is — it writes
 * the EMPTY STATE rather than an empty chart, and exits 0. That is not a
 * failure: "we have not run this yet" is the honest output, and a page that
 * drew axes with nothing on them would imply we had.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

import {
  BENCHMARK_RESULTS_DIR,
  buildComparisonView,
  readBenchmarkRecords,
  renderComparisonChart,
} from "../src/benchmark/index";

function main(): void {
  const argv = process.argv.slice(2);
  const flag = (name: string): string | undefined => {
    const inline = argv.find((arg) => arg.startsWith(`--${name}=`));
    if (inline) return inline.split("=").slice(1).join("=");
    const at = argv.indexOf(`--${name}`);
    return at >= 0 ? argv[at + 1] : undefined;
  };

  const dir = flag("dir") ?? BENCHMARK_RESULTS_DIR;
  const out = flag("out") ?? join(dir, "comparison.html");

  const records = readBenchmarkRecords(dir);
  const view = buildComparisonView(records);
  const html = renderComparisonChart(view);

  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html, "utf8");

  const lines = [
    "",
    view.title,
    "=".repeat(view.title.length),
    `records read:        ${records.length}`,
    `measured executions: ${view.totalMeasuredRuns}`,
    `tasks:               ${view.tasks.length}`,
    `providers:           ${view.providers.join(", ") || "(none)"}`,
    "",
  ];
  if (view.isEmpty) {
    lines.push(
      `EMPTY STATE: ${view.emptyStateMessage}`,
      "",
      "  Nothing was drawn. No synthetic fixture is rendered as a measured value —",
      "  the view reads only records whose evidence class is `measured` and whose",
      "  outcome carries real numbers, and there are none.",
      "",
    );
  }
  for (const caveat of view.caveats) lines.push(`  - ${caveat}`);
  lines.push("", `written: ${out}`, "");
  process.stdout.write(lines.join("\n"));
}

main();
