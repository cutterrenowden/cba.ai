/**
 * LARGE-PLAN SAFETY FIXTURES.
 *
 * Three deterministic synthetic plans — small (~16 items), medium (~104),
 * quarter-scale (~356) — built to exercise ARCHITECT's aggregation and
 * scheduling behaviour at the scales real customers submit, which the
 * existing suites do not reach (nothing above 12 packets goes through
 * `generateScenarios` elsewhere).
 *
 * They exist to DETECT PATHOLOGICAL CHANGE, not to score the model: no
 * number in here was chosen to make the current engine look good or bad.
 * Effort sizes and suitabilities are jittered by a seeded RNG
 * (`mulberry32`, the corpus precedent) around ordinary magnitudes (4–80h
 * items); the STRUCTURE — chains, fan-outs, security-restricted work,
 * review pressure, deferrable tails — is hand-shaped to include the
 * features an enterprise quarter actually has.
 *
 * Deterministic by construction: fixed seeds, no clock, no ambient state.
 * The suite in `../large-plan.test.ts` pins byte-identical reruns.
 */
import type { ResourceProfile } from "@cba/contracts";
import type { PolicyContext, WorkPacket } from "@cba/core";

import { mulberry32 } from "../rng";
import {
  DEFAULT_AI_PRICING,
  aiProfile,
  engineerProfile,
  packet,
  policyContext,
} from "./dev-cases";

export interface LargePlanInputs {
  packets: WorkPacket[];
  profiles: ResourceProfile[];
  aiPricing: typeof DEFAULT_AI_PRICING;
  policy: PolicyContext;
}

/** Deterministic pick from a seeded stream. */
function pick<T>(rand: () => number, values: readonly T[]): T {
  return values[Math.floor(rand() * values.length) % values.length];
}

/** Effort jitter: ordinary item sizes, never the degenerate extremes. */
function effortAround(rand: () => number, center: number): number {
  const factor = 0.6 + rand() * 0.8; // 0.6x–1.4x
  return Math.max(4, Math.round(center * factor));
}

const CATEGORIES = ["feature", "bug", "test", "docs", "migration"] as const;
const PRIORITIES = ["critical", "high", "medium", "low"] as const;

/**
 * A chain of `length` packets, each depending on its predecessor. The first
 * may depend on external ids (`rootDeps`).
 */
function chain(
  rand: () => number,
  prefix: string,
  length: number,
  centerHours: number,
  rootDeps: string[],
  overrides: Partial<WorkPacket> = {},
): WorkPacket[] {
  const packets: WorkPacket[] = [];
  for (let i = 0; i < length; i += 1) {
    const id = `${prefix}-${i + 1}`;
    packets.push(
      packet(id, effortAround(rand, centerHours), {
        dependencies: i === 0 ? rootDeps : [`${prefix}-${i}`],
        aiSuitability: 0.3 + rand() * 0.6,
        ...overrides,
      }),
    );
  }
  return packets;
}

/** `count` packets with no dependencies among themselves. */
function independents(
  rand: () => number,
  prefix: string,
  count: number,
  centerHours: number,
  rootDeps: string[],
  overrides: Partial<WorkPacket> = {},
): WorkPacket[] {
  const packets: WorkPacket[] = [];
  for (let i = 0; i < count; i += 1) {
    packets.push(
      packet(`${prefix}-${i + 1}`, effortAround(rand, centerHours), {
        dependencies: rootDeps,
        aiSuitability: 0.3 + rand() * 0.6,
        category: pick(rand, CATEGORIES),
        priority: pick(rand, PRIORITIES),
        ...overrides,
      }),
    );
  }
  return packets;
}

// ---------------------------------------------------------------------------
// Small: ~16 items. A sprint-scale project.
// ---------------------------------------------------------------------------

export function smallPlanInputs(): LargePlanInputs {
  const rand = mulberry32(1101);
  const packets: WorkPacket[] = [
    ...chain(rand, "sp-api", 4, 24, []),
    ...chain(rand, "sp-ui", 3, 16, ["sp-api-2"]),
    ...independents(rand, "sp-ind", 6, 12, []),
    packet("sp-auth-1", 32, {
      securitySensitivity: "high",
      aiSuitability: 0.7,
      priority: "critical",
      dependencies: [],
    }),
    packet("sp-auth-2", 16, {
      securitySensitivity: "high",
      aiSuitability: 0.6,
      dependencies: ["sp-auth-1"],
    }),
    packet("sp-docs-1", 8, {
      category: "docs",
      priority: "low",
      aiSuitability: 0.8,
      dependencies: [],
    }),
  ];
  return {
    packets,
    profiles: [engineerProfile({ headcount: 2 }), aiProfile({ headcount: 2 })],
    aiPricing: DEFAULT_AI_PRICING,
    policy: policyContext(),
  };
}

// ---------------------------------------------------------------------------
// Medium: ~104 items. A multi-team release.
// ---------------------------------------------------------------------------

export function mediumPlanInputs(): LargePlanInputs {
  const rand = mulberry32(2202);
  const platform = chain(rand, "md-plat", 6, 32, []);
  const packets: WorkPacket[] = [
    ...platform,
    ...chain(rand, "md-s1", 8, 20, ["md-plat-3"]),
    ...independents(rand, "md-s1x", 12, 14, ["md-plat-3"]),
    ...chain(rand, "md-s2", 6, 24, ["md-plat-4"]),
    ...independents(rand, "md-s2x", 14, 12, []),
    ...chain(rand, "md-mig", 5, 28, [], { category: "migration", aiSuitability: 0.4 }),
    ...independents(rand, "md-test", 20, 8, [], { category: "test", aiSuitability: 0.85 }),
    ...independents(rand, "md-sec", 8, 20, [], {
      securitySensitivity: "high",
      aiSuitability: 0.6,
    }),
    ...independents(rand, "md-docs", 12, 6, [], {
      category: "docs",
      priority: "low",
      aiSuitability: 0.8,
    }),
    ...independents(rand, "md-bug", 13, 10, [], { category: "bug" }),
  ];
  return {
    packets,
    profiles: [
      engineerProfile({ headcount: 5 }),
      engineerProfile({ label: "Mid-level engineers", level: "mid", headcount: 4, skills: ["typescript"] }),
      aiProfile({ headcount: 4 }),
    ],
    aiPricing: DEFAULT_AI_PRICING,
    policy: policyContext({ reviewerHoursPerWeekAvailable: 30, mentorHoursPerWeekAvailable: 20 }),
  };
}

// ---------------------------------------------------------------------------
// Quarter-scale: ~356 items. A full enterprise Q4 submission.
// ---------------------------------------------------------------------------

export function quarterPlanInputs(): LargePlanInputs {
  const rand = mulberry32(4404);
  const platform = chain(rand, "q4-plat", 12, 36, [], { priority: "critical" });
  const packets: WorkPacket[] = [...platform];

  // Five product streams, each hanging off a platform milestone: an internal
  // chain, a fan-out of independents, and a bug tail.
  for (let s = 1; s <= 5; s += 1) {
    const root = `q4-plat-${Math.min(2 + s * 2, 12)}`;
    packets.push(
      ...chain(rand, `q4-s${s}`, 5, 22, [root]),
      ...independents(rand, `q4-s${s}f`, 28, 14, [root]),
      ...independents(rand, `q4-s${s}b`, 8, 8, [], { category: "bug" }),
    );
  }

  packets.push(
    // A strictly sequential migration chain — a real critical-path shape.
    ...chain(rand, "q4-mig", 9, 30, ["q4-plat-6"], {
      category: "migration",
      aiSuitability: 0.35,
      priority: "high",
    }),
    // Security-restricted work, human-only by policy.
    ...independents(rand, "q4-sec", 18, 24, [], {
      securitySensitivity: "high",
      aiSuitability: 0.6,
      priority: "high",
    }),
    ...chain(rand, "q4-secchain", 4, 28, [], {
      securitySensitivity: "high",
      aiSuitability: 0.5,
    }),
    // Highly AI-suitable clusters.
    ...independents(rand, "q4-test", 34, 8, [], { category: "test", aiSuitability: 0.9 }),
    // Deferrable tail.
    ...independents(rand, "q4-docs", 22, 5, [], {
      category: "docs",
      priority: "low",
      aiSuitability: 0.85,
    }),
    ...independents(rand, "q4-polish", 16, 6, [], { priority: "low" }),
  );

  return {
    packets,
    profiles: [
      engineerProfile({ label: "Platform team", headcount: 6 }),
      engineerProfile({ label: "Product team A", headcount: 5, skills: ["typescript"] }),
      engineerProfile({ label: "Product team B", level: "mid", headcount: 5, skills: ["typescript"] }),
      engineerProfile({
        label: "Security engineers",
        headcount: 2,
        skills: ["typescript", "security"],
      }),
      aiProfile({ label: "Agent pool A", headcount: 6 }),
      aiProfile({ label: "Agent pool B", headcount: 4 }),
    ],
    aiPricing: DEFAULT_AI_PRICING,
    policy: policyContext({
      reviewerHoursPerWeekAvailable: 48,
      mentorHoursPerWeekAvailable: 24,
      maxSupportedInterns: 2,
    }),
  };
}

export const LARGE_PLAN_FIXTURES = [
  { name: "small", build: smallPlanInputs, expectedPackets: 16 },
  { name: "medium", build: mediumPlanInputs, expectedPackets: 104 },
  { name: "quarter", build: quarterPlanInputs, expectedPackets: 320 },
] as const;
