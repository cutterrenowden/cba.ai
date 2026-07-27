-- Session revocation support: tokens carry the sessionVersion they were
-- issued with; bumping this column invalidates all outstanding sessions.
ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
