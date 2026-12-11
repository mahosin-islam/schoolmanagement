import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentsDirectorySkeleton } from "@/components/shared/page-skeletons";
import { AdminResultsManager } from "@/features/examinations/components/admin-results-manager";
import { getAdminResultsOverview } from "@/features/examinations/queries";

export const metadata: Metadata = {
  title: "Results & Marksheets",
};

async function AdminResultsContent() {
  const data = await getAdminResultsOverview();
  return (
    <AdminResultsManager
      school={data.schoolProfile}
      years={data.years}
      examinations={data.examinations}
      classes={data.classes}
      enrollments={data.enrollments}
      marks={data.marks}
    />
  );
}

export default function AdminResultsPage() {
  return (
    <Suspense fallback={<StudentsDirectorySkeleton />}>
      <AdminResultsContent />
    </Suspense>
  );
}
