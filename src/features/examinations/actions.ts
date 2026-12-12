"use server";

import { revalidatePath } from "next/cache";
import { AuthError, requireAdmin, requireStaffOrAdmin } from "@/lib/auth/guards";
import { invalidateQueryCache } from "@/lib/cache/query-cache";
import { prisma } from "@/lib/db/prisma";
import type { ActionResult } from "@/types/action";
import type { ExamStatus } from "../../../prisma/generated/client/client";

function revalidateExamPaths() {
  invalidateQueryCache("examinations");
  revalidatePath("/notices");
  revalidatePath("/academics");
  revalidatePath("/staff");
  revalidatePath("/staff/marks");
  revalidatePath("/admin");
  revalidatePath("/admin/results");
  revalidatePath("/guardian");
  revalidatePath("/guardian/results");
}

export async function createExaminationAction(input: {
  academicYearId: string;
  name: string;
  code: string;
}): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();

    const name = input.name.trim();
    const code = input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");

    if (!input.academicYearId || name.length < 2 || code.length < 2) {
      return {
        success: false,
        error: "Academic year, exam name, and short code are required.",
        code: "VALIDATION_ERROR",
      };
    }

    const created = await prisma.examination.create({
      data: {
        academicYearId: input.academicYearId,
        name,
        code,
        status: "ACTIVE",
      },
      select: { id: true },
    });

    revalidateExamPaths();

    return {
      success: true,
      data: created,
      message: `Examination "${name}" created.`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "An examination with this name already exists in this academic year.",
      code: "CONFLICT",
    };
  }
}

export async function updateExaminationStatusAction(input: {
  examinationId: string;
  status: ExamStatus;
}): Promise<ActionResult> {
  try {
    const ctx = await requireAdmin();

    await prisma.examination.update({
      where: { id: input.examinationId },
      data: {
        status: input.status,
        ...(input.status === "PUBLISHED"
          ? { publishedAt: new Date(), publishedById: ctx.user.id }
          : { publishedAt: null, publishedById: null }),
      },
    });

    revalidateExamPaths();

    return {
      success: true,
      data: undefined,
      message: `Examination status updated to ${input.status}.`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Could not update examination status.",
      code: "INTERNAL_ERROR",
    };
  }
}

export interface SubjectMarkEntryRow {
  enrollmentId: string;
  studentId: string;
  obtainedMarks: number;
  isAbsent: boolean;
  remarks?: string;
}

export async function saveSubjectMarksAction(input: {
  examinationId: string;
  classSubjectId: string;
  entries: SubjectMarkEntryRow[];
}): Promise<ActionResult<{ savedCount: number }>> {
  try {
    const ctx = await requireStaffOrAdmin();

    if (!input.examinationId || !input.classSubjectId) {
      return {
        success: false,
        error: "Examination and class subject are required.",
        code: "VALIDATION_ERROR",
      };
    }

    if (input.entries.length === 0) {
      return {
        success: false,
        error: "No student marks to save.",
        code: "VALIDATION_ERROR",
      };
    }

    const [exam, classSubject] = await Promise.all([
      prisma.examination.findUnique({
        where: { id: input.examinationId },
        select: { id: true, status: true },
      }),
      prisma.classSubject.findUnique({
        where: { id: input.classSubjectId },
        select: { id: true, fullMarks: true },
      }),
    ]);

    if (!exam || !classSubject) {
      return {
        success: false,
        error: "Examination or subject configuration not found.",
        code: "NOT_FOUND",
      };
    }

    if (exam.status === "PUBLISHED" && ctx.role !== "ADMIN") {
      return {
        success: false,
        error: "This examination is already published. Only Admin can modify published marks.",
        code: "FORBIDDEN",
      };
    }

    for (const row of input.entries) {
      if (
        !row.isAbsent &&
        (!Number.isFinite(row.obtainedMarks) ||
          row.obtainedMarks < 0 ||
          row.obtainedMarks > classSubject.fullMarks)
      ) {
        return {
          success: false,
          error: `Marks must be between 0 and ${classSubject.fullMarks}.`,
          code: "VALIDATION_ERROR",
        };
      }
    }

    await prisma.$transaction(
      input.entries.map((row) =>
        prisma.examMark.upsert({
          where: {
            examinationId_enrollmentId_classSubjectId: {
              examinationId: input.examinationId,
              enrollmentId: row.enrollmentId,
              classSubjectId: input.classSubjectId,
            },
          },
          update: {
            obtainedMarks: row.isAbsent ? 0 : row.obtainedMarks,
            isAbsent: row.isAbsent,
            remarks: row.remarks?.trim() || null,
            updatedById: ctx.user.id,
          },
          create: {
            examinationId: input.examinationId,
            enrollmentId: row.enrollmentId,
            studentId: row.studentId,
            classSubjectId: input.classSubjectId,
            obtainedMarks: row.isAbsent ? 0 : row.obtainedMarks,
            isAbsent: row.isAbsent,
            remarks: row.remarks?.trim() || null,
            enteredById: ctx.user.id,
            updatedById: ctx.user.id,
          },
        }),
      ),
    );

    revalidateExamPaths();

    return {
      success: true,
      data: { savedCount: input.entries.length },
      message: `Saved marks for ${input.entries.length} student(s).`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message, code: "FORBIDDEN" };
    }
    return {
      success: false,
      error: "Could not save marks. Please verify values and try again.",
      code: "INTERNAL_ERROR",
    };
  }
}
