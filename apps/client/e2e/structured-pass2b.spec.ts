import { expect, test } from "@playwright/test";

import { createStructuredAnalysis, openManageGroup } from "./helpers";

/**
 * Pass-2b panel-finding regressions:
 *  1. A structured item labeled "security" must be treated as an explicit
 *     sensitivity flag — routed human-owned inside AI/hybrid candidate
 *     plans, never silently scheduled to AI while the capacity board
 *     claims zero policy rerouting (panel P1, adversarially reproduced).
 *  2. Deleting a version with derived descendants must disclose the
 *     cascade in the confirm step (panel P0).
 */

test("structured security label routes human-owned and the projected board says so", async ({
  page,
}) => {
  const goal = `pass2b security-label ${Date.now()}`;
  await createStructuredAnalysis(page, {
    goal,
    items: [
      { title: "Auth hardening and pen-test fixes", hours: 60, labels: "security" },
      { title: "Dashboard widgets", hours: 50 },
      { title: "CSV export endpoint", hours: 24 },
    ],
    budget: 60000,
    deadline: 12,
  });

  // The security-labeled item is disclosed as human-owned on an AI/hybrid
  // CANDIDATE card (not set aside), naming the item.
  const compare = page.locator("#scenario-routes");
  await expect(
    compare.getByText(/Kept human-owned under the AI usage policy:.*Auth hardening/).first(),
  ).toBeVisible();
  // AI-assisted plans still exist as candidates.
  await expect(compare.getByText(/AI implementation with human review/).first()).toBeVisible();

  // Evidence chain exists for the label-based classification (inside the
  // collapsed Assumptions-and-calculations group — expand it the way a
  // user would).
  await page.getByText("Assumptions and calculations", { exact: true }).click();
  await expect(
    page.getByText(/Why items were classified security-sensitive/).first(),
  ).toBeVisible();

  // Projected capacity board: the policy-rerouting stat must NOT claim
  // zero (the false negative the panel caught), and workspace-wide
  // figures carry their scope label.
  const analysisId = /analyses\/(c[a-z0-9]+)/.exec(page.url())?.[1];
  expect(analysisId).toBeTruthy();
  await page.goto(`/planning/capacity?analysis=${analysisId}`);
  await expect(page.getByText(/Projected from the recommendation/)).toBeVisible();
  await expect(page.getByText("No items required policy rerouting.")).toHaveCount(0);
  await expect(
    page.getByText(/Security-sensitive work kept with engineers/).first(),
  ).toBeVisible();
  await expect(
    page.getByText(/Workspace-wide \(all synced work\) — not this plan/).first(),
  ).toBeVisible();
});

test("deleting a version with descendants discloses the cascade", async ({ page }) => {
  const goal = `pass2b delete-cascade ${Date.now()}`;
  await createStructuredAnalysis(page, {
    goal,
    items: [
      { title: "API build-out", hours: 50 },
      { title: "Docs refresh", hours: 20 },
    ],
    budget: 50000,
    deadline: 12,
  });
  const v1Url = page.url();

  // Create v2 via Edit inputs (budget change).
  const editPanel = page.locator("#edit-inputs");
  await editPanel.scrollIntoViewIfNeeded();
  await editPanel.locator("#edit-budget").fill("55000");
  await editPanel.getByRole("button", { name: /recompute with these changes/i }).click();
  await page.waitForURL(/recomputed=1/, { timeout: 60_000 });

  // Back on v1: the delete confirm must disclose the descendant. The
  // delete panel lives inside the collapsed Manage group now.
  await page.goto(v1Url);
  await expect(page.getByText(/A newer version of this analysis exists/)).toBeVisible();
  await openManageGroup(page);
  const deleteButton = page.getByRole("button", { name: "Delete analysis" });
  await deleteButton.scrollIntoViewIfNeeded();
  await deleteButton.click();
  await expect(
    page.getByText(/Also deletes 1 newer version derived from this one/),
  ).toBeVisible();
  // Cancel — this test must not destroy the chain.
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Delete analysis" })).toBeVisible();
});
