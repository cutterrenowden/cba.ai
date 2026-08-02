import { expect, type Page } from "@playwright/test";

export interface StructuredItem {
  title: string;
  hours?: number;
  labels?: string;
  /** Comma-separated titles of other items this one depends on. */
  depends?: string;
}

/**
 * The hero eyebrow is ONE text node: "Recommended plan — <plan name>" (or
 * "Recommended plan — reduced scope — <plan name>"), so the old
 * `getByText("Recommended plan", { exact: true })` can never match. Anchor
 * on the prefix instead.
 */
export const HERO_RECOMMENDED = /^Recommended plan — /;

/**
 * Review/Export/Outcomes/Delete live inside the collapsed
 * `<details id="manage-analysis">` group ("Manage this analysis — …");
 * anything in there must be revealed the way a user would first.
 */
export async function openManageGroup(page: Page): Promise<void> {
  const summary = page.locator("#manage-analysis > summary");
  await summary.scrollIntoViewIfNeeded();
  await summary.click();
}

/**
 * Drives the real composer end to end: goal, structured items, optional
 * budget/deadline, submit, and waits for the analysis page (cuid path
 * segment — never matches /new).
 */
export async function createStructuredAnalysis(
  page: Page,
  input: { goal: string; items: StructuredItem[]; budget?: number; deadline?: number },
): Promise<void> {
  await page.goto("/planning/analyses/new");
  await page.getByLabel("Goal").fill(input.goal);
  await page.getByRole("button", { name: "Structured items" }).click();

  for (let index = 0; index < input.items.length; index += 1) {
    if (index > 0) {
      await page.getByRole("button", { name: "Add work item" }).click();
    }
    const item = input.items[index];
    await page.locator(`#item-title-${index}`).fill(item.title);
    if (item.hours !== undefined) {
      await page.locator(`#item-hours-${index}`).fill(String(item.hours));
    }
    if (item.labels) {
      await page.locator(`#item-labels-${index}`).fill(item.labels);
    }
    if (item.depends) {
      await page.locator(`#item-depends-${index}`).fill(item.depends);
    }
  }

  if (input.budget !== undefined) {
    await page.locator("#budgetUsd").fill(String(input.budget));
  }
  if (input.deadline !== undefined) {
    await page.locator("#deadlineWeeks").fill(String(input.deadline));
  }

  await page.getByRole("button", { name: "Generate scenarios" }).click();
  await page.waitForURL(/\/planning\/analyses\/c[a-z0-9]+/, { timeout: 30_000 });
}

/** Submits a pasted-backlog analysis and waits to land on the analysis page. */
export async function createPastedAnalysis(
  page: Page,
  input: { goal: string; backlog: string; budget?: number; deadline?: number },
): Promise<void> {
  await page.goto("/planning/analyses/new");
  await page.getByLabel("Goal").fill(input.goal);
  // Paste tab is the default; assert to fail fast if that changes.
  await expect(page.getByRole("button", { name: "Paste backlog" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByLabel("Backlog text").fill(input.backlog);
  if (input.budget !== undefined) {
    await page.locator("#budgetUsd").fill(String(input.budget));
  }
  if (input.deadline !== undefined) {
    await page.locator("#deadlineWeeks").fill(String(input.deadline));
  }
  await page.getByRole("button", { name: "Generate scenarios" }).click();
  await page.waitForURL(/\/planning\/analyses\/c[a-z0-9]+/, { timeout: 45_000 });
}
