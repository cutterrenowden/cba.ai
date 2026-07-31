import { expect, test } from "@playwright/test";

import { createPastedAnalysis } from "./helpers";

/**
 * True technical failure UX (server 3106: unscripted mock LLM returns
 * schema-invalid output → LLM_INVALID_OUTPUT): plain language, preserved
 * input, retry, no internal detail, no half-rendered result sections.
 */

const BACKLOG = "- Build the reporting module\n- Ship the exports page";

test("a true analysis failure is plain-language with retry", async ({ page }) => {
  const goal = `E2E failure ${Date.now()}`;
  await createPastedAnalysis(page, { goal, backlog: BACKLOG });

  await expect(page.getByText("The analysis couldn't finish")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Your input is saved/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry analysis" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit inputs" })).toBeVisible();

  // Visible text only — the raw body includes framework inline scripts.
  const visible = await page.locator("main").innerText();
  expect(visible).not.toMatch(/Llm\w*Error/);
  expect(visible).not.toMatch(/stack trace/i);
  expect(visible).not.toContain("Compare plans");
  expect(visible).not.toContain("Sensitivity");
});

test("edit inputs from the error page restores the composer", async ({ page }) => {
  const goal = `E2E error-edit ${Date.now()}`;
  await createPastedAnalysis(page, { goal, backlog: BACKLOG });
  await expect(page.getByText("The analysis couldn't finish")).toBeVisible({ timeout: 30_000 });

  await page.getByRole("link", { name: "Edit inputs" }).click();
  await page.waitForURL(/\/planning\/analyses\/new\?from=/);
  await expect(page.getByLabel("Goal")).toHaveValue(goal);
  await expect(page.getByLabel("Backlog text")).toHaveValue(BACKLOG);
});

test("retry re-runs and fails again gracefully", async ({ page }) => {
  const goal = `E2E retry ${Date.now()}`;
  await createPastedAnalysis(page, { goal, backlog: BACKLOG });
  await expect(page.getByText("The analysis couldn't finish")).toBeVisible({ timeout: 30_000 });

  await page.getByRole("button", { name: "Retry analysis" }).click();
  // The retry restarts the pipeline (progress may flash) and the unscripted
  // mock fails it again — the page must land back on the error state, not
  // crash or show partial results.
  await expect(page.getByText("The analysis couldn't finish")).toBeVisible({ timeout: 45_000 });
  const body = await page.textContent("body");
  expect(body).not.toContain("Compare plans");
});
