import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

export const USER_ROLES = ["ADMIN", "STAFF", "GUARDIAN"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const DEFAULT_PUBLIC_ROLE: UserRole = "GUARDIAN";

export const PRIVILEGED_ROLES: readonly UserRole[] = [
  "ADMIN",
  "STAFF",
] as const;

export function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" &&
    (USER_ROLES as readonly string[]).includes(value)
  );
}

export function hasAllowedRole(
  userRole: unknown,
  allowedRoles: readonly UserRole[],
): boolean {
  return isUserRole(userRole) && allowedRoles.includes(userRole);
}

export const statement = {
  ...defaultStatements,
} as const;

export const ac = createAccessControl(statement);

export const adminRole = ac.newRole({
  ...adminAc.statements,
});

export const staffRole = ac.newRole({});

export const guardianRole = ac.newRole({});

export const roles = {
  ADMIN: adminRole,
  STAFF: staffRole,
  GUARDIAN: guardianRole,
} as const;
