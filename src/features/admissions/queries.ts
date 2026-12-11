import { ensureDefaultAcademics } from "@/features/academics/queries";
import { cachedQuery } from "@/lib/cache/query-cache";
import { prisma } from "@/lib/db/prisma";

export async function getAdmissionApplications() {
  return cachedQuery(
    "admissions:list",
    ["admissions", "students"],
    async () => {
      await ensureDefaultAcademics();

      const [applications, counts] = await Promise.all([
        prisma.admissionApplication.findMany({
          orderBy: [{ createdAt: "desc" }],
          include: {
            academicYear: {
              select: { id: true, name: true, isCurrent: true },
            },
            class: {
              select: { id: true, name: true, displayOrder: true },
            },
          },
        }),
        prisma.admissionApplication.groupBy({
          by: ["status"],
          _count: { _all: true },
        }),
      ]);

      const approvedStudentIds = applications
        .map((app) => app.approvedStudentId)
        .filter((id): id is string => Boolean(id));

      const approvedStudents =
        approvedStudentIds.length > 0
          ? await prisma.student.findMany({
              where: { id: { in: approvedStudentIds } },
              select: { id: true, studentCode: true },
            })
          : [];

      const studentCodeById = new Map(
        approvedStudents.map((s) => [s.id, s.studentCode]),
      );

      const countMap = {
        PENDING: 0,
        APPROVED: 0,
        REJECTED: 0,
      };
      for (const row of counts) {
        countMap[row.status] = row._count._all;
      }

      return {
        applications: applications.map((app) => ({
          ...app,
          approvedStudentCode: app.approvedStudentId
            ? (studentCodeById.get(app.approvedStudentId) ?? null)
            : null,
        })),
        counts: countMap,
      };
    },
  );
}
