-- Rename the combined legacy provider id to the Jira-only Phase 2 id.
-- RENAME VALUE updates existing rows in place (no type recreation, no data
-- loss), unlike the default Prisma-generated drop-and-recreate.
ALTER TYPE "IntegrationProvider" RENAME VALUE 'github_jira' TO 'jira';
