import { Suspense } from "react";
import type { Metadata } from "next";
import { FormSplitSkeleton } from "@/components/shared/page-skeletons";
import { StaffUsersManager } from "@/features/auth/components/staff-users-manager";
import { getAllUsersForAdmin } from "@/features/auth/queries";

export const metadata: Metadata = {
  title: "Staff & Users",
};

async function UsersContent() {
  const users = await getAllUsersForAdmin();
  return <StaffUsersManager users={users} />;
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<FormSplitSkeleton />}>
      <UsersContent />
    </Suspense>
  );
}
