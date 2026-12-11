import { Suspense } from "react";
import type { Metadata } from "next";
import { GuardianChildrenSkeleton } from "@/components/shared/page-skeletons";
import { UnlinkedGuardianNotice } from "@/features/guardians/components/unlinked-guardian-notice";
import { GuardianChildrenView } from "@/features/students/components/guardian-children-view";
import { getGuardianLinkedStudents } from "@/features/students/queries";
import { requireRole } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "My Children",
};

async function GuardianChildrenContent() {
  const { user } = await requireRole(["GUARDIAN"]);
  const childrenList = await getGuardianLinkedStudents({
    userId: user.id,
    userEmail: user.email,
  });

  if (childrenList.length === 0) {
    return <UnlinkedGuardianNotice userEmail={user.email} />;
  }

  return <GuardianChildrenView childrenList={childrenList} />;
}

export default function GuardianChildrenPage() {
  return (
    <Suspense fallback={<GuardianChildrenSkeleton />}>
      <GuardianChildrenContent />
    </Suspense>
  );
}
