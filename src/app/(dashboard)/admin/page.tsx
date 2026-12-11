import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminOverviewSkeleton } from "@/components/shared/page-skeletons";
import { AdminOverview } from "@/features/students/components/admin-overview";
import { getAdminDashboardStats } from "@/features/students/queries";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

async function AdminOverviewContent() {
  const stats = await getAdminDashboardStats();
  return <AdminOverview stats={stats} />;
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminOverviewSkeleton />}>
      <AdminOverviewContent />
    </Suspense>
  );
}
