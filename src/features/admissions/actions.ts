"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { formatStudentCode } from "@/features/students/queries";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { invalidateQueryCache } from "@/lib/cache/query-cache";
import { prisma } from "@/lib/db/prisma";
import type { ActionResult } from "@/types/action";
import type { Gender } from "../../../prisma/generated/client/client";

function sanitizePhotoUrl(raw?: string | null): string | null {
  const value = raw?.trim();
  if (!value) return null;
  if (value.startsWith("https://res.cloudinary.com/")) {
    return value;
  }
  return null;
}

function formatApplicationNo(serial: number): string {
  return `APP-${String(serial).padStart(4, "0")}`;
}

export interface SubmitPublicAdmissionInput {
  fullName: string;
  photoUrl?: string | null;
  academicYearId: string;
  classId: string;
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
  website?: string;
}

function isValidPhoneNumber(phone: string): boolean {
  const cleaned = phone.replace(/[\s-]/g, "");
  return /^\+?[0-9]{10,15}$/.test(cleaned);
}

export async function submitPublicAdmissionAction(
  input: SubmitPublicAdmissionInput,
): Promise<ActionResult<{ id: string; applicationNo: string }>> {
  try {
    // Simple honeypot check for automated spam bots
    if (input.website && input.website.trim().length > 0) {
      return {
        success: false,
        error: "Unable to process submission.",
        code: "VALIDATION_ERROR",
      };
    }

    const fullName = input.fullName.trim();
    const guardianName = input.guardianName.trim();
    const guardianPhone = input.guardianPhone.trim();
    const guardianEmail = input.guardianEmail?.trim().toLowerCase() || null;

    const fieldErrors: Record<string, string> = {};

    if (fullName.length < 2) {
      fieldErrors.fullName = "Student full name is required.";
    }

    if (!input.academicYearId || !input.classId) {
      fieldErrors.classId = "Academic year and class are required.";
    }

    if (guardianName.length < 2) {
      fieldErrors.guardianName = "Guardian name is required.";
    }

    if (!isValidPhoneNumber(guardianPhone)) {
      fieldErrors.guardianPhone =
        "Please enter a valid phone number (e.g. 01XXXXXXXXX).";
    }

    if (guardianEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guardianEmail)) {
      fieldErrors.guardianEmail = "Please enter a valid email address.";
    }

    if (Object.keys(fieldErrors).length > 0) {
      return {
        success: false,
        error: "Please fix the highlighted fields.",
        code: "VALIDATION_ERROR",
        fieldErrors,
      };
    }

    const [yearExists, classExists] = await Promise.all([
      prisma.academicYear.findFirst({
        where: { id: input.academicYearId, isArchived: false },
        select: { id: true },
      }),
      prisma.schoolClass.findFirst({
        where: { id: input.classId, isActive: true },
        select: { id: true },
      }),
    ]);

    if (!yearExists || !classExists) {
      return {
        success: false,
        error: "Selected academic year or class is no longer active.",
        code: "VALIDATION_ERROR",
      };
    }

    const photoUrl = sanitizePhotoUrl(input.photoUrl);

    const created = await prisma.$transaction(async (tx) => {
      const tempNo = `TEMP-${crypto.randomUUID()}`;
      const record = await tx.admissionApplication.create({
        data: {
          applicationNo: tempNo,
          fullName,
          photoUrl,
          gender: input.gender ? input.gender : null,
          dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
          bloodGroup: input.bloodGroup?.trim() || null,
          presentAddress: input.presentAddress?.trim() || null,
          fatherName: input.fatherName?.trim() || null,
          fatherPhone: input.fatherPhone?.trim() || null,
          motherName: input.motherName?.trim() || null,
          guardianName,
          guardianPhone,
          guardianEmail,
          guardianRelation: input.guardianRelation?.trim() || "Guardian",
          academicYearId: input.academicYearId,
          classId: input.classId,
          status: "PENDING",
        },
        select: { id: true, applicationSerial: true },
      });

      const finalNo = formatApplicationNo(record.applicationSerial);
      await tx.admissionApplication.update({
        where: { id: record.id },
        data: { applicationNo: finalNo },
      });

      return { id: record.id, applicationNo: finalNo };
    });

    revalidatePath("/admin");
    invalidateQueryCache("admissions", "students", "finance", "examinations");
    revalidatePath("/admin/admissions");

    return {
      success: true,
      data: created,
      message: `Application ${created.applicationNo} submitted successfully.`,
    };
  } catch {
    return {
      success: false,
      error: "Could not submit your admission application. Please try again.",
      code: "INTERNAL_ERROR",
    };
  }
}

export async function approveAdmissionApplicationAction(input: {
  applicationId: string;
  academicYearId?: string;
  classId?: string;
  rollNumber?: number | null;
}): Promise<ActionResult<{ studentId: string; studentCode: string; rollNumber: number }>> {
  try {
    const adminCtx = await requireAdmin();

    const result = await prisma.$transaction(async (tx) => {
      const app = await tx.admissionApplication.findUnique({
        where: { id: input.applicationId },
      });

      if (!app) {
        throw new Error("APPLICATION_NOT_FOUND");
      }

      if (app.status !== "PENDING") {
        throw new Error("APPLICATION_ALREADY_REVIEWED");
      }

      const targetYearId = input.academicYearId || app.academicYearId;
      const targetClassId = input.classId || app.classId;

      const profile = await tx.schoolProfile.findFirst({
        select: { studentIdPrefix: true },
      });
      const prefix = profile?.studentIdPrefix || "SM";

      const defaultSection = await tx.section.findFirst({
        where: { classId: targetClassId, isActive: true },
        orderBy: { name: "asc" },
        select: { id: true },
      });

      let assignedRoll = input.rollNumber ?? null;
      if (!assignedRoll || assignedRoll < 1) {
        const maxRoll = await tx.studentEnrollment.aggregate({
          where: {
            academicYearId: targetYearId,
            classId: targetClassId,
          },
          _max: { rollNumber: true },
        });
        assignedRoll = (maxRoll._max.rollNumber ?? 0) + 1;
      }

      // Generate permanent sequential Student ID only on approval!
      const tempCode = `TEMP-${crypto.randomUUID()}`;
      const createdStudent = await tx.student.create({
        data: {
          studentCode: tempCode,
          fullName: app.fullName,
          photoUrl: app.photoUrl,
          gender: app.gender,
          dateOfBirth: app.dateOfBirth,
          bloodGroup: app.bloodGroup,
          presentAddress: app.presentAddress,
          fatherName: app.fatherName,
          fatherPhone: app.fatherPhone,
          motherName: app.motherName,
          emergencyContact: app.guardianPhone,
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

      // Resolve or create Guardian record + auto-link registered GUARDIAN user if email matches
      const guardianEmail = app.guardianEmail?.trim().toLowerCase() || null;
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
          where: { phone: app.guardianPhone, fullName: app.guardianName },
        }));

      if (!guardian) {
        guardian = await tx.guardian.create({
          data: {
            userId: matchedUserId,
            fullName: app.guardianName,
            phone: app.guardianPhone,
            email: guardianEmail,
            address: app.presentAddress,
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
          relationship: app.guardianRelation || "Guardian",
          isPrimary: true,
        },
      });

      await tx.studentEnrollment.create({
        data: {
          studentId: createdStudent.id,
          academicYearId: targetYearId,
          classId: targetClassId,
          sectionId: defaultSection?.id ?? null,
          rollNumber: assignedRoll,
          status: "ACTIVE",
        },
      });

      await tx.admissionApplication.update({
        where: { id: app.id },
        data: {
          academicYearId: targetYearId,
          classId: targetClassId,
          status: "APPROVED",
          reviewedById: adminCtx.user.id,
          reviewedAt: new Date(),
          approvedStudentId: createdStudent.id,
        },
      });

      return {
        studentId: createdStudent.id,
        studentCode: finalStudentCode,
        rollNumber: assignedRoll,
      };
    });

    revalidatePath("/admin");
    invalidateQueryCache("admissions", "students", "finance", "examinations");
    revalidatePath("/admin/admissions");
    revalidatePath("/admin/students");
    revalidatePath("/admin/students/new");
    revalidatePath("/staff/students");
    revalidatePath("/guardian/children");

    return {
      success: true,
      data: result,
      message: `Approved! Assigned permanent Student ID ${result.studentCode} (Roll #${result.rollNumber}).`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        success: false,
        error: error.message,
        code: error.code === "UNAUTHORIZED" ? "UNAUTHORIZED" : "FORBIDDEN",
      };
    }
    if (error instanceof Error) {
      if (error.message === "APPLICATION_NOT_FOUND") {
        return {
          success: false,
          error: "Application not found.",
          code: "NOT_FOUND",
        };
      }
      if (error.message === "APPLICATION_ALREADY_REVIEWED") {
        return {
          success: false,
          error: "This application has already been reviewed.",
          code: "CONFLICT",
        };
      }
    }
    return {
      success: false,
      error: "Could not approve admission application.",
      code: "INTERNAL_ERROR",
    };
  }
}

export async function rejectAdmissionApplicationAction(input: {
  applicationId: string;
  reviewNote?: string;
}): Promise<ActionResult> {
  try {
    const adminCtx = await requireAdmin();

    const app = await prisma.admissionApplication.findUnique({
      where: { id: input.applicationId },
      select: { id: true, status: true },
    });

    if (!app) {
      return {
        success: false,
        error: "Application not found.",
        code: "NOT_FOUND",
      };
    }

    if (app.status !== "PENDING") {
      return {
        success: false,
        error: "This application has already been reviewed.",
        code: "CONFLICT",
      };
    }

    await prisma.admissionApplication.update({
      where: { id: app.id },
      data: {
        status: "REJECTED",
        reviewNote: input.reviewNote?.trim() || null,
        reviewedById: adminCtx.user.id,
        reviewedAt: new Date(),
      },
    });

    revalidatePath("/admin");
    invalidateQueryCache("admissions", "students", "finance", "examinations");
    revalidatePath("/admin/admissions");

    return {
      success: true,
      data: undefined,
      message: "Application rejected. No Student ID was consumed.",
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Could not reject admission application.",
      code: "INTERNAL_ERROR",
    };
  }
}
