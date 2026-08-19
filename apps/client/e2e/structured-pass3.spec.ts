import { expect, test } from "@playwright/test";

import {
  createStructuredAnalysis,
  HERO_EYEBROW,
  HERO_RECOMMENDED,
  openManageGroup,
} from "./helpers";

/**
 * Pass-3 result-page coverage (structured, deterministic path): the
 * execution timeline (phase rows, week windows, per-item AI tags), the
 * rendered phase-cost reconciliation, the AI operating plan (million/billion
 * token wording, no cents, sourced assumptions), the no-decimal-weeks rule
 * on the default view, hero completeness, and the collapsed Manage group.
 *
 * One shared analysis: a dependency chain (critical path → bottleneck
 * sentence + ordered phases), a security-labeled item (human-owned on the
 * recommended plan → "Stays human", by policy or by AI suitability), and
 * enough backend/frontend/testing spread to band into multiple phases.
 * Structured input computes in well under a second.
 */

test.describe.configure({ mode: "serial" });

const ITEMS = [
  { title: "Data model and migrations", hours: 40, labels: "backend" },
  {
    title: "Public API endpoints",
    hours: 60,
    labels: "backend",
    depends: "Data model and migrations",
  },
  {
    title: "Web dashboard",
    hours: 50,
    labels: "frontend",
    depends: "Public API endpoints",
  },
  { title: "Auth hardening and pen-test fixes", hours: 32, labels: "security" },
  {
    title: "End-to-end regression suite",
    hours: 30,
    labels: "testing",
    depends: "Web dashboard",
  },
  { title: "Customer docs", hours: 16, labels: "docs" },
];

let sharedUrl = "";

/** The "Execution timeline" panel section. */
function timelineSection(page: import("@playwright/test").Page) {
  return page
    .locator("section")
    // Renamed from "Execution timeline" when the result page was reordered to
    // put the phase table between "what happens first" and "what it costs".
    // The coverage below is unchanged; only the anchor moved.
    .filter({ has: page.getByRole("heading", { name: "Phase-by-phase timeline" }) });
}

/** The AI section, renamed to "AI usage and cost" when the page was reordered. */
function aiPlanSection(page: import("@playwright/test").Page) {
  return page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "AI usage and cost" }) });
}

test("execution timeline: phase rows, week windows, per-item AI tags", async ({ page }) => {
  await createStructuredAnalysis(page, {
    goal: `PASS3 timeline ${Date.now()}`,
    items: ITEMS,
    budget: 150_000,
    deadline: 30,
  });
  sharedUrl = page.url();

  await expect(page.getByText(HERO_RECOMMENDED)).toBeVisible();
  const timeline = timelineSection(page);
  await expect(timeline).toBeVisible();

  // ≥1 phase row: "N. <name>" with a readable week window.
  const rows = timeline.locator("> ul > li");
  const rowCount = await rows.count();
  expect(rowCount).toBeGreaterThanOrEqual(1);
  for (let index = 0; index < rowCount; index += 1) {
    const row = rows.nth(index);
    await expect(row.getByText(new RegExp(`^${index + 1}\\. `))).toBeVisible();
    await expect(row.getByText(/^Weeks? \d+(–\d+)?$/).first()).toBeVisible();
  }

  // Expanding a phase reveals its item list with per-item execution tags.
  await rows.first().getByText(/Items in this phase \(\d+\)/).click();
  const tagged = rows
    .first()
    .getByText(/AI-assisted, human-reviewed|Human-built/);
  expect(await tagged.count()).toBeGreaterThanOrEqual(1);
  await expect(tagged.first()).toBeVisible();
});

test("phase costs reconcile: rendered phase dollars sum to the rendered footer total", async ({
  page,
}) => {
  await page.goto(sharedUrl);
  const timeline = timelineSection(page);
  await expect(timeline).toBeVisible();

  // Scrape the RENDERED strings — this is a customer-arithmetic check, not
  // an engine test. Each phase row carries exactly one whole-dollar amount.
  const amountTexts = await timeline.locator("> ul > li span.ml-auto").allInnerTexts();
  expect(amountTexts.length).toBeGreaterThanOrEqual(1);
  for (const text of amountTexts) {
    expect(text, "phase cost renders as whole dollars").toMatch(/^\$[\d,]+$/);
  }
  const phaseSum = amountTexts
    .map((text) => parseInt(text.replace(/[$,]/g, ""), 10))
    .reduce((sum, value) => sum + value, 0);

  const footerText = await timeline
    .getByText(/Phase costs sum to the plan total/)
    .innerText();
  const footerMatch = footerText.match(/\$([\d,]+) expected\./);
  expect(footerMatch, `footer states the re-added total: ${footerText}`).not.toBeNull();
  const footerTotal = parseInt(footerMatch![1].replace(/,/g, ""), 10);
  expect(phaseSum).toBe(footerTotal);

  // And the footer's claim is real: it matches the hero's expected total.
  // Target the sentence PARAGRAPH — getByText alone resolves to the bold
  // label span, whose text is just "Total cost:".
  const heroCost = await page
    .locator("p")
    .filter({ hasText: /^Total cost:/ })
    .first()
    .innerText();
  const heroMatch = heroCost.match(/\$([\d,]+) expected/);
  expect(heroMatch, `hero total present: ${heroCost}`).not.toBeNull();
  expect(footerTotal).toBe(parseInt(heroMatch![1].replace(/,/g, ""), 10));
});

test("AI operating plan: token ranges in words, no cents, sourced assumptions", async ({
  page,
}) => {
  await page.goto(sharedUrl);
  const section = aiPlanSection(page);
  await expect(section).toBeVisible();

  const text = await section.innerText();
  expect(text).toMatch(
    /Expected AI consumption: [\d.]+ (million|billion) tokens \(range .+\)/,
  );
  // Never cents on a COST figure — the estimate's assumptions are far too
  // broad to justify that precision. Per-million token RATES are the one
  // honest exception ("$0.20/M cache read" has no coarser form), so they
  // are exempt by unit, not by value.
  const centFigures = text.match(/\$[\d,]+\.\d{2}(?!\/M)/g);
  expect(
    centFigures,
    `cent-precision cost figures on a primary surface: ${centFigures?.join(", ")}`,
  ).toBeNull();

  // At least one sourced assumption chip. The assumption rows moved behind
  // the section's own disclosure in the deletion-first pass — nine rows of
  // engine prose are evidence a reader reaches for, not the headline — so
  // open it the way a reader would. The claim being tested is unchanged:
  // every operating assumption still carries where its value came from.
  for (const summary of await section.locator("details > summary").all()) {
    await summary.scrollIntoViewIfNeeded().catch(() => undefined);
    await summary.click().catch(() => undefined);
  }
  const chips = section.getByText(
    /^(Benchmark|Company history|Your input|Derived|Pricing snapshot)$/,
  );
  expect(await chips.count()).toBeGreaterThanOrEqual(1);
  await expect(chips.first()).toBeVisible();
});

/**
 * Pass-5 panel P1: a two-item plan printed "Total AI-related delivery cost
 * $1,956" under "all lines are already included in the plan total" against
 * a $1,911 plan total — a part larger than the whole. The lines must add
 * up to what they claim, and the claim must be true of the plan total.
 */
test("AI operating plan: the cost lines reconcile with the plan total", async ({ page }) => {
  await page.goto(sharedUrl);
  const section = aiPlanSection(page);
  const text = await section.innerText();

  // Read the TABLE, as term/definition pairs, rather than regexing the
  // section's prose.
  //
  // The prose scrape was ambiguous and silently wrong: this pass added a
  // driver list above the table whose entries include the phrase "Expected
  // rework", so `/Expected rework[^$]*\$([\d,]+)/` matched the driver
  // sentence and then ran forward to the FIRST dollar figure after it — the
  // AI-compute line. The lines summed to $7,375 against a printed $8,143 and
  // the product was correct all along ($432 + $3,263 + $3,248 + $1,200).
  //
  // A reconciliation check that can be broken by adding a sentence is not
  // checking reconciliation. Pairing dt/dd reads exactly what a customer
  // adds up with a calculator, which is the whole point of this test.
  const labels = await section.getByRole("term").allInnerTexts();
  const values = await section.getByRole("definition").allInnerTexts();
  expect(labels.length, "the AI cost table renders as labelled rows").toBeGreaterThan(0);
  expect(values.length).toBe(labels.length);

  const rows = labels.map((label, index) => ({
    label: label.split("\n")[0].trim(),
    usd: parseInt((values[index].match(/\$([\d,]+)/)?.[1] ?? "0").replace(/,/g, ""), 10),
  }));
  const totalRow = rows.find((row) => row.label.startsWith("Total AI-related delivery cost"));
  expect(totalRow, `AI-related total present in: ${rows.map((r) => r.label).join(" | ")}`)
    .toBeDefined();
  const total = totalRow!.usd;

  const lineSum = rows
    .filter((row) => row !== totalRow)
    .reduce((sum, row) => sum + row.usd, 0);
  expect(lineSum, `lines ${JSON.stringify(rows)} must re-add to the printed total`).toBe(total);

  // ...and the stated relationship to the plan total holds against the
  // hero's own figure.
  // Target the sentence PARAGRAPH — getByText resolves to the bold label.
  const heroCost = await page
    .locator("p")
    .filter({ hasText: /^Total cost:/ })
    .first()
    .innerText();
  const planTotal = parseInt(heroCost.match(/\$([\d,]+) expected/)![1].replace(/,/g, ""), 10);
  expect(text).not.toContain("all lines are already included in the plan total");
  const partClaim = text.match(/These lines are part of the plan's \$([\d,]+) expected total/);
  if (partClaim) {
    expect(parseInt(partClaim[1].replace(/,/g, ""), 10)).toBe(planTotal);
    expect(total!).toBeLessThanOrEqual(planTotal);
  } else {
    // No inclusion claim is made — then each line must be named for what
    // it is instead.
    expect(text).toMatch(/Each figure is a line from this plan's cost breakdown/);
  }
});

test("default view shows no decimal weeks anywhere", async ({ page }) => {
  await page.goto(sharedUrl);
  await expect(page.getByText(HERO_RECOMMENDED)).toBeVisible();

  // innerText excludes content inside CLOSED <details> (not rendered);
  // decimal weeks are allowed only there, in advanced evidence.
  const visible = await page.locator("main").innerText();
  const leaks = visible.match(/\b\d+\.\d+\s*(?:weeks?|w)\b/g);
  expect(leaks, `decimal weeks leaked into the default view: ${leaks?.join(", ")}`).toBeNull();
});

test("hero answers approach, order, owners, bottleneck, next action, and rerouting", async ({
  page,
}) => {
  await page.goto(sharedUrl);
  const hero = page
    .locator("section")
    .filter({ has: page.getByText(HERO_RECOMMENDED) })
    .first();
  await expect(hero).toBeVisible();

  // The eyebrow still has to name the basis — checked here explicitly so
  // moving the shared anchor to the heading loses no coverage.
  await expect(hero.getByText(HERO_EYEBROW)).toBeVisible();
  await expect(hero.getByText(/Recommended approach:/)).toBeVisible();
  await expect(hero.getByText(/^Why this plan:/)).toBeVisible();
  await expect(hero.getByText(/^Start with:/)).toBeVisible();
  // Owners, bottleneck and next action moved out of the recommendation block
  // when the page was reordered — owners onto the phase timeline where the
  // phases they own are, the other two into the cost-and-completion section.
  // The claim this test makes is that the DEFAULT VIEW answers all of them
  // without opening anything, which is unchanged; only which section carries
  // each answer moved, so these are page-scoped.
  await expect(page.getByText(/^Owners:/).first()).toBeVisible();
  await expect(page.getByText(/^Main bottleneck:/).first()).toBeVisible();
  await expect(page.getByText(/^Next action:/).first()).toBeVisible();
  // The security-labeled item stays human-owned on the recommended plan —
  // by company policy where AI would otherwise have taken it, otherwise as
  // work rated a poor fit for AI. Either way the hero must NAME it.
  await expect(hero.getByText(/^Stays human:/)).toBeVisible();
  await expect(hero.getByText(/Auth hardening and pen-test fixes/).first()).toBeVisible();
});

test("manage group: opening reveals outcomes and the delete flow with cascade disclosure", async ({
  page,
}) => {
  // Create a descendant version first so the confirm step has a cascade to
  // disclose (structured recompute is sub-second).
  await page.goto(sharedUrl);
  const editPanel = page.locator("#edit-inputs");
  await editPanel.scrollIntoViewIfNeeded();
  await editPanel.locator("#edit-budget").fill("160000");
  await editPanel.getByRole("button", { name: /Recompute with these changes/ }).click();
  await page.waitForURL(/recomputed=1/, { timeout: 60_000 });

  // Back on v1: the group is collapsed; its contents are not visible.
  await page.goto(sharedUrl);
  await expect(page.getByRole("button", { name: "Delete analysis" })).toBeHidden();
  await expect(
    page.getByText(/Manage this analysis — review, export, outcomes, delete/),
  ).toBeVisible();

  await openManageGroup(page);
  await expect(page.getByRole("heading", { name: "Outcomes" })).toBeVisible();
  await expect(page.getByText("Total actual cost (USD)")).toBeVisible();

  const deleteButton = page.getByRole("button", { name: "Delete analysis" });
  await deleteButton.scrollIntoViewIfNeeded();
  await deleteButton.click();
  await expect(
    page.getByText(/Also deletes 1 newer version derived from this one/),
  ).toBeVisible();
  // Cancel — this suite must not destroy the shared chain.
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Delete analysis" })).toBeVisible();
});
