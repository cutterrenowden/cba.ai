import { expect, test } from "@playwright/test";

import { createPastedAnalysis } from "./helpers";

/**
 * Pass-2 rescue coverage on the pasted (fixture-LLM) path. The scripted
 * normalizer returns three canned items; "Role-based access control" is
 * medium security sensitivity, so this path deterministically exercises
 * hybrid rerouting: the restricted item must be routed to humans WITHOUT
 * invalidating the hybrid/AI plans (the pre-fix behavior hard-blocked the
 * whole Balanced hybrid over that single item).
 */

test.describe.configure({ mode: "serial" });

let analysisUrl = "";

test("hybrid routing: one AI-ineligible item reroutes instead of blocking the plan", async ({ page }) => {
  await createPastedAnalysis(page, {
    goal: `PASS2 hybrid routing ${Date.now()}`,
    backlog: "- data pipeline\n- dashboard ui\n- role based access control",
    budget: 60_000,
    deadline: 12,
  });

  // Wait through the async run to the completed result.
  await expect(page.getByText(/Recommended plan|Closest plan/).first()).toBeVisible({
    timeout: 120_000,
  });
  analysisUrl = page.url();

  // The hybrid and AI plans are CANDIDATES inside Compare plans.
  const compare = page.locator("#scenario-routes");
  await expect(compare.getByText("Balanced hybrid").first()).toBeVisible();
  await expect(compare.getByText(/AI-heavy|AI implementation/).first()).toBeVisible();

  // Rerouting is disclosed and names the restricted item.
  const reroute = compare.getByText(/Kept human-owned per company policy/).first();
  await expect(reroute).toBeVisible();
  // The restricted item is named INSIDE the visible note (elsewhere the
  // title also appears in collapsed schedule tables, which are hidden).
  await expect(reroute).toContainText("Role-based access control");

  // No policy-rejection wall: the set-aside section (if any) must not
  // carry AI-on-security text, and the old heading is gone entirely.
  await expect(page.getByText("Blocked by company constraints")).toHaveCount(0);
  const setAside = page.getByText(/Other options considered \(\d+\)/);
  if ((await setAside.count()) > 0) {
    await setAside.click();
    await expect(page.getByText(/assigned to AI implementation; company policy/)).toHaveCount(0);
  }

  // Sensitivity-classification evidence chain is available in advanced
  // details when items were raised.
  await page.getByText("Assumptions and calculations", { exact: true }).click();
  const evidence = page.getByText(/Why items were classified security-sensitive/);
  if ((await evidence.count()) > 0) {
    await evidence.click();
    await expect(page.getByText(/declared \w+ → assessed \w+/).first()).toBeVisible();
  }
});

test("context answers are recorded-only, with the edit-path explanation", async ({ page }) => {
  if (analysisUrl) {
    await page.goto(analysisUrl);
  } else {
    await createPastedAnalysis(page, {
      goal: `PASS2 context answer ${Date.now()}`,
      backlog: "- data pipeline\n- dashboard ui\n- role based access control",
      budget: 60_000,
      deadline: 12,
    });
  }
  await expect(page.getByText(/Recommended plan|Closest plan/).first()).toBeVisible({
    timeout: 120_000,
  });
  const questions = page.locator("#planning-questions");
  await expect(questions).toBeVisible();

  // Context (free-text) questions may sit behind "More questions (N)".
  const more = questions.getByText(/More questions \(\d+\)/);
  if ((await more.count()) > 0) {
    await more.click();
  }
  await expect(
    questions.getByText("Context questions (recorded for reviewers)").first(),
  ).toBeVisible();

  // Anchor on the fixture's known context question and act within ITS
  // card (nearest ancestor containing a textarea) — generic filter chains
  // proved unresolvable against the nested card structure. Question titles
  // are styled <p> elements now (heading count is budgeted page-wide), so
  // anchor on the text itself, not a heading role.
  const questionTitle = questions.getByText(/target launch window/i).first();
  await expect(questionTitle).toBeVisible();
  const card = questionTitle.locator("xpath=ancestor::*[.//textarea][1]");
  await card.locator("textarea").first().fill("Target launch is Q3 2026.");
  await card.getByRole("button", { name: "Save answer" }).first().click();

  // Optimistic save feedback lands first; the status chip arrives with the
  // server-refreshed answers prop, and the refresh re-collapses the
  // "More questions" details — reopen it while polling.
  await expect(questions.getByText(/Saved|Saving/).first()).toBeVisible({ timeout: 20_000 });
  await expect
    .poll(
      async () => {
        const moreAgain = questions.getByText(/More questions \(\d+\)/);
        if ((await moreAgain.count()) > 0) {
          const details = page.locator("details", { has: moreAgain }).first();
          if ((await details.getAttribute("open")) === null) {
            await moreAgain.click();
          }
        }
        return questions.getByText("Recorded for context only").count();
      },
      { timeout: 45_000 },
    )
    .toBeGreaterThan(0);
  await expect(
    questions.getByText(/Free-text answers never change the numbers/).first(),
  ).toBeVisible();
});
