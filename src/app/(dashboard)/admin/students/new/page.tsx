import { Suspense } from "react";
import type { Metadata } from "next";
import { FormSplitSkeleton } from "@/components/shared/page-skeletons";
import { getActiveYearsAndClasses } from "@/features/academics/queries";
import { AdmissionForm } from "@/features/students/components/admission-form";
import { getNextStudentCodePreview } from "@/features/students/queries";

export const metadata: Metadata = {
  title: "New Admission",
};

async function AdmissionContent() {
  const [{ years, classes }, nextCodePreview] = await Promise.all([
    getActiveYearsAndClasses(),
    getNextStudentCodePreview(),
  ]);

  return (
    <AdmissionForm
      nextCodePreview={nextCodePreview}
      years={years}
      classes={classes}
    />
  );
}

export default function AdminNewStudentPage() {
  return (
    <Suspense fallback={<FormSplitSkeleton />}>
      <AdmissionContent />
    </Suspense>
  );
}
