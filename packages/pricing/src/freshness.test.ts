import { describe, expect, it } from "vitest";

import {
  PRICING_UPDATE_SCHEDULE,
  isPricingUpdateOverdue,
  lastScheduledPricingUpdate,
  pricingOverdueAfter,
} from "./freshness";

/** 2026-07-20 is a Monday. */
const MONDAY_0600 = "2026-07-20T06:00:00.000Z";

function at(iso: string): Date {
  return new Date(iso);
}

describe("lastScheduledPricingUpdate", () => {
  it("resolves to the Monday run at or before the given instant", () => {
    expect(lastScheduledPricingUpdate(at("2026-07-22T10:00:00.000Z")).toISOString()).toBe(
      MONDAY_0600,
    );
    expect(lastScheduledPricingUpdate(at("2026-07-26T23:59:00.000Z")).toISOString()).toBe(
      MONDAY_0600,
    );
  });

  it("steps back a week when the Monday run has not happened yet today", () => {
    expect(lastScheduledPricingUpdate(at("2026-07-20T03:00:00.000Z")).toISOString()).toBe(
      "2026-07-13T06:00:00.000Z",
    );
  });
});

describe("pricingOverdueAfter", () => {
  it("adds the configured grace period to the scheduled run", () => {
    const overdueAt = pricingOverdueAfter(at("2026-07-22T10:00:00.000Z"));
    expect(overdueAt.getTime() - Date.parse(MONDAY_0600)).toBe(
      PRICING_UPDATE_SCHEDULE.graceHours * 60 * 60 * 1000,
    );
  });
});

describe("isPricingUpdateOverdue", () => {
  it("treats a completed Monday update as current", () => {
    expect(isPricingUpdateOverdue("2026-07-20T06:05:00.000Z", at("2026-07-20T09:00:00.000Z"))).toBe(
      false,
    );
  });

  it("stays current across the whole week after a successful update", () => {
    const fetchedAt = "2026-07-20T06:05:00.000Z";
    for (const now of [
      "2026-07-21T12:00:00.000Z",
      "2026-07-23T12:00:00.000Z",
      "2026-07-26T23:00:00.000Z",
    ]) {
      expect(isPricingUpdateOverdue(fetchedAt, at(now))).toBe(false);
    }
  });

  it("does not warn merely because pricing was not fetched today", () => {
    // Six days since the last fetch, but the next Monday run is not due yet.
    expect(isPricingUpdateOverdue("2026-07-20T06:05:00.000Z", at("2026-07-26T18:00:00.000Z"))).toBe(
      false,
    );
  });

  it("does not warn while the Monday run is still inside its grace period", () => {
    // The 2026-07-27 run has not landed, but grace has not elapsed.
    expect(isPricingUpdateOverdue("2026-07-20T06:05:00.000Z", at("2026-07-27T20:00:00.000Z"))).toBe(
      false,
    );
  });

  it("reports overdue once the scheduled run and its grace period are missed", () => {
    expect(isPricingUpdateOverdue("2026-07-20T06:05:00.000Z", at("2026-07-29T07:00:00.000Z"))).toBe(
      true,
    );
  });

  it("treats an unparsable timestamp as overdue", () => {
    expect(isPricingUpdateOverdue("not-a-date", at("2026-07-22T10:00:00.000Z"))).toBe(true);
  });
});
