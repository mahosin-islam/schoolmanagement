import { ensureDefaultAcademics } from "@/features/academics/queries";
import { cachedQuery } from "@/lib/cache/query-cache";
import { prisma } from "@/lib/db/prisma";
import type { StudentStatus } from "../../../prisma/generated/client/client";

export function formatStudentCode(prefix: string, serial: number): string {
  return `${prefix}-${String(serial).padStart(4, "0")}`;
}

export async function getNextStudentCodePreview(): Promise<string> {
  await ensureDefaultAcademics();

  const [profile, latest] = await Promise.all([
    prisma.schoolProfile.findFirst({ select: { studentIdPrefix: true } }),
    prisma.student.findFirst({
      orderBy: { studentSerial: "desc" },
      select: { studentSerial: true },
    }),
  ]);

  const prefix = profile?.studentIdPrefix || "SM";
  const nextSerial = (latest?.studentSerial ?? 0) + 1;
  return formatStudentCode(prefix, nextSerial);
}

export async function getAdminDashboardStats() {
  return cachedQuery(
    "students:admin-stats",
    ["students", "academics", "users"],
    async () => {
      await ensureDefaultAcademics();

      const [
        totalStudents,
        activeStudents,
        activeClasses,
        totalUsers,
        currentYear,
        recentStudents,
      ] = await Promise.all([
        prisma.student.count(),
        prisma.student.count({ where: { status: "ACTIVE" } }),
        prisma.schoolClass.count({ where: { isActive: true } }),
        prisma.user.count(),
        prisma.academicYear.findFirst({
          where: { isCurrent: true },
          select: { name: true },
        }),
        prisma.student.findMany({
          take: 6,
          orderBy: { createdAt: "desc" },
          include: {
            enrollments: {
              orderBy: { enrollmentDate: "desc" },
              take: 1,
              include: {
                class: { select: { name: true } },
                academicYear: { select: { name: true } },
              },
            },
          },
        }),
      ]);

      return {
        totalStudents,
        activeStudents,
        activeClasses,
        totalUsers,
        currentYearName: currentYear?.name ?? "2026",
        recentStudents,
      };
    },
  );
}

export interface StudentDirectoryFilter {
  search?: string;
  classId?: string;
  academicYearId?: string;
  status?: StudentStatus | "ALL";
}

export async function getStudentsDirectory(filter: StudentDirectoryFilter = {}) {
  const isUnfiltered =
    !filter.search &&
    !filter.classId &&
    !filter.academicYearId &&
    (!filter.status || filter.status === "ALL");

  const run = async () => {
    await ensureDefaultAcademics();

    const search = filter.search?.trim() || "";
    const numericSearch = /^\d+$/.test(search) ? Number(search) : null;

    return prisma.student.findMany({
      where: {
        ...(filter.status && filter.status !== "ALL"
          ? { status: filter.status }
          : {}),
        ...(search
          ? {
              OR: [
                { studentCode: { contains: search, mode: "insensitive" } },
                { fullName: { contains: search, mode: "insensitive" } },
                ...(numericSearch !== null
                  ? [
                      { studentSerial: numericSearch },
                      {
                        enrollments: {
                          some: { rollNumber: numericSearch },
                        },
                      },
                    ]
                  : []),
              ],
            }
          : {}),
        ...(filter.classId || filter.academicYearId
          ? {
              enrollments: {
                some: {
                  ...(filter.classId ? { classId: filter.classId } : {}),
                  ...(filter.academicYearId
                    ? { academicYearId: filter.academicYearId }
                    : {}),
                },
              },
            }
          : {}),
      },
      orderBy: { studentSerial: "desc" },
      include: {
        enrollments: {
          orderBy: { academicYear: { name: "desc" } },
          take: 1,
          include: {
            class: { select: { id: true, name: true } },
            academicYear: { select: { id: true, name: true } },
          },
        },
        guardians: {
          where: { isPrimary: true },
          take: 1,
          include: {
            guardian: {
              select: { fullName: true, phone: true, email: true },
            },
          },
        },
      },
    });
  };

  if (isUnfiltered) {
    return cachedQuery("students:directory", ["students", "academics"], run);
  }
  return run();
}

export async function getStudentProfileById(studentId: string) {
  return prisma.student.findUnique({
    where: { id: studentId },
    include: {
      enrollments: {
        orderBy: { academicYear: { name: "desc" } },
        include: {
          academicYear: true,
          class: true,
          section: true,
        },
      },
      guardians: {
        include: {
          guardian: {
            include: {
              user: {
                select: { id: true, name: true, email: true },
              },
            },
          },
        },
      },
    },
  });
}

export async function getEnrollmentsForPromotion(params: {
  academicYearId: string;
  classId: string;
}) {
  return prisma.studentEnrollment.findMany({
    where: {
      academicYearId: params.academicYearId,
      classId: params.classId,
      status: "ACTIVE",
      student: { status: "ACTIVE" },
    },
    orderBy: { rollNumber: "asc" },
    include: {
      student: {
        select: {
          id: true,
          studentCode: true,
          fullName: true,
          status: true,
        },
      },
      class: { select: { id: true, name: true, displayOrder: true } },
      academicYear: { select: { id: true, name: true } },
    },
  });
}

export async function getGuardianLinkedStudents(params: {
  userId: string;
  userEmail: string;
}) {
  return cachedQuery(
    `guardian:children:${params.userId}`,
    ["students", "academics"],
    async () => {
      const normalizedEmail = params.userEmail.trim().toLowerCase();

      await prisma.guardian.updateMany({
        where: {
          userId: null,
          email: { equals: normalizedEmail, mode: "insensitive" },
        },
        data: {
          userId: params.userId,
        },
      });

      const links = await prisma.guardianStudent.findMany({
        where: {
          guardian: {
            userId: params.userId,
          },
        },
        include: {
          student: {
            include: {
              enrollments: {
                orderBy: { academicYear: { name: "desc" } },
                include: {
                  academicYear: true,
                  class: true,
                },
              },
            },
          },
        },
      });

      return links.map((link) => ({
        relationship: link.relationship,
        student: link.student,
      }));
    },
  );
}

export async function getSchoolProfileInfo() {
  return cachedQuery(
    "school:profile",
    ["academics"],
    async () => {
      await ensureDefaultAcademics();
      const profile = await prisma.schoolProfile.findFirst({
        select: {
          name: true,
          shortName: true,
          address: true,
          phone: true,
          email: true,
          website: true,
          studentIdPrefix: true,
        },
      });

      return (
        profile ?? {
          name: "School Management",
          shortName: "SM",
          address: "Main Campus Road, Dhaka 1230, Bangladesh",
          phone: "+880 1700-000000",
          email: "office@schoolmanagement.edu",
          website: null,
          studentIdPrefix: "SM",
        }
      );
    },
    300_000,
  );
}

export async function getStudentsForIdCards() {
  return cachedQuery(
    "students:id-cards",
    ["students", "academics"],
    async () => {
      await ensureDefaultAcademics();

      const [schoolProfile, students] = await Promise.all([
        getSchoolProfileInfo(),
        prisma.student.findMany({
          orderBy: { studentSerial: "desc" },
          include: {
            enrollments: {
              orderBy: { academicYear: { name: "desc" } },
              take: 1,
              include: {
                class: { select: { id: true, name: true } },
                academicYear: { select: { id: true, name: true } },
              },
            },
            guardians: {
              where: { isPrimary: true },
              take: 1,
              include: {
                guardian: {
                  select: { fullName: true, phone: true, email: true },
                },
              },
            },
          },
        }),
      ]);

      return { schoolProfile, students };
    },
  );
}
