import { Suspense } from "react";
import type { Metadata } from "next";
import { AcademicsSkeleton } from "@/components/shared/page-skeletons";
import { AcademicsManager } from "@/features/academics/components/academics-manager";
import { getAcademicsOverview } from "@/features/academics/queries";

export const metadata: Metadata = {
  title: "Academics",
};

async function AcademicsContent() {
  const data = await getAcademicsOverview();
  return (
    <AcademicsManager
      years={data.years}
      classes={data.classes}
      subjects={data.subjects}
    />
  );
}

export default function AdminAcademicsPage() {
  return (
    <Suspense fallback={<AcademicsSkeleton />}>
      <AcademicsContent />
    </Suspense>
  );
}
