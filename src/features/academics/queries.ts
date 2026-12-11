import { cachedQuery } from "@/lib/cache/query-cache";
import { prisma } from "@/lib/db/prisma";

let academicsEnsured = false;
let academicsEnsurePromise: Promise<void> | null = null;

const DEFAULT_CLASSES = [
  { name: "Class 1", code: "C1", displayOrder: 1 },
  { name: "Class 2", code: "C2", displayOrder: 2 },
  { name: "Class 3", code: "C3", displayOrder: 3 },
  { name: "Class 4", code: "C4", displayOrder: 4 },
  { name: "Class 5", code: "C5", displayOrder: 5 },
] as const;

const DEFAULT_SUBJECTS = [
  { name: "Bangla", code: "BAN" },
  { name: "English", code: "ENG" },
  { name: "Mathematics", code: "MATH" },
  { name: "Science", code: "SCI" },
  { name: "Religion", code: "REL" },
  { name: "Social Science", code: "SOC" },
] as const;

/**
 * Ensures default SchoolProfile, Academic Year 2026, Classes 1–5, and default Subjects exist.
 * Idempotent and safe under concurrent requests.
 */
export async function ensureDefaultAcademics(): Promise<void> {
  if (academicsEnsured) return;
  if (academicsEnsurePromise) return academicsEnsurePromise;

  academicsEnsurePromise = (async () => {
    const [classCount, yearCount, subjectCount] = await Promise.all([
      prisma.schoolClass.count(),
      prisma.academicYear.count(),
      prisma.subject.count(),
    ]);

    if (classCount > 0 && yearCount > 0 && subjectCount > 0) {
      academicsEnsured = true;
      return;
    }

    const existingProfile = await prisma.schoolProfile.findFirst();
    if (!existingProfile) {
      await prisma.schoolProfile.create({
        data: {
          name: "School Management",
          shortName: "SM",
          address: "Main Campus Road, Dhaka 1230, Bangladesh",
          phone: "+880 1700-000000",
          email: "office@schoolmanagement.edu",
          currencyCode: "BDT",
          studentIdPrefix: "SM",
        },
      });
    }

    if (yearCount === 0) {
      await prisma.academicYear.upsert({
        where: { name: "2026" },
        update: {},
        create: {
          name: "2026",
          startDate: new Date("2026-01-01T00:00:00.000Z"),
          endDate: new Date("2026-12-31T23:59:59.000Z"),
          isCurrent: true,
        },
      });
    }

    if (classCount === 0) {
      for (const cls of DEFAULT_CLASSES) {
        const created = await prisma.schoolClass.upsert({
          where: { code: cls.code },
          update: {},
          create: cls,
        });

        await prisma.section.upsert({
          where: {
            classId_name: {
              classId: created.id,
              name: "A",
            },
          },
          update: {},
          create: {
            classId: created.id,
            name: "A",
          },
        });
      }
    }

    if (subjectCount === 0) {
      const [allClasses, subjects] = await Promise.all([
        prisma.schoolClass.findMany({ select: { id: true } }),
        Promise.all(
          DEFAULT_SUBJECTS.map((subj) =>
            prisma.subject.upsert({
              where: { code: subj.code },
              update: {},
              create: subj,
            }),
          ),
        ),
      ]);

      const pairs = allClasses.flatMap((cls) =>
        subjects.map((subj) => ({
          classId: cls.id,
          subjectId: subj.id,
          fullMarks: 100,
          passMarks: 33,
        })),
      );

      if (pairs.length > 0) {
        await prisma.classSubject.createMany({
          data: pairs,
          skipDuplicates: true,
        });
      }
    }

    academicsEnsured = true;
  })().finally(() => {
    academicsEnsurePromise = null;
  });

  return academicsEnsurePromise;
}

export async function getAcademicsOverview() {
  return cachedQuery("academics:overview", ["academics"], async () => {
    await ensureDefaultAcademics();

    const [years, classes, subjects] = await Promise.all([
      prisma.academicYear.findMany({
        orderBy: [{ isCurrent: "desc" }, { name: "desc" }],
        include: {
          _count: {
            select: { enrollments: true },
          },
        },
      }),
      prisma.schoolClass.findMany({
        orderBy: { displayOrder: "asc" },
        include: {
          _count: {
            select: { enrollments: true, subjects: true },
          },
          subjects: {
            orderBy: { subject: { name: "asc" } },
            include: {
              subject: {
                select: { id: true, name: true, code: true },
              },
            },
          },
        },
      }),
      prisma.subject.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, code: true },
      }),
    ]);

    return { years, classes, subjects };
  });
}

export async function getActiveYearsAndClasses() {
  return cachedQuery("academics:active-years-classes", ["academics"], async () => {
    await ensureDefaultAcademics();

    const [years, classes] = await Promise.all([
      prisma.academicYear.findMany({
        where: { isArchived: false },
        orderBy: [{ isCurrent: "desc" }, { name: "desc" }],
      }),
      prisma.schoolClass.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: "asc" },
      }),
    ]);

    return { years, classes };
  });
}
