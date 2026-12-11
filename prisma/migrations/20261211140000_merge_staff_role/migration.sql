-- Merge ACCOUNTANT and TEACHER roles into unified STAFF role without losing any existing user records.
CREATE TYPE "UserRole_new" AS ENUM ('ADMIN', 'STAFF', 'GUARDIAN');

ALTER TABLE "user" ALTER COLUMN "role" DROP DEFAULT;

ALTER TABLE "user"
  ALTER COLUMN "role" TYPE "UserRole_new"
  USING (
    CASE
      WHEN "role"::text IN ('ACCOUNTANT', 'TEACHER') THEN 'STAFF'::"UserRole_new"
      ELSE "role"::text::"UserRole_new"
    END
  );

DROP TYPE "UserRole";
ALTER TYPE "UserRole_new" RENAME TO "UserRole";

ALTER TABLE "user" ALTER COLUMN "role" SET DEFAULT 'GUARDIAN';
