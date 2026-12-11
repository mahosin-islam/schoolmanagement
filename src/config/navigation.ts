import { isUserRole, type UserRole } from "@/lib/auth/roles";

export interface NavItem {
  label: string;
  href: string;
}

export const PUBLIC_NAV_LINKS: readonly NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Academics", href: "/academics" },
  { label: "Admissions", href: "/admissions" },
  { label: "Notices", href: "/notices" },
  { label: "Contact", href: "/contact" },
] as const;

export const ROLE_DASHBOARD_PATH: Record<UserRole, string> = {
  ADMIN: "/admin",
  STAFF: "/staff",
  GUARDIAN: "/guardian",
};

export const ROLE_DISPLAY_LABEL: Record<UserRole, string> = {
  ADMIN: "Administrator",
  STAFF: "Office Staff",
  GUARDIAN: "Guardian",
};

export function getDashboardPathForRole(role: unknown): string {
  if (isUserRole(role)) {
    return ROLE_DASHBOARD_PATH[role];
  }
  return "/guardian";
}

export function getRoleDisplayLabel(role: unknown): string {
  if (isUserRole(role)) {
    return ROLE_DISPLAY_LABEL[role];
  }
  return "Guardian";
}
