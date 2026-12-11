import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminOverviewSkeleton } from "@/components/shared/page-skeletons";
import { StaffOverviewDashboard } from "@/features/finance/components/staff-overview-dashboard";
import { getStaffDashboardOverview } from "@/features/finance/queries";

export const metadata: Metadata = {
  title: "Office Staff Dashboard",
};

async function StaffOverviewContent() {
  const stats = await getStaffDashboardOverview();
  return <StaffOverviewDashboard stats={stats} />;
}

export default function StaffDashboardPage() {
  return (
    <Suspense fallback={<AdminOverviewSkeleton />}>
      <StaffOverviewContent />
    </Suspense>
  );
}
