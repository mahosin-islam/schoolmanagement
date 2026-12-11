import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentsDirectorySkeleton } from "@/components/shared/page-skeletons";
import { getGuardianFeeHistory } from "@/features/finance/queries";
import { GuardianFeesView } from "@/features/guardians/components/guardian-fees-view";
import { hasGuardianLinkedChildren } from "@/features/guardians/queries";
import { requireRole } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Fees & Receipts",
};

async function GuardianFeesContent() {
  const { user } = await requireRole(["GUARDIAN"]);
  const [hasLinked, feeData] = await Promise.all([
    hasGuardianLinkedChildren({ userId: user.id, userEmail: user.email }),
    getGuardianFeeHistory({ userId: user.id, userEmail: user.email }),
  ]);

  return (
    <GuardianFeesView
      userEmail={user.email}
      hasLinkedChildren={hasLinked}
      school={feeData.schoolProfile}
      invoices={feeData.invoices}
      receipts={feeData.receipts}
    />
  );
}

export default function GuardianFeesPage() {
  return (
    <Suspense fallback={<StudentsDirectorySkeleton />}>
      <GuardianFeesContent />
    </Suspense>
  );
}
