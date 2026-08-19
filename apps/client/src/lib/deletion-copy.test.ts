import { describe, expect, it } from "vitest";

import { DELETION_COPY } from "./deletion-copy";

describe("DELETION_COPY scope statements", () => {
  it("Jira-data deletion says it removes ARCHITECT's copy but not Jira itself", () => {
    expect(DELETION_COPY.jiraData).toMatch(/ARCHITECT/);
    expect(DELETION_COPY.jiraData).toMatch(/sync record/i);
    // Must explicitly disclaim touching Jira.
    expect(DELETION_COPY.jiraData).toMatch(/does not (delete|change).*Jira/i);
  });

  it("analysis deletion says it removes ARCHITECT results but does not affect Jira", () => {
    expect(DELETION_COPY.analysis).toMatch(/ARCHITECT/);
    expect(DELETION_COPY.analysis).toMatch(/does not affect your Jira/i);
  });

  it("workspace deletion says it permanently removes the company's active data from ARCHITECT", () => {
    expect(DELETION_COPY.workspace).toMatch(/permanently/i);
    expect(DELETION_COPY.workspace).toMatch(/analyses/i);
    expect(DELETION_COPY.workspace).toMatch(/users/i);
    expect(DELETION_COPY.workspace).toMatch(/integration credentials/i);
    expect(DELETION_COPY.workspace).toMatch(/ARCHITECT/);
  });

  it("shared backups disclosure names backups and third-party retention", () => {
    expect(DELETION_COPY.backups).toMatch(/backups/i);
    expect(DELETION_COPY.backups).toMatch(/(third-party|provider)/i);
    expect(DELETION_COPY.backups).toMatch(/retention/i);
  });
});
