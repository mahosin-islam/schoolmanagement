"use server";

import { revalidatePath } from "next/cache";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { invalidateQueryCache } from "@/lib/cache/query-cache";
import { prisma } from "@/lib/db/prisma";
import type { ActionResult } from "@/types/action";

function handleActionError(
  error: unknown,
  fallback: string,
): ActionResult<never> {
  if (error instanceof AuthError) {
    return {
      success: false,
      error: error.message,
      code: error.code === "UNAUTHORIZED" ? "UNAUTHORIZED" : "FORBIDDEN",
    };
  }
  if (error instanceof Error && error.message.includes("Unique constraint")) {
    return {
      success: false,
      error: "A record with this name or code already exists.",
      code: "CONFLICT",
    };
  }
  return { success: false, error: fallback, code: "INTERNAL_ERROR" };
}

export async function createAcademicYearAction(input: {
  name: string;
}): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();

    const name = input.name.trim();
    if (!/^\d{4}$/.test(name)) {
      return {
        success: false,
        error: "Academic year must be a 4-digit year (e.g. 2027).",
        code: "VALIDATION_ERROR",
      };
    }

    const yearNumber = Number(name);
    const created = await prisma.academicYear.create({
      data: {
        name,
        startDate: new Date(`${yearNumber}-01-01T00:00:00.000Z`),
        endDate: new Date(`${yearNumber}-12-31T23:59:59.000Z`),
        isCurrent: false,
      },
      select: { id: true },
    });

    invalidateQueryCache("academics", "students", "finance", "examinations");
    revalidatePath("/admin/academics");
    revalidatePath("/admin/students");
    revalidatePath("/admin/students/new");
    revalidatePath("/admin/students/promote");

    return {
      success: true,
      data: created,
      message: `Academic year ${name} added.`,
    };
  } catch (error) {
    return handleActionError(error, "Could not create academic year.");
  }
}

export async function setCurrentAcademicYearAction(
  academicYearId: string,
): Promise<ActionResult> {
  try {
    await requireAdmin();

    await prisma.$transaction([
      prisma.academicYear.updateMany({
        where: { isCurrent: true },
        data: { isCurrent: false },
      }),
      prisma.academicYear.update({
        where: { id: academicYearId },
        data: { isCurrent: true },
      }),
    ]);

    revalidatePath("/admin");
    invalidateQueryCache("academics", "students", "finance", "examinations");
    revalidatePath("/admin/academics");
    revalidatePath("/admin/students");
    revalidatePath("/admin/students/new");

    return {
      success: true,
      data: undefined,
      message: "Active academic year updated.",
    };
  } catch (error) {
    return handleActionError(error, "Could not update active academic year.");
  }
}

export async function createClassAction(input: {
  name: string;
  code: string;
}): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();

    const name = input.name.trim();
    const code = input.code.trim().toUpperCase();

    if (name.length < 2 || code.length < 1) {
      return {
        success: false,
        error: "Class name and code are required (e.g. Class 6, C6).",
        code: "VALIDATION_ERROR",
      };
    }

    const maxOrder = await prisma.schoolClass.aggregate({
      _max: { displayOrder: true },
    });
    const nextOrder = (maxOrder._max.displayOrder ?? 0) + 1;

    const created = await prisma.$transaction(async (tx) => {
      const cls = await tx.schoolClass.create({
        data: {
          name,
          code,
          displayOrder: nextOrder,
        },
        select: { id: true },
      });

      await tx.section.create({
        data: {
          classId: cls.id,
          name: "A",
        },
      });

      return cls;
    });

    revalidatePath("/admin");
    invalidateQueryCache("academics", "students", "finance", "examinations");
    revalidatePath("/admin/academics");
    revalidatePath("/admin/students");
    revalidatePath("/admin/students/new");
    revalidatePath("/admin/students/promote");

    return { success: true, data: created, message: `${name} created.` };
  } catch (error) {
    return handleActionError(error, "Could not create class.");
  }
}

export async function updateClassAction(input: {
  classId: string;
  name: string;
  code: string;
}): Promise<ActionResult> {
  try {
    await requireAdmin();

    const name = input.name.trim();
    const code = input.code.trim().toUpperCase();

    if (name.length < 2 || code.length < 1) {
      return {
        success: false,
        error: "Class name and code are required.",
        code: "VALIDATION_ERROR",
      };
    }

    await prisma.schoolClass.update({
      where: { id: input.classId },
      data: { name, code },
    });

    invalidateQueryCache("academics", "students", "finance", "examinations");
    revalidatePath("/admin/academics");
    revalidatePath("/admin/students");
    revalidatePath("/admin/students/new");
    revalidatePath("/admin/students/promote");

    return { success: true, data: undefined, message: `Updated to ${name}.` };
  } catch (error) {
    return handleActionError(error, "Could not update class.");
  }
}

export async function assignSubjectToClassAction(input: {
  classId: string;
  subjectId: string;
  fullMarks?: number;
  passMarks?: number;
}): Promise<ActionResult> {
  try {
    await requireAdmin();

    const fullMarks = input.fullMarks ?? 100;
    const passMarks = input.passMarks ?? 33;

    if (fullMarks < 1 || passMarks < 0 || passMarks > fullMarks) {
      return {
        success: false,
        error: "Pass marks must be between 0 and full marks.",
        code: "VALIDATION_ERROR",
      };
    }

    await prisma.classSubject.upsert({
      where: {
        classId_subjectId: {
          classId: input.classId,
          subjectId: input.subjectId,
        },
      },
      update: { fullMarks, passMarks },
      create: {
        classId: input.classId,
        subjectId: input.subjectId,
        fullMarks,
        passMarks,
      },
    });

    invalidateQueryCache("academics", "students", "finance", "examinations");
    revalidatePath("/admin/academics");

    return {
      success: true,
      data: undefined,
      message: "Subject assigned to class.",
    };
  } catch (error) {
    return handleActionError(error, "Could not assign subject to class.");
  }
}

export async function createAndAssignSubjectAction(input: {
  classId: string;
  name: string;
  code: string;
  fullMarks: number;
  passMarks: number;
}): Promise<ActionResult> {
  try {
    await requireAdmin();

    const name = input.name.trim();
    const code = input.code.trim().toUpperCase();
    const fullMarks = Number(input.fullMarks);
    const passMarks = Number(input.passMarks);

    if (name.length < 2 || code.length < 2) {
      return {
        success: false,
        error: "Subject name and code (min 2 chars) are required.",
        code: "VALIDATION_ERROR",
      };
    }

    if (
      !Number.isFinite(fullMarks) ||
      !Number.isFinite(passMarks) ||
      fullMarks < 1 ||
      passMarks < 0 ||
      passMarks > fullMarks
    ) {
      return {
        success: false,
        error: "Pass marks must be between 0 and full marks.",
        code: "VALIDATION_ERROR",
      };
    }

    await prisma.$transaction(async (tx) => {
      const existing = await tx.subject.findFirst({
        where: {
          OR: [
            { code },
            { name: { equals: name, mode: "insensitive" } },
          ],
        },
        select: { id: true },
      });

      const subjectId = existing
        ? existing.id
        : (
            await tx.subject.create({
              data: { name, code },
              select: { id: true },
            })
          ).id;

      await tx.classSubject.upsert({
        where: {
          classId_subjectId: {
            classId: input.classId,
            subjectId,
          },
        },
        update: { fullMarks, passMarks },
        create: {
          classId: input.classId,
          subjectId,
          fullMarks,
          passMarks,
        },
      });
    });

    invalidateQueryCache("academics", "students", "finance", "examinations");
    revalidatePath("/admin/academics");

    return {
      success: true,
      data: undefined,
      message: `${name} added to this class.`,
    };
  } catch (error) {
    return handleActionError(error, "Could not add subject.");
  }
}

export async function updateClassSubjectMarksAction(input: {
  classSubjectId: string;
  fullMarks: number;
  passMarks: number;
}): Promise<ActionResult> {
  try {
    await requireAdmin();

    const fullMarks = Number(input.fullMarks);
    const passMarks = Number(input.passMarks);

    if (
      !Number.isFinite(fullMarks) ||
      !Number.isFinite(passMarks) ||
      fullMarks < 1 ||
      passMarks < 0 ||
      passMarks > fullMarks
    ) {
      return {
        success: false,
        error: "Pass marks must be between 0 and full marks.",
        code: "VALIDATION_ERROR",
      };
    }

    await prisma.classSubject.update({
      where: { id: input.classSubjectId },
      data: { fullMarks, passMarks },
    });

    invalidateQueryCache("academics", "students", "finance", "examinations");
    revalidatePath("/admin/academics");

    return {
      success: true,
      data: undefined,
      message: "Marks configuration saved.",
    };
  } catch (error) {
    return handleActionError(error, "Could not update subject marks.");
  }
}

export async function removeSubjectFromClassAction(
  classSubjectId: string,
): Promise<ActionResult> {
  try {
    await requireAdmin();

    await prisma.classSubject.delete({
      where: { id: classSubjectId },
    });

    invalidateQueryCache("academics", "students", "finance", "examinations");
    revalidatePath("/admin/academics");

    return {
      success: true,
      data: undefined,
      message: "Subject removed from this class.",
    };
  } catch (error) {
    return handleActionError(error, "Could not remove subject from class.");
  }
}
