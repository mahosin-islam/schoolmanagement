import { computeSubjectGrade, gradeFromGpa } from "@/features/examinations/grading";
import { ensureDefaultFinanceSetup } from "@/features/finance/queries";
import { getSchoolProfileInfo } from "@/features/students/queries";
import { cachedQuery } from "@/lib/cache/query-cache";
import { prisma } from "@/lib/db/prisma";

async function resolveLinkedStudentIds(params: {
  userId: string;
  userEmail: string;
}): Promise<string[]> {
  const normalizedEmail = params.userEmail.trim().toLowerCase();

  // Auto-link any Guardian record matching this verified Guardian's email
  await prisma.guardian.updateMany({
    where: {
      userId: null,
      email: { equals: normalizedEmail, mode: "insensitive" },
    },
    data: { userId: params.userId },
  });

  const links = await prisma.guardianStudent.findMany({
    where: { guardian: { userId: params.userId } },
    select: { studentId: true },
  });

  return links.map((l) => l.studentId);
}

export async function hasGuardianLinkedChildren(params: {
  userId: string;
  userEmail: string;
}): Promise<boolean> {
  return cachedQuery(
    `guardian:has-children:${params.userId}`,
    ["students"],
    async () => {
      const ids = await resolveLinkedStudentIds(params);
      return ids.length > 0;
    },
  );
}

export async function getGuardianPortalOverview(params: {
  userId: string;
  userEmail: string;
}) {
  return cachedQuery(
    `guardian:overview:${params.userId}`,
    ["students", "finance", "examinations"],
    async () => {
      await ensureDefaultFinanceSetup();
      const studentIds = await resolveLinkedStudentIds(params);

      if (studentIds.length === 0) {
        return {
          hasLinkedChildren: false,
          children: [],
          stats: {
            childrenCount: 0,
            totalPaid: 0,
            totalDue: 0,
            receiptCount: 0,
            publishedExamCount: 0,
          },
        };
      }

      const [children, invoiceAgg, receiptCount, publishedMarks] =
        await Promise.all([
          prisma.student.findMany({
            where: { id: { in: studentIds } },
            orderBy: { studentSerial: "asc" },
            include: {
              enrollments: {
                orderBy: { academicYear: { name: "desc" } },
                take: 1,
                include: {
                  class: { select: { name: true } },
                  academicYear: { select: { name: true } },
                },
              },
              feeInvoices: {
                where: { status: { in: ["UNPAID", "PARTIAL"] } },
                select: { dueAmount: true },
              },
            },
          }),
          prisma.feeInvoice.aggregate({
            where: { studentId: { in: studentIds } },
            _sum: { paidAmount: true, dueAmount: true },
          }),
          prisma.receipt.count({
            where: {
              payment: { studentId: { in: studentIds }, isVoided: false },
            },
          }),
          prisma.examMark.findMany({
            where: {
              studentId: { in: studentIds },
              examination: { status: "PUBLISHED" },
            },
            distinct: ["examinationId"],
            select: { examinationId: true },
          }),
        ]);

      return {
        hasLinkedChildren: true,
        children: children.map((st) => {
          const latest = st.enrollments[0] ?? null;
          const due = st.feeInvoices.reduce(
            (sum, i) => sum + Number(i.dueAmount),
            0,
          );
          return {
            id: st.id,
            studentCode: st.studentCode,
            fullName: st.fullName,
            photoUrl: st.photoUrl,
            status: st.status,
            className: latest?.class.name ?? "—",
            rollNumber: latest?.rollNumber ?? 0,
            academicYearName: latest?.academicYear.name ?? "—",
            pendingDue: due,
          };
        }),
        stats: {
          childrenCount: children.length,
          totalPaid: Number(invoiceAgg._sum.paidAmount ?? 0),
          totalDue: Number(invoiceAgg._sum.dueAmount ?? 0),
          receiptCount,
          publishedExamCount: publishedMarks.length,
        },
      };
    },
  );
}

export async function getGuardianPublishedResults(params: {
  userId: string;
  userEmail: string;
}) {
  return cachedQuery(
    `guardian:results:${params.userId}`,
    ["students", "examinations"],
    async () => {
      const studentIds = await resolveLinkedStudentIds(params);
      const schoolProfile = await getSchoolProfileInfo();

      if (studentIds.length === 0) {
        return { hasLinkedChildren: false, schoolProfile, results: [] };
      }

      const [students, publishedExams] = await Promise.all([
        prisma.student.findMany({
          where: { id: { in: studentIds } },
          include: {
            enrollments: {
              orderBy: { academicYear: { name: "desc" } },
              include: {
                academicYear: { select: { id: true, name: true } },
                class: {
                  select: {
                    id: true,
                    name: true,
                    subjects: {
                      orderBy: { subject: { name: "asc" } },
                      select: {
                        id: true,
                        fullMarks: true,
                        passMarks: true,
                        subject: { select: { name: true, code: true } },
                      },
                    },
                  },
                },
              },
            },
          },
        }),
        prisma.examination.findMany({
          where: { status: "PUBLISHED" },
          orderBy: [{ academicYear: { name: "desc" } }, { publishedAt: "desc" }],
          include: {
            academicYear: { select: { id: true, name: true } },
            marks: {
              where: { studentId: { in: studentIds } },
              select: {
                enrollmentId: true,
                classSubjectId: true,
                obtainedMarks: true,
                isAbsent: true,
                remarks: true,
              },
            },
          },
        }),
      ]);

      const results: {
        key: string;
        examinationId: string;
        examName: string;
        academicYearName: string;
        studentId: string;
        studentCode: string;
        studentName: string;
        className: string;
        rollNumber: number;
        totalFull: number;
        totalObtained: number;
        percentage: number;
        gpa: number;
        finalGrade: string;
        passed: boolean;
        subjects: {
          classSubjectId: string;
          subjectName: string;
          fullMarks: number;
          passMarks: number;
          obtained: number;
          isAbsent: boolean;
          entered: boolean;
          grade: string;
          gradePoint: number;
        }[];
      }[] = [];

      for (const exam of publishedExams) {
        for (const student of students) {
          const enrollment = student.enrollments.find(
            (e) => e.academicYear.id === exam.academicYear.id,
          );
          if (!enrollment) continue;

          const studentMarks = exam.marks.filter(
            (m) => m.enrollmentId === enrollment.id,
          );
          if (studentMarks.length === 0) continue;

          const markMap = new Map(
            studentMarks.map((m) => [m.classSubjectId, m]),
          );

          let totalFull = 0;
          let totalObtained = 0;
          let gpaSum = 0;
          let gradedCount = 0;
          let anyFailed = false;

          const subjects = enrollment.class.subjects.map((cs) => {
            const found = markMap.get(cs.id);
            if (!found) {
              return {
                classSubjectId: cs.id,
                subjectName: cs.subject.name,
                fullMarks: cs.fullMarks,
                passMarks: cs.passMarks,
                obtained: 0,
                isAbsent: false,
                entered: false,
                grade: "—",
                gradePoint: 0,
              };
            }

            const obtainedNum = found.isAbsent ? 0 : Number(found.obtainedMarks);
            const g = computeSubjectGrade(
              obtainedNum,
              cs.fullMarks,
              cs.passMarks,
              found.isAbsent,
            );

            totalFull += cs.fullMarks;
            totalObtained += obtainedNum;
            gpaSum += g.gradePoint;
            gradedCount += 1;
            if (!g.passed) anyFailed = true;

            return {
              classSubjectId: cs.id,
              subjectName: cs.subject.name,
              fullMarks: cs.fullMarks,
              passMarks: cs.passMarks,
              obtained: obtainedNum,
              isAbsent: found.isAbsent,
              entered: true,
              grade: g.grade,
              gradePoint: g.gradePoint,
            };
          });

          const percentage =
            totalFull > 0
              ? Number(((totalObtained / totalFull) * 100).toFixed(1))
              : 0;
          const gpa =
            gradedCount > 0 && !anyFailed
              ? Number((gpaSum / gradedCount).toFixed(2))
              : 0;
          const finalGrade =
            gradedCount === 0 ? "—" : gradeFromGpa(gpa, anyFailed);

          results.push({
            key: `${exam.id}:${enrollment.id}`,
            examinationId: exam.id,
            examName: exam.name,
            academicYearName: exam.academicYear.name,
            studentId: student.id,
            studentCode: student.studentCode,
            studentName: student.fullName,
            className: enrollment.class.name,
            rollNumber: enrollment.rollNumber,
            totalFull,
            totalObtained,
            percentage,
            gpa,
            finalGrade,
            passed: gradedCount > 0 && !anyFailed,
            subjects,
          });
        }
      }

      return { hasLinkedChildren: true, schoolProfile, results };
    },
  );
}
