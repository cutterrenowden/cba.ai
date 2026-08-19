import { expect, test, type Page } from "@playwright/test";

import { createStructuredAnalysis, HERO_RECOMMENDED } from "./helpers";

/**
 * The review-capacity lever, end to end in the browser: the hero recommends
 * ONE capacity, and applying exactly that capacity produces exactly the
 * result the hero promised.
 *
 * THE DEFECT (evaluator, rescue pass). The hero read "add review capacity
 * beyond the 3.2 h/week declared" and scored that offer against the engine's
 * FIXED 4x re-run — the sentence described any increase, the arithmetic
 * described exactly 12.8 h/week. Reproduced here on the rendered app: a plan
 * ~10 weeks past a 10-week deadline offered that lever as sufficient, and
 * recomputing at 3.3 h/week ("beyond the 3.2 declared", literally) moved it
 * from 20.5 weeks to 20.0 — still ~10 weeks late.
 *
 * THE SECOND DEFECT, once that was fixed: 12.8 h/week is the only capacity
 * the engine measured, not the LEAST one that works. On this very plan the
 * 10-week deadline is met at 9.4 h/week (finishing in about 10 weeks), while
 * 12.8 finishes in about 9 — so the lever asked a customer to buy 3.4 review
 * hours a week, indefinitely, that the deadline never required. The hero now
 * quotes `capacityWait.reviewCapacityToMeetDeadline`, and the two tests that
 * matter are here: applying the named capacity meets the deadline, and one
 * 0.1 h/week increment below it does not.
 *
 * The sweep below covers the capacities the fix has to hold at: the declared
 * figure, the recommended figure (the smallest measured one that meets the
 * target) and one increment below it, an order of magnitude above it, 200
 * h/week, and a value past the useful limit, where more review capacity stops
 * buying time because another constraint binds and the lever must no longer
 * be offered. The capacity board is checked against the hero on the same
 * plan: it used to quote a saving with no capacity attached to it at all.
 */

test.describe.configure({ mode: "serial" });

/** Recomputes are a full scenario run each; the sweep needs the headroom. */
test.setTimeout(240_000);

/**
 * Every navigation here waits for `domcontentloaded`, never the default
 * `load`. A Next dev page holds the HMR socket open and streams RSC
 * payloads, so `load` can simply never fire: `page.goto` hung on this very
 * page for a full test budget while the heading it was about to assert on
 * was already rendered. Readiness is asserted on the hero heading instead —
 * the condition these tests actually depend on.
 */
const DOM_READY = { waitUntil: "domcontentloaded" } as const;

const ITEMS = [
  { title: "Settlement core", hours: 120, labels: "backend" },
  { title: "Clearing gateway", hours: 120, labels: "backend", depends: "Settlement core" },
  { title: "Ops console", hours: 100, labels: "frontend", depends: "Clearing gateway" },
  { title: "Partner API", hours: 100, labels: "backend", depends: "Clearing gateway" },
  { title: "Data migration", hours: 80, labels: "backend", depends: "Settlement core" },
  { title: "Audit exports", hours: 80, labels: "backend", depends: "Ops console" },
  { title: "Alerting", hours: 60, labels: "backend", depends: "Partner API" },
  { title: "Runbooks", hours: 60, labels: "docs", depends: "Audit exports" },
];

let baseUrl = "";

/**
 * The result page was reordered: the lever board, completion, cost and
 * bottleneck moved out of the recommendation block into their own section.
 * These locators are page-scoped for that reason — the rows and their wording
 * are unchanged, so the assertions below test exactly what they always did.
 */
function planPage(page: Page) {
  return page.locator("main");
}

/**
 * A labelled hero sentence, as the whole paragraph. `getByText(/^Label:/)`
 * resolves to the bold label SPAN — whose text is only "Label:" — so
 * assertions about the sentence must anchor on the <p> around it.
 */
function sentence(page: Page, label: string) {
  // Page-scoped rather than hero-scoped since the result page was reordered.
  // The mandated order separates "what happens first" from "what it costs and
  // when it lands", so Completion, Total cost, Main bottleneck and the next
  // action moved out of the recommendation block into their own section. The
  // sentences and their wording are unchanged — only which section they sit
  // in — so scoping to the page keeps this suite testing the same claims.
  return page
    .locator("p")
    .filter({ hasText: new RegExp(`^${label}:`) })
    .first();
}

/** Working-day prose back to weeks: "9 weeks and 2 working days" -> 9.4. */
function weeksFromProse(text: string): number {
  const weeks = Number(/(\d+)\s+weeks?/.exec(text)?.[1] ?? 0);
  const days = Number(/(\d+)\s+working days?/.exec(text)?.[1] ?? 0);
  return weeks + days / 5;
}

/**
 * The capacity the hero actually recommends, read off the rendered row.
 *
 * Deliberately NOT hard-coded: the whole point of the fix is that the figure
 * is whatever the engine measured as the least that meets the deadline, and
 * a test that pins a constant would pass while the product recommended
 * something it had never scheduled. What is asserted is that applying THIS
 * number does what the page said it would.
 */
function capacityFrom(rowText: string): number {
  const named = /Change to:\s*([\d.]+) h\/week/.exec(rowText)?.[1];
  expect(named, `no capacity named in: ${rowText}`).toBeTruthy();
  return Number(named);
}

/** Navigates and waits for the hero, not for a load event that may not come. */
async function openAnalysis(page: Page, url: string): Promise<void> {
  await page.goto(url, DOM_READY);
  await expect(page.getByRole("heading", { name: HERO_RECOMMENDED })).toBeVisible({
    timeout: 120_000,
  });
}

/** Applies a review capacity through Edit inputs and lands on the new version. */
async function recomputeAt(page: Page, hoursPerWeek: number): Promise<void> {
  await openAnalysis(page, baseUrl);
  const editPanel = page.locator("#edit-inputs");
  await editPanel.scrollIntoViewIfNeeded();
  await editPanel.locator("#edit-review-capacity").fill(String(hoursPerWeek));
  await editPanel.getByRole("button", { name: /Recompute with these changes/ }).click();
  await page.waitForURL(/recomputed=1/, { timeout: 120_000, ...DOM_READY });
  await expect(page.getByRole("heading", { name: HERO_RECOMMENDED })).toBeVisible({
    timeout: 120_000,
  });
}

test("creates a reviewer-bound plan that misses its deadline", async ({ page }) => {
  await createStructuredAnalysis(page, {
    goal: "Rebuild the settlement platform end to end",
    items: ITEMS,
    budget: 20_000,
    deadline: 10,
  });
  baseUrl = page.url().split("?")[0];
  await expect(page.getByRole("heading", { name: HERO_RECOMMENDED })).toBeVisible();
  await expect(sentence(page, "Main bottleneck")).toContainText(
    "Staff-engineer review capacity",
  );
  await expect(sentence(page, "Completion")).toContainText("late");
});

test("recommends ONE capacity, not an open-ended increase, with its own result", async ({
  page,
}) => {
  await openAnalysis(page, baseUrl);
  const nextAction = sentence(page, "Next action");
  await expect(nextAction).toBeVisible();

  // The wording that broke: an increase with no figure, scored against a
  // hidden multiplier.
  await expect(nextAction).not.toContainText("add review capacity beyond");
  await expect(planPage(page).getByText(/beyond the [\d.]+ h\/week declared/)).toHaveCount(0);
  // ...replaced by ONE capacity the engine ran, in the unit the customer
  // types — and specifically the LEAST one that meets the deadline, not the
  // fixed 4x point (12.8) that over-prescribed by more than 3 h/week here.
  await expect(nextAction).toContainText(
    /raise review capacity from 3\.2 to [\d.]+ h\/week — the least that meets the deadline/i,
  );

  // Every lever carries the six facts a reader needs before acting.
  const board = planPage(page).getByRole("list").filter({ hasText: "Raise review capacity" });
  const row = board.getByRole("listitem").filter({ hasText: "Raise review capacity" });
  await expect(row).toContainText("Now:");
  await expect(row).toContainText("3.2 h/week declared");
  await expect(row).toContainText("Change to:");
  await expect(row).toContainText(
    /[\d.]+ h\/week — the least review capacity this plan meets the deadline at, measured on the schedule/,
  );
  await expect(row).toContainText("Then finishes in:");
  await expect(row).toContainText("Deadline:");
  await expect(row).toContainText("Cost:");
  await expect(row).toContainText("Meets every target:");

  // ...and the capacity it names is a real increase, below the 4x point the
  // old wording quoted: recommending MORE than the deadline needs is the
  // defect this replaced.
  const recommended = capacityFrom(await row.innerText());
  expect(recommended).toBeGreaterThan(3.2);
  expect(recommended).toBeLessThan(12.8);
  // On the 0.1 h/week grid the Edit-inputs field accepts — never 9.437.
  expect(Math.round(recommended * 10) / 10).toBe(recommended);

  // The deadline lever carries them too.
  const deadlineRow = board.getByRole("listitem").filter({ hasText: "Extend the deadline" });
  await expect(deadlineRow).toContainText("Now:");
  await expect(deadlineRow).toContainText("Change to:");
  await expect(deadlineRow).toContainText("Meets every target:");

  // Readable working-day durations only — no decimal weeks anywhere on the
  // lever board.
  const boardText = (await board.innerText()).replace(/\d+(\.\d+)? h\/week/g, "");
  expect(boardText).not.toMatch(/\d+\.\d+\s*(weeks?|w)\b/);
});

test("applying the recommended capacity produces exactly the promised result", async ({
  page,
}) => {
  // The recommendation, honoured. Read the promise first...
  await openAnalysis(page, baseUrl);
  const row = planPage(page)
    .getByRole("listitem")
    .filter({ hasText: "Raise review capacity" });
  const promisedText = await row.innerText();
  const promisedFinish = weeksFromProse(
    /Then finishes in:\s*about ([^,]+),/.exec(promisedText)?.[1] ?? "",
  );
  expect(promisedFinish).toBeGreaterThan(0);
  const promisesDeadlineMet = /Deadline:\s*meets the/.test(promisedText);
  expect(promisesDeadlineMet, "the recommended minimum must promise the deadline").toBe(true);

  // ...then apply exactly the capacity it named.
  await recomputeAt(page, capacityFrom(promisedText));
  const completion = await sentence(page, "Completion").innerText();
  const actualFinish = weeksFromProse(completion);
  // Within a working day of what the hero promised.
  expect(Math.abs(actualFinish - promisedFinish)).toBeLessThanOrEqual(0.2);
  expect(completion).not.toContain("late");
  expect(completion).toContain("within the 10-week deadline");
  // The deadline is met, so this lever must no longer be sold as the thing
  // that fixes the deadline.
  //
  // It used to assert the lever had vanished entirely. That was true when the
  // levers sat inside the recommendation block and the only unmet target was
  // the deadline — but buying review capacity buys reviewer hours, and on
  // this plan meeting the deadline costs $72 more than the budget allows. So
  // a lever board is still shown, correctly, now aimed at the budget.
  //
  // Worth recording HOW this surfaced: when the levers moved to their own
  // section, the old hero-scoped locator would have found nothing and this
  // assertion would have passed for the wrong reason. Re-scoping to the page
  // is what exposed that the premise had changed.
  const remaining = planPage(page)
    .getByRole("listitem")
    .filter({ hasText: "Raise review capacity" });
  if ((await remaining.count()) > 0) {
    // The row reporting "Deadline: meets the deadline" is not a false promise
    // — it is one of the six fields, scored against the scenario the row
    // proposes, and at 37.6 h/week the deadline genuinely is met. What must
    // NOT happen is the page offering a lever while implying nothing is left
    // to fix. So: the next action has to name the target still missed.
    const nextAction = await sentence(page, "Next action").innerText();
    expect(nextAction, "a lever is offered, so something must still be unmet").toMatch(
      /budget|deadline|not enough|overage/i,
    );
  }
});

test("one 0.1 h/week increment BELOW the recommended minimum does not meet the deadline", async ({
  page,
}) => {
  // The other half of "the least that meets the deadline" — and the half a
  // customer pays for if it is wrong. Naming a minimum that is not minimal
  // asks them to buy review capacity the deadline never required; naming one
  // that does not actually meet it is the original defect in a new number.
  await openAnalysis(page, baseUrl);
  const recommended = capacityFrom(
    await planPage(page).getByRole("listitem").filter({ hasText: "Raise review capacity" }).innerText(),
  );
  const oneIncrementBelow = Math.round((recommended - 0.1) * 10) / 10;

  await recomputeAt(page, oneIncrementBelow);
  const completion = await sentence(page, "Completion").innerText();
  expect(completion, `${oneIncrementBelow} h/week must still miss the deadline`).toContain("late");
  // ...and from there the page still points at the same minimum, so the two
  // versions cannot recommend different capacities for the same deadline.
  const row = planPage(page).getByRole("listitem").filter({ hasText: "Raise review capacity" });
  await expect(row).toContainText(`${recommended} h/week`);
  await expect(row).toContainText("the least review capacity this plan meets the deadline at");
});

test("the capacity board names the same capacity the hero does, with its own duration", async ({
  page,
}) => {
  // The board repeated the hero's defect in its own words: "Time more review
  // capacity would save", "Enough review capacity would take X off this
  // plan", "a materially larger review rotation" — a saving quoted with no
  // capacity attached to it, and measured against a figure it never showed.
  await openAnalysis(page, baseUrl);
  const rowText = await planPage(page)
    .getByRole("listitem")
    .filter({ hasText: "Raise review capacity" })
    .innerText();
  const recommended = capacityFrom(rowText);
  const heroFinish = weeksFromProse(/Then finishes in:\s*about ([^,]+),/.exec(rowText)?.[1] ?? "");

  const analysisId = baseUrl.split("/").pop();
  await page.goto(`/planning/capacity?analysis=${analysisId}`, DOM_READY);
  const headroom = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "AI review headroom" }) });
  await expect(headroom).toBeVisible({ timeout: 120_000 });
  const boardText = await headroom.innerText();
  // Card LABELS render through `text-transform: uppercase`, so innerText
  // returns them shouted; the sentences do not. Compare labels case-blind.
  const labels = boardText.toLowerCase();

  // The unnamed-capacity wording is gone...
  expect(labels).not.toContain("time more review capacity would save");
  expect(labels).not.toContain("enough review capacity would take");
  expect(labels).not.toContain("a materially larger review rotation");
  // ...replaced by the SAME capacity the hero named, with the duration that
  // capacity produces, and what makes it the right figure to name.
  expect(boardText).toContain(`Raising it to ${recommended} review h/wk`);
  expect(boardText).toContain("the least that meets the deadline");
  expect(labels).toContain(`time ${recommended} review h/wk would save`);
  const boardFinish = weeksFromProse(
    /finishes this plan in about ([^,]+),/.exec(boardText)?.[1] ?? "",
  );
  expect(boardFinish).toBeCloseTo(heroFinish, 5);

  // Everything the board already got right survives: three distinct review
  // quantities, both scope labels, and the workspace-wide hypothetical kept
  // separate from this plan's verdict.
  expect(labels).toContain("scope: this plan");
  expect(labels).toContain("review hrs/wk this plan needs");
  expect(labels).toContain("review hrs/wk this analysis declares");
  expect(labels).toContain("workspace-wide (all synced work) — not this plan");
  expect(labels).toContain("review hrs/wk needed if all of it went to ai");
});

test("a bare increase beyond the declared figure does NOT do what the old wording claimed", async ({
  page,
}) => {
  // The defect, reproduced as a control: 3.3 h/week is "beyond the 3.2
  // declared" and lands nowhere near the 12.8 h/week result. Any wording
  // that offers the former while quoting the latter is false.
  await openAnalysis(page, baseUrl);
  const before = weeksFromProse(await sentence(page, "Completion").innerText());

  await recomputeAt(page, 3.3);
  const after = weeksFromProse(await sentence(page, "Completion").innerText());
  expect(after).toBeLessThanOrEqual(before);
  // Still late, and still nowhere near the measured 4x result.
  await expect(sentence(page, "Completion")).toContainText("late");
  expect(before - after).toBeLessThan((before - 9) / 2);
});

test("stops offering the lever once capacity binds no longer, and past its useful limit", async ({
  page,
}) => {
  const finishAt = new Map<number, number>();
  for (const capacity of [32, 200, 900]) {
    await recomputeAt(page, capacity);
    const completion = await sentence(page, "Completion").innerText();
    finishAt.set(capacity, weeksFromProse(completion));
    expect(completion, `${capacity} h/week`).not.toContain("late");
    // The signal is off, so the lever is gone — offering it here would
    // promise time that raising capacity no longer buys.
    await expect(
      planPage(page).getByRole("listitem").filter({ hasText: "Raise review capacity" }),
      `${capacity} h/week`,
    ).toHaveCount(0);
    await expect(planPage(page).getByText(/raise review capacity from/i)).toHaveCount(0);
  }

  // Past the useful limit another constraint sets the date: 200 -> 900
  // h/week (the most the product accepts) barely moves the schedule, and the
  // bottleneck sentence names something other than review.
  expect(finishAt.get(200)! - finishAt.get(900)!).toBeLessThanOrEqual(0.4);
  await expect(sentence(page, "Main bottleneck")).not.toContainText(
    "Staff-engineer review capacity",
  );
});

test("the AI operating plan states the pricing source of its dollar figure", async ({ page }) => {
  await openAnalysis(page, baseUrl);
  const aiPlan = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "AI usage and cost" }) });
  await aiPlan.scrollIntoViewIfNeeded();

  // The category a buyer checks a bill against — not ARCHITECT's internal
  // word for its price file.
  await expect(aiPlan.getByText(/^Pricing source:/)).toBeVisible();
  await expect(aiPlan.getByText(/^Pricing source:/)).toContainText(
    /provider list prices|contract rates|rates you entered|internal inference|benchmark fallback rates/,
  );
  // The part of the figure that no published price backs is named, with how
  // much of the bill it carries — WHEN there is such a part. The AI cost
  // profile now ships with explicit cache-read and cache-write rates, so on
  // this workspace nothing is derived and the sentence correctly omits the
  // clause. Asserting it unconditionally would demand a disclosure about
  // something that is not happening.
  const pricing = await aiPlan.getByText(/^Pricing source:/).innerText();
  const ratesAreCustomers = /contract rates|rates you entered/.test(pricing);
  if (!ratesAreCustomers) {
    expect(pricing).toMatch(/derived from the input rate and carry \d+% of this figure/);
  }
  // ...and whether committed spend absorbs any of it.
  await expect(aiPlan.getByText(/^Pricing source:/)).toContainText(/committed spend/);
});

test("the AI operating plan separates what is measured from what is assumed", async ({ page }) => {
  await openAnalysis(page, baseUrl);
  const aiPlan = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "AI usage and cost" }) });
  await aiPlan.scrollIntoViewIfNeeded();

  // The reconciled arithmetic is claimed for the arithmetic ONLY.
  const measured = aiPlan.locator("p").filter({ hasText: /^Measured:/ });
  await expect(measured).toBeVisible();
  await expect(measured).toContainText(
    "the only part of this estimate that has been verified",
  );
  // ...and the volume that arithmetic multiplies is named as an assumption,
  // in the open — a budget reader must not have to expand anything to see
  // that an exact total is not a validated forecast.
  const assumed = aiPlan.locator("p").filter({ hasText: /^Assumed:/ });
  await expect(assumed).toBeVisible();
  await expect(assumed).toContainText("The token volume is assumed");
  await expect(assumed).toContainText(
    "have not been calibrated against work your team has delivered",
  );
  // Replaced this pass. It used to read "of N independent checks, M could not
  // run", which counted ratio-shaped checks that cannot disagree with the
  // thing they check — implying a scrutiny that never existed. It now counts
  // the VALUES behind the figure by where each came from, which is the claim
  // a budget reader can actually use.
  await expect(assumed).toContainText(
    /Of the \d+ values behind it, .*measured on your own delivery/,
  );
  await expect(assumed).toContainText(/could not be established at all/);
  // And whether the codebase size is known, since that term is the largest.
  await expect(assumed).toContainText(/flat benchmark|sized from your connected repository/);
  // Nothing on this surface may sit inside a collapsed disclosure.
  expect(await assumed.evaluate((el) => el.closest("details") !== null)).toBe(false);

  // The fix is specific and actionable, not "provide more data".
  await expect(aiPlan.locator("p").filter({ hasText: /^To improve it:/ })).toContainText(
    "Record the actual agent hours and provider token usage against a completed analysis",
  );

  // The full method-by-method ledger stays inside the estimate's own
  // disclosure — summarised above, itemised only when asked for.
  const ledger = aiPlan.getByText(/What was checked, and what could not be \(\d+ checks\)/);
  expect(await ledger.evaluate((el) => el.closest("details") !== null)).toBe(true);
  await expect(ledger).toBeHidden();
  await aiPlan.getByText(/How this was estimated/).click();
  await expect(ledger).toBeVisible();
  // `exact` targets the itemised row's own label; the same phrase also
  // appears inside the summary sentence above, which is the point.
  await expect(
    aiPlan.getByText("the size of the codebase agents read", { exact: true }),
  ).toBeVisible();
  await expect(aiPlan.getByText("No data").first()).toBeVisible();
});
