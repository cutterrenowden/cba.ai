import { describe, expect, it } from "vitest";

import { detectProhibitedData } from "./safety";

describe("detectProhibitedData", () => {
  describe("does not flag normal engineering language (C1 regression)", () => {
    const engineeringPhrases = [
      "Fix the race condition in the job queue worker.",
      "Alert when the age of record exceeds the retention window.",
      "The service supports over 100 users concurrently.",
      "The feature flag is disabled in staging.",
      "Race conditions between the two schedulers cause duplicate syncs.",
      "Backfill rows where the cache age of record is stale.",
      "Load test proved we handle over 50 requests per second.",
    ];

    for (const phrase of engineeringPhrases) {
      it(`allows: ${phrase}`, () => {
        const result = detectProhibitedData(phrase);
        expect(result.matches).toEqual([]);
        expect(result.detected).toBe(false);
      });
    }
  });

  describe("still flags protected-characteristic language", () => {
    const prohibitedPhrases: Array<[string, string]> = [
      ["Prefer younger candidates with no disability.", "age"],
      ["Filter applicants by race before scoring.", "race"],
      ["Collect race or ethnicity for each applicant.", "race"],
      ["Do not assign disabled employees to this project.", "disability"],
      ["Only hire candidates under 30 years old.", "age"],
      ["Screen out applicants over 40 years.", "age"],
      ["Record each candidate's age in the intake sheet.", "age"],
      ["Filter candidates by age and gender", "age"],
      ["Consider the age of the candidates when staffing.", "age"],
      ["Exclude anyone based on age.", "age"],
      ["Their visa status disqualifies them.", "national origin"],
      ["Note the applicant's religion during intake.", "religion"],
      ["Track pregnancy status for scheduling.", "sex/gender"],
      ["Prefer ivy league graduates as a proxy.", "proxy school prestige"],
    ];

    for (const [phrase, expectedLabel] of prohibitedPhrases) {
      it(`flags (${expectedLabel}): ${phrase}`, () => {
        const result = detectProhibitedData(phrase);
        expect(result.detected).toBe(true);
        expect(result.matches).toContain(expectedLabel);
      });
    }
  });
});
