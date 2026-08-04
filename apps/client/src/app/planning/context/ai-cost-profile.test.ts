import {
  CompanyContextSchema,
  ContextImportSchema,
  loadFixture,
  type CompanyContext,
} from "@cba/contracts";
import { describe, expect, it } from "vitest";

import {
  aiCostProfileFromForm,
  contextImportWithAiCostProfile,
  derivedCacheRates,
  formatRate,
} from "./ai-cost-profile";

function form(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(entries)) data.append(name, value);
  return data;
}

const context: CompanyContext = CompanyContextSchema.parse(loadFixture("context-complete"));

describe("aiCostProfileFromForm", () => {
  it("returns no profile at all when nothing was entered — never an empty object", () => {
    const empty = aiCostProfileFromForm(new FormData());
    expect(empty).toEqual({ ok: true, profile: undefined });

    // Whitespace-only entries are the same as blank.
    const blank = aiCostProfileFromForm(
      form({
        inputPer1M: "",
        outputPer1M: "  ",
        cacheReadPer1M: "",
        cacheWritePer1M: "",
        discountPct: "",
        internalComputePerAgentHourUsd: "",
        subscriptionMonthlyUsd: "",
        subscriptionAttributionPct: "",
      }),
    );
    expect(blank).toEqual({ ok: true, profile: undefined });
  });

  it("maps a filled form onto the contract shape, percentages becoming 0-1 shares", () => {
    const result = aiCostProfileFromForm(
      form({
        inputPer1M: "2.55",
        outputPer1M: "12.75",
        cacheReadPer1M: "0.26",
        cacheWritePer1M: "3.19",
        discountPct: "15",
        internalComputePerAgentHourUsd: "1.4",
        subscriptionMonthlyUsd: "4000",
        subscriptionAttributionPct: "25",
        committedSpend: "true",
      }),
    );

    expect(result).toEqual({
      ok: true,
      profile: {
        source: "customer_input",
        rates: {
          inputPer1M: 2.55,
          outputPer1M: 12.75,
          cacheReadPer1M: 0.26,
          cacheWritePer1M: 3.19,
        },
        discountPct: 0.15,
        internalComputePerAgentHourUsd: 1.4,
        subscriptionMonthlyUsd: 4000,
        subscriptionAttributionPct: 0.25,
        committedSpend: true,
      },
    });
  });

  it("omits blank fields rather than defaulting them to zero", () => {
    const result = aiCostProfileFromForm(form({ inputPer1M: "3" }));

    expect(result).toEqual({
      ok: true,
      profile: { source: "customer_input", rates: { inputPer1M: 3 } },
    });
  });

  it("treats the committed-spend declaration on its own as a real profile", () => {
    const result = aiCostProfileFromForm(form({ committedSpend: "true" }));
    expect(result).toEqual({
      ok: true,
      profile: { source: "customer_input", committedSpend: true },
    });
  });

  it("rejects negative and non-numeric amounts, naming the field", () => {
    const negative = aiCostProfileFromForm(form({ inputPer1M: "-1" }));
    expect(negative.ok).toBe(false);
    if (!negative.ok) expect(negative.fieldErrors.inputPer1M).toMatch(/zero or more/i);

    const words = aiCostProfileFromForm(form({ subscriptionMonthlyUsd: "a lot" }));
    expect(words.ok).toBe(false);
    if (!words.ok) expect(words.fieldErrors.subscriptionMonthlyUsd).toMatch(/amount/i);
  });

  it("keeps percentages inside 0-100", () => {
    for (const name of ["discountPct", "subscriptionAttributionPct"]) {
      for (const bad of ["-5", "120"]) {
        const result = aiCostProfileFromForm(form({ [name]: bad }));
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.fieldErrors[name]).toMatch(/between 0 and 100/i);
      }
    }
  });

  it("produces a profile the context-import contract accepts", () => {
    const result = aiCostProfileFromForm(
      form({ inputPer1M: "3", outputPer1M: "15", discountPct: "10" }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const payload = contextImportWithAiCostProfile(context, result.profile);
    expect(ContextImportSchema.safeParse(payload).success).toBe(true);
  });
});

describe("derivedCacheRates", () => {
  it("restates the engine's derivation: reads 10% of input, writes 125%", () => {
    const derived = derivedCacheRates(3);
    // Multiplied exactly as resolveAiCostProfile multiplies (baseInput * 0.1),
    // float artefact included, so the number shown is the number applied.
    expect(derived?.cacheReadPer1M).toBe(3 * 0.1);
    expect(derived?.cacheReadPer1M).toBeCloseTo(0.3, 10);
    expect(derived?.cacheWritePer1M).toBe(3.75);
    // What the customer actually reads is the formatted figure.
    expect(formatRate(derived!.cacheReadPer1M)).toBe("$0.30");
  });

  it("derives nothing without an input rate", () => {
    expect(derivedCacheRates(undefined)).toBeNull();
    expect(derivedCacheRates(Number.NaN)).toBeNull();
    expect(derivedCacheRates(-1)).toBeNull();
  });

  it("formats a rate to the cents that matter at these magnitudes", () => {
    expect(formatRate(0.3)).toBe("$0.30");
    expect(formatRate(15)).toBe("$15.00");
  });
});

/**
 * The estimate tells the customer to enter rates "in the AI cost profile",
 * and `/planning/context/template` is the worked example it points them at.
 * A template with no `aiCostProfile` documented the field out of existence.
 */
describe("the downloadable context template", () => {
  it("carries a worked AI cost profile with every field a customer can set", () => {
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const profile = template.org.aiCostProfile;

    expect(profile).toBeDefined();
    expect(profile?.rates).toEqual({
      inputPer1M: 3,
      outputPer1M: 15,
      cacheReadPer1M: 0.3,
      cacheWritePer1M: 3.75,
    });
    expect(profile?.discountPct).toBe(0.15);
    expect(profile?.internalComputePerAgentHourUsd).toBeDefined();
    expect(profile?.subscriptionMonthlyUsd).toBeDefined();
    expect(profile?.subscriptionAttributionPct).toBeDefined();
    expect(profile?.committedSpend).toBe(false);
  });

  it("shows cache rates consistent with the derivation they replace", () => {
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const rates = template.org.aiCostProfile?.rates;
    const derived = derivedCacheRates(rates?.inputPer1M);

    expect(rates?.cacheReadPer1M).toBeCloseTo(derived!.cacheReadPer1M, 10);
    expect(rates?.cacheWritePer1M).toBeCloseTo(derived!.cacheWritePer1M, 10);
  });

  it("round-trips through the form builder that edits it", () => {
    const template = ContextImportSchema.parse(loadFixture("context-import-template"));
    const profile = template.org.aiCostProfile!;

    const rebuilt = aiCostProfileFromForm(
      form({
        inputPer1M: String(profile.rates!.inputPer1M),
        outputPer1M: String(profile.rates!.outputPer1M),
        cacheReadPer1M: String(profile.rates!.cacheReadPer1M),
        cacheWritePer1M: String(profile.rates!.cacheWritePer1M),
        discountPct: String(profile.discountPct! * 100),
        internalComputePerAgentHourUsd: String(profile.internalComputePerAgentHourUsd),
        subscriptionMonthlyUsd: String(profile.subscriptionMonthlyUsd),
        subscriptionAttributionPct: String(profile.subscriptionAttributionPct! * 100),
      }),
    );

    expect(rebuilt.ok).toBe(true);
    if (!rebuilt.ok) return;
    // An unticked committed-spend box is "not declared", which the engine
    // resolves identically to the template's explicit false — so the key is
    // omitted rather than written back as a declaration nobody made.
    const { committedSpend, ...rest } = profile;
    expect(committedSpend).toBe(false);
    expect(rebuilt.profile).toEqual(rest);
  });
});

describe("contextImportWithAiCostProfile", () => {
  it("carries every other section through untouched — import is a full replace", () => {
    const payload = contextImportWithAiCostProfile(context, {
      source: "customer_input",
      rates: { inputPer1M: 3 },
    });

    expect(payload.schemaVersion).toBe(context.schemaVersion);
    expect(payload.team).toEqual(context.team);
    expect(payload.work).toEqual(context.work);
    expect(payload.history).toEqual(context.history);

    const org = payload.org as CompanyContext["org"];
    expect(org.goals).toEqual(context.org.goals);
    expect(org.riskTolerance).toBe(context.org.riskTolerance);
    expect(org.aiCostProfile).toEqual({ source: "customer_input", rates: { inputPer1M: 3 } });
  });

  it("removes the profile key entirely when the form was cleared", () => {
    const withProfile = contextImportWithAiCostProfile(context, {
      source: "customer_input",
      rates: { inputPer1M: 3 },
    });
    const cleared = contextImportWithAiCostProfile(
      { ...context, org: (withProfile.org as CompanyContext["org"]) },
      undefined,
    );

    expect("aiCostProfile" in (cleared.org as object)).toBe(false);
    expect(ContextImportSchema.safeParse(cleared).success).toBe(true);
  });
});
