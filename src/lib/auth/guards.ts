import { headers } from "next/headers";
import { auth, type AuthSession } from "./auth";
import {
  hasAllowedRole,
  isUserRole,
  type statement,
  type UserRole,
} from "./roles";

export type AuthErrorCode = "UNAUTHORIZED" | "FORBIDDEN" | "BAD_REQUEST";

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  readonly status: number;

  constructor(code: AuthErrorCode, message: string, status: number) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.status = status;
  }
}

export type PermissionCheck = {
  [K in keyof typeof statement]?: (typeof statement)[K][number][];
};

export interface AuthenticatedContext {
  session: AuthSession["session"];
  user: AuthSession["user"];
  role: UserRole;
}

export async function getServerSession(): Promise<AuthSession | null> {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export async function requireAuth(): Promise<AuthenticatedContext> {
  const result = await getServerSession();

  if (!result || !result.user || !result.session) {
    throw new AuthError("UNAUTHORIZED", "Authentication is required.", 401);
  }

  if (!isUserRole(result.user.role)) {
    throw new AuthError(
      "FORBIDDEN",
      "Authenticated user does not have a valid role.",
      403,
    );
  }

  return {
    session: result.session,
    user: result.user,
    role: result.user.role,
  };
}

export async function requireRole(
  allowedRoles: readonly UserRole[],
): Promise<AuthenticatedContext> {
  const context = await requireAuth();

  if (!hasAllowedRole(context.role, allowedRoles)) {
    throw new AuthError(
      "FORBIDDEN",
      "You do not have permission to access this resource.",
      403,
    );
  }

  return context;
}

export async function requireAdmin(): Promise<AuthenticatedContext> {
  return requireRole(["ADMIN"]);
}

export async function requireStaffOrAdmin(): Promise<AuthenticatedContext> {
  return requireRole(["ADMIN", "STAFF"]);
}

export async function requirePermission(
  permissions: PermissionCheck,
): Promise<AuthenticatedContext> {
  const context = await requireAuth();

  const result = await auth.api.userHasPermission({
    body: {
      userId: context.user.id,
      permissions,
    },
  });

  if (!result.success) {
    throw new AuthError(
      "FORBIDDEN",
      "You do not have the required permission for this action.",
      403,
    );
  }

  return context;
}

export interface CreatePrivilegedUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

/**
 * Admin-only server utility for provisioning ADMIN, STAFF, or GUARDIAN accounts.
 * Public registration is strictly restricted to GUARDIAN via Better Auth configuration.
 */
export async function createPrivilegedUser(input: CreatePrivilegedUserInput) {
  await requireAdmin();

  if (!isUserRole(input.role)) {
    throw new AuthError("BAD_REQUEST", "Invalid role specified.", 400);
  }

  return auth.api.createUser({
    headers: await headers(),
    body: {
      name: input.name,
      email: input.email,
      password: input.password,
      role: input.role,
    },
  });
}

/**
 * Admin-only server utility to revoke all active sessions for a target user.
 */
export async function revokeAllUserSessions(userId: string) {
  await requireAdmin();

  return auth.api.revokeUserSessions({
    headers: await headers(),
    body: {
      userId,
    },
  });
}
