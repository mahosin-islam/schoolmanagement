import { Suspense } from "react";
import type { Metadata } from "next";
import { FormSplitSkeleton } from "@/components/shared/page-skeletons";
import { CollectFeeWorkspace } from "@/features/finance/components/collect-fee-workspace";
import { getCollectFeeWorkspaceData } from "@/features/finance/queries";

export const metadata: Metadata = {
  title: "Collect Fee",
};

async function CollectFeeContent({
  searchParams,
}: {
  searchParams: Promise<{ student?: string; month?: string }>;
}) {
  const [{ student: initialStudentId, month }, data] = await Promise.all([
    searchParams,
    getCollectFeeWorkspaceData(),
  ]);

  const parsedMonth = month ? Number(month) : undefined;

  return (
    <CollectFeeWorkspace
      school={data.schoolProfile}
      classes={data.classes}
      categories={data.categories}
      feeStructures={data.feeStructures}
      students={data.students}
      initialStudentId={initialStudentId}
      initialMonth={parsedMonth}
    />
  );
}

export default function StaffCollectPage({
  searchParams,
}: {
  searchParams: Promise<{ student?: string; month?: string }>;
}) {
  return (
    <Suspense fallback={<FormSplitSkeleton />}>
      <CollectFeeContent searchParams={searchParams} />
    </Suspense>
  );
}
