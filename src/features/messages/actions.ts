"use server";

import { revalidatePath } from "next/cache";
import { getSchoolProfileInfo } from "@/features/students/queries";
import { requireAuth, requireRole } from "@/lib/auth/guards";
import { invalidateQueryCache } from "@/lib/cache/query-cache";
import { prisma } from "@/lib/db/prisma";
import { sendSchoolMessageEmail } from "@/lib/email";

export type MessageActionResult<T = undefined> =
  | { success: true; message?: string; data?: T }
  | { success: false; error: string };

interface DeduplicatedRecipient {
  email: string;
  userId: string | null;
  name: string;
  students: string[];
}

function getAppBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.BETTER_AUTH_URL?.trim() ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

function revalidateMessagingViews() {
  invalidateQueryCache("messages");
  revalidatePath("/notices");
  revalidatePath("/staff/messages");
  revalidatePath("/guardian/messages");
  revalidatePath("/staff", "layout");
  revalidatePath("/guardian", "layout");
}

export async function sendStaffMessageAction(input: {
  targetScope: "ALL_SCHOOL" | "CLASS" | "INDIVIDUAL";
  classIds?: string[];
  studentId?: string;
  directRecipientEmail?: string;
  directRecipientUserId?: string | null;
  directRecipientName?: string;
  replyToId?: string;
  subject: string;
  body: string;
  isUrgent?: boolean;
  sendEmailAlert?: boolean;
}): Promise<
  MessageActionResult<{
    recipientCount: number;
    emailSentCount: number;
    deduplicatedCount: number;
  }>
> {
  try {
    const session = await requireRole(["STAFF", "ADMIN"]);

    const subject = input.subject.trim();
    const body = input.body.trim();
    const isUrgent = Boolean(input.isUrgent);
    const sendEmailAlert = input.sendEmailAlert !== false;

    if (subject.length < 2) {
      return { success: false, error: "Please enter a message subject." };
    }
    if (body.length < 2) {
      return { success: false, error: "Please enter your message text." };
    }

    const dedupMap = new Map<string, DeduplicatedRecipient>();
    let totalMatchedStudentLinks = 0;
    let targetLabel = "All School Guardians";
    let contextStudentId: string | null = null;

    // Direct reply to a Guardian from Staff Inbox
    if (input.directRecipientEmail) {
      const email = input.directRecipientEmail.trim().toLowerCase();
      if (!email) {
        return { success: false, error: "Recipient email is missing." };
      }
      const userRecord =
        input.directRecipientUserId ||
        (
          await prisma.user.findUnique({
            where: { email },
            select: { id: true },
          })
        )?.id ||
        null;

      dedupMap.set(email, {
        email,
        userId: userRecord,
        name: input.directRecipientName?.trim() || "Guardian",
        students: [],
      });
      totalMatchedStudentLinks = 1;
      targetLabel = `${input.directRecipientName?.trim() || email} (${email})`;
      contextStudentId = input.studentId || null;
    } else {
      const currentYear =
        (await prisma.academicYear.findFirst({
          where: { isCurrent: true },
          select: { id: true },
        })) ??
        (await prisma.academicYear.findFirst({
          orderBy: { name: "desc" },
          select: { id: true },
        }));

      let classFilterIds: string[] = [];
      if (input.targetScope === "CLASS") {
        classFilterIds = (input.classIds ?? []).filter(Boolean);
        if (classFilterIds.length === 0) {
          return {
            success: false,
            error: "Please select at least one class.",
          };
        }
      } else if (input.targetScope === "INDIVIDUAL") {
        if (!input.studentId) {
          return {
            success: false,
            error: "Please select a student to message their guardian.",
          };
        }
        contextStudentId = input.studentId;
      }

      const students = await prisma.student.findMany({
        where: {
          status: "ACTIVE",
          ...(input.targetScope === "INDIVIDUAL" && input.studentId
            ? { id: input.studentId }
            : {}),
          ...(input.targetScope === "CLASS"
            ? {
                enrollments: {
                  some: {
                    classId: { in: classFilterIds },
                    ...(currentYear ? { academicYearId: currentYear.id } : {}),
                  },
                },
              }
            : {}),
        },
        include: {
          enrollments: {
            where: currentYear ? { academicYearId: currentYear.id } : undefined,
            orderBy: { academicYear: { name: "desc" } },
            take: 1,
            include: { class: { select: { id: true, name: true } } },
          },
          guardians: {
            include: {
              guardian: {
                include: {
                  user: { select: { id: true, name: true, email: true } },
                },
              },
            },
          },
        },
      });

      if (input.targetScope === "CLASS") {
        const selectedClasses = await prisma.schoolClass.findMany({
          where: { id: { in: classFilterIds } },
          orderBy: { displayOrder: "asc" },
          select: { name: true },
        });
        targetLabel = selectedClasses.map((c) => c.name).join(", ");
      } else if (input.targetScope === "INDIVIDUAL") {
        const targetStudent = students[0];
        if (!targetStudent) {
          return { success: false, error: "Selected student not found." };
        }
        const clsName = targetStudent.enrollments[0]?.class.name;
        targetLabel = clsName
          ? `${targetStudent.fullName} (${targetStudent.studentCode} • ${clsName})`
          : `${targetStudent.fullName} (${targetStudent.studentCode})`;
      }

      // Deduplicate by normalized guardian email so a guardian with 2+ children gets ONLY ONE notification & email!
      const emailsWithoutUserId: string[] = [];

      for (const student of students) {
        const clsName = student.enrollments[0]?.class.name ?? "";
        const studentTag = clsName
          ? `${student.fullName} (${clsName})`
          : student.fullName;

        for (const link of student.guardians) {
          const rawEmail =
            link.guardian.user?.email ?? link.guardian.email ?? "";
          const email = rawEmail.trim().toLowerCase();
          if (!email) continue;

          totalMatchedStudentLinks += 1;
          const existing = dedupMap.get(email);
          const resolvedUserId =
            link.guardian.user?.id ?? link.guardian.userId ?? null;
          const resolvedName =
            link.guardian.user?.name || link.guardian.fullName || "Guardian";

          if (existing) {
            if (!existing.userId && resolvedUserId) {
              existing.userId = resolvedUserId;
            }
            if (!existing.students.includes(studentTag)) {
              existing.students.push(studentTag);
            }
          } else {
            if (!resolvedUserId) {
              emailsWithoutUserId.push(email);
            }
            dedupMap.set(email, {
              email,
              userId: resolvedUserId,
              name: resolvedName,
              students: [studentTag],
            });
          }
        }
      }

      // Resolve any registered User accounts matching guardian emails that aren't linked yet
      if (emailsWithoutUserId.length > 0) {
        const matchedUsers = await prisma.user.findMany({
          where: { email: { in: emailsWithoutUserId } },
          select: { id: true, email: true, name: true },
        });
        for (const u of matchedUsers) {
          const entry = dedupMap.get(u.email.toLowerCase());
          if (entry && !entry.userId) {
            entry.userId = u.id;
            if (u.name) entry.name = u.name;
          }
        }
      }
    }

    const recipients = Array.from(dedupMap.values());
    if (recipients.length === 0) {
      return {
        success: false,
        error:
          "No guardian email addresses found for the selected target. Add guardian email addresses on student profiles first.",
      };
    }

    const createdMessage = await prisma.schoolMessage.create({
      data: {
        direction: "STAFF_TO_GUARDIAN",
        targetScope: input.targetScope,
        targetLabel,
        subject,
        body,
        isUrgent,
        sendEmailAlert,
        senderId: session.user.id,
        studentId: contextStudentId,
        replyToId: input.replyToId || null,
        recipients: {
          create: recipients.map((r) => ({
            recipientUserId: r.userId,
            recipientEmail: r.email,
            recipientName: r.name,
            matchedStudentsNote:
              r.students.length > 0 ? r.students.join(", ") : null,
          })),
        },
      },
      include: {
        recipients: {
          select: {
            id: true,
            recipientEmail: true,
            recipientName: true,
            matchedStudentsNote: true,
          },
        },
      },
    });

    // If this was a reply to a guardian's message, mark that incoming message read for staff
    if (input.replyToId) {
      await prisma.schoolMessageRecipient.updateMany({
        where: {
          messageId: input.replyToId,
          OR: [
            { recipientUserId: session.user.id },
            { recipientEmail: session.user.email.trim().toLowerCase() },
          ],
          isRead: false,
        },
        data: { isRead: true, readAt: new Date() },
      });
    }

    // Send deduplicated Email alerts gracefully (one email per unique guardian!)
    let emailSentCount = 0;
    if (sendEmailAlert) {
      const schoolProfile = await getSchoolProfileInfo();
      const portalUrl = `${getAppBaseUrl()}/guardian/messages`;

      const results = await Promise.allSettled(
        createdMessage.recipients.map(async (rec) => {
          const res = await sendSchoolMessageEmail({
            to: rec.recipientEmail,
            recipientName: rec.recipientName,
            senderName: session.user.name || "School Office",
            schoolName: schoolProfile.name,
            subject,
            body,
            isUrgent,
            contextNote: rec.matchedStudentsNote || targetLabel,
            portalUrl,
          });
          if (res.delivered) {
            await prisma.schoolMessageRecipient.update({
              where: { id: rec.id },
              data: { emailSent: true },
            });
            return true;
          }
          return false;
        }),
      );

      emailSentCount = results.filter(
        (r) => r.status === "fulfilled" && r.value === true,
      ).length;
    }

    const deduplicatedCount = Math.max(
      0,
      totalMatchedStudentLinks - recipients.length,
    );

    revalidateMessagingViews();

    return {
      success: true,
      message: sendEmailAlert
        ? `Message sent to ${recipients.length} unique guardian(s) (${emailSentCount} email alert(s) delivered).`
        : `Portal notification sent to ${recipients.length} unique guardian(s).`,
      data: {
        recipientCount: recipients.length,
        emailSentCount,
        deduplicatedCount,
      },
    };
  } catch (error) {
    console.error("[sendStaffMessageAction]", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to send message.",
    };
  }
}

export async function sendGuardianMessageAction(input: {
  studentId?: string;
  subject: string;
  body: string;
  isUrgent?: boolean;
}): Promise<MessageActionResult> {
  try {
    const session = await requireRole(["GUARDIAN"]);

    const subject = input.subject.trim();
    const body = input.body.trim();
    const isUrgent = Boolean(input.isUrgent);

    if (subject.length < 2) {
      return { success: false, error: "Please enter a subject." };
    }
    if (body.length < 2) {
      return { success: false, error: "Please enter your message." };
    }

    // Verify Guardian actually has linked children (strict boundary)
    const links = await prisma.guardianStudent.findMany({
      where: { guardian: { userId: session.user.id } },
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            studentCode: true,
          },
        },
      },
    });

    if (links.length === 0) {
      return {
        success: false,
        error:
          "Only linked guardians can message the School Office. Ask the school to link your email to your child's profile.",
      };
    }

    let validStudentId: string | null = null;
    let studentNote: string | null = null;

    if (input.studentId) {
      const matched = links.find((l) => l.student.id === input.studentId);
      if (!matched) {
        return {
          success: false,
          error: "Selected student is not linked to your Guardian account.",
        };
      }
      validStudentId = matched.student.id;
      studentNote = `${matched.student.fullName} (${matched.student.studentCode})`;
    } else if (links.length === 1) {
      validStudentId = links[0]!.student.id;
      studentNote = `${links[0]!.student.fullName} (${links[0]!.student.studentCode})`;
    }

    // Guardian can ONLY message School Office Staff (never other guardians!)
    let officeRecipients = await prisma.user.findMany({
      where: { role: "STAFF", OR: [{ banned: false }, { banned: null }] },
      select: { id: true, name: true, email: true },
    });

    // Fallback to ADMIN if no STAFF accounts exist yet
    if (officeRecipients.length === 0) {
      officeRecipients = await prisma.user.findMany({
        where: { role: "ADMIN", OR: [{ banned: false }, { banned: null }] },
        select: { id: true, name: true, email: true },
      });
    }

    if (officeRecipients.length === 0) {
      return {
        success: false,
        error: "No School Office staff accounts are available right now.",
      };
    }

    // Deduplicate office recipients by lowercase email
    const uniqueOffice = new Map<
      string,
      { id: string; name: string; email: string }
    >();
    for (const u of officeRecipients) {
      const email = u.email.trim().toLowerCase();
      if (!uniqueOffice.has(email)) {
        uniqueOffice.set(email, { id: u.id, name: u.name, email });
      }
    }

    const recipientsList = Array.from(uniqueOffice.values());

    await prisma.schoolMessage.create({
      data: {
        direction: "GUARDIAN_TO_STAFF",
        targetScope: "SCHOOL_OFFICE",
        targetLabel: "School Office",
        subject,
        body,
        isUrgent,
        sendEmailAlert: false,
        senderId: session.user.id,
        studentId: validStudentId,
        recipients: {
          create: recipientsList.map((u) => ({
            recipientUserId: u.id,
            recipientEmail: u.email,
            recipientName: u.name || "Office Staff",
            matchedStudentsNote: studentNote,
          })),
        },
      },
    });

    revalidateMessagingViews();

    return {
      success: true,
      message: "Your message has been sent to the School Office.",
    };
  } catch (error) {
    console.error("[sendGuardianMessageAction]", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to send message.",
    };
  }
}

export async function markMessageReadAction(
  recipientId: string,
): Promise<MessageActionResult> {
  try {
    const session = await requireAuth();
    const normalizedEmail = session.user.email.trim().toLowerCase();

    const updated = await prisma.schoolMessageRecipient.updateMany({
      where: {
        id: recipientId,
        isRead: false,
        OR: [
          { recipientUserId: session.user.id },
          { recipientEmail: normalizedEmail },
        ],
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    if (updated.count > 0) {
      revalidateMessagingViews();
    }

    return { success: true };
  } catch (error) {
    console.error("[markMessageReadAction]", error);
    return { success: false, error: "Failed to mark message as read." };
  }
}

export async function markAllMessagesReadAction(): Promise<MessageActionResult> {
  try {
    const session = await requireAuth();
    const normalizedEmail = session.user.email.trim().toLowerCase();
    const expectedDirection =
      session.user.role === "GUARDIAN"
        ? "STAFF_TO_GUARDIAN"
        : "GUARDIAN_TO_STAFF";

    await prisma.schoolMessageRecipient.updateMany({
      where: {
        isRead: false,
        message: { direction: expectedDirection },
        OR: [
          { recipientUserId: session.user.id },
          { recipientEmail: normalizedEmail },
        ],
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    revalidateMessagingViews();
    return { success: true, message: "All messages marked as read." };
  } catch (error) {
    console.error("[markAllMessagesReadAction]", error);
    return { success: false, error: "Failed to update messages." };
  }
}
