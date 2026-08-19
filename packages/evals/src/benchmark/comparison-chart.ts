/**
 * THE COMPARISON CHART, RENDERED FROM MEASURED RECORDS ONLY.
 *
 * A pure string function: it takes a `ComparisonView` and returns one
 * self-contained HTML document. No file is read, no directory is scanned, no
 * network is touched — so the EMPTY state, which is the state this repository
 * is actually in, is as testable as any populated one.
 *
 * ===========================================================================
 * WHAT THE CHART IS ALLOWED TO SAY
 * ===========================================================================
 *
 * The bars are ARCHITECT's prediction beside each provider's measured usage.
 * They are NOT a scoreboard between providers, and the title says so: ARCHITECT
 * forecasts and the agents execute, so the only defensible reading is how far
 * the forecast fell from each execution.
 *
 * Where there is nothing measured, there is no chart at all — an empty axis
 * with a title over it reads as "we ran this and got nothing", which is a
 * different and much more flattering claim than "we have not run it".
 *
 * Everything secondary — cost, duration, completion, model id, repetition
 * count, median, spread — is in the table below rather than crowded onto the
 * bars, because a bar chart carrying six encodings is a chart nobody reads.
 */
import {
  EMPTY_STATE_MESSAGE,
  REPETITIONS_FOR_A_RESULT,
  type ComparisonView,
  type ProviderTaskAggregate,
} from "./comparison-view";

const PROVIDER_LABEL: Record<string, string> = {
  anthropic: "Claude measured",
  openai: "OpenAI measured",
};

/** Colour per series. Forecast is deliberately the neutral one. */
const SERIES_COLOR: Record<string, string> = {
  forecast: "#6b7280",
  anthropic: "#c2643f",
  openai: "#3f7f6b",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function compactTokens(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}k`;
  return String(Math.round(value));
}

function percent(value: number | null): string {
  return value === null ? "—" : `${(value * 100).toFixed(1)}%`;
}

// ---------------------------------------------------------------------------
// The primary grouped chart
// ---------------------------------------------------------------------------

interface Bar {
  label: string;
  value: number;
  color: string;
  /** Shown under the bar when the series rests on one run. */
  badge: string | null;
}

function barsForTask(task: ComparisonView["tasks"][number]): Bar[] {
  const bars: Bar[] = [
    {
      label: "ARCHITECT predicted",
      value: task.predictedTotalTokens,
      color: SERIES_COLOR.forecast,
      badge: null,
    },
  ];
  for (const provider of task.providers) {
    bars.push({
      label: PROVIDER_LABEL[provider.provider] ?? `${provider.provider} measured`,
      value: provider.medianActualTokens,
      color: SERIES_COLOR[provider.provider] ?? "#555",
      badge: provider.preliminary ? "1 run" : `${provider.runCount} runs`,
    });
  }
  return bars;
}

function renderGroupedChart(view: ComparisonView): string {
  const groupGap = 48;
  const barWidth = 54;
  const barGap = 10;
  const chartHeight = 320;
  const top = 24;

  const groups = view.tasks.map(barsForTask);
  const maxValue = Math.max(1, ...groups.flat().map((bar) => bar.value));

  let x = 70;
  const parts: string[] = [];
  const axisLabels: string[] = [];

  groups.forEach((bars, index) => {
    const groupStart = x;
    for (const bar of bars) {
      const height = Math.max(2, (bar.value / maxValue) * chartHeight);
      const y = top + chartHeight - height;
      parts.push(
        `<rect x="${x}" y="${y}" width="${barWidth}" height="${height}" fill="${bar.color}" rx="3"><title>${escapeHtml(bar.label)}: ${bar.value.toLocaleString("en-US")} tokens</title></rect>`,
        `<text x="${x + barWidth / 2}" y="${y - 6}" class="bar-value">${compactTokens(bar.value)}</text>`,
      );
      if (bar.badge) {
        parts.push(
          `<text x="${x + barWidth / 2}" y="${top + chartHeight + 14}" class="bar-badge">${escapeHtml(bar.badge)}</text>`,
        );
      }
      x += barWidth + barGap;
    }
    const groupWidth = x - barGap - groupStart;
    axisLabels.push(
      `<text x="${groupStart + groupWidth / 2}" y="${top + chartHeight + 34}" class="axis-label">${escapeHtml(view.tasks[index].taskId)}</text>`,
    );
    x += groupGap;
  });

  const width = Math.max(560, x);
  const gridlines = [0, 0.25, 0.5, 0.75, 1]
    .map((fraction) => {
      const y = top + chartHeight - fraction * chartHeight;
      return `<line x1="64" y1="${y}" x2="${width - 12}" y2="${y}" class="grid" /><text x="58" y="${y + 4}" class="tick">${compactTokens(maxValue * fraction)}</text>`;
    })
    .join("");

  return `<svg viewBox="0 0 ${width} ${top + chartHeight + 52}" role="img" aria-label="Predicted against measured total tokens per task">
    ${gridlines}
    ${parts.join("\n    ")}
    ${axisLabels.join("\n    ")}
  </svg>`;
}

// ---------------------------------------------------------------------------
// The compact accuracy view
// ---------------------------------------------------------------------------

function renderAccuracy(view: ComparisonView): string {
  const rows = view.tasks.flatMap((task) =>
    task.providers.map((provider) => ({ task, provider })),
  );
  if (rows.length === 0) return "";

  const worst = Math.max(0.01, ...rows.map(({ provider }) => provider.absolutePercentageError ?? 0));

  const bars = rows
    .map(({ task, provider }) => {
      const ape = provider.absolutePercentageError;
      const width = ape === null ? 0 : Math.round((ape / worst) * 100);
      return `<div class="ape-row">
        <div class="ape-label">${escapeHtml(task.taskId)} · ${escapeHtml(PROVIDER_LABEL[provider.provider] ?? provider.provider)}</div>
        <div class="ape-track"><div class="ape-fill" style="width:${width}%;background:${SERIES_COLOR[provider.provider] ?? "#555"}"></div></div>
        <div class="ape-value">${percent(ape)}${provider.preliminary ? ' <span class="prelim-dot" title="one measured execution">•</span>' : ""}</div>
      </div>`;
    })
    .join("\n");

  return `<section>
    <h2>Forecast error against each execution</h2>
    <p class="sub">|predicted − actual| ÷ actual, using the median actual over each pair's repetitions.</p>
    <div class="ape">${bars}</div>
  </section>`;
}

// ---------------------------------------------------------------------------
// The detail table
// ---------------------------------------------------------------------------

function detailRow(taskId: string, provider: ProviderTaskAggregate): string {
  const spread =
    provider.spreadRatio === null
      ? "—"
      : `${compactTokens(provider.minActualTokens)}–${compactTokens(provider.maxActualTokens)} (${(provider.spreadRatio * 100).toFixed(0)}%)`;
  const model = provider.resolvedModelIds.length > 0
    ? provider.resolvedModelIds.join(", ")
    : provider.modelId;
  return `<tr${provider.preliminary ? ' class="preliminary"' : ""}>
    <td>${escapeHtml(taskId)}</td>
    <td>${escapeHtml(PROVIDER_LABEL[provider.provider] ?? provider.provider)}</td>
    <td class="mono">${escapeHtml(model)}</td>
    <td class="num">${provider.runCount}</td>
    <td class="num">${compactTokens(provider.medianActualTokens)}</td>
    <td class="num">${escapeHtml(spread)}</td>
    <td class="num">${percent(provider.absolutePercentageError)}</td>
    <td class="num">$${provider.medianCostUsd.toFixed(2)}</td>
    <td class="num">${provider.medianDurationHours.toFixed(2)} h</td>
    <td class="num">${percent(provider.completionRate)}</td>
    <td>${provider.preliminary ? escapeHtml(provider.preliminaryLabel ?? "") : provider.belowRepetitionTarget ? `under ${REPETITIONS_FOR_A_RESULT} runs` : ""}</td>
  </tr>`;
}

function renderTable(view: ComparisonView): string {
  const rows = view.tasks
    .flatMap((task) => task.providers.map((provider) => detailRow(task.taskId, provider)))
    .join("\n");
  if (rows.length === 0) return "";

  return `<section>
    <h2>Every measured pair</h2>
    <div class="scroll">
      <table>
        <thead><tr>
          <th>Task</th><th>Provider</th><th>Model</th><th>Runs</th>
          <th>Median tokens</th><th>Min–max (spread)</th><th>Forecast error</th>
          <th>Median cost</th><th>Median duration</th><th>Completion</th><th></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </section>`;
}

// ---------------------------------------------------------------------------
// The document
// ---------------------------------------------------------------------------

const STYLE = `
:root { color-scheme: light dark; --fg:#1a1a1a; --muted:#5f6368; --bg:#fdfdfc; --line:#e2e0dc; --card:#ffffff; }
@media (prefers-color-scheme: dark) {
  :root { --fg:#e8e6e3; --muted:#a1a1a1; --bg:#141414; --line:#2e2e2e; --card:#1c1c1c; }
}
* { box-sizing: border-box; }
body { margin:0; padding:2.5rem 1.5rem; background:var(--bg); color:var(--fg);
  font:16px/1.55 ui-sans-serif,-apple-system,"Segoe UI",Roboto,sans-serif; }
main { max-width: 1080px; margin: 0 auto; }
h1 { font-size:1.55rem; line-height:1.25; margin:0 0 .35rem; letter-spacing:-.01em; }
h2 { font-size:1.05rem; margin:2.5rem 0 .35rem; }
p.sub { color:var(--muted); margin:.25rem 0 1rem; font-size:.9rem; }
section { border-top:1px solid var(--line); }
section:first-of-type { border-top:none; }
.empty { border:1px dashed var(--line); border-radius:10px; padding:2.5rem 1.5rem;
  text-align:center; color:var(--muted); background:var(--card); }
.empty strong { display:block; color:var(--fg); font-size:1.05rem; margin-bottom:.5rem; }
.legend { display:flex; gap:1.25rem; flex-wrap:wrap; margin:.75rem 0 0; font-size:.85rem; color:var(--muted); }
.legend span { display:inline-flex; align-items:center; gap:.4rem; }
.swatch { width:11px; height:11px; border-radius:2px; display:inline-block; }
.scroll { overflow-x:auto; }
svg { width:100%; height:auto; display:block; }
.grid { stroke:var(--line); stroke-width:1; }
.tick { fill:var(--muted); font-size:10px; text-anchor:end; }
.bar-value { fill:var(--fg); font-size:10px; text-anchor:middle; }
.bar-badge { fill:var(--muted); font-size:9px; text-anchor:middle; }
.axis-label { fill:var(--fg); font-size:11px; text-anchor:middle; }
table { border-collapse:collapse; width:100%; font-size:.85rem; }
th,td { text-align:left; padding:.5rem .6rem; border-bottom:1px solid var(--line); white-space:nowrap; }
th { color:var(--muted); font-weight:600; font-size:.78rem; }
td.num { text-align:right; font-variant-numeric:tabular-nums; }
td.mono { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:.8rem; }
tr.preliminary td { background:color-mix(in srgb, var(--muted) 8%, transparent); }
.ape-row { display:grid; grid-template-columns:minmax(180px,1fr) 3fr 80px; gap:.75rem;
  align-items:center; padding:.3rem 0; font-size:.85rem; }
.ape-track { background:var(--line); border-radius:3px; height:10px; overflow:hidden; }
.ape-fill { height:100%; }
.ape-value { text-align:right; font-variant-numeric:tabular-nums; }
.prelim-dot { color:var(--muted); }
ul.caveats { color:var(--muted); font-size:.85rem; padding-left:1.1rem; }
ul.caveats li { margin:.35rem 0; }
footer { margin-top:2.5rem; color:var(--muted); font-size:.8rem; border-top:1px solid var(--line); padding-top:1rem; }
`;

/** Render the whole page. Self-contained: no external asset of any kind. */
export function renderComparisonChart(view: ComparisonView): string {
  const legend = view.isEmpty
    ? ""
    : `<div class="legend">
        <span><i class="swatch" style="background:${SERIES_COLOR.forecast}"></i>ARCHITECT predicted</span>
        ${view.providers
          .map(
            (provider) =>
              `<span><i class="swatch" style="background:${SERIES_COLOR[provider] ?? "#555"}"></i>${escapeHtml(PROVIDER_LABEL[provider] ?? provider)}</span>`,
          )
          .join("\n        ")}
      </div>`;

  const body = view.isEmpty
    ? `<section><div class="empty">
        <strong>${escapeHtml(EMPTY_STATE_MESSAGE)}</strong>
        The chart below appears once measured executions exist. Nothing is drawn from
        synthetic fixtures: this page reads only records whose evidence class is
        <code>measured</code> and whose outcome carries real numbers.
      </div></section>`
    : `<section>
        <h2>Total tokens per task</h2>
        <p class="sub">Bars are ARCHITECT's prediction beside each provider's median measured usage over its repetitions.</p>
        <div class="scroll">${renderGroupedChart(view)}</div>
        ${legend}
      </section>
      ${renderAccuracy(view)}
      ${renderTable(view)}`;

  const caveats =
    view.caveats.length === 0
      ? ""
      : `<section><h2>What this does not show</h2><ul class="caveats">${view.caveats
          .map((line) => `<li>${escapeHtml(line)}</li>`)
          .join("")}</ul></section>`;

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(view.title)}</title>
<style>${STYLE}</style></head>
<body><main>
  <h1>${escapeHtml(view.title)}</h1>
  <p class="sub">ARCHITECT produces a forecast before the run; the agents execute it. These are
  different activities, so nothing here ranks one against another — the quantity being
  shown is how far the forecast fell from what each execution actually consumed.</p>
  ${body}
  ${caveats}
  <footer>
    ${view.totalMeasuredRuns} measured execution(s) across ${view.tasks.length} task(s) and
    ${view.providers.length} provider(s).
    ${view.recordsWithoutProvider > 0 ? `${view.recordsWithoutProvider} measured record(s) carry no provider block and are excluded.` : ""}
    Forecasts are frozen before execution and cannot be revised by what the run found.
  </footer>
</main></body></html>`;
}
