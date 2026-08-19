/**
 * E1 review-observation schema tests.
 *
 * EVERY ROW IN THIS FILE IS SYNTHETIC — authored to exercise the schema and
 * labeled `evidenceClass: "synthetic_example"`. No real PR, reviewer, or
 * repository is described here, and nothing in this file may ever be
 * ingested into a measured corpus (review-corpus.ts refuses it by class).
 */
import { describe, expect, it } from "vitest";

import {
  REVIEW_FIELD_PROVENANCE,
  REVIEW_OBSERVATION_SCHEMA_VERSION,
  ReviewObservationBaseSchema,
  ReviewObservationSchema,
  reviewObservationId,
  type ReviewObservation,
} from "./review-observation";

/** A fully-populated SYNTHETIC example row. Not a real PR. */
export function syntheticReviewObservation(
  overrides: Partial<ReviewObservation> = {},
): ReviewObservation {
  return {
    schemaVersion: REVIEW_OBSERVATION_SCHEMA_VERSION,
    evidenceClass: "synthetic_example",
    verifiedAgainst: "unverified",
    repositoryId: "synthetic-repo",
    prNumber: 101,
    prUrl: "https://example.invalid/synthetic-repo/pull/101",
    itemSizeClass: "small",
    declaredEffortHours: 2,
    itemClass: "feature",
    authorship: "ai_authored",
    reviewerPseudonyms: ["rev-aa"],
    reviewRounds: 2,
    reviewServiceMinutesByRound: [25, 10],
    queueWaitHoursByRound: [4.5, 1.0],
    reworkFraction: 0.3,
    reworkFractionBasis: "human_estimate",
    integrationConflicts: 0,
    filesChanged: 3,
    linesAdded: 120,
    linesDeleted: 15,
    openedAt: "2026-08-01T09:00:00Z",
    closedAt: "2026-08-03T09:00:00Z",
    outcome: "merged",
    calendarSpanDays: 2,
    notes: "SYNTHETIC EXAMPLE — authored for tests, not a real PR",
    enteredBy: "rev-aa",
    capturedAt: "2026-08-15T00:00:00Z",
    ...overrides,
  };
}

describe("ReviewObservationSchema", () => {
  it("accepts a fully-populated synthetic row", () => {
    const parsed = ReviewObservationSchema.safeParse(syntheticReviewObservation());
    expect(parsed.success).toBe(true);
  });

  it("accepts a minimal row: optional fields absent, nullables null", () => {
    const row = syntheticReviewObservation({
      declaredEffortHours: null,
      reworkFraction: null,
      reworkFractionBasis: "unavailable",
    });
    delete (row as Partial<ReviewObservation>).prUrl;
    delete (row as Partial<ReviewObservation>).notes;
    delete (row as Partial<ReviewObservation>).enteredBy;
    expect(ReviewObservationSchema.safeParse(row).success).toBe(true);
  });

  it("rejects a service-minutes array whose length disagrees with reviewRounds", () => {
    const parsed = ReviewObservationSchema.safeParse(
      syntheticReviewObservation({ reviewServiceMinutesByRound: [25] }),
    );
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(JSON.stringify(parsed.error.issues)).toContain("one number per round");
    }
  });

  it("rejects a queue-wait array whose length disagrees with reviewRounds", () => {
    const parsed = ReviewObservationSchema.safeParse(
      syntheticReviewObservation({ queueWaitHoursByRound: [4.5, 1.0, 0.2] }),
    );
    expect(parsed.success).toBe(false);
  });

  it("rejects a calendar span that contradicts its own timestamps", () => {
    const parsed = ReviewObservationSchema.safeParse(
      syntheticReviewObservation({ calendarSpanDays: 9 }),
    );
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(JSON.stringify(parsed.error.issues)).toContain("disagrees with closedAt");
    }
  });

  it("rejects a PR that terminates before it opens", () => {
    const parsed = ReviewObservationSchema.safeParse(
      syntheticReviewObservation({
        openedAt: "2026-08-03T09:00:00Z",
        closedAt: "2026-08-01T09:00:00Z",
        calendarSpanDays: 0,
      }),
    );
    expect(parsed.success).toBe(false);
  });

  it("rejects a rework fraction without a basis, and a basis without a fraction", () => {
    expect(
      ReviewObservationSchema.safeParse(
        syntheticReviewObservation({ reworkFraction: 0.3, reworkFractionBasis: "unavailable" }),
      ).success,
    ).toBe(false);
    expect(
      ReviewObservationSchema.safeParse(
        syntheticReviewObservation({ reworkFraction: null, reworkFractionBasis: "token_telemetry" }),
      ).success,
    ).toBe(false);
  });

  it("rejects a reviewer identified by anything but a rev-* pseudonym", () => {
    const parsed = ReviewObservationSchema.safeParse(
      syntheticReviewObservation({ reviewerPseudonyms: ["alice"] }),
    );
    expect(parsed.success).toBe(false);
  });

  it("rejects negative service minutes", () => {
    const parsed = ReviewObservationSchema.safeParse(
      syntheticReviewObservation({ reviewServiceMinutesByRound: [-5, 10] }),
    );
    expect(parsed.success).toBe(false);
  });

  it("rejects unknown keys — the shape is closed", () => {
    const parsed = ReviewObservationSchema.safeParse({
      ...syntheticReviewObservation(),
      reviewerRealName: "someone",
    });
    expect(parsed.success).toBe(false);
  });

  it("derives a stable observation id from repository and PR number", () => {
    expect(reviewObservationId(syntheticReviewObservation())).toBe("synthetic-repo#pr-101");
  });
});

describe("measured-class anti-fabrication obligations", () => {
  /**
   * A measured-SHAPED row for negative testing only. It still describes no
   * real PR (repository "synthetic-repo", example.invalid URL); it exists to
   * prove the schema's measured-class gate, and it never touches a corpus.
   */
  const measuredShaped = (overrides: Partial<ReviewObservation> = {}): ReviewObservation =>
    syntheticReviewObservation({
      evidenceClass: "measured_pr",
      verifiedAgainst: "gh-api",
      ...overrides,
    });

  it("accepts a measured row carrying prUrl, enteredBy, and a real verification method", () => {
    expect(ReviewObservationSchema.safeParse(measuredShaped()).success).toBe(true);
    expect(
      ReviewObservationSchema.safeParse(measuredShaped({ verifiedAgainst: "manual-review" }))
        .success,
    ).toBe(true);
  });

  it("refuses a measured row without prUrl — an uncheckable row is not a measurement", () => {
    const row = measuredShaped();
    delete (row as Partial<ReviewObservation>).prUrl;
    const parsed = ReviewObservationSchema.safeParse(row);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(JSON.stringify(parsed.error.issues)).toContain("prUrl");
    }
  });

  it("refuses a measured row without enteredBy — a row nobody owns", () => {
    const row = measuredShaped();
    delete (row as Partial<ReviewObservation>).enteredBy;
    expect(ReviewObservationSchema.safeParse(row).success).toBe(false);
  });

  it("quarantines unverified rows out of the measured class", () => {
    const parsed = ReviewObservationSchema.safeParse(
      measuredShaped({ verifiedAgainst: "unverified" }),
    );
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(JSON.stringify(parsed.error.issues)).toContain("quarantined");
    }
  });

  it("still allows synthetic rows to be unverified and URL-less", () => {
    const row = syntheticReviewObservation();
    delete (row as Partial<ReviewObservation>).prUrl;
    delete (row as Partial<ReviewObservation>).enteredBy;
    expect(ReviewObservationSchema.safeParse(row).success).toBe(true);
  });
});

describe("REVIEW_FIELD_PROVENANCE", () => {
  it("covers exactly the schema's fields — a field cannot exist without a stated producer", () => {
    const schemaKeys = Object.keys(ReviewObservationBaseSchema.shape).sort();
    const provenanceKeys = Object.keys(REVIEW_FIELD_PROVENANCE).sort();
    expect(provenanceKeys).toEqual(schemaKeys);
  });

  it("marks the E1 payload (service minutes) as HUMAN_ENTRY, not automatic", () => {
    expect(REVIEW_FIELD_PROVENANCE.reviewServiceMinutesByRound.provenance).toBe("HUMAN_ENTRY");
    expect(REVIEW_FIELD_PROVENANCE.queueWaitHoursByRound.provenance).toBe("AUTOMATIC");
    expect(REVIEW_FIELD_PROVENANCE.calendarSpanDays.provenance).toBe("DERIVED");
  });
});
