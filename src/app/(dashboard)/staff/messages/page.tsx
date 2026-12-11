import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentsDirectorySkeleton } from "@/components/shared/page-skeletons";
import { StaffMessagesWorkspace } from "@/features/messages/components/staff-messages-workspace";
import { getStaffMessagesWorkspaceData } from "@/features/messages/queries";
import { requireRole } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Messages & Guardian Alerts",
};

async function StaffMessagesContent() {
  const session = await requireRole(["STAFF", "ADMIN"]);
  const data = await getStaffMessagesWorkspaceData({
    userId: session.user.id,
    userEmail: session.user.email,
  });

  return (
    <StaffMessagesWorkspace
      classes={data.classes}
      students={data.students}
      inbox={data.inbox}
      sent={data.sent}
      unreadCount={data.unreadCount}
    />
  );
}

export default function StaffMessagesPage() {
  return (
    <Suspense fallback={<StudentsDirectorySkeleton />}>
      <StaffMessagesContent />
    </Suspense>
  );
}
