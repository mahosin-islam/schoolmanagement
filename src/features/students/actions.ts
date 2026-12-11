"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { invalidateQueryCache } from "@/lib/cache/query-cache";
import { prisma } from "@/lib/db/prisma";
import type { ActionResult } from "@/types/action";
import type { Gender, StudentStatus } from "../../../prisma/generated/client/client";
import { formatStudentCode } from "./queries";

function sanitizePhotoUrl(raw?: string | null): string | null {
  const value = raw?.trim();
  if (!value) return null;
  if (value.startsWith("https://res.cloudinary.com/")) {
    return value;
  }
  return null;
}

export interface AdmitStudentInput {
  fullName: string;
  photoUrl?: string | null;
  academicYearId: string;
  classId: string;
  rollNumber?: number | null;
  gender?: Gender | "";
  dateOfBirth?: string;
  bloodGroup?: string;
  presentAddress?: string;
  fatherName?: string;
  fatherPhone?: string;
  motherName?: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail?: string;
  guardianRelation?: string;
}

export async function admitStudentAction(
  input: AdmitStudentInput,
): Promise<ActionResult<{ id: string; studentCode: string; rollNumber: number }>> {
  try {
    await requireAdmin();

    const fullName = input.fullName.trim();
    const guardianName = input.guardianName.trim();
    const guardianPhone = input.guardianPhone.trim();
    const guardianEmail = input.guardianEmail?.trim().toLowerCase() || null;

    if (fullName.length < 2) {
      return {
        success: false,
        error: "Student full name is required.",
        code: "VALIDATION_ERROR",
      };
    }

    if (!input.academicYearId || !input.classId) {
      return {
        success: false,
        error: "Academic year and class are required.",
        code: "VALIDATION_ERROR",
      };
    }

    if (guardianName.length < 2 || guardianPhone.length < 6) {
      return {
        success: false,
        error: "Guardian name and phone number are required.",
        code: "VALIDATION_ERROR",
      };
    }

    const result = await prisma.$transaction(async (tx) => {
      const profile = await tx.schoolProfile.findFirst({
        select: { studentIdPrefix: true },
      });
      const prefix = profile?.studentIdPrefix || "SM";

      const defaultSection = await tx.section.findFirst({
        where: { classId: input.classId, isActive: true },
        orderBy: { name: "asc" },
        select: { id: true },
      });

      let assignedRoll = input.rollNumber ?? null;
      if (!assignedRoll || assignedRoll < 1) {
        const maxRoll = await tx.studentEnrollment.aggregate({
          where: {
            academicYearId: input.academicYearId,
            classId: input.classId,
          },
          _max: { rollNumber: true },
        });
        assignedRoll = (maxRoll._max.rollNumber ?? 0) + 1;
      }

      // Create student first so PostgreSQL atomically assigns the global sequential studentSerial,
      // then format permanent studentCode (e.g. SM-0001, SM-0002...) inside the same transaction.
      const tempCode = `TEMP-${crypto.randomUUID()}`;
      const createdStudent = await tx.student.create({
        data: {
          studentCode: tempCode,
          fullName,
          photoUrl: sanitizePhotoUrl(input.photoUrl),
          gender: input.gender ? input.gender : null,
          dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
          bloodGroup: input.bloodGroup?.trim() || null,
          presentAddress: input.presentAddress?.trim() || null,
          fatherName: input.fatherName?.trim() || null,
          fatherPhone: input.fatherPhone?.trim() || null,
          motherName: input.motherName?.trim() || null,
          emergencyContact: guardianPhone,
          status: "ACTIVE",
        },
        select: { id: true, studentSerial: true },
      });

      const finalStudentCode = formatStudentCode(
        prefix,
        createdStudent.studentSerial,
      );

      await tx.student.update({
        where: { id: createdStudent.id },
        data: { studentCode: finalStudentCode },
      });

      // Resolve or create Guardian record (and auto-link registered GUARDIAN user if email matches)
      let matchedUserId: string | null = null;
      if (guardianEmail) {
        const matchedUser = await tx.user.findFirst({
          where: {
            email: { equals: guardianEmail, mode: "insensitive" },
            role: "GUARDIAN",
          },
          select: { id: true },
        });
        matchedUserId = matchedUser?.id ?? null;
      }

      let guardian =
        (matchedUserId
          ? await tx.guardian.findUnique({ where: { userId: matchedUserId } })
          : null) ??
        (guardianEmail
          ? await tx.guardian.findFirst({
              where: { email: { equals: guardianEmail, mode: "insensitive" } },
            })
          : null) ??
        (await tx.guardian.findFirst({
          where: { phone: guardianPhone, fullName: guardianName },
        }));

      if (!guardian) {
        guardian = await tx.guardian.create({
          data: {
            userId: matchedUserId,
            fullName: guardianName,
            phone: guardianPhone,
            email: guardianEmail,
            address: input.presentAddress?.trim() || null,
          },
        });
      } else if (matchedUserId && !guardian.userId) {
        guardian = await tx.guardian.update({
          where: { id: guardian.id },
          data: { userId: matchedUserId },
        });
      }

      await tx.guardianStudent.create({
        data: {
          guardianId: guardian.id,
          studentId: createdStudent.id,
          relationship: input.guardianRelation?.trim() || "Guardian",
          isPrimary: true,
        },
      });

      await tx.studentEnrollment.create({
        data: {
          studentId: createdStudent.id,
          academicYearId: input.academicYearId,
          classId: input.classId,
          sectionId: defaultSection?.id ?? null,
          rollNumber: assignedRoll,
          status: "ACTIVE",
        },
      });

      return {
        id: createdStudent.id,
        studentCode: finalStudentCode,
        rollNumber: assignedRoll,
      };
    });

    revalidatePath("/admin");
    revalidatePath("/admin/students");
    revalidatePath("/admin/students/new");
    invalidateQueryCache("students", "finance", "examinations");
    revalidatePath("/staff/students");
    revalidatePath("/guardian/children");

    return {
      success: true,
      data: result,
      message: `Student admitted with ID ${result.studentCode} (Roll #${result.rollNumber}).`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        success: false,
        error: error.message,
        code: error.code === "UNAUTHORIZED" ? "UNAUTHORIZED" : "FORBIDDEN",
      };
    }

    return {
      success: false,
      error: "Could not complete student admission. Please check all fields.",
      code: "INTERNAL_ERROR",
    };
  }
}

export async function updateStudentStatusAction(input: {
  studentId: string;
  status: StudentStatus;
}): Promise<ActionResult> {
  try {
    await requireAdmin();

    const validStatuses: StudentStatus[] = [
      "ACTIVE",
      "INACTIVE",
      "GRADUATED",
      "TRANSFERRED",
      "WITHDRAWN",
    ];
    if (!validStatuses.includes(input.status)) {
      return {
        success: false,
        error: "Invalid student status.",
        code: "VALIDATION_ERROR",
      };
    }

    await prisma.student.update({
      where: { id: input.studentId },
      data: { status: input.status },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/students");
    revalidatePath(`/admin/students/${input.studentId}`);
    invalidateQueryCache("students", "finance", "examinations");
    revalidatePath("/staff/students");
    revalidatePath("/guardian/children");

    return {
      success: true,
      data: undefined,
      message: `Student status updated to ${input.status}.`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Could not update student status.",
      code: "INTERNAL_ERROR",
    };
  }
}

export interface UpdateStudentProfileInput {
  studentId: string;
  fullName: string;
  photoUrl?: string | null;
  gender?: Gender | "";
  dateOfBirth?: string;
  bloodGroup?: string;
  presentAddress?: string;
  fatherName?: string;
  fatherPhone?: string;
  motherName?: string;
  status: StudentStatus;
  enrollmentId?: string;
  classId?: string;
  rollNumber?: number | null;
}

export async function updateStudentProfileAction(
  input: UpdateStudentProfileInput,
): Promise<ActionResult> {
  try {
    await requireAdmin();

    const fullName = input.fullName.trim();
    if (fullName.length < 2) {
      return {
        success: false,
        error: "Student full name is required.",
        code: "VALIDATION_ERROR",
      };
    }

    const validStatuses: StudentStatus[] = [
      "ACTIVE",
      "INACTIVE",
      "GRADUATED",
      "TRANSFERRED",
      "WITHDRAWN",
    ];
    if (!validStatuses.includes(input.status)) {
      return {
        success: false,
        error: "Invalid student status.",
        code: "VALIDATION_ERROR",
      };
    }

    if (
      input.rollNumber !== undefined &&
      input.rollNumber !== null &&
      (!Number.isInteger(input.rollNumber) || input.rollNumber < 1)
    ) {
      return {
        success: false,
        error: "Roll number must be a positive whole number.",
        code: "VALIDATION_ERROR",
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.student.update({
        where: { id: input.studentId },
        data: {
          fullName,
          photoUrl: sanitizePhotoUrl(input.photoUrl),
          gender: input.gender ? input.gender : null,
          dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
          bloodGroup: input.bloodGroup?.trim() || null,
          presentAddress: input.presentAddress?.trim() || null,
          fatherName: input.fatherName?.trim() || null,
          fatherPhone: input.fatherPhone?.trim() || null,
          motherName: input.motherName?.trim() || null,
          status: input.status,
        },
      });

      if (input.enrollmentId && (input.classId || input.rollNumber)) {
        const existingEnrollment = await tx.studentEnrollment.findFirst({
          where: {
            id: input.enrollmentId,
            studentId: input.studentId,
          },
          select: { id: true, classId: true, rollNumber: true },
        });

        if (existingEnrollment) {
          let nextSectionId: string | undefined;
          if (input.classId && input.classId !== existingEnrollment.classId) {
            const defaultSection = await tx.section.findFirst({
              where: { classId: input.classId, isActive: true },
              orderBy: { name: "asc" },
              select: { id: true },
            });
            nextSectionId = defaultSection?.id;
          }

          await tx.studentEnrollment.update({
            where: { id: existingEnrollment.id },
            data: {
              ...(input.classId ? { classId: input.classId } : {}),
              ...(nextSectionId !== undefined
                ? { sectionId: nextSectionId }
                : {}),
              ...(input.rollNumber ? { rollNumber: input.rollNumber } : {}),
            },
          });
        }
      }
    });

    revalidatePath("/admin");
    revalidatePath("/admin/students");
    revalidatePath(`/admin/students/${input.studentId}`);
    invalidateQueryCache("students", "finance", "examinations");
    revalidatePath("/staff/students");
    revalidatePath("/guardian/children");

    return {
      success: true,
      data: undefined,
      message: "Student profile updated successfully.",
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Could not update student profile. Please try again.",
      code: "INTERNAL_ERROR",
    };
  }
}

export async function linkGuardianEmailToStudentAction(input: {
  studentId: string;
  guardianEmail: string;
}): Promise<ActionResult> {
  try {
    await requireAdmin();

    const email = input.guardianEmail.trim().toLowerCase();
    if (!email.includes("@")) {
      return {
        success: false,
        error: "Please enter a valid Guardian email address.",
        code: "VALIDATION_ERROR",
      };
    }

    const user = await prisma.user.findFirst({
      where: {
        email: { equals: email, mode: "insensitive" },
        role: "GUARDIAN",
      },
      select: { id: true, name: true, email: true },
    });

    if (!user) {
      return {
        success: false,
        error: "No registered GUARDIAN user found with this email.",
        code: "NOT_FOUND",
      };
    }

    await prisma.$transaction(async (tx) => {
      let guardian = await tx.guardian.findUnique({
        where: { userId: user.id },
      });

      if (!guardian) {
        guardian = await tx.guardian.create({
          data: {
            userId: user.id,
            fullName: user.name,
            phone: "N/A",
            email: user.email,
          },
        });
      }

      await tx.guardianStudent.upsert({
        where: {
          guardianId_studentId: {
            guardianId: guardian.id,
            studentId: input.studentId,
          },
        },
        update: {},
        create: {
          guardianId: guardian.id,
          studentId: input.studentId,
          relationship: "Guardian",
          isPrimary: false,
        },
      });
    });

    invalidateQueryCache("students", "finance", "examinations");
    revalidatePath(`/admin/students/${input.studentId}`);
    revalidatePath("/guardian");
    revalidatePath("/guardian/children");
    revalidatePath("/guardian/fees");
    revalidatePath("/guardian/results");

    return {
      success: true,
      data: undefined,
      message: `Linked Guardian account (${email}) to student.`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Could not link Guardian account.",
      code: "INTERNAL_ERROR",
    };
  }
}

export async function promoteStudentsAction(input: {
  enrollmentIds: string[];
  mode: "PROMOTE" | "GRADUATE";
  targetAcademicYearId?: string;
  targetClassId?: string;
}): Promise<ActionResult<{ processedCount: number }>> {
  try {
    await requireAdmin();

    if (input.enrollmentIds.length === 0) {
      return {
        success: false,
        error: "Select at least one student.",
        code: "VALIDATION_ERROR",
      };
    }

    if (
      input.mode === "PROMOTE" &&
      (!input.targetAcademicYearId || !input.targetClassId)
    ) {
      return {
        success: false,
        error: "Select target academic year and target class for promotion.",
        code: "VALIDATION_ERROR",
      };
    }

    const processedCount = await prisma.$transaction(async (tx) => {
      const enrollments = await tx.studentEnrollment.findMany({
        where: {
          id: { in: input.enrollmentIds },
          status: "ACTIVE",
        },
        orderBy: { rollNumber: "asc" },
      });

      if (enrollments.length === 0) {
        return 0;
      }

      if (input.mode === "GRADUATE") {
        await tx.studentEnrollment.updateMany({
          where: { id: { in: enrollments.map((e) => e.id) } },
          data: { status: "GRADUATED" },
        });
        await tx.student.updateMany({
          where: { id: { in: enrollments.map((e) => e.studentId) } },
          data: { status: "GRADUATED" },
        });
        return enrollments.length;
      }

      const targetYearId = input.targetAcademicYearId as string;
      const targetClassId = input.targetClassId as string;

      const defaultSection = await tx.section.findFirst({
        where: { classId: targetClassId, isActive: true },
        orderBy: { name: "asc" },
        select: { id: true },
      });

      const maxRollAgg = await tx.studentEnrollment.aggregate({
        where: {
          academicYearId: targetYearId,
          classId: targetClassId,
        },
        _max: { rollNumber: true },
      });
      let nextRoll = (maxRollAgg._max.rollNumber ?? 0) + 1;

      let count = 0;
      for (const enrollment of enrollments) {
        const alreadyEnrolled = await tx.studentEnrollment.findUnique({
          where: {
            studentId_academicYearId: {
              studentId: enrollment.studentId,
              academicYearId: targetYearId,
            },
          },
          select: { id: true },
        });

        if (alreadyEnrolled) {
          continue;
        }

        await tx.studentEnrollment.update({
          where: { id: enrollment.id },
          data: { status: "PROMOTED" },
        });

        await tx.studentEnrollment.create({
          data: {
            studentId: enrollment.studentId,
            academicYearId: targetYearId,
            classId: targetClassId,
            sectionId: defaultSection?.id ?? null,
            rollNumber: nextRoll++,
            status: "ACTIVE",
            promotedFromId: enrollment.id,
          },
        });
        count++;
      }

      return count;
    });

    revalidatePath("/admin");
    revalidatePath("/admin/students");
    revalidatePath("/admin/students/promote");
    invalidateQueryCache("students", "finance", "examinations");
    revalidatePath("/staff/students");
    revalidatePath("/guardian/children");

    return {
      success: true,
      data: { processedCount },
      message:
        input.mode === "GRADUATE"
          ? `${processedCount} student(s) marked as GRADUATED (all records preserved).`
          : `${processedCount} student(s) promoted while keeping their permanent Student IDs.`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Could not process promotion. Please try again.",
      code: "INTERNAL_ERROR",
    };
  }
}
