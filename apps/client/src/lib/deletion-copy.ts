/**
 * Canonical, single-sourced wording for every destructive-action screen, so
 * the deletion SCOPE shown to users is consistent and unmistakable. Each
 * string states exactly what is and is not removed. Tested in
 * deletion-copy.test.ts; used by the Jira, analysis, and workspace delete UIs.
 */
export const DELETION_COPY = {
  /** Deleting imported Jira data. */
  jiraData:
    "Removes ARCHITECT’s stored copy of your imported Jira issues and sync records. It does not delete or change anything in Jira itself.",

  /** Deleting a single analysis. */
  analysis:
    "Deletes this analysis and its related ARCHITECT results — recommendation, reviews, exports, and logged outcomes. It does not affect your Jira data.",

  /** Deleting (closing) the whole workspace. */
  workspace:
    "Permanently removes this company’s active data, analyses, users, and integration credentials from ARCHITECT.",

  /** Shared caveat appended to every destructive screen. */
  backups:
    "Backups and third-party provider records (such as hosting backups and the AI provider’s API logs) may remain temporarily under their own retention policies.",
} as const;
