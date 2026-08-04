import { expect, test, type Page } from "@playwright/test";

import { createStructuredAnalysis, HERO_EYEBROW } from "./helpers";

/**
 * AI tooling availability, end to end in the browser.
 *
 * P0 reproduction this pins shut: an analysis whose AI tooling was
 * unavailable, recomputed with AI tooling set to Available, came back as
 * "Recomputed version (v3) — derived from v2 … changed in this version: AI
 * tooling available." above "RECOMMENDED PLAN — INTERN POD / AI's role:
 * none — implementation in this plan is all-human / Why this plan: It is
 * the cheapest and fastest of the 2 plans compared." The engine had never
 * received the value: turning AI off DELETED the ai_agent profiles from the
 * stored inputs, every recompute starts from its parent's stored inputs,
 * and `aiToolingAvailable: true` had no branch at all.
 *
 * P1 reproduction this pins shut: "Edit inputs" labelled its own first
 * option "(current)" for scope and AI tooling — "Full scope (current)" on a
 * 70%-scope analysis, "Available (current)" on an all-human one — so the
 * mislabelled option was preselected and choosing the correct one was
 * refused with "Change at least one input before recomputing."
 *
 * The budget target is deliberate: it makes the recommendation VISIBLY
 * recalculate rather than merely re-rank, because human-only plans miss it
 * and AI-assisted ones meet it.
 */

test.describe.configure({ mode: "serial" });

const ITEMS = [
  { title: "Add CSV export to the reports page", hours: 24, labels: "backend" },
  { title: "Refactor the billing invoice generator", hours: 32, labels: "backend" },
  { title: "Write integration tests for the sync worker", hours: 20, labels: "testing" },
  { title: "Update the onboarding email templates", hours: 12, labels: "frontend" },
  { title: "Migrate the settings form to the new design system", hours: 28, labels: "frontend" },
  { title: "Add pagination to the audit log API", hours: 16, labels: "backend" },
  { title: "Document the public REST endpoints", hours: 10, labels: "docs" },
];

/** The plan-comparison region ("Compare plans"). */
const comparison = (page: Page) => page.locator("#scenario-routes");

/** The hero eyebrow: "Recommended plan — <plan>" / "Closest plan — …". */
const eyebrow = (page: Page) => page.getByText(HERO_EYEBROW);

const aiSelect = (page: Page) => page.locator("#edit-ai-tooling");
const scopeSelect = (page: Page) => page.locator("#edit-scope");

/**
 * Selects a value and makes sure it STUCK. Every control in this panel is
 * now a controlled input preselected to the value the version used, so a
 * selection made before React hydrates is reset to that value — the test
 * would then submit "no change" and read as a product failure.
 */
async function selectStable(page: Page, selector: string, value: string) {
  await expect(async () => {
    await page.locator(selector).selectOption(value);
    await expect(page.locator(selector)).toHaveValue(value);
  }).toPass({ timeout: 20_000 });
}

/** Runs the plain-language edit panel and lands on the new version. */
async function editAndRecompute(page: Page, selector: string, value: string) {
  await page.locator("#edit-inputs").scrollIntoViewIfNeeded();
  await selectStable(page, selector, value);
  await page.getByRole("button", { name: "Recompute with these changes" }).click();
  await page.waitForURL(/recomputed=1/, { timeout: 90_000, waitUntil: "domcontentloaded" });
  await expect(eyebrow(page)).toBeVisible();
}

/** Cards that staff AI agents, by their rendered resource line. */
async function aiStaffedCardCount(page: Page): Promise<number> {
  return comparison(page).getByText(/Coding agents ×/).count();
}

let humanOnlyUrl = "";
let humanOnlyEyebrow = "";
let aiEnabledUrl = "";

test.describe("AI tooling availability is applied, reversible, and honestly reported", () => {
  test("an AI-unavailable analysis excludes every AI plan and says so", async ({ page }) => {
    await createStructuredAnalysis(page, {
      goal: "Q3 reporting improvements — AI availability",
      items: ITEMS,
      budget: 10_000,
    });
    await expect(eyebrow(page)).toBeVisible();
    // The baseline workspace has AI agents, so AI plans are there to lose.
    expect(await aiStaffedCardCount(page)).toBeGreaterThan(0);

    await editAndRecompute(page, "#edit-ai-tooling", "false");

    humanOnlyUrl = page.url().split("?")[0];
    humanOnlyEyebrow = (await eyebrow(page).innerText()).trim();

    // Nothing AI-staffed survives, and the hero says the plan is all-human.
    expect(await aiStaffedCardCount(page)).toBe(0);
    await expect(
      page.getByText("AI's role: none — implementation in this plan is all-human."),
    ).toBeVisible();
    // The version banner reports exactly the change it made.
    await expect(page.getByText(/changed in this version:[^]*AI tooling unavailable/)).toBeVisible();
    // …and the setting is stored, not just applied in flight.
    await expect(aiSelect(page)).toHaveValue("false");
  });

  test("the stored value survives a refresh and a fresh navigation", async ({ page }) => {
    await page.goto(humanOnlyUrl);
    await expect(aiSelect(page)).toHaveValue("false");
    await page.reload();
    await expect(aiSelect(page)).toHaveValue("false");
    expect(await aiStaffedCardCount(page)).toBe(0);
  });

  test("setting AI tooling to Available enables eligible plans and recalculates the recommendation", async ({
    page,
  }) => {
    await page.goto(humanOnlyUrl);
    await editAndRecompute(page, "#edit-ai-tooling", "true");
    aiEnabledUrl = page.url().split("?")[0];

    // (1) the version stores it, (2) the engine received it.
    await expect(aiSelect(page)).toHaveValue("true");
    expect(await aiStaffedCardCount(page)).toBeGreaterThan(0);

    // (3)/(4) human-only, hybrid and AI-heavy are all in one comparison.
    await expect(comparison(page).getByText("Engineer-led", { exact: false }).first()).toBeVisible();
    await expect(comparison(page).getByText("AI-heavy", { exact: false }).first()).toBeVisible();
    await expect(
      comparison(page).getByText("Balanced hybrid", { exact: false }).first(),
    ).toBeVisible();

    // The recommendation is genuinely recalculated, not merely re-labelled:
    // the human-only pool missed the budget target; an AI-assisted plan
    // meets it, so the recommended plan is a different plan.
    const enabledEyebrow = (await eyebrow(page).innerText()).trim();
    expect(enabledEyebrow).not.toBe(humanOnlyEyebrow);
    await expect(
      page.getByText("AI's role: none — implementation in this plan is all-human."),
    ).toHaveCount(0);

    // (5) the visible "changed" summary matches what the version used —
    // stated twice, and the second statement is a diff of the values the
    // two versions RAN ON, so it cannot echo a change that did not happen.
    await expect(page.getByText(/changed in this version:[^]*AI tooling available/)).toBeVisible();
    await expect(page.getByText(/AI tooling: unavailable → available/)).toBeVisible();
  });

  test("disabling AI again reverses coherently", async ({ page }) => {
    await page.goto(aiEnabledUrl);
    await editAndRecompute(page, "#edit-ai-tooling", "false");
    expect(await aiStaffedCardCount(page)).toBe(0);
    await expect(aiSelect(page)).toHaveValue("false");
    await expect(
      page.getByText("AI's role: none — implementation in this plan is all-human."),
    ).toBeVisible();
    // Back to the same human-only recommendation the first disable produced.
    expect((await eyebrow(page).innerText()).trim()).toBe(humanOnlyEyebrow);
    await expect(page.getByText(/changed in this version:[^]*AI tooling unavailable/)).toBeVisible();
  });

  test("re-selecting the value already in force is refused, not recorded as a change", async ({
    page,
  }) => {
    await page.goto(aiEnabledUrl);
    await expect(aiSelect(page)).toHaveValue("true");
    await page.locator("#edit-inputs").scrollIntoViewIfNeeded();
    await selectStable(page, "#edit-ai-tooling", "true");
    await page.getByRole("button", { name: "Recompute with these changes" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Change at least one input before recomputing." }),
    ).toBeVisible();
    // No new version was forked.
    expect(page.url().split("?")[0]).toBe(aiEnabledUrl);
  });
});

test.describe("Edit inputs selects the value THIS analysis used, not a workspace default", () => {
  let scopedUrl = "";

  test("a scope target set on a version is the value Edit inputs preselects", async ({ page }) => {
    await createStructuredAnalysis(page, {
      goal: "Q3 reporting improvements — stored-value labelling",
      items: ITEMS,
    });
    await expect(eyebrow(page)).toBeVisible();
    // A fresh analysis planned the full backlog — and says so.
    await expect(scopeSelect(page)).toHaveValue("1");

    await editAndRecompute(page, "#edit-scope", "0.7");
    scopedUrl = page.url().split("?")[0];

    // The page is headed by a reduced-scope plan; the panel agrees.
    await expect(eyebrow(page)).toContainText("70% scope");
    await expect(page.getByText(/changed in this version:[^]*Scope 70%/)).toBeVisible();
    await expect(page.getByText(/Scope target: 100% → 70%/)).toBeVisible();
    await expect(scopeSelect(page)).toHaveValue("0.7");
    // "current" is gone: each field names its source instead.
    await expect(page.locator("#edit-inputs").getByText("(current)")).toHaveCount(0);
    await expect(
      page.locator("#edit-inputs").getByText(/Used by this analysis/).first(),
    ).toBeVisible();
  });

  test("refresh and back-navigation preserve the stored scope", async ({ page }) => {
    await page.goto(scopedUrl);
    await expect(scopeSelect(page)).toHaveValue("0.7");
    await page.reload();
    await expect(scopeSelect(page)).toHaveValue("0.7");
  });

  test("choosing Full scope from a 70% analysis is a real change and is accepted", async ({
    page,
  }) => {
    await page.goto(scopedUrl);
    await editAndRecompute(page, "#edit-scope", "1");
    // Accepted (a new version exists), the before/after is stated, and the
    // plan really delivers the whole backlog again.
    expect(page.url().split("?")[0]).not.toBe(scopedUrl);
    await expect(page.getByText(/changed in this version:[^]*Scope 100%/)).toBeVisible();
    await expect(page.getByText(/Scope target: 70% → 100%/)).toBeVisible();
    await expect(eyebrow(page)).not.toContainText("70% scope");
    await expect(scopeSelect(page)).toHaveValue("1");
    await expect(page.getByText(/Not delivered:/)).toHaveCount(0);
  });

  test("re-selecting the scope already in force is refused", async ({ page }) => {
    await page.goto(scopedUrl);
    await page.locator("#edit-inputs").scrollIntoViewIfNeeded();
    await selectStable(page, "#edit-scope", "0.7");
    await page.getByRole("button", { name: "Recompute with these changes" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Change at least one input before recomputing." }),
    ).toBeVisible();
    expect(page.url().split("?")[0]).toBe(scopedUrl);
  });
});
