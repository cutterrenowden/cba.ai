import { expect, test } from "@playwright/test";

import { createStructuredAnalysis, HERO_RECOMMENDED } from "./helpers";

/**
 * Deterministic (no-LLM) browser flows: recommendation-first result page,
 * near-feasible disclosure, answerable questions, plain-language input
 * edits, full input restoration, inline validation, duplicate protection.
 */

const ITEMS = [
  { title: "Auth and session management", hours: 48, labels: "backend" },
  { title: "Dashboard widget grid", hours: 72, labels: "frontend" },
  { title: "Usage report exports", hours: 30, labels: "backend" },
];

test("viable project shows the recommendation first", async ({ page }) => {
  const goal = `E2E viable ${Date.now()}`;
  await createStructuredAnalysis(page, { goal, items: ITEMS, budget: 250_000, deadline: 26 });

  await expect(page.getByText(HERO_RECOMMENDED)).toBeVisible();
  // The hero sentences answer cost + timeline against the targets.
  await expect(page.getByText(/within the \$250,000 budget/)).toBeVisible();
  await expect(page.getByText(/within the 26-week deadline/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Compare plans" })).toBeVisible();
  // "Planning questions" now renders only when the run actually produced
  // some — an empty panel was a heading with nothing under it. A
  // deterministic structured run asks none, so assert the conditional
  // contract rather than the panel's unconditional presence.
  const questions = page.getByText("Planning questions");
  if ((await questions.count()) > 0) {
    await expect(questions.first()).toBeVisible();
  }
  await expect(page.getByText("Edit inputs").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to backlog" })).toBeVisible();

  const body = await page.textContent("body");
  expect(body).not.toContain("profitable route");
  expect(body).not.toContain("No plan possible");
});

test("over-target project is near-feasible, not failed", async ({ page }) => {
  const goal = `E2E overbudget ${Date.now()}`;
  await createStructuredAnalysis(page, { goal, items: ITEMS, budget: 1_000, deadline: 1 });

  await expect(page.getByText("Closest plan — exceeds a target")).toBeVisible();
  await expect(page.getByText(/over budget — total .* vs the .* target/).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Compare plans" })).toBeVisible();

  const body = await page.textContent("body");
  expect(body).not.toContain("No plan possible");
  expect(body).not.toContain("profitable route");
});

test("questions: answer estimates and update the analysis", async ({ page }) => {
  const goal = `E2E questions ${Date.now()}`;
  await createStructuredAnalysis(page, {
    goal,
    items: [
      { title: "Unestimated backend task" },
      { title: "Unestimated frontend task" },
    ],
    budget: 100_000,
    deadline: 20,
  });

  await expect(page.getByText(/have no effort estimate/).first()).toBeVisible();

  const questionsPanel = page.locator("#planning-questions");
  const hourInputs = questionsPanel.getByPlaceholder("Hours");
  await expect(hourInputs.first()).toBeVisible();
  const count = await hourInputs.count();
  for (let index = 0; index < count; index += 1) {
    await hourInputs.nth(index).fill("40");
  }
  await questionsPanel.getByRole("button", { name: "Save answer" }).first().click();
  await expect(questionsPanel.getByText(/1 of \d+ answered/, { exact: false }).last()).toBeVisible();

  await questionsPanel
    .getByRole("button", { name: "Update analysis with these answers" })
    .click();
  await page.waitForURL(/recomputed=1/, { timeout: 90_000, waitUntil: "domcontentloaded" });
  await expect(page.getByText(/Recomputed version/).first()).toBeVisible();
  await expect(page.getByText(HERO_RECOMMENDED)).toBeVisible();
});

test("edit inputs recomputes into a linked version", async ({ page }) => {
  const goal = `E2E edit ${Date.now()}`;
  await createStructuredAnalysis(page, { goal, items: ITEMS, budget: 250_000, deadline: 26 });

  // Assert the prefill BEFORE typing. Two reasons, and both matter: the
  // panel's promise is that every field holds the value this version
  // actually used, and a controlled field that is still hydrating will
  // reset whatever a test typed into it back to that value.
  await expect(page.locator("#edit-budget")).toHaveValue("250000");
  await page.locator("#edit-budget").fill("50000");
  await page.getByRole("button", { name: "Recompute with these changes" }).click();
  await page.waitForURL(/recomputed=1/, { timeout: 90_000, waitUntil: "domcontentloaded" });
  await expect(page.getByText(/Recomputed version/).first()).toBeVisible();
  // The lineage banner separates what THIS version changed from what it
  // inherited (pass-5 panel P1: a version running on an ancestor's declared
  // review capacity read as if it used the workspace default). v2 of a
  // fresh analysis has nothing to inherit, so only the changed list shows.
  await expect(
    page.getByText(/changed in this version: .*Budget \$50,000/).first(),
  ).toBeVisible();
  await expect(page.getByText(/Inherited from an earlier version/)).toHaveCount(0);

  // v3 changes ONLY the deadline. The budget v2 declared is still what the
  // engine runs on, so the banner must say so instead of listing the
  // deadline alone (the pass-5 finding, reproduced one hop later) — and the
  // panel carries it forward as the value in force, not the workspace's.
  await expect(page.locator("#edit-budget")).toHaveValue("50000");
  await expect(page.locator("#edit-deadline")).toHaveValue("26");
  await page.locator("#edit-deadline").fill("20");
  await page.getByRole("button", { name: "Recompute with these changes" }).click();
  await page.waitForURL(/recomputed=1/, { timeout: 90_000, waitUntil: "domcontentloaded" });
  await expect(
    page.getByText(/changed in this version: Deadline 20 weeks/).first(),
  ).toBeVisible();
  // The same claim again, this time as a diff of what the two versions
  // actually ran on — a version cannot announce a change it did not make.
  await expect(page.getByText(/Deadline: 26 weeks → 20 weeks/).first()).toBeVisible();
  await expect(
    page
      .getByText(
        /Inherited from an earlier version and still in force: Budget \$50,000 \(from v2\)/,
      )
      .first(),
  ).toBeVisible();
});

test("back to backlog restores the full submission", async ({ page }) => {
  const goal = `E2E restore ${Date.now()}`;
  await createStructuredAnalysis(page, { goal, items: ITEMS, budget: 250_000, deadline: 26 });

  await page.getByRole("link", { name: "Back to backlog" }).click();
  await page.waitForURL(/\/planning\/analyses\/new\?from=/);

  await expect(page.getByLabel("Goal")).toHaveValue(goal);
  await expect(page.getByRole("button", { name: "Structured items" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator("#item-title-0")).toHaveValue(ITEMS[0].title);
  await expect(page.locator("#item-hours-0")).toHaveValue("48");
  await expect(page.locator("#budgetUsd")).toHaveValue("250000");
  await expect(page.locator("#deadlineWeeks")).toHaveValue("26");
});

test("empty paste is rejected inline without navigation", async ({ page }) => {
  await page.goto("/planning/analyses/new");
  await page.getByLabel("Goal").fill(`E2E empty ${Date.now()}`);
  await page.getByRole("button", { name: "Generate scenarios" }).click();

  await expect(page.getByText(/backlog/i).and(page.locator("p, span")).first()).toBeVisible();
  await expect(page).toHaveURL(/\/planning\/analyses\/new/);
});

test("duplicate submit creates exactly one analysis", async ({ page }) => {
  const goal = `E2E duplicate ${Date.now()}`;
  await page.goto("/planning/analyses/new");
  await page.getByLabel("Goal").fill(goal);
  await page.getByRole("button", { name: "Structured items" }).click();
  await page.locator("#item-title-0").fill("Single task");
  await page.locator("#item-hours-0").fill("40");

  const submit = page.getByRole("button", { name: "Generate scenarios" });
  await submit.click();
  // Immediate second click: must be a no-op (disabled/pending), not a
  // second submission.
  await submit.click({ force: true }).catch(() => undefined);
  await page.waitForURL(/\/planning\/analyses\/c[a-z0-9]+/, { timeout: 30_000 });

  await page.goto("/planning/analyses");
  await expect(page.getByRole("link", { name: goal })).toHaveCount(1);
});
