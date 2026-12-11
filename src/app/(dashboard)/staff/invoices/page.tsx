import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentsDirectorySkeleton } from "@/components/shared/page-skeletons";
import { InvoicesDuesManager } from "@/features/finance/components/invoices-dues-manager";
import { getInvoicesForManagement } from "@/features/finance/queries";

export const metadata: Metadata = {
  title: "Invoices & Dues",
};

async function InvoicesContent() {
  const data = await getInvoicesForManagement();
  return (
    <InvoicesDuesManager
      school={data.schoolProfile}
      years={data.years}
      classes={data.classes}
      studentLedgers={data.studentLedgers}
    />
  );
}

export default function StaffInvoicesPage() {
  return (
    <Suspense fallback={<StudentsDirectorySkeleton />}>
      <InvoicesContent />
    </Suspense>
  );
}
