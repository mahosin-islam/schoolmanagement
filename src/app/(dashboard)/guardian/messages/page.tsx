import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentsDirectorySkeleton } from "@/components/shared/page-skeletons";
import { UnlinkedGuardianNotice } from "@/features/guardians/components/unlinked-guardian-notice";
import { GuardianMessagesWorkspace } from "@/features/messages/components/guardian-messages-workspace";
import { getGuardianMessagesWorkspaceData } from "@/features/messages/queries";
import { requireRole } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "School Messages & Notices",
};

async function GuardianMessagesContent() {
  const session = await requireRole(["GUARDIAN"]);
  const data = await getGuardianMessagesWorkspaceData({
    userId: session.user.id,
    userEmail: session.user.email,
  });

  if (!data.hasLinkedChildren) {
    return <UnlinkedGuardianNotice userEmail={session.user.email} />;
  }

  return (
    <GuardianMessagesWorkspace
      childrenList={data.children}
      inbox={data.inbox}
      sent={data.sent}
      unreadCount={data.unreadCount}
    />
  );
}

export default function GuardianMessagesPage() {
  return (
    <Suspense fallback={<StudentsDirectorySkeleton />}>
      <GuardianMessagesContent />
    </Suspense>
  );
}
