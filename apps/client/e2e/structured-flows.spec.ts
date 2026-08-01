import { expect, test } from "@playwright/test";

import { createStructuredAnalysis } from "./helpers";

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

  await expect(page.getByText("Recommended plan", { exact: true })).toBeVisible();
  // The hero stat strip answers cost + timeline against the targets.
  await expect(page.getByText(/within the \$250,000 budget/)).toBeVisible();
  await expect(page.getByText(/within the 26-week deadline/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Compare plans" })).toBeVisible();
  await expect(page.getByText("Planning questions")).toBeVisible();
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
  await page.waitForURL(/recomputed=1/, { timeout: 30_000 });
  await expect(page.getByText(/Recomputed version/).first()).toBeVisible();
  await expect(page.getByText("Recommended plan", { exact: true })).toBeVisible();
});

test("edit inputs recomputes into a linked version", async ({ page }) => {
  const goal = `E2E edit ${Date.now()}`;
  await createStructuredAnalysis(page, { goal, items: ITEMS, budget: 250_000, deadline: 26 });

  await page.locator("#edit-budget").fill("50000");
  await page.getByRole("button", { name: "Recompute with these changes" }).click();
  await page.waitForURL(/recomputed=1/, { timeout: 30_000 });
  await expect(page.getByText(/Recomputed version/).first()).toBeVisible();
  await expect(page.getByText(/with overrides/).first()).toBeVisible();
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
