import { Suspense } from "react";
import type { Metadata } from "next";
import { FormSplitSkeleton } from "@/components/shared/page-skeletons";
import { AdminFinanceSetup } from "@/features/finance/components/admin-finance-setup";
import { getFeeSetupOverview } from "@/features/finance/queries";

export const metadata: Metadata = {
  title: "Finance & Fees",
};

async function AdminFinanceContent() {
  const data = await getFeeSetupOverview();
  return (
    <AdminFinanceSetup
      years={data.years}
      classes={data.classes}
      categories={data.categories}
      structures={data.structures}
      stats={data.stats}
    />
  );
}

export default function AdminFinancePage() {
  return (
    <Suspense fallback={<FormSplitSkeleton />}>
      <AdminFinanceContent />
    </Suspense>
  );
}
