import { Suspense } from "react";
import type { Metadata } from "next";
import { FormSplitSkeleton } from "@/components/shared/page-skeletons";
import { getActiveYearsAndClasses } from "@/features/academics/queries";
import { PromotionManager } from "@/features/students/components/promotion-manager";
import { prisma } from "@/lib/db/prisma";

export const metadata: Metadata = {
  title: "Class Promotion",
};

async function PromotionContent() {
  const [{ years, classes }, activeEnrollments] = await Promise.all([
    getActiveYearsAndClasses(),
    prisma.studentEnrollment.findMany({
      where: {
        status: "ACTIVE",
        student: { status: "ACTIVE" },
      },
      orderBy: [{ class: { displayOrder: "asc" } }, { rollNumber: "asc" }],
      include: {
        student: {
          select: { id: true, studentCode: true, fullName: true },
        },
        academicYear: { select: { id: true, name: true } },
        class: { select: { id: true, name: true, displayOrder: true } },
      },
    }),
  ]);

  return (
    <PromotionManager
      years={years}
      classes={classes}
      activeEnrollments={activeEnrollments}
    />
  );
}

export default function AdminPromoteStudentsPage() {
  return (
    <Suspense fallback={<FormSplitSkeleton />}>
      <PromotionContent />
    </Suspense>
  );
}
