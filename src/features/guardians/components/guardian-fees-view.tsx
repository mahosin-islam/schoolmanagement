"use client";

import { useState } from "react";
import { Printer, Receipt, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FeeReceiptCard } from "@/features/finance/components/fee-receipt-card";
import {
  formatBdt,
  getMonthLabel,
  getPaymentMethodLabel,
  type ReceiptSnapshotData,
} from "@/features/finance/constants";
import { UnlinkedGuardianNotice } from "@/features/guardians/components/unlinked-guardian-notice";
import type { IdCardSchoolProfile } from "@/features/students/components/student-id-card";
import { useLanguage } from "@/lib/i18n/language-provider";
import type {
  InvoiceStatus,
  PaymentMethod,
} from "../../../../prisma/generated/client/client";

interface GuardianFeesViewProps {
  userEmail: string;
  hasLinkedChildren: boolean;
  school: IdCardSchoolProfile;
  invoices: {
    id: string;
    invoiceNumber: string;
    title: string;
    billingYear: number;
    billingMonth: number | null;
    totalAmount: number;
    paidAmount: number;
    dueAmount: number;
    status: InvoiceStatus;
    studentCode: string;
    studentName: string;
    className: string;
  }[];
  receipts: {
    id: string;
    receiptNumber: string;
    issuedAt: Date;
    amount: number;
    paymentMethod: PaymentMethod;
    studentCode: string;
    studentName: string;
    invoiceTitle: string;
    snapshot: ReceiptSnapshotData;
  }[];
}

export function GuardianFeesView({
  userEmail,
  hasLinkedChildren,
  school,
  invoices,
  receipts,
}: GuardianFeesViewProps) {
  const { locale } = useLanguage();
  const isBn = locale === "bn";
  const [selectedReceipt, setSelectedReceipt] =
    useState<ReceiptSnapshotData | null>(null);

  if (!hasLinkedChildren) {
    return (
      <div className="space-y-6">
        <h1 className="font-serif text-3xl font-medium text-foreground">
          {isBn ? "ফি ও রসিদ" : "Fees & Receipts"}
        </h1>
        <UnlinkedGuardianNotice userEmail={userEmail} />
      </div>
    );
  }

  const totalPaid = invoices.reduce((sum, inv) => sum + inv.paidAmount, 0);
  const totalDue = invoices.reduce((sum, inv) => sum + inv.dueAmount, 0);

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="font-serif text-3xl font-medium text-foreground">
          {isBn ? "সন্তানের ফি ও রসিদ" : "Fees & Receipts"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isBn
            ? "আপনার সন্তানের পরিশোধিত ফি, অবশিষ্ট বকেয়া এবং প্রতিটি পেমেন্টের অফিশিয়াল রসিদ এখানে দেখুন ও প্রিন্ট করুন।"
            : "Review your child's monthly fee history, remaining dues, and download or print official receipts."}
        </p>
      </div>

      {/* Printable Official Receipt */}
      {selectedReceipt && (
        <Card className="border-primary/30 print:border-none print:shadow-none">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 print:hidden">
            <div>
              <CardTitle className="font-mono text-base">
                {selectedReceipt.receiptNumber}
              </CardTitle>
              <CardDescription>
                {selectedReceipt.studentName} ({selectedReceipt.studentCode})
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" size="pill" onClick={() => window.print()}>
                <Printer className="size-4" />
                {isBn ? "প্রিন্ট / পিডিএফ" : "Print / Save PDF"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setSelectedReceipt(null)}
                className="rounded-full"
              >
                <X className="size-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="bg-surface/60 py-6 print:bg-white print:p-0">
            <FeeReceiptCard receipt={selectedReceipt} school={school} />
          </CardContent>
        </Card>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 print:hidden">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "মোট পরিশোধিত" : "Total Paid"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-success">
              {formatBdt(totalPaid)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "মোট বকেয়া" : "Total Due"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-primary">
              {formatBdt(totalDue)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "মোট রসিদ" : "Issued Receipts"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              {receipts.length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Official Receipts List */}
      <Card className="print:hidden">
        <CardHeader>
          <CardTitle>
            {isBn ? "পেমেন্ট রসিদসমূহ" : "Payment Receipts"}
          </CardTitle>
          <CardDescription>
            {isBn
              ? "যেকোনো রসিদ প্রিন্ট বা পিডিএফ হিসেবে সংরক্ষণ করতে ডান পাশের বাটনে ক্লিক করুন।"
              : "Click View / Print on any payment to open the official printable receipt."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {receipts.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {isBn ? "এখনো কোনো পেমেন্ট রসিদ নেই।" : "No payment receipts yet."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "রসিদ" : "Receipt"}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "শিক্ষার্থী" : "Student"}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "বিবরণ" : "Bill"}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "মাধ্যম" : "Method"}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "পরিমাণ" : "Amount"}
                    </th>
                    <th className="pb-3 text-right font-medium">
                      {isBn ? "অ্যাকশন" : "Action"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {receipts.map((r) => (
                    <tr key={r.id} className="hover:bg-surface/60">
                      <td className="py-3 pr-4">
                        <p className="font-mono text-xs font-medium text-primary">
                          {r.receiptNumber}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {new Date(r.issuedAt).toLocaleDateString("en-GB")}
                        </p>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-foreground">
                          {r.studentName}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {r.studentCode}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-muted-foreground">
                        {r.invoiceTitle}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="outline">
                          {getPaymentMethodLabel(r.paymentMethod, locale)}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 font-medium text-success">
                        {formatBdt(r.amount)}
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-full"
                          onClick={() => {
                            setSelectedReceipt(r.snapshot);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                        >
                          <Receipt className="size-3.5" />
                          {isBn ? "রসিদ দেখুন" : "View / Print"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invoices / Dues Table */}
      <Card className="print:hidden">
        <CardHeader>
          <CardTitle>{isBn ? "সকল ফি বিল ও বকেয়া" : "Fee Bills & Dues"}</CardTitle>
        </CardHeader>
        <CardContent>
          {invoices.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {isBn ? "কোনো ফি বিল পাওয়া যায়নি।" : "No fee bills recorded yet."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "শিক্ষার্থী" : "Student"}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "মাস / বিবরণ" : "Billing Period"}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "মোট" : "Total"}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "পরিশোধিত" : "Paid"}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "বকেয়া" : "Due"}
                    </th>
                    <th className="pb-3 font-medium">
                      {isBn ? "স্ট্যাটাস" : "Status"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-surface/60">
                      <td className="py-3 pr-4">
                        <p className="font-medium text-foreground">
                          {inv.studentName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {inv.studentCode} • {inv.className}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        <p className="font-medium text-foreground">
                          {inv.title}
                        </p>
                        <p className="text-muted-foreground">
                          {getMonthLabel(inv.billingMonth, locale)}{" "}
                          {inv.billingYear}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {formatBdt(inv.totalAmount)}
                      </td>
                      <td className="py-3 pr-4 text-xs text-success">
                        {formatBdt(inv.paidAmount)}
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium text-primary">
                        {formatBdt(inv.dueAmount)}
                      </td>
                      <td className="py-3">
                        <Badge
                          variant={
                            inv.status === "PAID"
                              ? "success"
                              : inv.status === "PARTIAL"
                                ? "indigo"
                                : "default"
                          }
                        >
                          {inv.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
