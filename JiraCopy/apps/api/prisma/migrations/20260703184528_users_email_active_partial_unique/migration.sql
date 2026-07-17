-- Follow-up migration adapted from docs/migrations/0000_users_email_active_partial_unique.sql.
-- See that file for the full rationale (partial unique index scoping email uniqueness to active,
-- non-deleted users only, so a soft-deleted user's email can be reused by a new signup).
--
-- CORRECTION vs. the doc's literal text: Prisma's `email String @unique` generates a plain
-- `CREATE UNIQUE INDEX "User_email_key" ...` (verified against this project's own init migration),
-- not a named table CONSTRAINT. `ALTER TABLE ... DROP CONSTRAINT IF EXISTS "User_email_key"` is
-- therefore a silent no-op against this schema — it never actually removes the plain unique index,
-- which would defeat the entire point of this migration (a soft-deleted user's email would still be
-- blocked from reuse by the surviving plain unique index). Use `DROP INDEX` instead.

-- 1. Drop the plain unique index Prisma generated from `email String @unique`.
DROP INDEX IF EXISTS "User_email_key";

-- 2. Replace it with a partial unique index scoped to active (non-deleted) users only.
CREATE UNIQUE INDEX IF NOT EXISTS users_email_active_key
  ON "User" ("email")
  WHERE "deletedAt" IS NULL;
