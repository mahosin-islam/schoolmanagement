"use server";

import { revalidatePath } from "next/cache";
import { AuthError, createPrivilegedUser } from "@/lib/auth/guards";
import { invalidateQueryCache } from "@/lib/cache/query-cache";
import { isUserRole, type UserRole } from "@/lib/auth/roles";
import { prisma } from "@/lib/db/prisma";
import type { ActionResult } from "@/types/action";

export async function createStaffUserAction(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<ActionResult<{ id: string }>> {
  try {
    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const password = input.password;

    if (name.length < 2) {
      return {
        success: false,
        error: "Full name must be at least 2 characters.",
        code: "VALIDATION_ERROR",
      };
    }

    if (!email.includes("@")) {
      return {
        success: false,
        error: "Please provide a valid email address.",
        code: "VALIDATION_ERROR",
      };
    }

    if (password.length < 8) {
      return {
        success: false,
        error: "Password must be at least 8 characters.",
        code: "VALIDATION_ERROR",
      };
    }

    if (!isUserRole(input.role)) {
      return {
        success: false,
        error: "Invalid role selected.",
        code: "VALIDATION_ERROR",
      };
    }

    const result = await createPrivilegedUser({
      name,
      email,
      password,
      role: input.role,
    });

    const createdUserId = result.user.id;

    // Admin-provisioned staff/teacher accounts are pre-verified so they can sign in immediately.
    await prisma.user.update({
      where: { id: createdUserId },
      data: { emailVerified: true },
    });

    invalidateQueryCache("users");
    revalidatePath("/admin");
    revalidatePath("/admin/users");

    return {
      success: true,
      data: { id: createdUserId },
      message: `${input.role} account created for ${email}.`,
    };
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        success: false,
        error: error.message,
        code: error.code === "UNAUTHORIZED" ? "UNAUTHORIZED" : "FORBIDDEN",
      };
    }

    const message =
      error instanceof Error && error.message
        ? error.message
        : "Could not create user account.";

    return {
      success: false,
      error: message,
      code: "INTERNAL_ERROR",
    };
  }
}
