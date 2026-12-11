import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormSplitSkeleton } from "@/components/shared/page-skeletons";
import { getActiveYearsAndClasses } from "@/features/academics/queries";
import { StudentProfileView } from "@/features/students/components/student-profile-view";
import { getStudentProfileById } from "@/features/students/queries";

export const metadata: Metadata = {
  title: "Student Profile",
};

async function StudentProfileContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [student, { classes }] = await Promise.all([
    getStudentProfileById(id),
    getActiveYearsAndClasses(),
  ]);

  if (!student) {
    notFound();
  }

  return <StudentProfileView student={student} classes={classes} />;
}

export default function AdminStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<FormSplitSkeleton />}>
      <StudentProfileContent params={params} />
    </Suspense>
  );
}
