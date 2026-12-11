"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  Printer,
  Receipt,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { FeeReceiptCard } from "@/features/finance/components/fee-receipt-card";
import {
  formatBdt,
  getMonthLabel,
  MONTH_OPTIONS,
  type ReceiptSnapshotData,
} from "@/features/finance/constants";
import type { IdCardSchoolProfile } from "@/features/students/components/student-id-card";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type { InvoiceStatus } from "../../../../prisma/generated/client/client";

interface LedgerInvoiceRow {
  id: string;
  invoiceNumber: string;
  title: string;
  academicYearId: string;
  billingYear: number;
  billingMonth: number | null;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  status: InvoiceStatus;
  items: { id: string; title: string; amount: number }[];
  latestReceipt: ReceiptSnapshotData | null;
}

interface StudentFeeLedgerRow {
  id: string;
  studentCode: string;
  fullName: string;
  photoUrl: string | null;
  classId: string;
  className: string;
  rollNumber: number;
  academicYearId: string;
  academicYearName: string;
  invoices: LedgerInvoiceRow[];
}

interface InvoicesDuesManagerProps {
  school: IdCardSchoolProfile;
  years: { id: string; name: string; isCurrent: boolean }[];
  classes: { id: string; name: string }[];
  studentLedgers: StudentFeeLedgerRow[];
}

type PrintTarget = "NONE" | "MONTHLY_SHEET" | "STUDENT_STATEMENT" | "RECEIPT";

export function InvoicesDuesManager({
  school,
  classes,
  studentLedgers,
}: InvoicesDuesManagerProps) {
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const now = new Date();

  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "HAS_DUE" | "ALL_PAID" | "NOT_BILLED"
  >("ALL");

  // Monthly Fee Sheet Report controls (PDF + Excel)
  const [showSheetPanel, setShowSheetPanel] = useState(true);
  const [sheetMonth, setSheetMonth] = useState(now.getMonth() + 1);
  const [sheetYear, setSheetYear] = useState(now.getFullYear());
  const [sheetClassId, setSheetClassId] = useState("ALL");
  const [sheetStatusFilter, setSheetStatusFilter] = useState<
    "ALL" | "PAID" | "UNPAID"
  >("ALL");
  const [sheetGenerated, setSheetGenerated] = useState(false);

  // Selected student for 12-month detailed view + printable statement or receipt
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptSnapshotData | null>(
    null,
  );
  const [printTarget, setPrintTarget] = useState<PrintTarget>("NONE");

  // Compute 1 summary row per student for selectedYear
  const computedStudents = useMemo(() => {
    return studentLedgers.map((st) => {
      const yearInvoices = st.invoices.filter(
        (inv) => inv.billingYear === selectedYear,
      );
      const billed = yearInvoices.reduce((s, i) => s + i.totalAmount, 0);
      const paid = yearInvoices.reduce((s, i) => s + i.paidAmount, 0);
      const due = yearInvoices.reduce((s, i) => s + i.dueAmount, 0);
      const paidMonths = yearInvoices.filter((i) => i.status === "PAID").length;
      const dueMonths = yearInvoices.filter(
        (i) => i.status === "UNPAID" || i.status === "PARTIAL",
      ).length;

      const byMonth = new Map<number, LedgerInvoiceRow>();
      for (const inv of yearInvoices) {
        if (inv.billingMonth !== null) {
          byMonth.set(inv.billingMonth, inv);
        }
      }

      const overallStatus: "HAS_DUE" | "ALL_PAID" | "NOT_BILLED" =
        yearInvoices.length === 0
          ? "NOT_BILLED"
          : due > 0
            ? "HAS_DUE"
            : "ALL_PAID";

      return {
        ...st,
        yearInvoices,
        byMonth,
        billed,
        paid,
        due,
        paidMonths,
        dueMonths,
        overallStatus,
      };
    });
  }, [studentLedgers, selectedYear]);

  // Monthly Sheet Rows (sorted by Class then Roll Number)
  const monthlySheetData = useMemo(() => {
    const rows = studentLedgers
      .filter((st) => sheetClassId === "ALL" || st.classId === sheetClassId)
      .map((st) => {
        const inv = st.invoices.find(
          (i) => i.billingYear === sheetYear && i.billingMonth === sheetMonth,
        );
        const status: "PAID" | "PARTIAL" | "UNPAID" =
          inv?.status === "PAID"
            ? "PAID"
            : inv?.status === "PARTIAL"
              ? "PARTIAL"
              : "UNPAID";

        return {
          studentId: st.id,
          studentCode: st.studentCode,
          fullName: st.fullName,
          className: st.className,
          rollNumber: st.rollNumber,
          paidAmount: inv?.paidAmount ?? 0,
          dueAmount: inv?.dueAmount ?? 0,
          receiptNumber: inv?.latestReceipt?.receiptNumber ?? "—",
          status,
        };
      })
      .sort((a, b) => {
        const clsCompare = a.className.localeCompare(b.className, undefined, {
          numeric: true,
        });
        if (clsCompare !== 0) return clsCompare;
        return a.rollNumber - b.rollNumber;
      });

    const filteredRows = rows.filter((r) => {
      if (sheetStatusFilter === "PAID") return r.status === "PAID";
      if (sheetStatusFilter === "UNPAID") return r.status !== "PAID";
      return true;
    });

    const paidCount = rows.filter((r) => r.status === "PAID").length;
    const unpaidCount = rows.length - paidCount;
    const totalCollected = rows.reduce((sum, r) => sum + r.paidAmount, 0);

    return {
      rows: filteredRows,
      totalStudents: rows.length,
      paidCount,
      unpaidCount,
      totalCollected,
    };
  }, [studentLedgers, sheetClassId, sheetYear, sheetMonth, sheetStatusFilter]);

  const sheetClassLabel = useMemo(() => {
    if (sheetClassId === "ALL") {
      return isBn ? "সকল শ্রেণি" : "All Active Classes";
    }
    return classes.find((c) => c.id === sheetClassId)?.name ?? "Class";
  }, [sheetClassId, classes, isBn]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return computedStudents.filter((st) => {
      if (classFilter !== "ALL" && st.classId !== classFilter) return false;
      if (statusFilter !== "ALL" && st.overallStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        st.studentCode.toLowerCase().includes(q) ||
        st.fullName.toLowerCase().includes(q) ||
        String(st.rollNumber).includes(q)
      );
    });
  }, [computedStudents, search, classFilter, statusFilter]);

  const totals = useMemo(() => {
    return filteredStudents.reduce(
      (acc, st) => {
        acc.billed += st.billed;
        acc.paid += st.paid;
        acc.due += st.due;
        if (st.due > 0) acc.studentsWithDue += 1;
        return acc;
      },
      { billed: 0, paid: 0, due: 0, studentsWithDue: 0 },
    );
  }, [filteredStudents]);

  const activeStudent = useMemo(
    () => computedStudents.find((s) => s.id === activeStudentId) ?? null,
    [computedStudents, activeStudentId],
  );

  function triggerPrint(target: PrintTarget) {
    setPrintTarget(target);
    requestAnimationFrame(() => window.print());
  }

  function handleDownloadExcelCsv() {
    const monthEn = getMonthLabel(sheetMonth, "en");
    const headers = [
      "SL",
      "Roll",
      "Student ID",
      "Student Name",
      "Class",
      "Month",
      "Paid Amount (BDT)",
      "Remaining Due (BDT)",
      "Status",
      "Receipt No",
    ];

    const escapeCell = (val: string | number) => {
      const str = String(val);
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const lines = [
      headers.join(","),
      ...monthlySheetData.rows.map((row, index) =>
        [
          index + 1,
          row.rollNumber,
          row.studentCode,
          row.fullName,
          row.className,
          `${monthEn} ${sheetYear}`,
          row.paidAmount,
          row.dueAmount,
          row.status,
          row.receiptNumber,
        ]
          .map(escapeCell)
          .join(","),
      ),
    ];

    // UTF-8 BOM ensures Excel opens Bangla & English student names without garbled characters
    const csvBlob = new Blob(["\uFEFF" + lines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(csvBlob);
    const link = document.createElement("a");
    const cleanClass = sheetClassLabel.replace(/\s+/g, "_");
    link.href = url;
    link.download = `Fee_Sheet_${cleanClass}_${monthEn}_${sheetYear}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="font-serif text-3xl font-medium text-foreground">
            {isBn ? "শিক্ষার্থীভিত্তিক ফি ও মাসিক শিট" : "Fee Ledger & Monthly Sheet"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isBn
              ? "মাস ও শ্রেণি সিলেক্ট করে Paid / Unpaid শিক্ষার্থীর মাসিক শিট (PDF ও Excel) তৈরি করুন এবং যেকোনো শিক্ষার্থীর ১২ মাসের হিসাব দেখুন।"
              : "Generate a monthly Paid vs Unpaid student sheet (PDF & Excel) by class, or click any student to inspect their 12-month fee history."}
          </p>
        </div>

        <Button
          type="button"
          variant={showSheetPanel ? "outline" : "default"}
          size="pill"
          onClick={() => setShowSheetPanel((v) => !v)}
        >
          <FileSpreadsheet className="size-4" />
          {isBn ? "মাসিক ফি শিট (PDF / Excel)" : "Monthly Fee Sheet (PDF / Excel)"}
          {showSheetPanel ? (
            <ChevronUp className="size-4" />
          ) : (
            <ChevronDown className="size-4" />
          )}
        </Button>
      </div>

      {/* Monthly Class Paid / Unpaid Sheet Generator (Zero DB mutation — pure live report!) */}
      {showSheetPanel && (
        <Card
          className={cn(
            "border-primary/30",
            printTarget !== "MONTHLY_SHEET" && "print:hidden",
            printTarget === "MONTHLY_SHEET" &&
              "print:border-none print:shadow-none",
          )}
        >
          <CardHeader className="print:hidden">
            <CardTitle className="text-base">
              {isBn
                ? "মাসিক ক্লাস ফি রিপোর্ট শিট (Paid / Unpaid তালিকা)"
                : "Monthly Class Fee Report Sheet (Paid vs Unpaid)"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "মাস ও শ্রেণি বেছে নিয়ে শিট তৈরি করুন — কারা ফি দিয়েছে আর কারা দেয়নি তা রোল ও সিরিয়াল অনুযায়ী দেখুন এবং PDF বা Excel হিসেবে ডাউনলোড করুন।"
                : "Pick a month and class to instantly see every student's Paid / Unpaid status by roll order, and export as PDF or Excel."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Selector Controls */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end print:hidden">
              <div className="space-y-1.5">
                <Label className="text-xs">{isBn ? "মাস" : "Month"}</Label>
                <Select
                  value={String(sheetMonth)}
                  onChange={(e) => {
                    setSheetMonth(Number(e.target.value));
                    setSheetGenerated(true);
                  }}
                >
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {isBn ? m.bn : m.en}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{isBn ? "সাল" : "Year"}</Label>
                <Input
                  type="number"
                  min={2020}
                  max={2040}
                  value={sheetYear}
                  onChange={(e) => {
                    setSheetYear(Number(e.target.value));
                    setSheetGenerated(true);
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{isBn ? "শ্রেণি" : "Class"}</Label>
                <Select
                  value={sheetClassId}
                  onChange={(e) => {
                    setSheetClassId(e.target.value);
                    setSheetGenerated(true);
                  }}
                >
                  <option value="ALL">
                    {isBn ? "সকল শ্রেণি" : "All Active Classes"}
                  </option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{isBn ? "ফিল্টার" : "Show"}</Label>
                <Select
                  value={sheetStatusFilter}
                  onChange={(e) => {
                    setSheetStatusFilter(
                      e.target.value as "ALL" | "PAID" | "UNPAID",
                    );
                    setSheetGenerated(true);
                  }}
                >
                  <option value="ALL">
                    {isBn ? "সব শিক্ষার্থী" : "All Students"}
                  </option>
                  <option value="PAID">
                    {isBn ? "শুধু পরিশোধিত (Paid)" : "Paid Only"}
                  </option>
                  <option value="UNPAID">
                    {isBn ? "শুধু বাকি (Unpaid / Partial)" : "Unpaid / Partial Only"}
                  </option>
                </Select>
              </div>

              <Button
                type="button"
                className="rounded-full"
                onClick={() => {
                  setActiveStudentId(null);
                  setActiveReceipt(null);
                  setSheetGenerated(true);
                }}
              >
                <FileSpreadsheet className="size-4" />
                {isBn ? "মাসিক শিট তৈরি করুন" : "Generate Monthly Sheet"}
              </Button>
            </div>

            {/* Rendered Printable Monthly Fee Sheet Table */}
            {sheetGenerated && (
              <div className="space-y-4 rounded-xl border border-border bg-white p-5 text-zinc-900 print:border-none print:p-0">
                {/* Official Print + Preview Sheet Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#f15a24] pb-4">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#f9733a] to-[#e54d1a] text-white">
                      <GraduationCap className="size-5" />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-zinc-900">
                        {school.name}
                      </h2>
                      <p className="text-xs text-zinc-500">
                        {isBn
                          ? `মাসিক ফি কালেকশন ও বকেয়া শিট — ${getMonthLabel(sheetMonth, "bn")} ${sheetYear} (${sheetClassLabel})`
                          : `Monthly Fee Collection & Due Sheet — ${getMonthLabel(sheetMonth, "en")} ${sheetYear} (${sheetClassLabel})`}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 print:hidden">
                    <Button
                      type="button"
                      size="sm"
                      className="rounded-full"
                      disabled={monthlySheetData.rows.length === 0}
                      onClick={() => triggerPrint("MONTHLY_SHEET")}
                    >
                      <Printer className="size-3.5" />
                      {isBn ? "প্রিন্ট / PDF সেভ" : "Print / Save PDF"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      disabled={monthlySheetData.rows.length === 0}
                      onClick={handleDownloadExcelCsv}
                    >
                      <Download className="size-3.5" />
                      {isBn ? "Excel (CSV) ডাউনলোড" : "Download Excel"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setSheetGenerated(false)}
                      className="rounded-full"
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                </div>

                {/* Sheet Summary Bar */}
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 bg-[#f8f7f4] p-3.5 text-center text-xs sm:grid-cols-4">
                  <div>
                    <p className="text-zinc-500">
                      {isBn ? "মোট শিক্ষার্থী" : "Total Students"}
                    </p>
                    <p className="mt-0.5 text-base font-bold text-zinc-900">
                      {monthlySheetData.totalStudents}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">
                      {isBn ? "পরিশোধ করেছে (Paid)" : "Paid"}
                    </p>
                    <p className="mt-0.5 text-base font-bold text-emerald-700">
                      {monthlySheetData.paidCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">
                      {isBn ? "বাকি আছে (Unpaid)" : "Unpaid / Partial"}
                    </p>
                    <p className="mt-0.5 text-base font-bold text-[#c2410c]">
                      {monthlySheetData.unpaidCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">
                      {isBn ? "এই মাসে মোট আদায়" : "Month Collected"}
                    </p>
                    <p className="mt-0.5 text-base font-bold text-zinc-900">
                      {formatBdt(monthlySheetData.totalCollected)}
                    </p>
                  </div>
                </div>

                {/* Excel-style Serial Table */}
                {monthlySheetData.rows.length === 0 ? (
                  <p className="py-8 text-center text-sm text-zinc-500">
                    {isBn
                      ? "নির্বাচিত ফিল্টারে কোনো শিক্ষার্থী পাওয়া যায়নি।"
                      : "No students match this filter."}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-y border-zinc-300 bg-zinc-50 text-xs uppercase text-zinc-600">
                          <th className="px-3 py-2.5 font-semibold">SL</th>
                          <th className="px-3 py-2.5 font-semibold">
                            {isBn ? "রোল" : "Roll"}
                          </th>
                          <th className="px-3 py-2.5 font-semibold">
                            {isBn ? "স্টুডেন্ট আইডি" : "Student ID"}
                          </th>
                          <th className="px-3 py-2.5 font-semibold">
                            {isBn ? "শিক্ষার্থীর নাম" : "Student Name"}
                          </th>
                          <th className="px-3 py-2.5 font-semibold">
                            {isBn ? "শ্রেণি" : "Class"}
                          </th>
                          <th className="px-3 py-2.5 text-right font-semibold">
                            {isBn ? "পরিশোধিত" : "Paid"}
                          </th>
                          <th className="px-3 py-2.5 text-center font-semibold">
                            {isBn ? "স্ট্যাটাস" : "Status"}
                          </th>
                          <th className="px-3 py-2.5 font-semibold">
                            {isBn ? "রসিদ নম্বর" : "Receipt No."}
                          </th>
                          <th className="px-3 py-2.5 text-right font-semibold print:hidden">
                            {isBn ? "অ্যাকশন" : "Action"}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {monthlySheetData.rows.map((row, idx) => (
                          <tr key={row.studentId} className="hover:bg-zinc-50/80">
                            <td className="px-3 py-2.5 text-xs font-medium text-zinc-500">
                              {idx + 1}
                            </td>
                            <td className="px-3 py-2.5 font-semibold text-zinc-900">
                              #{row.rollNumber}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-xs font-semibold text-[#c2410c]">
                              {row.studentCode}
                            </td>
                            <td className="px-3 py-2.5 font-medium text-zinc-900">
                              {row.fullName}
                            </td>
                            <td className="px-3 py-2.5 text-xs text-zinc-600">
                              {row.className}
                            </td>
                            <td className="px-3 py-2.5 text-right text-xs font-semibold text-zinc-900">
                              {row.paidAmount > 0
                                ? formatBdt(row.paidAmount)
                                : "৳0"}
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              {row.status === "PAID" ? (
                                <Badge variant="success">PAID</Badge>
                              ) : row.status === "PARTIAL" ? (
                                <Badge variant="indigo">PARTIAL</Badge>
                              ) : (
                                <Badge variant="default">UNPAID</Badge>
                              )}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-xs text-zinc-600">
                              {row.receiptNumber}
                            </td>
                            <td className="px-3 py-2.5 text-right print:hidden">
                              {row.status !== "PAID" ? (
                                <Link
                                  href={`/staff/collect?student=${row.studentId}&month=${sheetMonth}`}
                                  className={cn(
                                    buttonVariants({
                                      variant: "outline",
                                      size: "sm",
                                    }),
                                    "rounded-full",
                                  )}
                                >
                                  <Wallet className="size-3.5" />
                                  {isBn ? "ফি নিন" : "Collect"}
                                </Link>
                              ) : (
                                <span className="text-xs text-emerald-700 font-medium">
                                  ✓
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Print-only footer signatures */}
                <div className="hidden items-end justify-between pt-10 text-xs text-zinc-500 print:flex">
                  <div>
                    <div className="mb-1 h-px w-36 bg-zinc-400" />
                    <p>{isBn ? "অফিস স্টাফের স্বাক্ষর" : "Office Staff Signature"}</p>
                  </div>
                  <div className="text-right">
                    <div className="mb-1 ml-auto h-px w-36 bg-zinc-400" />
                    <p>{isBn ? "প্রধান শিক্ষকের স্বাক্ষর" : "Principal Signature"}</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Printable Receipt Modal Panel */}
      {activeReceipt && (
        <Card
          className={cn(
            "border-success/30",
            printTarget !== "RECEIPT" && "print:hidden",
            printTarget === "RECEIPT" && "print:border-none print:shadow-none",
          )}
        >
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 print:hidden">
            <div>
              <CardTitle className="font-mono text-base">
                {activeReceipt.receiptNumber}
              </CardTitle>
              <CardDescription>
                {activeReceipt.studentName} ({activeReceipt.studentCode})
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="pill"
                onClick={() => triggerPrint("RECEIPT")}
              >
                <Printer className="size-4" />
                {isBn ? "রসিদ প্রিন্ট / পিডিএফ" : "Print / Save PDF"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setActiveReceipt(null)}
                className="rounded-full"
              >
                <X className="size-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="bg-surface/60 py-6 print:bg-white print:p-0">
            <FeeReceiptCard receipt={activeReceipt} school={school} />
          </CardContent>
        </Card>
      )}

      {/* Selected Student 12-Month Detailed Fee Statement (Printable as PDF!) */}
      {activeStudent && !activeReceipt && (
        <Card
          className={cn(
            "border-primary/30",
            printTarget !== "STUDENT_STATEMENT" && "print:hidden",
            printTarget === "STUDENT_STATEMENT" &&
              "print:border-none print:shadow-none",
          )}
        >
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 print:hidden">
            <div>
              <CardTitle className="text-lg">
                {activeStudent.fullName} — {selectedYear}{" "}
                {isBn ? "সালের ১২ মাসের হিসাব" : "Fee History (Jan – Dec)"}
              </CardTitle>
              <CardDescription>
                {activeStudent.studentCode} • {activeStudent.className} (Roll #
                {activeStudent.rollNumber}) •{" "}
                {isBn ? "পরিশোধিত:" : "Paid:"}{" "}
                <strong className="text-success">
                  {formatBdt(activeStudent.paid)}
                </strong>{" "}
                • {isBn ? "বকেয়া:" : "Due:"}{" "}
                <strong className="text-primary">
                  {formatBdt(activeStudent.due)}
                </strong>
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/staff/collect?student=${activeStudent.id}`}
                className={cn(
                  buttonVariants({ variant: "default", size: "pill" }),
                )}
              >
                <Wallet className="size-4" />
                {isBn ? "ফি গ্রহণ করুন" : "Collect Fee"}
              </Link>
              <Button
                type="button"
                variant="outline"
                size="pill"
                onClick={() => triggerPrint("STUDENT_STATEMENT")}
              >
                <Printer className="size-4" />
                {isBn ? "স্টেটমেন্ট প্রিন্ট / পিডিএফ" : "Print / Save PDF"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setActiveStudentId(null)}
                className="rounded-full"
              >
                <X className="size-4" />
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="hidden items-center justify-between border-b-2 border-[#f15a24] pb-4 print:flex">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#f15a24] text-white">
                  <GraduationCap className="size-5" />
                </span>
                <div>
                  <p className="text-lg font-bold text-zinc-900">{school.name}</p>
                  {school.address && (
                    <p className="text-xs text-zinc-500">{school.address}</p>
                  )}
                </div>
              </div>
              <div className="text-right text-xs">
                <p className="font-bold uppercase text-[#c2410c]">
                  {isBn
                    ? "শিক্ষার্থীর বাৎসরিক ফি স্টেটমেন্ট"
                    : "Student Annual Fee Statement"}
                </p>
                <p className="font-semibold text-zinc-900">
                  {activeStudent.fullName} ({activeStudent.studentCode})
                </p>
                <p className="text-zinc-500">
                  {activeStudent.className} • Roll #{activeStudent.rollNumber} •{" "}
                  {selectedYear}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="pb-2.5 pr-4 font-medium">
                      {isBn ? "মাস" : "Month"}
                    </th>
                    <th className="pb-2.5 pr-4 font-medium">
                      {isBn ? "ফি-এর বিবরণ" : "Fee Items"}
                    </th>
                    <th className="pb-2.5 pr-4 font-medium">
                      {isBn ? "মোট বিল" : "Total"}
                    </th>
                    <th className="pb-2.5 pr-4 font-medium">
                      {isBn ? "জমা" : "Paid"}
                    </th>
                    <th className="pb-2.5 pr-4 font-medium">
                      {isBn ? "বকেয়া" : "Due"}
                    </th>
                    <th className="pb-2.5 pr-4 font-medium">
                      {isBn ? "স্ট্যাটাস" : "Status"}
                    </th>
                    <th className="pb-2.5 text-right font-medium print:hidden">
                      {isBn ? "অ্যাকশন" : "Action"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {MONTH_OPTIONS.map((m) => {
                    const inv = activeStudent.byMonth.get(m.value);
                    return (
                      <tr key={m.value} className="hover:bg-surface/50">
                        <td className="py-2.5 pr-4 font-medium text-foreground">
                          {isBn ? m.bn : m.en} {selectedYear}
                        </td>
                        <td className="py-2.5 pr-4 text-xs text-muted-foreground">
                          {inv && inv.items.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {inv.items.map((item) => (
                                <span
                                  key={item.id}
                                  className="rounded-md bg-surface px-2 py-0.5 text-[11px] text-foreground"
                                >
                                  {item.title}: {formatBdt(item.amount)}
                                </span>
                              ))}
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="py-2.5 pr-4 text-xs font-medium">
                          {inv ? formatBdt(inv.totalAmount) : "—"}
                        </td>
                        <td className="py-2.5 pr-4 text-xs font-medium text-success">
                          {inv ? formatBdt(inv.paidAmount) : "—"}
                        </td>
                        <td className="py-2.5 pr-4 text-xs font-semibold text-primary">
                          {inv ? formatBdt(inv.dueAmount) : "—"}
                        </td>
                        <td className="py-2.5 pr-4">
                          {!inv ? (
                            <Badge variant="outline">
                              {isBn ? "দেওয়া হয়নি" : "Unpaid"}
                            </Badge>
                          ) : inv.status === "PAID" ? (
                            <Badge variant="success">
                              {isBn ? "পরিশোধিত" : "PAID"}
                            </Badge>
                          ) : inv.status === "PARTIAL" ? (
                            <Badge variant="indigo">
                              {isBn ? "আংশিক" : "PARTIAL"}
                            </Badge>
                          ) : (
                            <Badge variant="default">
                              {isBn ? "বকেয়া" : "UNPAID"}
                            </Badge>
                          )}
                        </td>
                        <td className="py-2.5 text-right print:hidden">
                          {inv?.status === "PAID" && inv.latestReceipt ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="rounded-full"
                              onClick={() => setActiveReceipt(inv.latestReceipt)}
                            >
                              <Receipt className="size-3.5" />
                              {isBn ? "রসিদ" : "Receipt"}
                            </Button>
                          ) : (
                            <Link
                              href={`/staff/collect?student=${activeStudent.id}&month=${m.value}`}
                              className={cn(
                                buttonVariants({ variant: "outline", size: "sm" }),
                                "rounded-full",
                              )}
                            >
                              <Wallet className="size-3.5" />
                              {isBn ? "ফি নিন" : "Collect"}
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "মোট শিক্ষার্থী (ফিল্টার)" : "Students Shown"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              {filteredStudents.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn
                ? `${selectedYear} সালে মোট আদায়`
                : `Collected (${selectedYear})`}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-success">
              {formatBdt(totals.paid)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "মোট বকেয়া" : "Total Remaining Due"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-primary">
              {formatBdt(totals.due)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "বকেয়া আছে এমন শিক্ষার্থী" : "Students With Due"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              {totals.studentsWithDue}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters + 1-Row-Per-Student Table */}
      <Card className="print:hidden">
        <CardContent className="space-y-5 pt-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={
                  isBn
                    ? "স্টুডেন্ট আইডি (SM-0001), নাম বা রোল..."
                    : "Student ID (SM-0001), name, or roll..."
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              <option value="ALL">{isBn ? "সব শ্রেণি" : "All Classes"}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>

            <Input
              type="number"
              min={2020}
              max={2040}
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
            />

            <Select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as
                    | "ALL"
                    | "HAS_DUE"
                    | "ALL_PAID"
                    | "NOT_BILLED",
                )
              }
            >
              <option value="ALL">{isBn ? "সব স্ট্যাটাস" : "All Status"}</option>
              <option value="HAS_DUE">
                {isBn ? "বকেয়া আছে" : "Has Due"}
              </option>
              <option value="ALL_PAID">
                {isBn ? "সম্পূর্ণ পরিশোধিত" : "All Paid"}
              </option>
              <option value="NOT_BILLED">
                {isBn ? "কোনো বিল নেই" : "No Bills Yet"}
              </option>
            </Select>
          </div>

          {filteredStudents.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {isBn ? "কোনো শিক্ষার্থী পাওয়া যায়নি।" : "No students found."}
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
                      {isBn ? "শ্রেণি ও রোল" : "Class & Roll"}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn
                        ? `${selectedYear} সালের মাসিক হিসাব`
                        : `${selectedYear} Monthly Status`}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "জমা / বকেয়া" : "Paid / Due"}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "স্ট্যাটাস" : "Status"}
                    </th>
                    <th className="pb-3 text-right font-medium">
                      {isBn ? "অ্যাকশন" : "Actions"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {filteredStudents.map((st) => {
                    const isOpen = activeStudentId === st.id;
                    return (
                      <tr
                        key={st.id}
                        className={cn(
                          "hover:bg-surface/60",
                          isOpen && "bg-primary-soft/30",
                        )}
                      >
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-2.5">
                            <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary-soft text-xs font-bold text-primary">
                              {st.photoUrl ? (
                                <Image
                                  src={st.photoUrl}
                                  alt={st.fullName}
                                  fill
                                  sizes="36px"
                                  className="object-cover"
                                />
                              ) : (
                                st.fullName.trim().charAt(0).toUpperCase() || "S"
                              )}
                            </span>
                            <div>
                              <p className="font-medium text-foreground">
                                {st.fullName}
                              </p>
                              <p className="font-mono text-xs text-primary">
                                {st.studentCode}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-muted-foreground">
                          <p className="font-medium text-foreground">
                            {st.className}
                          </p>
                          <p>Roll #{st.rollNumber}</p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="flex flex-wrap items-center gap-1">
                            {MONTH_OPTIONS.map((m) => {
                              const inv = st.byMonth.get(m.value);
                              const colorClass =
                                inv?.status === "PAID"
                                  ? "bg-emerald-500 text-white"
                                  : inv?.status === "PARTIAL"
                                    ? "bg-indigo-500 text-white"
                                    : inv?.status === "UNPAID"
                                      ? "bg-amber-500 text-white"
                                      : "bg-muted text-muted-foreground";
                              return (
                                <span
                                  key={m.value}
                                  title={`${m.en}: ${inv ? inv.status : "Not Paid"}`}
                                  className={cn(
                                    "inline-flex h-5 w-6 items-center justify-center rounded text-[10px] font-semibold",
                                    colorClass,
                                  )}
                                >
                                  {m.en.slice(0, 1)}
                                </span>
                              );
                            })}
                          </div>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {st.paidMonths}{" "}
                            {isBn ? "মাস পরিশোধিত" : "Paid"} • {st.dueMonths}{" "}
                            {isBn ? "মাস বকেয়া" : "Due"}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4 text-xs">
                          <span className="font-semibold text-success">
                            {formatBdt(st.paid)}
                          </span>{" "}
                          /{" "}
                          <span
                            className={cn(
                              "font-semibold",
                              st.due > 0
                                ? "text-primary"
                                : "text-muted-foreground",
                            )}
                          >
                            {formatBdt(st.due)}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4">
                          {st.overallStatus === "HAS_DUE" ? (
                            <Badge variant="default">
                              {isBn ? "বকেয়া" : "Due"} {formatBdt(st.due)}
                            </Badge>
                          ) : st.overallStatus === "ALL_PAID" ? (
                            <Badge variant="success">
                              {isBn ? "পরিশোধিত" : "All Paid"}
                            </Badge>
                          ) : (
                            <Badge variant="outline">
                              {isBn ? "বিল নেই" : "No Bills"}
                            </Badge>
                          )}
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="rounded-full"
                              onClick={() => {
                                setActiveReceipt(null);
                                setActiveStudentId(st.id);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                            >
                              <Eye className="size-3.5" />
                              {isBn ? "১২ মাসের হিসাব" : "12-Month History"}
                            </Button>
                            <Link
                              href={`/staff/collect?student=${st.id}`}
                              className={cn(
                                buttonVariants({
                                  variant: "default",
                                  size: "sm",
                                }),
                                "rounded-full",
                              )}
                            >
                              <Wallet className="size-3.5" />
                              {isBn ? "ফি নিন" : "Collect"}
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
