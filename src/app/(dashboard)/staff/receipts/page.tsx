import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentsDirectorySkeleton } from "@/components/shared/page-skeletons";
import { ReceiptsHistoryManager } from "@/features/finance/components/receipts-history-manager";
import { getReceiptsHistory } from "@/features/finance/queries";

export const metadata: Metadata = {
  title: "Receipts & History",
};

async function ReceiptsContent() {
  const data = await getReceiptsHistory();
  return (
    <ReceiptsHistoryManager
      school={data.schoolProfile}
      receipts={data.receipts}
    />
  );
}

export default function StaffReceiptsPage() {
  return (
    <Suspense fallback={<StudentsDirectorySkeleton />}>
      <ReceiptsContent />
    </Suspense>
  );
}
