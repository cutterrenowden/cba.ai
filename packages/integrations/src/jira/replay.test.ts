import { describe, expect, it } from "vitest";
import { WorkItemInputSchema } from "@cba/contracts";

import { mapJiraIssue } from "./map";
import { JiraReplayError, reconstructIssueAsOf, type JiraChangelogIssue } from "./replay";
import { malformedStoryPointsIssue, replayFixture, REPLAY_CUTOFF, REPLAY_NOW } from "./replay.fixture";

function issueByKey(key: string): JiraChangelogIssue {
  const issue = replayFixture.search.issues.find((candidate) => candidate.key === key);
  if (!issue) throw new Error(`fixture issue ${key} missing`);
  return issue;
}

describe("reconstructIssueAsOf (identity at now)", () => {
  it("reconstructing at now reproduces the current state through mapJiraIssue, for every fixture issue", () => {
    for (const issue of replayFixture.search.issues) {
      const reconstructed = reconstructIssueAsOf(issue, REPLAY_NOW);
      expect(reconstructed, `${issue.key} exists at now`).not.toBeNull();
      expect(mapJiraIssue(reconstructed!)).toEqual(mapJiraIssue(issue));
    }
  });

  it("never mutates its input", () => {
    const issue = issueByKey("REPLAY-1");
    const before = JSON.stringify(issue);
    reconstructIssueAsOf(issue, REPLAY_CUTOFF);
    expect(JSON.stringify(issue)).toBe(before);
  });
});

describe("reconstructIssueAsOf (replay equivalence at the cutoff)", () => {
  it("yields exactly the fixture-encoded at-cutoff state through mapJiraIssue, for every fixture issue", () => {
    for (const [key, expected] of Object.entries(replayFixture.expectedAtCutoff)) {
      const reconstructed = reconstructIssueAsOf(issueByKey(key), REPLAY_CUTOFF);
      if (expected === null) {
        expect(reconstructed, `${key} must be excluded at the cutoff`).toBeNull();
        continue;
      }
      expect(reconstructed, `${key} must exist at the cutoff`).not.toBeNull();
      const mapped = mapJiraIssue(reconstructed!);
      expect(mapped, key).toEqual(expected);
      // Reconstructed issues stay valid inputs to the normalized pipeline.
      expect(() => WorkItemInputSchema.parse(mapped)).not.toThrow();
    }
  });

  it("covers every fixture issue with an explicit expectation", () => {
    expect(Object.keys(replayFixture.expectedAtCutoff).sort()).toEqual(
      replayFixture.search.issues.map((issue) => issue.key).sort(),
    );
  });

  it("keeps a history entry created exactly at the cutoff in force (created <= cutoff is applied)", () => {
    // REPLAY-1 was renamed to "...v1" at exactly REPLAY_CUTOFF.
    const atCutoff = reconstructIssueAsOf(issueByKey("REPLAY-1"), REPLAY_CUTOFF);
    expect(atCutoff!.fields.summary).toBe("Export capacity report v1");

    // One millisecond earlier, that rename had not happened yet.
    const justBefore = reconstructIssueAsOf(issueByKey("REPLAY-1"), "2026-06-14T23:59:59.999Z");
    expect(justBefore!.fields.summary).toBe("Export capacity report");
    expect(justBefore!.fields.labels).toEqual(["reporting"]); // 23:59:59.000 entry still applied
  });
});

describe("reconstructIssueAsOf (exclusion of post-cutoff issues)", () => {
  it("returns null for an issue created after the cutoff", () => {
    expect(reconstructIssueAsOf(issueByKey("REPLAY-2"), REPLAY_CUTOFF)).toBeNull();
  });

  it("includes an issue created exactly at the cutoff", () => {
    const bornAtCutoff: JiraChangelogIssue = {
      ...structuredClone(issueByKey("REPLAY-2")),
      created: REPLAY_CUTOFF,
      changelog: { histories: [] },
    };
    expect(reconstructIssueAsOf(bornAtCutoff, REPLAY_CUTOFF)).not.toBeNull();
  });
});

describe("reconstructIssueAsOf (post-cutoff mutations are invisible at the cutoff)", () => {
  it("an extra mutation after the cutoff does not alter the as-of reconstruction", () => {
    const original = issueByKey("REPLAY-1");
    const mutatedLater: JiraChangelogIssue = structuredClone(original);
    mutatedLater.fields.labels = ["reporting", "urgent", "late"];
    mutatedLater.changelog.histories.push({
      created: "2026-07-20T08:00:00.000Z",
      items: [
        { field: "labels", fieldId: "labels", from: null, fromString: "reporting urgent", to: null, toString: "reporting urgent late" },
      ],
    });

    const baseline = reconstructIssueAsOf(original, REPLAY_CUTOFF);
    const withLaterMutation = reconstructIssueAsOf(mutatedLater, REPLAY_CUTOFF);
    expect(mapJiraIssue(withLaterMutation!)).toEqual(mapJiraIssue(baseline!));
  });
});

describe("reconstructIssueAsOf (loud failure on malformed changelogs)", () => {
  it("throws JiraReplayError on an unparseable story-points changelog item", () => {
    expect(() => reconstructIssueAsOf(malformedStoryPointsIssue, REPLAY_CUTOFF)).toThrow(JiraReplayError);
    expect(() => reconstructIssueAsOf(malformedStoryPointsIssue, REPLAY_CUTOFF)).toThrow(/customfield_10016/);
  });

  it("throws on a Link item with neither from nor to", () => {
    const issue: JiraChangelogIssue = structuredClone(issueByKey("REPLAY-3"));
    issue.changelog.histories.push({
      created: "2026-07-09T09:00:00.000Z",
      items: [{ field: "Link", from: null, fromString: null, to: null, toString: null }],
    });
    expect(() => reconstructIssueAsOf(issue, REPLAY_CUTOFF)).toThrow(JiraReplayError);
  });

  it("throws on an unparseable cutoff timestamp", () => {
    expect(() => reconstructIssueAsOf(issueByKey("REPLAY-1"), "not-a-date")).toThrow(JiraReplayError);
  });
});
