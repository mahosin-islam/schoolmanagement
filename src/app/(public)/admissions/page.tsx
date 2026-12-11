import { Suspense } from "react";
import type { Metadata } from "next";
import { FormSplitSkeleton } from "@/components/shared/page-skeletons";
import { getActiveYearsAndClasses } from "@/features/academics/queries";
import { PublicAdmissionForm } from "@/features/admissions/components/public-admission-form";

export const metadata: Metadata = {
  title: "Online Admissions",
};

async function PublicAdmissionsContent() {
  const { years, classes } = await getActiveYearsAndClasses();
  return <PublicAdmissionForm years={years} classes={classes} />;
}

export default function AdmissionsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-10">
          <FormSplitSkeleton />
        </div>
      }
    >
      <PublicAdmissionsContent />
    </Suspense>
  );
}
