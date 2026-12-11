import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentsDirectorySkeleton } from "@/components/shared/page-skeletons";
import { getActiveYearsAndClasses } from "@/features/academics/queries";
import { AdmissionRequestsManager } from "@/features/admissions/components/admission-requests-manager";
import { getAdmissionApplications } from "@/features/admissions/queries";

export const metadata: Metadata = {
  title: "Admission Requests",
};

async function AdminAdmissionsContent() {
  const [{ applications, counts }, { years, classes }] = await Promise.all([
    getAdmissionApplications(),
    getActiveYearsAndClasses(),
  ]);

  return (
    <AdmissionRequestsManager
      applications={applications}
      counts={counts}
      years={years}
      classes={classes}
    />
  );
}

export default function AdminAdmissionsPage() {
  return (
    <Suspense fallback={<StudentsDirectorySkeleton />}>
      <AdminAdmissionsContent />
    </Suspense>
  );
}
