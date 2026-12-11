import { ensureDefaultAcademics } from "@/features/academics/queries";
import { getSchoolProfileInfo } from "@/features/students/queries";
import { cachedQuery } from "@/lib/cache/query-cache";
import { prisma } from "@/lib/db/prisma";

let examsEnsured = false;
let examsEnsurePromise: Promise<void> | null = null;

const DEFAULT_EXAMS = [
  { name: "1st Term Examination", code: "TERM1" },
  { name: "Half-Yearly Examination", code: "HALF" },
  { name: "Annual Examination", code: "ANNUAL" },
] as const;

export async function ensureDefaultExaminations(): Promise<void> {
  if (examsEnsured) return;
  if (examsEnsurePromise) return examsEnsurePromise;

  examsEnsurePromise = (async () => {
    await ensureDefaultAcademics();

    const examCount = await prisma.examination.count();
    if (examCount > 0) {
      examsEnsured = true;
      return;
    }

    const currentYear = await prisma.academicYear.findFirst({
      where: { isCurrent: true },
      select: { id: true },
    });
    if (!currentYear) return;

    for (const exam of DEFAULT_EXAMS) {
      await prisma.examination.upsert({
        where: {
          academicYearId_name: {
            academicYearId: currentYear.id,
            name: exam.name,
          },
        },
        update: {},
        create: {
          academicYearId: currentYear.id,
          name: exam.name,
          code: exam.code,
          status: "ACTIVE",
        },
      });
    }

    examsEnsured = true;
  })().finally(() => {
    examsEnsurePromise = null;
  });

  return examsEnsurePromise;
}

export async function getMarksEntryWorkspaceData() {
  return cachedQuery(
    "exams:marks-workspace",
    ["examinations", "academics", "students"],
    async () => {
      await ensureDefaultExaminations();

      const [schoolProfile, years, examinations, classes, enrollments, marks] =
        await Promise.all([
          getSchoolProfileInfo(),
          prisma.academicYear.findMany({
          where: { isArchived: false },
          orderBy: [{ isCurrent: "desc" }, { name: "desc" }],
          select: { id: true, name: true, isCurrent: true },
        }),
        prisma.examination.findMany({
          orderBy: [{ academicYear: { name: "desc" } }, { createdAt: "asc" }],
          select: {
            id: true,
            academicYearId: true,
            name: true,
            code: true,
            status: true,
            academicYear: { select: { name: true } },
          },
        }),
        prisma.schoolClass.findMany({
          where: { isActive: true },
          orderBy: { displayOrder: "asc" },
          select: {
            id: true,
            name: true,
            subjects: {
              orderBy: { subject: { name: "asc" } },
              select: {
                id: true,
                fullMarks: true,
                passMarks: true,
                isOptional: true,
                subject: { select: { id: true, name: true, code: true } },
              },
            },
          },
        }),
        prisma.studentEnrollment.findMany({
          where: { status: "ACTIVE", student: { status: "ACTIVE" } },
          orderBy: [{ class: { displayOrder: "asc" } }, { rollNumber: "asc" }],
          select: {
            id: true,
            academicYearId: true,
            classId: true,
            rollNumber: true,
            student: {
              select: {
                id: true,
                studentCode: true,
                fullName: true,
                photoUrl: true,
              },
            },
          },
        }),
        prisma.examMark.findMany({
          select: {
            id: true,
            examinationId: true,
            enrollmentId: true,
            classSubjectId: true,
            obtainedMarks: true,
            isAbsent: true,
            remarks: true,
          },
        }),
      ]);

      return {
        schoolProfile,
        years,
        examinations,
        classes,
        enrollments,
        marks: marks.map((m) => ({
          ...m,
          obtainedMarks: Number(m.obtainedMarks),
        })),
      };
    },
  );
}

export async function getAdminResultsOverview() {
  return getMarksEntryWorkspaceData();
}
