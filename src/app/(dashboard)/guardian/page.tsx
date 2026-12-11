import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminOverviewSkeleton } from "@/components/shared/page-skeletons";
import { GuardianOverviewDashboard } from "@/features/guardians/components/guardian-overview-dashboard";
import { getGuardianPortalOverview } from "@/features/guardians/queries";
import { requireRole } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Guardian Dashboard",
};

async function GuardianOverviewContent() {
  const { user } = await requireRole(["GUARDIAN"]);
  const data = await getGuardianPortalOverview({
    userId: user.id,
    userEmail: user.email,
  });

  return (
    <GuardianOverviewDashboard
      userEmail={user.email}
      hasLinkedChildren={data.hasLinkedChildren}
      childrenList={data.children}
      stats={data.stats}
    />
  );
}

export default function GuardianDashboardPage() {
  return (
    <Suspense fallback={<AdminOverviewSkeleton />}>
      <GuardianOverviewContent />
    </Suspense>
  );
}
