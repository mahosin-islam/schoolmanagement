import "dotenv/config";
import crypto from "node:crypto";
import { Pool } from "pg";

const DEFAULT_CLASSES = [
  { name: "Class 1", code: "C1", displayOrder: 1 },
  { name: "Class 2", code: "C2", displayOrder: 2 },
  { name: "Class 3", code: "C3", displayOrder: 3 },
  { name: "Class 4", code: "C4", displayOrder: 4 },
  { name: "Class 5", code: "C5", displayOrder: 5 },
];

const DEFAULT_SUBJECTS = [
  { name: "Bangla", code: "BAN" },
  { name: "English", code: "ENG" },
  { name: "Mathematics", code: "MATH" },
  { name: "Science", code: "SCI" },
  { name: "Religion", code: "REL" },
  { name: "Social Science", code: "SOC" },
];

function newId() {
  return crypto.randomUUID();
}

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Default School Profile
    const profileCheck = await client.query(
      `SELECT id FROM "school_profile" LIMIT 1`,
    );
    if (profileCheck.rowCount === 0) {
      await client.query(
        `INSERT INTO "school_profile" ("id", "name", "shortName", "address", "phone", "email", "currencyCode", "studentIdPrefix", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, 'BDT', 'SM', NOW(), NOW())`,
        [
          newId(),
          "School Management",
          "SM",
          "Main Campus Road, Dhaka 1230, Bangladesh",
          "+880 1700-000000",
          "office@schoolmanagement.edu",
        ],
      );
    }

    // 2. Default Academic Year (2026)
    await client.query(
      `INSERT INTO "academic_year" ("id", "name", "startDate", "endDate", "isCurrent", "isArchived", "createdAt", "updatedAt")
       VALUES ($1, '2026', '2026-01-01T00:00:00.000Z', '2026-12-31T23:59:59.000Z', true, false, NOW(), NOW())
       ON CONFLICT ("name") DO NOTHING`,
      [newId()],
    );

    const currentYearCheck = await client.query(
      `SELECT id FROM "academic_year" WHERE "isCurrent" = true LIMIT 1`,
    );
    if (currentYearCheck.rowCount === 0) {
      await client.query(
        `UPDATE "academic_year" SET "isCurrent" = true, "updatedAt" = NOW() WHERE "name" = '2026'`,
      );
    }

    // 3. Default Classes (Class 1–5) + Section A
    const classIds = [];
    for (const cls of DEFAULT_CLASSES) {
      await client.query(
        `INSERT INTO "school_class" ("id", "name", "code", "displayOrder", "isActive", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, true, NOW(), NOW())
         ON CONFLICT ("code") DO NOTHING`,
        [newId(), cls.name, cls.code, cls.displayOrder],
      );

      const res = await client.query(
        `SELECT id FROM "school_class" WHERE "code" = $1`,
        [cls.code],
      );
      const classId = res.rows[0].id;
      classIds.push(classId);

      await client.query(
        `INSERT INTO "section" ("id", "classId", "name", "isActive", "createdAt", "updatedAt")
         VALUES ($1, $2, 'A', true, NOW(), NOW())
         ON CONFLICT ("classId", "name") DO NOTHING`,
        [newId(), classId],
      );
    }

    // 4. Default Subjects + ClassSubject mappings
    const subjectIds = [];
    for (const subject of DEFAULT_SUBJECTS) {
      await client.query(
        `INSERT INTO "subject" ("id", "name", "code", "isActive", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, true, NOW(), NOW())
         ON CONFLICT ("code") DO NOTHING`,
        [newId(), subject.name, subject.code],
      );

      const res = await client.query(
        `SELECT id FROM "subject" WHERE "code" = $1`,
        [subject.code],
      );
      subjectIds.push(res.rows[0].id);
    }

    for (const classId of classIds) {
      for (const subjectId of subjectIds) {
        await client.query(
          `INSERT INTO "class_subject" ("id", "classId", "subjectId", "fullMarks", "passMarks", "isOptional", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, 100, 33, false, NOW(), NOW())
           ON CONFLICT ("classId", "subjectId") DO NOTHING`,
          [newId(), classId, subjectId],
        );
      }
    }

    await client.query("COMMIT");
    console.log(
      `Seed complete: Academic Year 2026, ${classIds.length} classes (Class 1–5), and ${subjectIds.length} default subjects mapped.`,
    );
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
