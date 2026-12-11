import { ensureDefaultAcademics } from "@/features/academics/queries";
import { cachedQuery } from "@/lib/cache/query-cache";
import { prisma } from "@/lib/db/prisma";
import type { UserRole } from "@/lib/auth/roles";

export async function getUnreadMessageCountForUser(params: {
  userId: string;
  userEmail: string;
  role: UserRole;
}): Promise<number> {
  if (params.role !== "GUARDIAN" && params.role !== "STAFF") {
    return 0;
  }

  const normalizedEmail = params.userEmail.trim().toLowerCase();
  const expectedDirection =
    params.role === "GUARDIAN" ? "STAFF_TO_GUARDIAN" : "GUARDIAN_TO_STAFF";

  return cachedQuery(
    `messages:unread:${params.role}:${params.userId}`,
    ["messages"],
    async () => {
      return prisma.schoolMessageRecipient.count({
        where: {
          isRead: false,
          message: { direction: expectedDirection },
          OR: [
            { recipientUserId: params.userId },
            { recipientEmail: normalizedEmail },
          ],
        },
      });
    },
    30_000,
  );
}

export interface StaffMessageRecipientOption {
  studentId: string;
  studentCode: string;
  studentName: string;
  classId: string;
  className: string;
  rollNumber: number;
  guardians: {
    guardianId: string;
    userId: string | null;
    name: string;
    email: string;
    relationship: string;
  }[];
}

export async function getStaffMessagesWorkspaceData(params: {
  userId: string;
  userEmail: string;
}) {
  const normalizedEmail = params.userEmail.trim().toLowerCase();

  return cachedQuery(
    `messages:staff-workspace:${params.userId}`,
    ["messages", "students", "academics"],
    async () => {
      await ensureDefaultAcademics();

      const currentYear =
        (await prisma.academicYear.findFirst({
          where: { isCurrent: true },
          select: { id: true, name: true },
        })) ??
        (await prisma.academicYear.findFirst({
          orderBy: { name: "desc" },
          select: { id: true, name: true },
        }));

      const [classes, studentsRaw, inboxRows, sentMessages] = await Promise.all(
        [
          prisma.schoolClass.findMany({
            where: { isActive: true },
            orderBy: { displayOrder: "asc" },
            select: { id: true, name: true, code: true },
          }),
          prisma.student.findMany({
            where: { status: "ACTIVE" },
            orderBy: { studentSerial: "asc" },
            include: {
              enrollments: {
                where: currentYear
                  ? { academicYearId: currentYear.id }
                  : undefined,
                orderBy: { academicYear: { name: "desc" } },
                take: 1,
                include: {
                  class: { select: { id: true, name: true } },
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
          }),
          prisma.schoolMessageRecipient.findMany({
            where: {
              message: { direction: "GUARDIAN_TO_STAFF" },
              OR: [
                { recipientUserId: params.userId },
                { recipientEmail: normalizedEmail },
              ],
            },
            orderBy: { createdAt: "desc" },
            take: 80,
            include: {
              message: {
                include: {
                  sender: { select: { id: true, name: true, email: true } },
                  student: {
                    select: {
                      id: true,
                      studentCode: true,
                      fullName: true,
                      enrollments: {
                        orderBy: { academicYear: { name: "desc" } },
                        take: 1,
                        include: { class: { select: { name: true } } },
                      },
                    },
                  },
                  replies: {
                    orderBy: { createdAt: "asc" },
                    include: {
                      sender: { select: { name: true } },
                    },
                  },
                },
              },
            },
          }),
          prisma.schoolMessage.findMany({
            where: { direction: "STAFF_TO_GUARDIAN" },
            orderBy: { createdAt: "desc" },
            take: 60,
            include: {
              sender: { select: { name: true } },
              recipients: {
                orderBy: { recipientName: "asc" },
                select: {
                  id: true,
                  recipientName: true,
                  recipientEmail: true,
                  matchedStudentsNote: true,
                  isRead: true,
                  readAt: true,
                  emailSent: true,
                },
              },
            },
          }),
        ],
      );

      const students: StaffMessageRecipientOption[] = studentsRaw
        .filter((s) => s.enrollments[0])
        .map((s) => {
          const enr = s.enrollments[0]!;
          const seenEmails = new Set<string>();
          const guardians: StaffMessageRecipientOption["guardians"] = [];

          for (const link of s.guardians) {
            const rawEmail =
              link.guardian.user?.email ?? link.guardian.email ?? "";
            const email = rawEmail.trim().toLowerCase();
            if (!email || seenEmails.has(email)) continue;
            seenEmails.add(email);
            guardians.push({
              guardianId: link.guardian.id,
              userId: link.guardian.user?.id ?? link.guardian.userId ?? null,
              name: link.guardian.user?.name || link.guardian.fullName,
              email,
              relationship: link.relationship,
            });
          }

          return {
            studentId: s.id,
            studentCode: s.studentCode,
            studentName: s.fullName,
            classId: enr.class.id,
            className: enr.class.name,
            rollNumber: enr.rollNumber,
            guardians,
          };
        });

      const inbox = inboxRows.map((row) => ({
        recipientId: row.id,
        messageId: row.message.id,
        subject: row.message.subject,
        body: row.message.body,
        isUrgent: row.message.isUrgent,
        isRead: row.isRead,
        readAt: row.readAt ? row.readAt.toISOString() : null,
        createdAt: row.message.createdAt.toISOString(),
        senderId: row.message.sender.id,
        senderName: row.message.sender.name,
        senderEmail: row.message.sender.email,
        student: row.message.student
          ? {
              id: row.message.student.id,
              studentCode: row.message.student.studentCode,
              fullName: row.message.student.fullName,
              className:
                row.message.student.enrollments[0]?.class.name ?? "—",
            }
          : null,
        replies: row.message.replies.map((r) => ({
          id: r.id,
          senderName: r.sender.name,
          subject: r.subject,
          body: r.body,
          createdAt: r.createdAt.toISOString(),
        })),
      }));

      const sent = sentMessages.map((msg) => {
        const readCount = msg.recipients.filter((r) => r.isRead).length;
        const emailSentCount = msg.recipients.filter((r) => r.emailSent).length;
        return {
          id: msg.id,
          targetScope: msg.targetScope,
          targetLabel: msg.targetLabel,
          subject: msg.subject,
          body: msg.body,
          isUrgent: msg.isUrgent,
          sendEmailAlert: msg.sendEmailAlert,
          senderName: msg.sender.name,
          createdAt: msg.createdAt.toISOString(),
          totalRecipients: msg.recipients.length,
          readCount,
          emailSentCount,
          recipients: msg.recipients.map((r) => ({
            id: r.id,
            name: r.recipientName,
            email: r.recipientEmail,
            matchedStudentsNote: r.matchedStudentsNote,
            isRead: r.isRead,
            emailSent: r.emailSent,
          })),
        };
      });

      return {
        classes,
        students,
        inbox,
        sent,
        unreadCount: inbox.filter((item) => !item.isRead).length,
      };
    },
  );
}

export async function getGuardianMessagesWorkspaceData(params: {
  userId: string;
  userEmail: string;
}) {
  const normalizedEmail = params.userEmail.trim().toLowerCase();

  return cachedQuery(
    `messages:guardian-workspace:${params.userId}`,
    ["messages", "students"],
    async () => {
      // Ensure any unlinked Guardian profile matching this verified email is linked
      await prisma.guardian.updateMany({
        where: {
          userId: null,
          email: { equals: normalizedEmail, mode: "insensitive" },
        },
        data: { userId: params.userId },
      });

      // Backfill recipientUserId for messages sent to this email before registration/linking
      await prisma.schoolMessageRecipient.updateMany({
        where: {
          recipientUserId: null,
          recipientEmail: normalizedEmail,
        },
        data: { recipientUserId: params.userId },
      });

      const links = await prisma.guardianStudent.findMany({
        where: { guardian: { userId: params.userId } },
        include: {
          student: {
            include: {
              enrollments: {
                orderBy: { academicYear: { name: "desc" } },
                take: 1,
                include: { class: { select: { name: true } } },
              },
            },
          },
        },
      });

      const children = links.map((l) => ({
        id: l.student.id,
        studentCode: l.student.studentCode,
        fullName: l.student.fullName,
        className: l.student.enrollments[0]?.class.name ?? "—",
        rollNumber: l.student.enrollments[0]?.rollNumber ?? 0,
      }));

      if (children.length === 0) {
        return {
          hasLinkedChildren: false,
          children: [],
          inbox: [],
          sent: [],
          unreadCount: 0,
        };
      }

      const [inboxRows, sentMessages] = await Promise.all([
        prisma.schoolMessageRecipient.findMany({
          where: {
            message: { direction: "STAFF_TO_GUARDIAN" },
            OR: [
              { recipientUserId: params.userId },
              { recipientEmail: normalizedEmail },
            ],
          },
          orderBy: { createdAt: "desc" },
          take: 80,
          include: {
            message: {
              include: {
                sender: { select: { name: true } },
                replyTo: { select: { id: true, subject: true } },
              },
            },
          },
        }),
        prisma.schoolMessage.findMany({
          where: {
            direction: "GUARDIAN_TO_STAFF",
            senderId: params.userId,
          },
          orderBy: { createdAt: "desc" },
          take: 50,
          include: {
            student: {
              select: {
                id: true,
                studentCode: true,
                fullName: true,
              },
            },
            recipients: {
              select: { isRead: true },
            },
            replies: {
              orderBy: { createdAt: "asc" },
              include: {
                sender: { select: { name: true } },
              },
            },
          },
        }),
      ]);

      const inbox = inboxRows.map((row) => ({
        recipientId: row.id,
        messageId: row.message.id,
        subject: row.message.subject,
        body: row.message.body,
        isUrgent: row.message.isUrgent,
        targetScope: row.message.targetScope,
        targetLabel: row.message.targetLabel,
        matchedStudentsNote: row.matchedStudentsNote,
        senderName: row.message.sender.name,
        isRead: row.isRead,
        readAt: row.readAt ? row.readAt.toISOString() : null,
        createdAt: row.message.createdAt.toISOString(),
        replyToSubject: row.message.replyTo?.subject ?? null,
      }));

      const sent = sentMessages.map((msg) => ({
        id: msg.id,
        subject: msg.subject,
        body: msg.body,
        isUrgent: msg.isUrgent,
        createdAt: msg.createdAt.toISOString(),
        studentName: msg.student
          ? `${msg.student.fullName} (${msg.student.studentCode})`
          : null,
        officeRead: msg.recipients.some((r) => r.isRead),
        replies: msg.replies.map((r) => ({
          id: r.id,
          senderName: r.sender.name,
          body: r.body,
          createdAt: r.createdAt.toISOString(),
        })),
      }));

      return {
        hasLinkedChildren: true,
        children,
        inbox,
        sent,
        unreadCount: inbox.filter((i) => !i.isRead).length,
      };
    },
  );
}
