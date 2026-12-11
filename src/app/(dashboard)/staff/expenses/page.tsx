import { Suspense } from "react";
import type { Metadata } from "next";
import { FormSplitSkeleton } from "@/components/shared/page-skeletons";
import { ExpensesManager } from "@/features/finance/components/expenses-manager";
import { getExpensesOverview } from "@/features/finance/queries";

export const metadata: Metadata = {
  title: "Expenses",
};

async function ExpensesContent() {
  const data = await getExpensesOverview();
  return (
    <ExpensesManager
      categories={data.categories}
      expenses={data.expenses}
    />
  );
}

export default function StaffExpensesPage() {
  return (
    <Suspense fallback={<FormSplitSkeleton />}>
      <ExpensesContent />
    </Suspense>
  );
}
