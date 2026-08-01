import { expect, test } from "@playwright/test";

import { createPastedAnalysis } from "./helpers";

/**
 * Pasted-backlog path against the fixture-scripted mock LLM (server 3105):
 * staged progress is visible, the run survives navigation, and the result
 * carries the triaged questions the fixtures are designed to produce.
 */

// Unique per run: an identical paste cache-hits the normalizer from a
// previous run and completes before the progress view can render.
const BACKLOG = [
  `- Cache buster ${Date.now()}: context note, not a work item.`,
  "- Set up analytics data pipeline (nightly ETL). ~2 weeks.",
  "- Build dashboard UI with KPI cards.",
  "- Role-based access control for admins vs CSMs.",
].join("\n");

test("pasted backlog shows staged progress, then the result with questions", async ({ page }) => {
  const goal = `E2E paste ${Date.now()}`;
  await createPastedAnalysis(page, { goal, backlog: BACKLOG });

  // Running state: staged, honest, navigable-away.
  await expect(page.getByText("Analyzing your backlog")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Reading backlog")).toBeVisible();
  await expect(page.getByText(/Elapsed \d/)).toBeVisible();

  // The fixture pipeline resolves in seconds; the page self-refreshes.
  await expect(page.getByText("Recommended plan", { exact: true })).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByRole("heading", { name: "Compare plans" })).toBeVisible();

  // Fixture item 2 has no estimate -> estimates question; profiler hints a
  // dependency -> confirm question.
  const questionsPanel = page.locator("#planning-questions");
  await expect(questionsPanel.getByText(/hours do you expect|have no effort estimate/).first()).toBeVisible();
  await expect(questionsPanel.getByText(/depend/).first()).toBeVisible();

  const body = await page.textContent("body");
  expect(body).not.toContain("BacklogNormalizerAgent");
  expect(body).not.toContain("TaskProfilerAgent");
});

test("navigating away and back keeps the run alive", async ({ page }) => {
  const goal = `E2E navigate ${Date.now()}`;
  await createPastedAnalysis(page, { goal, backlog: BACKLOG });
  const analysisUrl = page.url();

  // Leave immediately for the list; the run continues server-side.
  await page.goto("/planning/analyses");
  await expect(page.getByRole("link", { name: goal })).toBeVisible();

  // Return: either still analyzing (progress panel) or already complete.
  await page.goto(analysisUrl);
  await expect(
    page
      .getByText("Analyzing your backlog")
      .or(page.getByText("Recommended plan", { exact: true }))
      .first(),
  ).toBeVisible({ timeout: 15_000 });

  // And it always completes.
  await expect(page.getByText("Recommended plan", { exact: true })).toBeVisible({
    timeout: 60_000,
  });
});
