import type { PricingModelsResponse } from "@cba/contracts";
import { describe, expect, it } from "vitest";

import { pricingFetchedAt, pricingStatus } from "./pricing-freshness";
import { PRICING_STATUS_COPY, pricingCurrentDescription } from "./pricing-status-copy";

/** 2026-07-20 is a Monday; the pricing agent is scheduled for 06:00 UTC. */
const MONDAY_UPDATE = "2026-07-20T06:05:00.000Z";

function response(overrides: Partial<PricingModelsResponse> = {}): PricingModelsResponse {
  return {
    available: true,
    fetchedAt: MONDAY_UPDATE,
    isStale: false,
    models: [],
    ...overrides,
  };
}

describe("pricingStatus", () => {
  it("reports current right after a successful Monday update", () => {
    expect(pricingStatus(response(), new Date("2026-07-20T09:00:00.000Z"))).toBe("current");
  });

  it("stays current for the whole weekly freshness interval", () => {
    for (const now of [
      "2026-07-21T12:00:00.000Z",
      "2026-07-24T12:00:00.000Z",
      "2026-07-26T22:00:00.000Z",
      "2026-07-27T20:00:00.000Z",
    ]) {
      expect(pricingStatus(response(), new Date(now))).toBe("current");
    }
  });

  it("does not warn merely because pricing was not fetched today", () => {
    const sixDaysLater = new Date("2026-07-26T18:00:00.000Z");
    expect(pricingStatus(response(), sixDaysLater)).toBe("current");
    expect(PRICING_STATUS_COPY[pricingStatus(response(), sixDaysLater)].needsAttention).toBe(false);
  });

  it("reports overdue once the scheduled update and its grace period are missed", () => {
    expect(pricingStatus(response(), new Date("2026-07-29T07:00:00.000Z"))).toBe("overdue");
  });

  it("honours the backend staleness flag as overdue", () => {
    expect(pricingStatus(response({ isStale: true }), new Date("2026-07-20T09:00:00.000Z"))).toBe(
      "overdue",
    );
  });

  it("reports unavailable when no pricing dataset exists", () => {
    expect(
      pricingStatus(
        { available: false, fetchedAt: null, isStale: true, models: [] },
        new Date("2026-07-20T09:00:00.000Z"),
      ),
    ).toBe("unavailable");
    expect(pricingStatus(undefined, new Date("2026-07-20T09:00:00.000Z"))).toBe("unavailable");
    expect(pricingStatus(null, new Date("2026-07-20T09:00:00.000Z"))).toBe("unavailable");
  });

  it("never returns current alongside an attention state", () => {
    const cases: PricingModelsResponse[] = [
      response(),
      response({ isStale: true }),
      { available: false, fetchedAt: null, isStale: true, models: [] },
    ];

    for (const pricing of cases) {
      const status = pricingStatus(pricing, new Date("2026-07-22T10:00:00.000Z"));
      expect(PRICING_STATUS_COPY[status].needsAttention).toBe(status !== "current");
    }
  });

  it("gives the dashboard and the analysis page the same reading of one response", () => {
    const pricing = response({ fetchedAt: "2026-07-06T06:05:00.000Z" });
    const now = new Date("2026-07-22T10:00:00.000Z");

    // Both pages call this helper with the same response object.
    expect(pricingStatus(pricing, now)).toBe(pricingStatus({ ...pricing }, now));
    expect(pricingStatus(pricing, now)).toBe("overdue");
  });
});

describe("pricing status copy", () => {
  it("offers a check action only for states that need attention", () => {
    expect(PRICING_STATUS_COPY.current.action).toBeUndefined();
    expect(PRICING_STATUS_COPY.overdue.action).toBe("Check for updates");
    expect(PRICING_STATUS_COPY.failed.action).toBe("Retry");
    expect(PRICING_STATUS_COPY.unavailable.action).toBe("Retry");
  });

  it("names the confirmed update date when the server supplies one", () => {
    expect(pricingCurrentDescription(MONDAY_UPDATE)).toBe("Model pricing was updated Jul 20, 2026.");
  });

  it("falls back to a timestamp-free confirmation", () => {
    expect(pricingCurrentDescription(null)).toBe(
      "Cost estimates are using the latest available model pricing.",
    );
  });
});

describe("pricingFetchedAt", () => {
  it("returns the timestamp only when pricing is available", () => {
    expect(pricingFetchedAt(response())).toBe(MONDAY_UPDATE);
    expect(pricingFetchedAt({ available: false, fetchedAt: null, isStale: true, models: [] })).toBe(
      null,
    );
    expect(pricingFetchedAt(undefined)).toBe(null);
  });
});
