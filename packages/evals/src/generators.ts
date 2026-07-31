/**
 * Seeded random scenario generator for the property corpus.
 *
 * Synthetic by construction: shapes are drawn from ranges that bracket the
 * seeded demo data (efforts 20–400h, teams 1–8 profiles, backlogs 1–12
 * packets, sparse DAGs). The corpus exists to make the invariant suite
 * cover input space the hand-written cases do not — it makes no claim of
 * matching any real organization's distribution.
 */
import type { ResourceProfile } from "@cba/contracts";
import type { ScenarioInputs, WorkPacket } from "@cba/core";

import {
  aiProfile,
  contractorProfile,
  DEFAULT_AI_PRICING,
  engineerProfile,
  internProfile,
  packet,
  policyContext,
} from "./datasets/dev-cases";
import { int, mulberry32, pick, uniform, type Rng } from "./rng";

const SENSITIVITIES = ["none", "none", "none", "low", "medium", "high"] as const;
const CATEGORIES = ["feature", "refactor", "auth", "infra", "bugfix"] as const;

export function generateScenarioInputs(seed: number): ScenarioInputs {
  const rng = mulberry32(seed);

  const packetCount = int(rng, 1, 12);
  const packets: WorkPacket[] = [];
  for (let i = 0; i < packetCount; i++) {
    const dependencies: string[] = [];
    for (let d = 0; d < i; d++) {
      if (rng() < 0.15) dependencies.push(`g${d + 1}`);
    }
    packets.push(
      packet(`g${i + 1}`, Math.round(uniform(rng, 20, 400)), {
        aiSuitability: Math.round(rng() * 100) / 100,
        securitySensitivity: pick(rng, SENSITIVITIES),
        category: pick(rng, CATEGORIES),
        blastRadius: rng() < 0.2 ? "high" : rng() < 0.5 ? "medium" : "low",
        reviewIntensity: rng() < 0.5 ? Math.round(rng() * 100) / 100 : undefined,
        dependencies,
      }),
    );
  }

  const profiles: ResourceProfile[] = [
    engineerProfile({
      headcount: int(rng, 1, 8),
      availabilityPct: uniform(rng, 0.5, 1),
      allocationPct: uniform(rng, 0, 0.5),
      reviewHoursPerWeek: rng() < 0.8 ? Math.round(uniform(rng, 2, 12)) : 0,
      mentorHoursPerWeek: rng() < 0.6 ? Math.round(uniform(rng, 2, 8)) : 0,
    }),
  ];
  if (rng() < 0.8) {
    profiles.push(
      aiProfile({
        headcount: int(rng, 1, 6),
        aiModel: {
          id: "anthropic/claude-sonnet-5",
          capabilityTags: [],
          reliability: uniform(rng, 0.6, 0.99),
        },
      }),
    );
  }
  if (rng() < 0.5) profiles.push(internProfile({ headcount: int(rng, 1, 3) }));
  if (rng() < 0.5) profiles.push(contractorProfile({ headcount: int(rng, 1, 4) }));

  const reviewerHours = profiles.reduce(
    (sum, p) => sum + (p.reviewHoursPerWeek ?? 0) * p.headcount * p.availabilityPct,
    0,
  );
  const mentorHours = profiles.reduce(
    (sum, p) => sum + (p.mentorHoursPerWeek ?? 0) * p.headcount * p.availabilityPct,
    0,
  );

  return {
    packets,
    profiles,
    aiPricing: rng() < 0.85 ? DEFAULT_AI_PRICING : null,
    policy: policyContext({
      riskTolerance: pick(rng, ["low", "medium", "high"] as const),
      allowAiOnSecuritySensitive: rng() < 0.3,
      budgetUsd: rng() < 0.3 ? Math.round(uniform(rng, 20_000, 400_000)) : null,
      deadlineWeeks: rng() < 0.3 ? Math.round(uniform(rng, 4, 60)) : null,
      reviewerHoursPerWeekAvailable: Math.round(reviewerHours * 100) / 100,
      mentorHoursPerWeekAvailable: Math.round(mentorHours * 100) / 100,
      maxSupportedInterns: int(rng, 0, 4),
    }),
  };
}

/** The committed property corpus: seeds 1..N, stable across runs. */
export const PROPERTY_CORPUS_SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
