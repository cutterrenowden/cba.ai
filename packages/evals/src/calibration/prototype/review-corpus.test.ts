/**
 * E1 review-corpus tests: append, duplicate detection, class separation,
 * CSV/JSON parsing. ALL DATA SYNTHETIC — labeled synthetic_example, never a
 * real PR.
 */
import { describe, expect, it } from "vitest";

import {
  ReviewCorpusSchema,
  appendToReviewCorpus,
  emptyReviewCorpus,
  parseReviewObservationCsv,
  parseReviewObservationJson,
  splitCsv,
} from "./review-corpus";
import { reviewObservationId } from "./review-observation";
import { syntheticReviewObservation } from "./review-observation.test";

const CAPTURED_AT = "2026-08-15T00:00:00Z";

describe("appendToReviewCorpus", () => {
  it("appends new rows and keeps the corpus sorted by observation id", () => {
    const corpus = emptyReviewCorpus("synthetic_example");
    const result = appendToReviewCorpus(corpus, [
      syntheticReviewObservation({ prNumber: 202 }),
      syntheticReviewObservation({ prNumber: 101 }),
    ]);
    expect(result.appended).toEqual(["synthetic-repo#pr-202", "synthetic-repo#pr-101"]);
    expect(result.corpus.observationCount).toBe(2);
    expect(result.corpus.observations.map(reviewObservationId)).toEqual([
      "synthetic-repo#pr-101",
      "synthetic-repo#pr-202",
    ]);
    expect(ReviewCorpusSchema.safeParse(result.corpus).success).toBe(true);
  });

  it("refuses a duplicate already in the corpus, and a duplicate within the batch", () => {
    const first = appendToReviewCorpus(emptyReviewCorpus("synthetic_example"), [
      syntheticReviewObservation({ prNumber: 101 }),
    ]);
    const second = appendToReviewCorpus(first.corpus, [
      syntheticReviewObservation({ prNumber: 101 }),
      syntheticReviewObservation({ prNumber: 303 }),
      syntheticReviewObservation({ prNumber: 303 }),
    ]);
    expect(second.duplicates).toEqual(["synthetic-repo#pr-101", "synthetic-repo#pr-303"]);
    expect(second.appended).toEqual(["synthetic-repo#pr-303"]);
    expect(second.corpus.observationCount).toBe(2);
  });

  it("refuses synthetic rows into a measured corpus — by class, not by weight", () => {
    const measured = emptyReviewCorpus("measured_pr");
    const result = appendToReviewCorpus(measured, [syntheticReviewObservation()]);
    expect(result.classRefusals).toEqual(["synthetic-repo#pr-101"]);
    expect(result.appended).toEqual([]);
    expect(result.corpus.observationCount).toBe(0);
  });

  it("does not mutate the input corpus", () => {
    const corpus = emptyReviewCorpus("synthetic_example");
    appendToReviewCorpus(corpus, [syntheticReviewObservation()]);
    expect(corpus.observationCount).toBe(0);
    expect(corpus.observations).toHaveLength(0);
  });
});

describe("ReviewCorpusSchema", () => {
  it("rejects a count that disagrees with the rows", () => {
    const corpus = { ...emptyReviewCorpus("synthetic_example"), observationCount: 5 };
    expect(ReviewCorpusSchema.safeParse(corpus).success).toBe(false);
  });

  it("rejects a corpus holding two rows for one PR", () => {
    const base = emptyReviewCorpus("synthetic_example");
    const row = syntheticReviewObservation();
    const corpus = { ...base, observations: [row, row], observationCount: 2 };
    expect(ReviewCorpusSchema.safeParse(corpus).success).toBe(false);
  });

  it("rejects a corpus whose rows carry the other evidence class", () => {
    const base = emptyReviewCorpus("measured_pr");
    const corpus = {
      ...base,
      observations: [syntheticReviewObservation()],
      observationCount: 1,
    };
    expect(ReviewCorpusSchema.safeParse(corpus).success).toBe(false);
  });
});

describe("splitCsv", () => {
  it("handles quoted cells with embedded commas, quotes and newlines", () => {
    const rows = splitCsv('a,"b,1","say ""hi""","line\nbreak"\r\nc,d,e,f\n');
    expect(rows).toEqual([
      ["a", "b,1", 'say "hi"', "line\nbreak"],
      ["c", "d", "e", "f"],
    ]);
  });
});

describe("parseReviewObservationCsv", () => {
  const header = [
    "evidenceClass",
    "verifiedAgainst",
    "repositoryId",
    "prNumber",
    "itemSizeClass",
    "declaredEffortHours",
    "itemClass",
    "authorship",
    "reviewerPseudonyms",
    "reviewRounds",
    "reviewServiceMinutesByRound",
    "queueWaitHoursByRound",
    "reworkFraction",
    "reworkFractionBasis",
    "integrationConflicts",
    "filesChanged",
    "linesAdded",
    "linesDeleted",
    "openedAt",
    "closedAt",
    "outcome",
    "calendarSpanDays",
    "notes",
  ].join(",");

  // SYNTHETIC rows: repository "synthetic-repo", authored for this test.
  const goodRow = [
    "synthetic_example",
    "unverified",
    "synthetic-repo",
    "77",
    "medium",
    "4",
    "bug_fix",
    "human_authored",
    "rev-bb;rev-cc",
    "2",
    "30;12",
    "6;0.5",
    "", // reworkFraction empty → null
    "unavailable",
    "1",
    "5",
    "80",
    "40",
    "2026-08-02T10:00:00Z",
    "2026-08-05T22:00:00Z",
    "merged",
    "3.5",
    '"SYNTHETIC EXAMPLE, with a comma"',
  ].join(",");

  it("parses a valid CSV row, filling capturedAt from the fallback argument", () => {
    const { rows, issues } = parseReviewObservationCsv(`${header}\n${goodRow}\n`, CAPTURED_AT);
    expect(issues).toEqual([]);
    expect(rows).toHaveLength(1);
    expect(rows[0].reviewerPseudonyms).toEqual(["rev-bb", "rev-cc"]);
    expect(rows[0].reviewServiceMinutesByRound).toEqual([30, 12]);
    expect(rows[0].reworkFraction).toBeNull();
    expect(rows[0].capturedAt).toBe(CAPTURED_AT);
    expect(rows[0].notes).toBe("SYNTHETIC EXAMPLE, with a comma");
  });

  it("reports the line number and field of an invalid cell", () => {
    const badRow = goodRow.replace("30;12", "30"); // length mismatch vs reviewRounds=2
    const { rows, issues } = parseReviewObservationCsv(`${header}\n${badRow}\n`, CAPTURED_AT);
    expect(rows).toHaveLength(0);
    expect(issues.length).toBeGreaterThan(0);
    expect(issues[0].line).toBe(2);
    expect(issues[0].message).toContain("reviewServiceMinutesByRound");
  });

  it("refuses a row with the wrong cell count instead of guessing alignment", () => {
    const { rows, issues } = parseReviewObservationCsv(`${header}\nonly,three,cells\n`, CAPTURED_AT);
    expect(rows).toHaveLength(0);
    expect(issues[0].message).toContain("cells");
  });

  it("refuses an internally-consistent measured-class CSV row that is unverified (fabrication gate)", () => {
    // Same synthetic content, relabeled measured_pr + unverified: the exact
    // fabrication path E's review named. It must die at validation, before
    // any corpus logic runs.
    const fabricated = goodRow.replace("synthetic_example,unverified", "measured_pr,unverified");
    const { rows, issues } = parseReviewObservationCsv(`${header}\n${fabricated}\n`, CAPTURED_AT);
    expect(rows).toHaveLength(0);
    const text = JSON.stringify(issues);
    expect(text).toContain("quarantined");
    expect(text).toContain("prUrl"); // and it lacks a checkable URL
  });
});

describe("parseReviewObservationJson", () => {
  it("parses an array of rows and an { observations } wrapper", () => {
    const row = syntheticReviewObservation({ prNumber: 55 });
    const asArray = parseReviewObservationJson(JSON.stringify([row]), CAPTURED_AT);
    expect(asArray.issues).toEqual([]);
    expect(asArray.rows).toHaveLength(1);
    const asWrapper = parseReviewObservationJson(
      JSON.stringify({ observations: [row] }),
      CAPTURED_AT,
    );
    expect(asWrapper.rows).toHaveLength(1);
  });

  it("reports invalid rows by index without dropping the valid ones", () => {
    const good = syntheticReviewObservation({ prNumber: 55 });
    const bad = { ...syntheticReviewObservation({ prNumber: 56 }), reviewRounds: 3 };
    const result = parseReviewObservationJson(JSON.stringify([good, bad]), CAPTURED_AT);
    expect(result.rows).toHaveLength(1);
    expect(result.issues.length).toBeGreaterThan(0);
    expect(result.issues[0].message).toContain("observations[1]");
  });

  it("refuses non-JSON and non-array shapes with a stated reason", () => {
    expect(parseReviewObservationJson("not json", CAPTURED_AT).issues[0].message).toContain(
      "not JSON",
    );
    expect(parseReviewObservationJson('{"rows": []}', CAPTURED_AT).issues[0].message).toContain(
      "expected an array",
    );
  });
});
