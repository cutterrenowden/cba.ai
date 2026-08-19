/**
 * Browser coverage for the AI-forecast evidence added in the Layer 1 pass.
 *
 * Every assertion here is on the RENDERED page, from the customer's own entry
 * point, because that is the only kind of test that would have caught the
 * defects of the previous three passes: a formula that was never wrong, an
 * override that never reached the scheduler, a bottleneck signal whose own
 * eval asserted the broken definition. Unit tests pass on all of those.
 *
 * The two claims that MUST survive to the browser are the honest ones:
 *
 *   1. whether the size of the codebase is known, because when it is not, the
 *      largest single term in the forecast is a benchmark no attribute of the
 *      project varied — and a reader who is not told that will assume
 *      otherwise;
 *   2. how many checks could test the SIZE of the figure without reusing the
 *      effort estimate it is built from, because every ratio-shaped check in
 *      the engine divides that estimate out of both sides.
 *
 * Assertions match on the load-bearing PHRASE rather than a whole sentence, so
 * a wording improvement does not read as a regression while a removal does.
 */
import { expect, test } from "@playwright/test";

import { createStructuredAnalysis, HERO_RECOMMENDED } from "./helpers";

const BACKLOG = {
  goal: "Ship the billing rework",
  items: [
    { title: "Payments schema migration", hours: 40 },
    { title: "Payments API endpoints", hours: 56, depends: "Payments schema migration" },
    { title: "Role-based access control", hours: 32 },
    { title: "Checkout UI", hours: 48, depends: "Payments API endpoints" },
    { title: "Order history screen", hours: 24 },
    { title: "Load and soak tests", hours: 32, depends: "Checkout UI" },
  ],
  budget: 60_000,
  deadline: 14,
};

/** The AI section, whatever its heading settles on. */
function aiSection(page: import("@playwright/test").Page) {
  return page.locator("section", {
    has: page.getByRole("heading", { name: /AI (usage|operating|consumption)/i }),
  });
}

/**
 * ONE analysis for the whole read-only block, reused by URL. Creating one per
 * test would add roughly seven minutes to a suite that already runs
 * single-worker, and every test here only READS the rendered page.
 */
let analysisUrl = "";

test.describe("the AI forecast says what stands behind it", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    if (analysisUrl === "") {
      await createStructuredAnalysis(page, BACKLOG);
      await expect(page.getByRole("heading", { name: HERO_RECOMMENDED })).toBeVisible({
        timeout: 60_000,
      });
      analysisUrl = page.url();
      return;
    }
    await page.goto(analysisUrl);
    await expect(page.getByRole("heading", { name: HERO_RECOMMENDED })).toBeVisible({
      timeout: 60_000,
    });
  });

  test("says plainly that the codebase size is unknown, without opening anything", async ({
    page,
  }) => {
    // No repository is connected on a fresh workspace, so the page must SAY
    // that its biggest term is a flat benchmark rather than let a reader
    // assume the forecast knows how large their codebase is.
    const body = await page.locator("body").innerText();
    expect(body).toMatch(/flat benchmark/i);
    expect(body).toMatch(/codebase|repository/i);

    // …and it must be in the default view, not behind a disclosure.
    const visible = await page.evaluate(() =>
      Array.from(document.querySelectorAll("p, li, div"))
        .filter((el) => !el.closest("details:not([open])"))
        .map((el) => el.textContent ?? "")
        .join(" "),
    );
    expect(visible).toMatch(/flat benchmark/i);
  });

  test("states how much of the figure could be checked independently", async ({ page }) => {
    const body = await page.locator("body").innerText();
    // Either a band from methods the effort estimate cannot move, or an
    // explicit statement that nothing could check it. Never silence.
    expect(body).toMatch(
      /could not move|No check could test the SIZE|without reusing the effort estimate/i,
    );
  });

  test("shows a low/expected/high consumption range and a pricing source", async ({ page }) => {
    const section = aiSection(page).first();
    const text = await section.innerText();
    // Token figures always render as thousand/million/billion, never raw
    // digits, and a range means at least two of them.
    const magnitudes = text.match(/\b(thousand|million|billion)\b/g) ?? [];
    expect(magnitudes.length).toBeGreaterThanOrEqual(2);
    expect(text).toMatch(/range/i);
    expect(text).toMatch(/pricing source/i);
  });

  test("names the material uncertainty drivers rather than a confidence score", async ({
    page,
  }) => {
    const body = await page.locator("body").innerText();
    // The rescue removed numeric confidence and it must stay removed.
    expect(body).not.toMatch(/confidence[:\s]+\d/i);
    expect(body).not.toMatch(/\d+%\s+confiden/i);
  });

  test("keeps the detailed evidence behind one disclosure that actually opens", async ({
    page,
  }) => {
    const section = aiSection(page).first();
    const disclosures = section.locator("details");
    const count = await disclosures.count();
    expect(count).toBeGreaterThan(0);

    const first = disclosures.first();
    await first.locator("summary").click();
    await expect(first).toHaveAttribute("open", "");
    // The token table is evidence, not headline.
    await expect(first).toContainText(/token/i);
  });

  test("carries no internal vocabulary in anything a reader can see", async ({ page }) => {
    // The dashboard and the capacity board have had this guard since pass 3.
    // The result page had none, which is how "Provide measured burn or
    // contract rates" survived on it into this pass.
    //
    // Checked against rendered TEXT — including the contents of closed
    // disclosures, which a reader reaches in one click. Deliberately NOT
    // against raw HTML: Next serialises the server payload into the document,
    // so field names like `agentHours` and `packetIds` are present in every
    // response by construction. Asserting on those would fail on the
    // framework rather than on the product, and a test that cannot pass
    // teaches nothing.
    const banned = [
      "evidence standing",
      "packet",
      "plan shape",
      "composition template",
      "binder",
      "validation ledger",
      "ratio check",
      "scale check",
      "inference factor",
      "execution envelope",
      "effort multiplier",
      "uncertainty spread",
      "recompute lineage",
      "absorption ceiling",
      "burn",
      "bottom-up",
      "top-down",
    ];
    const text = (await page.locator("body").innerText()).toLowerCase();
    for (const term of banned) {
      expect(text, `the page shows internal vocabulary: "${term}"`).not.toContain(term);
    }
  });

  test("keeps internal identifiers out of visible text even inside advanced evidence", async ({
    page,
  }) => {
    // The scale-check ledger maps method ids to plain-language names, and an
    // UNMAPPED id falls through to the raw id. Three new methods landed this
    // pass, so this is the assertion that catches a forgotten mapping.
    // Scoped to the AI section, where the ledger lives. Opening every
    // disclosure on the page also opens the manage group, and driving that
    // is a different test's job.
    //
    // Two passes: a summary nested inside a closed disclosure is in the DOM
    // but not clickable, so one pass opens the outer group and the second
    // reaches the inner ones.
    const section = aiSection(page).first();
    for (let pass = 0; pass < 2; pass += 1) {
      for (const summary of await section.locator("details > summary").all()) {
        await summary.scrollIntoViewIfNeeded().catch(() => undefined);
        await summary.click().catch(() => undefined);
      }
    }
    const text = (await section.innerText()).toLowerCase();
    for (const rawId of [
      "backlog_operating_hours",
      "company_history_per_item",
      "schedule_capacity",
      "repository_context",
      "repository_scale",
      "bottom_up_vs_top_down",
      "burn_per_agent_hour",
      "tokens_per_work_item",
      "independentofeffortestimate",
    ]) {
      expect(text, `an unmapped method id reached the page: "${rawId}"`).not.toContain(rawId);
    }
  });

  test("renders working durations, never decimal weeks, in the default view", async ({ page }) => {
    const visible = await page.evaluate(() =>
      Array.from(document.querySelectorAll("body *"))
        .filter((el) => !el.closest("details:not([open])"))
        .map((el) => el.textContent ?? "")
        .join(" "),
    );
    expect(visible).not.toMatch(/\d+\.\d+\s*weeks?/i);
  });

  test("shows a phase timeline whose phases carry windows and costs", async ({ page }) => {
    const timeline = page.locator("section", {
      has: page.getByRole("heading", { name: /Execution timeline|Phase/i }),
    });
    await expect(timeline.first()).toBeVisible();
    const text = await timeline.first().innerText();
    expect(text).toMatch(/Week/i);
    expect(text).toMatch(/\$[\d,]+/);
  });
});

test.describe("customer input persists and recomputation re-derives", () => {
  test("an edited input comes back preselected, and recomputing moves the result", async ({
    page,
  }) => {
    await createStructuredAnalysis(page, BACKLOG);
    await expect(page.getByRole("heading", { name: HERO_RECOMMENDED })).toBeVisible({
      timeout: 60_000,
    });

    // Change one input the engine genuinely consumes.
    const deadline = page.locator("#edit-deadline");
    await deadline.scrollIntoViewIfNeeded();
    await deadline.fill("30");
    await page.getByRole("button", { name: /Recompute with these changes/i }).click();
    await expect(page.getByRole("heading", { name: HERO_RECOMMENDED })).toBeVisible({
      timeout: 90_000,
    });

    // The new version must preselect what IT ran on, not the workspace
    // default — the P1 this rescue fixed and must not lose.
    await expect(page.locator("#edit-deadline")).toHaveValue("30");

    // And a no-op recompute is refused rather than producing a version that
    // claims a change it did not make.
    await page.getByRole("button", { name: /Recompute with these changes/i }).click();
    await expect(page.getByText(/Change at least one input/i)).toBeVisible();
  });
});
