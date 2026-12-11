import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layouts/dashboard-shell";
import { DashboardShellSkeleton } from "@/components/shared/page-skeletons";
import { getDashboardPathForRole } from "@/config/navigation";
import { hasGuardianLinkedChildren } from "@/features/guardians/queries";
import { getServerSession } from "@/lib/auth/guards";
import { isUserRole, type UserRole } from "@/lib/auth/roles";

interface RoleGuardLayoutProps {
  expectedRole: UserRole;
  children: React.ReactNode;
}

async function RoleGuardInner({
  expectedRole,
  children,
}: RoleGuardLayoutProps) {
  const session = await getServerSession();

  if (!session?.user) {
    redirect("/login");
  }

  const actualRole = session.user.role;
  if (!isUserRole(actualRole)) {
    redirect("/login");
  }

  if (actualRole !== expectedRole) {
    redirect(getDashboardPathForRole(actualRole));
  }

  const hasLinkedChildren =
    expectedRole === "GUARDIAN"
      ? await hasGuardianLinkedChildren({
          userId: session.user.id,
          userEmail: session.user.email,
        })
      : undefined;

  return (
    <DashboardShell
      role={expectedRole}
      userName={session.user.name}
      userEmail={session.user.email}
      hasLinkedChildren={hasLinkedChildren}
    >
      {children}
    </DashboardShell>
  );
}

export function RoleGuardLayout({
  expectedRole,
  children,
}: RoleGuardLayoutProps) {
  return (
    <Suspense fallback={<DashboardShellSkeleton />}>
      <RoleGuardInner expectedRole={expectedRole}>{children}</RoleGuardInner>
    </Suspense>
  );
}
