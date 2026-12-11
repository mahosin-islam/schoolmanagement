"use client";

import { useMemo, useState } from "react";
import { Printer, Receipt, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FeeReceiptCard } from "@/features/finance/components/fee-receipt-card";
import {
  formatBdt,
  getMonthLabel,
  getPaymentMethodLabel,
  MONTH_OPTIONS,
  type ReceiptSnapshotData,
} from "@/features/finance/constants";
import type { IdCardSchoolProfile } from "@/features/students/components/student-id-card";
import { useLanguage } from "@/lib/i18n/language-provider";
import type { PaymentMethod } from "../../../../prisma/generated/client/client";

interface ReceiptHistoryRow {
  id: string;
  receiptNumber: string;
  issuedAt: Date;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNote: string | null;
  studentCode: string;
  studentName: string;
  invoiceNumber: string;
  invoiceTitle: string;
  billingYear: number;
  billingMonth: number | null;
  snapshot: ReceiptSnapshotData;
}

interface ReceiptsHistoryManagerProps {
  school: IdCardSchoolProfile;
  receipts: ReceiptHistoryRow[];
}

export function ReceiptsHistoryManager({
  school,
  receipts,
}: ReceiptsHistoryManagerProps) {
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState("ALL");
  const [monthFilter, setMonthFilter] = useState("ALL");
  const [selectedReceipt, setSelectedReceipt] =
    useState<ReceiptSnapshotData | null>(null);

  const availableYears = useMemo(() => {
    const set = new Set<number>();
    for (const r of receipts) {
      set.add(r.billingYear);
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [receipts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return receipts.filter((r) => {
      if (yearFilter !== "ALL" && String(r.billingYear) !== yearFilter) {
        return false;
      }
      if (monthFilter !== "ALL" && String(r.billingMonth) !== monthFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.receiptNumber.toLowerCase().includes(q) ||
        r.studentCode.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.invoiceNumber.toLowerCase().includes(q)
      );
    });
  }, [receipts, search, yearFilter, monthFilter]);

  const totalShown = useMemo(
    () => filtered.reduce((sum, r) => sum + r.amount, 0),
    [filtered],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="font-serif text-3xl font-medium text-foreground">
            {isBn ? "রসিদ ও পেমেন্ট হিস্ট্রি" : "Receipts & History"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isBn
              ? "স্টুডেন্ট আইডি, বছর বা মাস অনুযায়ী সকল পেমেন্ট রসিদ খুঁজুন এবং যেকোনো সময় পুনরায় প্রিন্ট করুন।"
              : "Search payment receipts by Student ID, year, or month and reprint official receipts anytime."}
          </p>
        </div>

        <div className="rounded-full border border-border bg-card px-4 py-2 text-sm">
          <span className="text-muted-foreground">
            {isBn ? "মোট আদায়:" : "Total Shown:"}{" "}
          </span>
          <strong className="text-success">{formatBdt(totalShown)}</strong>
        </div>
      </div>

      {/* Selected Printable Receipt */}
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

      {/* Filters & Table */}
      <Card className="print:hidden">
        <CardContent className="space-y-5 pt-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={
                  isBn
                    ? "রসিদ নম্বর, আইডি (SM-0001) বা নাম..."
                    : "Receipt No., ID (SM-0001), or name..."
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
            >
              <option value="ALL">{isBn ? "সব বছর" : "All Years"}</option>
              {availableYears.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </Select>

            <Select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
            >
              <option value="ALL">{isBn ? "সব মাস" : "All Months"}</option>
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={String(m.value)}>
                  {isBn ? m.bn : m.en}
                </option>
              ))}
            </Select>
          </div>

          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {isBn ? "এখনো কোনো রসিদ পাওয়া যায়নি।" : "No receipts issued yet."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "রসিদ নম্বর" : "Receipt No."}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "শিক্ষার্থী" : "Student"}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "বিবরণ" : "Billing Period"}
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
                  {filtered.map((r) => (
                    <tr key={r.id} className="hover:bg-surface/60">
                      <td className="py-3.5 pr-4">
                        <p className="font-mono text-xs font-semibold text-primary">
                          {r.receiptNumber}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {new Date(r.issuedAt).toLocaleDateString("en-GB")}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-foreground">
                          {r.studentName}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {r.studentCode}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-muted-foreground">
                        <p className="font-medium text-foreground">
                          {r.invoiceTitle}
                        </p>
                        <p>
                          {getMonthLabel(r.billingMonth, locale)} {r.billingYear}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge variant="outline">
                          {getPaymentMethodLabel(r.paymentMethod, locale)}
                        </Badge>
                      </td>
                      <td className="py-3.5 pr-4 font-semibold text-success">
                        {formatBdt(r.amount)}
                      </td>
                      <td className="py-3.5 text-right">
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
    </div>
  );
}
