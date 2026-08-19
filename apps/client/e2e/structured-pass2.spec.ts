import { expect, test, type Page } from "@playwright/test";

import { createStructuredAnalysis, HERO_RECOMMENDED, openManageGroup } from "./helpers";

/**
 * Pass-2 rescue coverage (structured, deterministic path): recommendation
 * hierarchy vs set-aside options, uncertainty section, sensitivity
 * replacement, overage wording arithmetic, edit-input prefill with
 * diff-based overrides, answer-application chips, review-queue evidence,
 * capacity-board projection, outcome-form hierarchy.
 */

const SAMPLE_ITEMS = [
  { title: "Auth and session management on the new identity service", hours: 64, labels: "backend, security" },
  { title: "Tenant onboarding, roles, and permissions", hours: 48, labels: "backend" },
  { title: "Dashboard widget grid with saved layouts", hours: 72, labels: "frontend" },
  { title: "Usage-report exports (CSV/PDF)", hours: 28, labels: "backend" },
  { title: "Billing integration with the legacy SOAP service", hours: 60, labels: "backend" },
  { title: "Notification center (email and in-app)", hours: 36, labels: "frontend" },
  { title: "Test-suite hardening and end-to-end coverage", hours: 40, labels: "testing" },
  // Unestimated on purpose: drives the estimates question, the defaulted-
  // effort uncertainty entry, and provisional evidence.
  { title: "Docs and onboarding guides", labels: "docs" },
];

/** "6 weeks and 2 working days" → 32; "3 weeks" → 15; "4 working days" → 4. */
function proseToWorkingDays(prose: string): number {
  if (/less than 1 working day/.test(prose)) return 0;
  const weeks = prose.match(/(\d+) weeks?/);
  const days = prose.match(/(\d+) working days?/);
  return (weeks ? parseInt(weeks[1], 10) * 5 : 0) + (days ? parseInt(days[1], 10) : 0);
}

/** y-order assertion: `first` must render above `second`. */
async function expectAbove(page: Page, first: ReturnType<Page["locator"]>, second: ReturnType<Page["locator"]>) {
  const a = await first.boundingBox();
  const b = await second.boundingBox();
  expect(a, "first element must be visible").not.toBeNull();
  expect(b, "second element must be visible").not.toBeNull();
  expect(a!.y).toBeLessThan(b!.y);
}

test.describe.configure({ mode: "serial" });

let sharedUrl = "";
let sharedId = "";

test("hierarchy: recommendation first, set-aside options compact and collapsed", async ({ page }) => {
  await createStructuredAnalysis(page, {
    goal: `PASS2 hierarchy ${Date.now()}`,
    items: SAMPLE_ITEMS,
    budget: 250_000,
    deadline: 16,
  });
  sharedUrl = page.url();
  sharedId = sharedUrl.match(/analyses\/(c[a-z0-9]+)/)![1];

  // Recommendation hero leads the page.
  const hero = page.getByText(HERO_RECOMMENDED).first();
  await expect(hero).toBeVisible();

  // Old wall-of-cards heading is gone.
  await expect(page.getByText("Blocked by company constraints")).toHaveCount(0);

  // Compact set-aside section: collapsed <details>, summary carries count.
  const summary = page.getByText(/Other options considered \(\d+\)/);
  await expect(summary).toBeVisible();
  const details = page.locator("details", { has: summary }).first();
  await expect(details).not.toHaveAttribute("open", "");
  await expectAbove(page, hero, summary);

  // Expand: primary reason + minimum change, full detail nested.
  await summary.click();
  await expect(details.getByText("Set aside").first()).toBeVisible();
  await expect(details.getByText(/Minimum change:/).first()).toBeVisible();
});

test("what remains uncertain: defaulted estimates entry, no numeric confidence", async ({ page }) => {
  await page.goto(sharedUrl);
  // Merged into the collapsed "Assumptions and calculations" group when the
  // result page was reordered: named unknowns are evidence a reader reaches
  // for, not something they must read past to find the recommendation. Open
  // it the way a reader would, then assert exactly what this test always did.
  // Open the assumptions group specifically, not every disclosure on the
  // page: clicking all of them twice — including the per-phase item lists and
  // the manage group — took the test past its whole budget.
  const assumptions = page
    .locator("details")
    .filter({ has: page.getByText(/Assumptions and calculations/) })
    .first();
  await assumptions.locator("summary").first().scrollIntoViewIfNeeded();
  await assumptions.locator("summary").first().click();
  // The PANEL, by its own heading — not "whatever element starts with this
  // text". Now that it lives inside the assumptions group, the loose
  // selector swept up the advanced ledger beside it and tripped the
  // no-bare-decimal rule on figures that are legitimately there (`0.15 human
  // hours per AI effort-hour`, `k=0.05`). Advanced evidence is exactly where
  // the previous pass decided such constants may live.
  const section = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "What remains uncertain" }) })
    .first();
  await expect(page.getByText("What remains uncertain").first()).toBeVisible();
  await expect(page.getByText(/no effort estimate/i).first()).toBeVisible();
  // Resolve link targets the questions panel.
  await expect(page.locator('a[href="#planning-questions"]').first()).toBeVisible();
  // No bare confidence decimal in the primary surfaces (scoped to the
  // uncertainty section's text).
  const text = await section.innerText();
  expect(text).not.toMatch(/\b0\.\d{2,3}\b/);
});

test("sensitivity: plain-language section visible, raw table only behind advanced details", async ({ page }) => {
  await page.goto(sharedUrl);
  // Merged into "Compare plans" and renamed to "What could change which plan
  // wins" — it is a fact ABOUT the comparison, so it stopped being its own
  // panel with its own heading. All three phrasings are accepted so this
  // asserts the CLAIM (the sensitivity story is stated in plain language on
  // the primary journey) rather than one wording of it.
  const plain = page.getByText(
    /What could change (this recommendation\?|which plan wins)/,
  );
  const emptyState = page.getByText(/Within everything we tested/);
  expect((await plain.count()) + (await emptyState.count())).toBeGreaterThan(0);

  // snake_case variables are not visible on the primary journey (they
  // exist in the DOM only inside collapsed advanced disclosures).
  for (const element of await page.getByText("effort_estimates").all()) {
    await expect(element).not.toBeVisible();
  }

  // The raw table lives behind Assumptions and calculations > Full sensitivity.
  await page.getByText("Assumptions and calculations", { exact: true }).click();
  const advanced = page.getByText("Full sensitivity analysis (advanced)");
  await expect(advanced).toBeVisible();
  await advanced.click();
  await expect(page.getByText("Flip multiplier").first()).toBeVisible();
});

test("capacity board: projected plan view and bare view", async ({ page }) => {
  await page.goto(`/planning/capacity?analysis=${sharedId}`);
  await expect(page.getByText(/Projected from the recommendation/)).toBeVisible();
  await expect(page.getByText("People on the proposed plan")).toBeVisible();
  await expect(page.getByText(/not employee hours/i).first()).toBeVisible();
  await expect(
    page.getByText(/would need [\d.]+ review h\/wk(;| and) the team sustains [\d.]+/).first(),
  ).toBeVisible();

  await page.goto("/planning/capacity");
  await expect(page.getByText(/No plan is being projected/)).toBeVisible();
});

/**
 * Pass-5 panel P1s, on the rendered board:
 *  - a reviewer staffed only through review chains is ASSIGNED, with hours;
 *  - the board reports human-owned items AND the policy count separately,
 *    and never denies rerouting without saying what the count means;
 *  - the board's review-load figure is the plan summary's, character for
 *    character (it read 2.46 against the hero's ~3 for one plan).
 */
test("capacity board agrees with the plan it explains", async ({ page }) => {
  await page.goto(sharedUrl);
  await expect(page.getByText(HERO_RECOMMENDED)).toBeVisible();
  const heroText = await page.locator("body").innerText();
  const heroMatch = heroText.match(/review load \(this plan\)\s*~([\d.]+) h\/week/i);
  expect(heroMatch, `hero states a review load: ${heroText.slice(0, 400)}`).not.toBeNull();

  await page.goto(`/planning/capacity?analysis=${sharedId}`);
  await expect(page.getByText(/Projected from the recommendation/)).toBeVisible();
  const boardText = await page.locator("body").innerText();

  // The projected table names review load as its own column, and a reviewer
  // the plan staffs through review chains is never ALSO listed as
  // unassigned (the pass-5 P1: staffed, paid, named the bottleneck — and
  // filed under "available, not assigned by this plan").
  expect(boardText).toMatch(/reviewing on this plan \(hrs\/wk\)/i);
  const reviewerRows = await page.locator("tr", { hasText: /review rotation/ }).count();
  if (reviewerRows > 0) {
    await expect(
      page.locator("li", { hasText: /review rotation.*hrs\/wk available/ }),
    ).toHaveCount(0);
  }

  // Policy routing is reported as two distinct quantities, never as a bare
  // denial with nothing else said.
  await expect(page.getByText("No items required policy rerouting.")).toHaveCount(0);
  expect(boardText).toMatch(/work items people build/i);

  // One review-load quantity, one rendering, on both surfaces.
  const boardMatch = boardText.match(
    /review demand this plan creates \(hrs\/wk\)\s*([\d.]+)/i,
  );
  expect(boardMatch, "board states the plan's review demand").not.toBeNull();
  expect(boardMatch![1]).toBe(heroMatch![1]);

  // ...and ONE verdict about whether review capacity binds. The board's
  // headroom card compared a workspace-wide numerator against the version's
  // declared denominator and concluded "your reviewers can keep up with all
  // of that AI output" / "Binding constraint: ai suitable work volume" on a
  // plan whose own summary named staff review as the main bottleneck
  // (evaluator panel P1). Both surfaces now read `capacityWait.reviewerBound`.
  const heroReviewerBound = /Main bottleneck:\s*Staff-engineer review capacity/i.test(heroText);
  const boardSaysBound = /Review capacity is what limits this plan/.test(boardText);
  const boardSaysNotBound = /Review capacity does not limit this plan/.test(boardText);
  expect(boardSaysBound || boardSaysNotBound, "board states a plan-scoped review verdict").toBe(
    true,
  );
  expect(boardSaysBound, `board verdict must match the plan's bottleneck line`).toBe(
    heroReviewerBound,
  );
  // A reviewer-bound plan is also listed under the board's own bottlenecks.
  expect(/Review capacity \(this plan\):/.test(boardText)).toBe(heroReviewerBound);
  // The workspace-wide figure keeps its own scope label and its own verdict.
  expect(boardText).toMatch(/Binding constraint on that workspace-wide figure:/);
  expect(boardText).not.toMatch(/ai suitable work volume/i);

  // No back-derived per-person review budget: a declared aggregate is a
  // declaration, not a profile input. "1 × 250 dedicated review h/wk × 80%
  // availability = 200 h/wk" was a review week that cannot exist.
  const derivations = boardText.match(/× ([\d.]+) dedicated review h\/wk/g) ?? [];
  for (const line of derivations) {
    const hours = Number(line.match(/([\d.]+)/)![1]);
    expect(hours, `a per-person review budget of ${hours} h/wk cannot exist`).toBeLessThanOrEqual(
      40,
    );
  }
});

test("outcome form: primary fields before optional breakdown", async ({ page }) => {
  await page.goto(sharedUrl);
  // The Outcomes panel now sits inside the collapsed Manage group.
  await openManageGroup(page);
  const outcomes = page.locator("div").filter({ hasText: /^Outcomes/ }).last();
  await expect(page.getByText("Total actual cost (USD)")).toBeVisible();
  const breakdown = page.getByText(/Detailed breakdown \(optional\)/);
  await expect(breakdown).toBeVisible();
  await expectAbove(page, page.getByText("Total actual cost (USD)"), breakdown);
  await breakdown.click();
  await expect(page.getByText("AI supervision hours")).toBeVisible();
  await expect(page.getByText("Scope changes or exceptional events — optional")).toBeVisible();
  void outcomes;
});

test("overage wording: deltas, totals, and percentages agree", async ({ page }) => {
  await createStructuredAnalysis(page, {
    goal: `PASS2 overage ${Date.now()}`,
    items: [
      { title: "Deep platform refactor", hours: 120 },
      { title: "Data migration tooling", hours: 80 },
    ],
    // Moderate overages stay in the percent form ("N% beyond") that this
    // test's arithmetic checks target; extreme mismatches switch to the
    // multiple form ("total ≈N× the target") by design.
    budget: 15_000,
    deadline: 4,
  });

  // Wait past the loading skeleton before reading the page text.
  await expect(page.getByText(HERO_RECOMMENDED).first()).toBeVisible({
    timeout: 30_000,
  });
  const body = await page.locator("main, body").first().innerText();

  // Durations on customer surfaces are working-day prose (format.ts: days
  // = round(weeks × 5), then "N weeks and M working days"). Parse the
  // prose back into days and RE-DERIVE the arithmetic — the assertion must
  // stay an arithmetic check, not a string match.
  const PROSE = String.raw`(?:\d+ weeks?(?: and \d+ working days?)?|\d+ working days?|less than 1 working day)`;
  const deadlineMatch = body.match(
    new RegExp(
      `about (${PROSE}) late — total (${PROSE}) vs the (\\d+)-week deadline \\((\\d+)% beyond\\)`,
    ),
  );
  expect(deadlineMatch, `deadline wording present in:\n${body.slice(0, 2000)}`).not.toBeNull();
  const [, lateProse, totalProse, targetWeeksS, pctS] = deadlineMatch!;
  const lateDays = proseToWorkingDays(lateProse);
  const totalDays = proseToWorkingDays(totalProse);
  const targetDays = parseInt(targetWeeksS, 10) * 5;
  // Late and total each round to whole days independently, so the identity
  // late = total − target holds within one day of rounding slack.
  expect(Math.abs(lateDays - (totalDays - targetDays))).toBeLessThanOrEqual(1);
  // "% beyond" is computed from raw decimal weeks; re-derived from rounded
  // days it can drift by up to 100 × 0.5/targetDays, plus its own ±0.5
  // display rounding.
  const pctFromDays = (lateDays / targetDays) * 100;
  const pctTolerance = (100 * 0.5) / targetDays + 1;
  expect(Math.abs(pctFromDays - parseInt(pctS, 10))).toBeLessThanOrEqual(pctTolerance);

  const budgetMatch = body.match(
    /\$([\d,]+) over budget — total \$([\d,]+) vs the \$([\d,]+) target/,
  );
  expect(budgetMatch, "budget wording present").not.toBeNull();
  const usd = (s: string) => parseInt(s.replace(/,/g, ""), 10);
  const [, overS, totS, tgtS] = budgetMatch!;
  expect(Math.abs(usd(overS) - (usd(totS) - usd(tgtS)))).toBeLessThanOrEqual(1);
});

test("edit inputs: actual values prefilled, diff-based override lineage", async ({ page }) => {
  await createStructuredAnalysis(page, {
    goal: `PASS2 prefill ${Date.now()}`,
    items: [
      { title: "API endpoints", hours: 60 },
      { title: "Web client", hours: 40 },
    ],
    budget: 50_000,
    deadline: 12,
  });

  const panel = page.locator("#edit-inputs");
  await expect(panel.locator("#edit-budget")).toHaveValue("50000");
  await expect(panel.locator("#edit-deadline")).toHaveValue("12");
  await expect(
    panel.getByText(/Used by this analysis — entered by you when you submitted it/).first(),
  ).toBeVisible();
  // "(current)" is GONE. It used to label the panel's own first option for
  // scope and AI tooling whatever the analysis had run on — "Full scope
  // (current)" on a 70%-scope analysis — so the mislabelled option was
  // preselected and picking the right one read as no change (evaluator P1).
  // <option> elements are never "visible" to Playwright; assert absence.
  expect(await panel.locator("option", { hasText: "(current)" }).count()).toBe(0);
  await expect(panel.getByText("Unchanged")).toHaveCount(0);
  // Every control instead holds the value this version actually used.
  await expect(panel.locator("#edit-scope")).toHaveValue("1");
  await expect(panel.locator("#edit-ai-tooling")).toHaveValue("true");

  // Change ONLY the budget; the lineage must not mention the deadline.
  await panel.locator("#edit-budget").fill("60000");
  await panel.getByRole("button", { name: /Recompute with these changes/ }).click();
  await page.waitForURL(/recomputed=1/, { timeout: 60_000 });
  const banner = page.getByText(/Recomputed version/).first();
  await expect(banner).toBeVisible();
  const bannerText = await page.getByText(/derived from/).first().innerText();
  expect(bannerText).toContain("Budget $60,000");
  expect(bannerText).not.toMatch(/Deadline \d/);
});

test("answer chips: not-yet-applied becomes applied after update", async ({ page }) => {
  await createStructuredAnalysis(page, {
    goal: `PASS2 chips ${Date.now()}`,
    items: [
      { title: "Payment service", hours: 60 },
      { title: "Ledger reconciliation", labels: "backend" },
    ],
    budget: 40_000,
    deadline: 10,
  });

  await expect(page.getByText(HERO_RECOMMENDED).first()).toBeVisible({
    timeout: 30_000,
  });
  const questions = page.locator("#planning-questions");
  // A single unestimated item gets the singular phrasing.
  await expect(
    questions.getByText(/no effort estimate|How many hours do you expect/).first(),
  ).toBeVisible();
  await questions.getByPlaceholder("Hours").first().fill("24");
  await questions.getByRole("button", { name: "Save answer" }).first().click();
  await expect(questions.getByText(/Not yet applied/).first()).toBeVisible({ timeout: 20_000 });

  await questions.getByRole("button", { name: /Update analysis with these answers/ }).click();
  await page.waitForURL(/recomputed=1/, { timeout: 90_000 });
  await expect(page.locator("#planning-questions").getByText("Applied to this analysis").first()).toBeVisible();
});

test("review queue: evidence column, no numeric confidence", async ({ page }) => {
  await page.goto("/planning/reviews");
  const table = page.locator("table").first();
  await expect(table).toBeVisible();
  await expect(table.getByText("Evidence").first()).toBeVisible();
  await expect(page.getByText("Overall confidence")).toHaveCount(0);
  const tableText = await table.innerText();
  expect(tableText).not.toMatch(/\b0\.\d{2,3}\b/);
});
