import { ensureDefaultAcademics } from "@/features/academics/queries";
import { ensureDefaultExaminations } from "@/features/examinations/queries";
import { getSchoolProfileInfo } from "@/features/students/queries";
import { cachedQuery } from "@/lib/cache/query-cache";
import { prisma } from "@/lib/db/prisma";

export interface PublicAcademicClass {
  id: string;
  name: string;
  code: string;
  displayOrder: number;
  subjects: {
    id: string;
    fullMarks: number;
    passMarks: number;
    isOptional: boolean;
    subject: {
      id: string;
      name: string;
      code: string;
    };
  }[];
}

export interface PublicAcademicsOverview {
  schoolName: string;
  currentYearName: string;
  classes: PublicAcademicClass[];
  examinations: {
    id: string;
    name: string;
    code: string;
    status: string;
  }[];
}

export async function getPublicAcademicsOverview(): Promise<PublicAcademicsOverview> {
  return cachedQuery(
    "public:academics-overview",
    ["academics", "examinations"],
    async () => {
      await ensureDefaultAcademics();
      await ensureDefaultExaminations();

      const [school, currentYear, classes] = await Promise.all([
        getSchoolProfileInfo(),
        prisma.academicYear.findFirst({
          where: { isCurrent: true },
          select: { id: true, name: true },
        }),
        prisma.schoolClass.findMany({
          where: { isActive: true },
          orderBy: { displayOrder: "asc" },
          select: {
            id: true,
            name: true,
            code: true,
            displayOrder: true,
            subjects: {
              orderBy: { subject: { name: "asc" } },
              select: {
                id: true,
                fullMarks: true,
                passMarks: true,
                isOptional: true,
                subject: {
                  select: { id: true, name: true, code: true },
                },
              },
            },
          },
        }),
      ]);

      const examinations = currentYear
        ? await prisma.examination.findMany({
            where: { academicYearId: currentYear.id },
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              name: true,
              code: true,
              status: true,
            },
          })
        : [];

      return {
        schoolName: school.name,
        currentYearName: currentYear?.name ?? String(new Date().getFullYear()),
        classes,
        examinations,
      };
    },
    120_000,
  );
}

export interface PublicNoticeItem {
  id: string;
  category: "URGENT" | "ANNOUNCEMENT" | "RESULT";
  title: string;
  body: string;
  publishedAt: string;
  authorLabel: string;
  actionHref?: string;
}

export interface PublicNoticesData {
  schoolName: string;
  notices: PublicNoticeItem[];
}

export async function getPublicNoticesData(): Promise<PublicNoticesData> {
  return cachedQuery(
    "public:notices-board",
    ["messages", "examinations"],
    async () => {
      const [school, allSchoolNotices, publishedExams] = await Promise.all([
        getSchoolProfileInfo(),
        prisma.schoolMessage.findMany({
          where: {
            direction: "STAFF_TO_GUARDIAN",
            targetScope: "ALL_SCHOOL",
          },
          orderBy: { createdAt: "desc" },
          take: 40,
          select: {
            id: true,
            subject: true,
            body: true,
            isUrgent: true,
            createdAt: true,
            sender: { select: { name: true } },
          },
        }),
        prisma.examination.findMany({
          where: { status: "PUBLISHED" },
          orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
          take: 12,
          select: {
            id: true,
            name: true,
            publishedAt: true,
            updatedAt: true,
            academicYear: { select: { name: true } },
          },
        }),
      ]);

      const notices: PublicNoticeItem[] = [
        ...allSchoolNotices.map((msg) => ({
          id: `msg-${msg.id}`,
          category: (msg.isUrgent ? "URGENT" : "ANNOUNCEMENT") as
            | "URGENT"
            | "ANNOUNCEMENT",
          title: msg.subject,
          body: msg.body,
          publishedAt: msg.createdAt.toISOString(),
          authorLabel: msg.sender.name || "School Office",
        })),
        ...publishedExams.map((exam) => ({
          id: `exam-${exam.id}`,
          category: "RESULT" as const,
          title: `${exam.name} (${exam.academicYear.name}) — Official Results Published`,
          body: `The official examination results and GPA 5.00 marksheets for ${exam.name} (${exam.academicYear.name}) have been verified and published by the School Administration. Linked guardians can now sign in to the Guardian Portal to view and print their child's academic transcript.`,
          publishedAt: (exam.publishedAt ?? exam.updatedAt).toISOString(),
          authorLabel: "School Administration",
          actionHref: "/login",
        })),
      ].sort(
        (a, b) =>
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
      );

      return {
        schoolName: school.name,
        notices,
      };
    },
    60_000,
  );
}
