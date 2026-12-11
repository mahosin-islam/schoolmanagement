import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentsDirectorySkeleton } from "@/components/shared/page-skeletons";
import { getActiveYearsAndClasses } from "@/features/academics/queries";
import { StudentIdCardsManager } from "@/features/students/components/student-id-cards-manager";
import { getStudentsForIdCards } from "@/features/students/queries";

export const metadata: Metadata = {
  title: "Student ID Cards",
};

async function StudentIdCardsContent({
  searchParams,
}: {
  searchParams: Promise<{ student?: string }>;
}) {
  const [{ student: initialStudentId }, { schoolProfile, students }, { years, classes }] =
    await Promise.all([
      searchParams,
      getStudentsForIdCards(),
      getActiveYearsAndClasses(),
    ]);

  return (
    <StudentIdCardsManager
      students={students}
      school={schoolProfile}
      classes={classes}
      years={years}
      initialStudentId={initialStudentId}
    />
  );
}

export default function AdminStudentIdCardsPage({
  searchParams,
}: {
  searchParams: Promise<{ student?: string }>;
}) {
  return (
    <Suspense fallback={<StudentsDirectorySkeleton />}>
      <StudentIdCardsContent searchParams={searchParams} />
    </Suspense>
  );
}
