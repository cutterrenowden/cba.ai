import { buildCompanyContext, ContextImportSchema, loadFixture, type ContextImport } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { redactForLlm } from "./redact.js";

const NOW = "2026-07-10T00:00:00.000Z";

function contextFromTemplate(mutate?: (imp: ContextImport) => void) {
  const imp = ContextImportSchema.parse(loadFixture("context-import-template"));
  mutate?.(imp);
  return buildCompanyContext(imp, NOW);
}

describe("redactForLlm", () => {
  it("excludes rates and budgets by default", () => {
    const { payload, includedDataCategories } = redactForLlm(contextFromTemplate());
    const raw = JSON.stringify(payload);
    // Planted values from the template that must not leak.
    expect(raw).not.toContain("250000"); // initiative budget
    expect(raw).not.toContain("hourlyCostUsd");
    expect(raw).not.toContain("budgets");
    expect(includedDataCategories).not.toContain("financial_rates_optin");
  });

  it("includes financials only with explicit admin opt-in and records the category", () => {
    const context = contextFromTemplate((imp) => {
      imp.org.aiUsagePolicy = {
        allowedUseCases: [],
        forbiddenDataClasses: [],
        allowRatesInPrompts: true,
      };
    });
    const { payload, includedDataCategories } = redactForLlm(context);
    expect(JSON.stringify(payload)).toContain("hourlyCostUsd");
    expect(includedDataCategories).toContain("financial_rates_optin");
  });

  it("never includes planted secret-shaped strings from unlisted fields", () => {
    const context = contextFromTemplate((imp) => {
      // Secrets planted in fields outside the allowlist must not pass
      // through (securityPolicies/privacyPolicies are not forwarded).
      imp.org.securityPolicies = ["api key sk-ant-PLANTED000"];
      imp.org.privacyPolicies = ["token xoxb-PLANTED000"];
    });
    const raw = JSON.stringify(redactForLlm(context).payload);
    expect(raw).not.toContain("sk-ant-PLANTED000");
    expect(raw).not.toContain("xoxb-PLANTED000");
  });

  it("always reports the included data categories", () => {
    const { includedDataCategories } = redactForLlm(contextFromTemplate());
    expect(includedDataCategories).toEqual(
      expect.arrayContaining(["org_goals_priorities", "team_composition", "work_items", "historical_velocity"]),
    );
  });
});
