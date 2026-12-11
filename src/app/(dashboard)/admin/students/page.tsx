import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentsDirectorySkeleton } from "@/components/shared/page-skeletons";
import { getActiveYearsAndClasses } from "@/features/academics/queries";
import { StudentsDirectory } from "@/features/students/components/students-directory";
import { getStudentsDirectory } from "@/features/students/queries";

export const metadata: Metadata = {
  title: "Students",
};

async function AdminStudentsContent() {
  const [{ years, classes }, students] = await Promise.all([
    getActiveYearsAndClasses(),
    getStudentsDirectory(),
  ]);

  return (
    <StudentsDirectory
      students={students}
      classes={classes}
      years={years}
      canManage
    />
  );
}

export default function AdminStudentsPage() {
  return (
    <Suspense fallback={<StudentsDirectorySkeleton />}>
      <AdminStudentsContent />
    </Suspense>
  );
}
