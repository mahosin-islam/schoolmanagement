import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentsDirectorySkeleton } from "@/components/shared/page-skeletons";
import { MarksEntryManager } from "@/features/examinations/components/marks-entry-manager";
import { getMarksEntryWorkspaceData } from "@/features/examinations/queries";

export const metadata: Metadata = {
  title: "Marks Entry & Marksheets",
};

async function StaffMarksContent() {
  const data = await getMarksEntryWorkspaceData();
  return (
    <MarksEntryManager
      school={data.schoolProfile}
      examinations={data.examinations}
      classes={data.classes}
      enrollments={data.enrollments}
      marks={data.marks}
      isAdmin={false}
    />
  );
}

export default function StaffMarksPage() {
  return (
    <Suspense fallback={<StudentsDirectorySkeleton />}>
      <StaffMarksContent />
    </Suspense>
  );
}
