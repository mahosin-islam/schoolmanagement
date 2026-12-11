import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentsDirectorySkeleton } from "@/components/shared/page-skeletons";
import { GuardianResultsView } from "@/features/guardians/components/guardian-results-view";
import { getGuardianPublishedResults } from "@/features/guardians/queries";
import { requireRole } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Published Results",
};

async function GuardianResultsContent() {
  const { user } = await requireRole(["GUARDIAN"]);
  const data = await getGuardianPublishedResults({
    userId: user.id,
    userEmail: user.email,
  });

  return (
    <GuardianResultsView
      userEmail={user.email}
      hasLinkedChildren={data.hasLinkedChildren}
      school={data.schoolProfile}
      results={data.results}
    />
  );
}

export default function GuardianResultsPage() {
  return (
    <Suspense fallback={<StudentsDirectorySkeleton />}>
      <GuardianResultsContent />
    </Suspense>
  );
}
