import { describe, expect, it } from "vitest";

import { reviewFraction } from "./scenario";
import type { WorkPacket } from "./types";

function packet(overrides: Partial<WorkPacket> = {}): WorkPacket {
  return {
    id: "P-1",
    taskRefs: ["P-1"],
    category: "backend",
    effortHours: { optimistic: 8, expected: 10, pessimistic: 16 },
    aiSuitability: 0.5,
    requiredSkills: [],
    securitySensitivity: "none",
    dependencies: [],
    ...overrides,
  };
}

describe("reviewFraction", () => {
  it("maps the default (absent) intensity to the historical 10% fraction", () => {
    expect(reviewFraction(packet())).toBeCloseTo(0.1, 10);
  });

  it("spans the documented 5%-20% band across the intensity range", () => {
    expect(reviewFraction(packet({ reviewIntensity: 0 }))).toBeCloseTo(0.05, 10);
    expect(reviewFraction(packet({ reviewIntensity: 1 }))).toBeCloseTo(0.2, 10);
  });

  it("is monotonic in intensity", () => {
    const low = reviewFraction(packet({ reviewIntensity: 0.2 }));
    const high = reviewFraction(packet({ reviewIntensity: 0.8 }));
    expect(high).toBeGreaterThan(low);
  });
});
