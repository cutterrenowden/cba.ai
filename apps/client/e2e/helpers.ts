import { expect, type Page } from "@playwright/test";

export interface StructuredItem {
  title: string;
  hours?: number;
  labels?: string;
  /** Comma-separated titles of other items this one depends on. */
  depends?: string;
}

/**
 * Stable anchor for "the recommendation hero rendered": its HEADING,
 * "Recommended approach: <approach>", which every recommendation basis
 * renders identically.
 *
 * The eyebrow above it does NOT: it is one text node that changes with the
 * basis — "Recommended plan — <plan>", "Recommended plan — reduced scope —
 * <plan>", or "Closest plan — exceeds a target — <plan>". Anchoring specs
 * there made them fail the moment the engine picked a reduced-scope or
 * over-target plan, which is a legitimate result, not a regression. Use
 * HERO_EYEBROW when the eyebrow itself is what a test is checking.
 */
export const HERO_RECOMMENDED = /^Recommended approach: /;

/** The hero eyebrow, across all three recommendation bases. */
export const HERO_EYEBROW =
  /^(Recommended plan|Recommended plan — reduced scope|Closest plan — exceeds a target) — /;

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
  await page.waitForURL(/\/planning\/analyses\/c[a-z0-9]+/, {
    timeout: 60_000,
    // `domcontentloaded`, never the default `load`. A Next dev page holds the
    // HMR socket open and streams RSC payloads, so `load` can simply never
    // fire — the navigation completes, the page renders, and the wait times
    // out anyway. `auth.setup.ts` was fixed for exactly this in the previous
    // pass and `structured-review-lever.spec.ts` documents it; the shared
    // helper every other spec goes through still had it, which is why cold
    // compiles produced failures that looked like missing content.
    waitUntil: "domcontentloaded",
  });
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
  await page.waitForURL(/\/planning\/analyses\/c[a-z0-9]+/, {
    timeout: 90_000,
    waitUntil: "domcontentloaded",
  });
}
