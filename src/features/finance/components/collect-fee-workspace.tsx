"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Printer,
  Receipt,
  Search,
  Wallet,
  X,
} from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  collectDirectMonthFeeAction,
  collectFeePaymentAction,
} from "@/features/finance/actions";
import { FeeReceiptCard } from "@/features/finance/components/fee-receipt-card";
import {
  formatBdt,
  getMonthLabel,
  MONTH_OPTIONS,
  PAYMENT_METHODS,
  type ReceiptSnapshotData,
} from "@/features/finance/constants";
import type { IdCardSchoolProfile } from "@/features/students/components/student-id-card";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type {
  FeeFrequency,
  InvoiceStatus,
  PaymentMethod,
} from "../../../../prisma/generated/client/client";

interface FeeCategoryOption {
  id: string;
  name: string;
  code: string;
  frequency: FeeFrequency;
}

interface FeeStructureOption {
  academicYearId: string;
  classId: string;
  feeCategoryId: string;
  amount: number;
  isMandatory: boolean;
}

interface StudentInvoiceRow {
  id: string;
  invoiceNumber: string;
  title: string;
  billingYear: number;
  billingMonth: number | null;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  status: InvoiceStatus;
  items: { id: string; title: string; amount: number }[];
  latestReceipt: ReceiptSnapshotData | null;
}

interface CollectStudentRow {
  id: string;
  studentCode: string;
  fullName: string;
  photoUrl: string | null;
  enrollment: {
    id: string;
    rollNumber: number;
    classId: string;
    className: string;
    academicYearId: string;
    academicYearName: string;
  } | null;
  invoices: StudentInvoiceRow[];
}

interface CollectFeeWorkspaceProps {
  school: IdCardSchoolProfile;
  classes: { id: string; name: string }[];
  categories: FeeCategoryOption[];
  feeStructures: FeeStructureOption[];
  students: CollectStudentRow[];
  initialStudentId?: string;
  initialMonth?: number;
}

export function CollectFeeWorkspace({
  school,
  classes,
  categories,
  feeStructures,
  students,
  initialStudentId,
  initialMonth,
}: CollectFeeWorkspaceProps) {
  const router = useRouter();
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const now = new Date();
  const defaultMonth =
    initialMonth && initialMonth >= 1 && initialMonth <= 12
      ? initialMonth
      : now.getMonth() + 1;

  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    () =>
      (initialStudentId && students.some((s) => s.id === initialStudentId)
        ? initialStudentId
        : students[0]?.id) ?? "",
  );
  const [billingYear, setBillingYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(defaultMonth);

  // Per-month selected fee item overrides (checkbox & editable amount)
  const [checkedCategories, setCheckedCategories] = useState<
    Record<string, boolean>
  >({});
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>(
    {},
  );
  const [extraFeeTitle, setExtraFeeTitle] = useState("");
  const [extraFeeAmount, setExtraFeeAmount] = useState("");

  // Payment input state
  const [payAmountInput, setPayAmountInput] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [referenceNote, setReferenceNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [issuedReceipt, setIssuedReceipt] = useState<ReceiptSnapshotData | null>(
    null,
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((st) => {
      if (classFilter !== "ALL" && st.enrollment?.classId !== classFilter) {
        return false;
      }
      if (!q) return true;
      return (
        st.studentCode.toLowerCase().includes(q) ||
        st.fullName.toLowerCase().includes(q) ||
        String(st.enrollment?.rollNumber ?? "").includes(q)
      );
    });
  }, [students, search, classFilter]);

  const selectedStudent = useMemo(
    () =>
      students.find((s) => s.id === selectedStudentId) ??
      filteredStudents[0] ??
      null,
    [students, filteredStudents, selectedStudentId],
  );

  // Map billingMonth (1..12) -> invoice for selected student & billingYear
  const monthInvoiceMap = useMemo(() => {
    const map = new Map<number, StudentInvoiceRow>();
    if (!selectedStudent) return map;
    for (const inv of selectedStudent.invoices) {
      if (inv.billingYear === billingYear && inv.billingMonth !== null) {
        map.set(inv.billingMonth, inv);
      }
    }
    return map;
  }, [selectedStudent, billingYear]);

  const activeMonthInvoice = monthInvoiceMap.get(selectedMonth) ?? null;

  // Build permanent fee options for the selected student's class
  const classFeeOptions = useMemo(() => {
    const yearId = selectedStudent?.enrollment?.academicYearId;
    const clsId = selectedStudent?.enrollment?.classId;
    return categories.map((cat) => {
      const matched = feeStructures.find(
        (fs) =>
          fs.feeCategoryId === cat.id &&
          fs.classId === clsId &&
          (!yearId || fs.academicYearId === yearId),
      );
      const fallback =
        cat.code === "TUITION"
          ? 1000
          : cat.code === "EXAM"
            ? 300
            : cat.code === "DEVLIB"
              ? 150
              : 100;
      return {
        ...cat,
        defaultAmount: matched ? matched.amount : fallback,
        defaultChecked: cat.code === "TUITION" || cat.code === "UTILITY",
      };
    });
  }, [categories, feeStructures, selectedStudent]);

  function isCatChecked(catId: string, defaultChecked: boolean): boolean {
    if (catId in checkedCategories) return checkedCategories[catId];
    return defaultChecked;
  }

  function getCatAmountStr(catId: string, defaultAmount: number): string {
    if (catId in customAmounts) return customAmounts[catId];
    return String(defaultAmount);
  }

  const computedDirectTotal = useMemo(() => {
    let total = 0;
    for (const opt of classFeeOptions) {
      const checked =
        opt.id in checkedCategories
          ? checkedCategories[opt.id]
          : opt.defaultChecked;
      if (checked) {
        const raw =
          opt.id in customAmounts
            ? customAmounts[opt.id]
            : String(opt.defaultAmount);
        const val = Number(raw);
        if (Number.isFinite(val) && val > 0) total += val;
      }
    }
    const extraVal = Number(extraFeeAmount);
    if (extraFeeTitle.trim() && Number.isFinite(extraVal) && extraVal > 0) {
      total += extraVal;
    }
    return Number(total.toFixed(2));
  }, [
    classFeeOptions,
    checkedCategories,
    customAmounts,
    extraFeeTitle,
    extraFeeAmount,
  ]);

  const effectiveDueOrTotal = activeMonthInvoice
    ? activeMonthInvoice.dueAmount
    : computedDirectTotal;

  const effectivePayAmountStr =
    payAmountInput.trim() !== ""
      ? payAmountInput
      : effectiveDueOrTotal > 0
        ? String(effectiveDueOrTotal)
        : "";

  function resetCounterInputs() {
    setPayAmountInput("");
    setReferenceNote("");
    setExtraFeeTitle("");
    setExtraFeeAmount("");
    setFeedback(null);
  }

  async function handleCollectExistingInvoice() {
    if (!activeMonthInvoice) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      const amount = Number(effectivePayAmountStr);
      const res = await collectFeePaymentAction({
        invoiceId: activeMonthInvoice.id,
        amount,
        paymentMethod,
        referenceNote,
      });

      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setIssuedReceipt(res.data.receipt);
      setPayAmountInput("");
      setReferenceNote("");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDirectCollect(saveAsUnpaidOnly = false) {
    if (!selectedStudent?.enrollment) return;
    setFeedback(null);

    const selectedItems: {
      feeCategoryId?: string | null;
      title: string;
      amount: number;
    }[] = [];

    for (const opt of classFeeOptions) {
      if (isCatChecked(opt.id, opt.defaultChecked)) {
        const amt = Number(getCatAmountStr(opt.id, opt.defaultAmount));
        if (Number.isFinite(amt) && amt > 0) {
          selectedItems.push({
            feeCategoryId: opt.id,
            title: opt.name,
            amount: amt,
          });
        }
      }
    }

    const extraAmt = Number(extraFeeAmount);
    if (extraFeeTitle.trim() && Number.isFinite(extraAmt) && extraAmt > 0) {
      selectedItems.push({
        feeCategoryId: null,
        title: extraFeeTitle.trim(),
        amount: extraAmt,
      });
    }

    if (selectedItems.length === 0) {
      setFeedback({
        type: "error",
        text: isBn
          ? "কমপক্ষে একটি ফি আইটেম নির্বাচন করুন।"
          : "Please select at least one fee item.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const payAmount = saveAsUnpaidOnly ? 0 : Number(effectivePayAmountStr);
      const res = await collectDirectMonthFeeAction({
        studentId: selectedStudent.id,
        enrollmentId: selectedStudent.enrollment.id,
        academicYearId: selectedStudent.enrollment.academicYearId,
        billingYear,
        billingMonth: selectedMonth,
        items: selectedItems,
        payAmount,
        paymentMethod,
        referenceNote,
        saveAsUnpaidOnly,
      });

      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      if (res.data.receipt) {
        setIssuedReceipt(res.data.receipt);
      } else {
        setFeedback({
          type: "success",
          text:
            res.message ||
            (isBn
              ? "বকেয়া বিল সংরক্ষণ করা হয়েছে।"
              : "Unpaid due saved for this month."),
        });
      }

      setPayAmountInput("");
      setReferenceNote("");
      setExtraFeeTitle("");
      setExtraFeeAmount("");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="font-serif text-3xl font-medium text-foreground">
          {isBn ? "ফি সংগ্রহ ও রসিদ" : "Collect Fee"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isBn
            ? "শিক্ষার্থী ও মাস নির্বাচন করে নির্ধারিত ফি আইটেমগুলো টিক দিয়ে এক ক্লিকেই টাকা গ্রহণ ও অফিশিয়াল রসিদ প্রিন্ট করুন।"
            : "Select a student and month, check the applicable school fee items, and collect payment with an instant printable receipt."}
        </p>
      </div>

      {/* Printable Issued Receipt Panel */}
      {issuedReceipt && (
        <Card className="border-success/30 print:border-none print:shadow-none">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex items-center gap-2 text-success">
              <CheckCircle2 className="size-5" />
              <div>
                <CardTitle className="text-base">
                  {isBn
                    ? `অফিশিয়াল রসিদ (${issuedReceipt.receiptNumber})`
                    : `Official Receipt (${issuedReceipt.receiptNumber})`}
                </CardTitle>
                <CardDescription>
                  {issuedReceipt.studentName} ({issuedReceipt.studentCode}) —{" "}
                  {formatBdt(issuedReceipt.paidAmountNow)}
                </CardDescription>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" size="pill" onClick={() => window.print()}>
                <Printer className="size-4" />
                {isBn ? "রসিদ প্রিন্ট / পিডিএফ" : "Print / Save PDF"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setIssuedReceipt(null)}
                className="rounded-full"
              >
                <X className="size-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="bg-surface/60 py-6 print:bg-white print:p-0">
            <FeeReceiptCard receipt={issuedReceipt} school={school} />
          </CardContent>
        </Card>
      )}

      {feedback && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm print:hidden",
            feedback.type === "success"
              ? "border-success/25 bg-success-soft text-success"
              : "border-destructive/25 bg-destructive/5 text-destructive",
          )}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="size-4 shrink-0" />
          ) : (
            <AlertCircle className="size-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 print:hidden">
        {/* Left: Student Picker */}
        <Card className="xl:col-span-4">
          <CardHeader className="space-y-3">
            <CardTitle className="text-base">
              {isBn ? "শিক্ষার্থী নির্বাচন করুন" : "Select Student"}
            </CardTitle>
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={
                    isBn
                      ? "আইডি (SM-0001), নাম বা রোল..."
                      : "ID (SM-0001), name, or roll..."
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
                <option value="ALL">
                  {isBn ? "সব শ্রেণি" : "All Classes"}
                </option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
          </CardHeader>

          <CardContent className="max-h-[600px] space-y-2 overflow-y-auto">
            {filteredStudents.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {isBn ? "কোনো শিক্ষার্থী পাওয়া যায়নি।" : "No students found."}
              </p>
            ) : (
              filteredStudents.map((st) => {
                const yearInvoices = st.invoices.filter(
                  (i) => i.billingYear === billingYear,
                );
                const paidCount = yearInvoices.filter(
                  (i) => i.status === "PAID",
                ).length;
                const totalDue = yearInvoices.reduce(
                  (sum, inv) => sum + inv.dueAmount,
                  0,
                );
                const active = selectedStudent?.id === st.id;

                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(st.id);
                      setCheckedCategories({});
                      setCustomAmounts({});
                      resetCounterInputs();
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer",
                      active
                        ? "border-primary bg-primary-soft/60"
                        : "border-border bg-background hover:bg-surface",
                    )}
                  >
                    <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary-soft text-xs font-bold text-primary">
                      {st.photoUrl ? (
                        <Image
                          src={st.photoUrl}
                          alt={st.fullName}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      ) : (
                        st.fullName.trim().charAt(0).toUpperCase() || "S"
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {st.fullName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        <span className="font-mono text-primary">
                          {st.studentCode}
                        </span>
                        {st.enrollment
                          ? ` • ${st.enrollment.className} (#${st.enrollment.rollNumber})`
                          : ""}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {paidCount}/12 {isBn ? "মাস পরিশোধিত" : "months paid"}
                      </p>
                    </div>
                    {totalDue > 0 ? (
                      <Badge variant="default" className="shrink-0">
                        {formatBdt(totalDue)}
                      </Badge>
                    ) : (
                      <Badge variant="success" className="shrink-0">
                        {isBn ? "ক্লিয়ার" : "Clear"}
                      </Badge>
                    )}
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Right: 12-Month Calendar + Direct Multi-Item Fee Counter */}
        <div className="space-y-5 xl:col-span-8">
          {!selectedStudent ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                {isBn
                  ? "বাম পাশ থেকে একজন শিক্ষার্থী নির্বাচন করুন।"
                  : "Select a student from the left list."}
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Student Header + Year Selector */}
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="flex items-center gap-3.5">
                    <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary-soft text-base font-bold text-primary">
                      {selectedStudent.photoUrl ? (
                        <Image
                          src={selectedStudent.photoUrl}
                          alt={selectedStudent.fullName}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      ) : (
                        selectedStudent.fullName.trim().charAt(0).toUpperCase() ||
                        "S"
                      )}
                    </span>
                    <div>
                      <h2 className="text-lg font-medium text-foreground">
                        {selectedStudent.fullName}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        <span className="font-mono font-medium text-primary">
                          {selectedStudent.studentCode}
                        </span>
                        {selectedStudent.enrollment
                          ? ` • ${selectedStudent.enrollment.className} • Roll #${selectedStudent.enrollment.rollNumber}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Label className="text-xs text-muted-foreground">
                      {isBn ? "সাল:" : "Year:"}
                    </Label>
                    <Input
                      type="number"
                      min={2020}
                      max={2040}
                      value={billingYear}
                      onChange={(e) => setBillingYear(Number(e.target.value))}
                      className="w-24"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* 12-Month Interactive Status Grid */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    {isBn
                      ? `${billingYear} সালের ১২ মাসের ফি অবস্থা`
                      : `${billingYear} Monthly Fee Overview (Jan – Dec)`}
                  </CardTitle>
                  <CardDescription>
                    {isBn
                      ? "যেকোনো মাসে ক্লিক করুন — পরিশোধিত মাসের রসিদ দেখতে পারবেন অথবা নতুন মাসের ফি সরাসরি আদায় করতে পারবেন।"
                      : "Click any month below to collect its fee directly, pay remaining due, or reprint a paid receipt."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                    {MONTH_OPTIONS.map((m) => {
                      const inv = monthInvoiceMap.get(m.value);
                      const isSelected = selectedMonth === m.value;

                      let badgeText = isBn ? "নেই" : "Unbilled";
                      let stateStyle =
                        "border-border bg-surface/50 text-foreground hover:bg-muted";

                      if (inv?.status === "PAID") {
                        badgeText = isBn ? "পরিশোধিত" : "Paid";
                        stateStyle =
                          "border-emerald-200 bg-emerald-50/80 text-emerald-800";
                      } else if (inv?.status === "PARTIAL") {
                        badgeText = formatBdt(inv.dueAmount);
                        stateStyle =
                          "border-indigo-200 bg-indigo-50/80 text-indigo-800";
                      } else if (inv?.status === "UNPAID") {
                        badgeText = formatBdt(inv.dueAmount);
                        stateStyle =
                          "border-amber-200 bg-amber-50/80 text-amber-800";
                      }

                      return (
                        <button
                          key={m.value}
                          type="button"
                          onClick={() => {
                            setSelectedMonth(m.value);
                            resetCounterInputs();
                          }}
                          className={cn(
                            "flex flex-col items-start rounded-xl border p-2.5 text-left transition-all cursor-pointer",
                            stateStyle,
                            isSelected &&
                              "ring-2 ring-primary ring-offset-1 border-primary",
                          )}
                        >
                          <span className="text-xs font-medium">
                            {isBn ? m.bn : m.en.slice(0, 3)}
                          </span>
                          <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-normal">
                            {inv?.status === "PAID" && (
                              <Check className="size-3 shrink-0" />
                            )}
                            {(inv?.status === "UNPAID" ||
                              inv?.status === "PARTIAL") && (
                              <Clock className="size-3 shrink-0" />
                            )}
                            {badgeText}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Selected Month Action Panel */}
              <Card className="border-primary/25">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-lg">
                        {getMonthLabel(selectedMonth, locale)} {billingYear} —{" "}
                        {selectedStudent.fullName}
                      </CardTitle>
                      <CardDescription>
                        {activeMonthInvoice
                          ? `${activeMonthInvoice.invoiceNumber} • ${activeMonthInvoice.title}`
                          : isBn
                            ? "প্রয়োজনীয় ফি আইটেমগুলোতে টিক দিন — মোট টাকা স্বয়ংক্রিয়ভাবে হিসাব হবে।"
                            : "Check the applicable school fee items below — total is calculated automatically."}
                      </CardDescription>
                    </div>
                    {activeMonthInvoice && (
                      <Badge
                        variant={
                          activeMonthInvoice.status === "PAID"
                            ? "success"
                            : activeMonthInvoice.status === "PARTIAL"
                              ? "indigo"
                              : "default"
                        }
                      >
                        {activeMonthInvoice.status}
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-5">
                  {/* CASE A: Already fully PAID */}
                  {activeMonthInvoice?.status === "PAID" && (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-emerald-800">
                            <CheckCircle2 className="size-5" />
                            <p className="text-sm font-semibold">
                              {isBn
                                ? `এই মাসের সম্পূর্ণ ফি (${formatBdt(activeMonthInvoice.totalAmount)}) পরিশোধিত হয়েছে।`
                                : `Fully paid (${formatBdt(activeMonthInvoice.totalAmount)}) for this month.`}
                            </p>
                          </div>
                          {activeMonthInvoice.latestReceipt && (
                            <Button
                              type="button"
                              size="sm"
                              className="rounded-full"
                              onClick={() => {
                                setIssuedReceipt(
                                  activeMonthInvoice.latestReceipt,
                                );
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                            >
                              <Receipt className="size-3.5" />
                              {isBn
                                ? "রসিদ দেখুন / প্রিন্ট"
                                : "View / Print Receipt"}
                            </Button>
                          )}
                        </div>

                        {activeMonthInvoice.items.length > 0 && (
                          <ul className="mt-3 space-y-1 border-t border-emerald-200/70 pt-3 text-xs text-emerald-900">
                            {activeMonthInvoice.items.map((item) => (
                              <li
                                key={item.id}
                                className="flex justify-between"
                              >
                                <span>{item.title}</span>
                                <span className="font-semibold">
                                  {formatBdt(item.amount)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}

                  {/* CASE B: Existing UNPAID / PARTIAL Invoice */}
                  {activeMonthInvoice &&
                    activeMonthInvoice.status !== "PAID" && (
                      <div className="space-y-4">
                        <div className="rounded-xl border border-border bg-surface/60 p-4">
                          <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
                            {isBn ? "বিলের বিবরণ" : "Itemized Breakdown"}
                          </p>
                          <ul className="space-y-1.5 text-sm">
                            {activeMonthInvoice.items.map((item) => (
                              <li
                                key={item.id}
                                className="flex justify-between text-foreground"
                              >
                                <span>{item.title}</span>
                                <span className="font-medium">
                                  {formatBdt(item.amount)}
                                </span>
                              </li>
                            ))}
                          </ul>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-sm">
                            <span>
                              {isBn ? "মোট:" : "Total:"}{" "}
                              <strong>
                                {formatBdt(activeMonthInvoice.totalAmount)}
                              </strong>{" "}
                              • {isBn ? "জমা:" : "Paid:"}{" "}
                              <strong className="text-success">
                                {formatBdt(activeMonthInvoice.paidAmount)}
                              </strong>
                            </span>
                            <span className="text-base font-bold text-primary">
                              {isBn ? "বাকি বকেয়া:" : "Remaining Due:"}{" "}
                              {formatBdt(activeMonthInvoice.dueAmount)}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
                          <div className="space-y-1 lg:col-span-3">
                            <Label className="text-xs">
                              {isBn ? "জমার পরিমাণ (৳)" : "Pay Amount (৳)"}
                            </Label>
                            <Input
                              type="number"
                              min={1}
                              max={activeMonthInvoice.dueAmount}
                              step="any"
                              value={effectivePayAmountStr}
                              onChange={(e) =>
                                setPayAmountInput(e.target.value)
                              }
                              disabled={submitting}
                            />
                          </div>

                          <div className="space-y-1 lg:col-span-3">
                            <Label className="text-xs">
                              {isBn ? "পেমেন্ট মাধ্যম" : "Method"}
                            </Label>
                            <Select
                              value={paymentMethod}
                              onChange={(e) =>
                                setPaymentMethod(
                                  e.target.value as PaymentMethod,
                                )
                              }
                              disabled={submitting}
                            >
                              {PAYMENT_METHODS.map((m) => (
                                <option key={m.value} value={m.value}>
                                  {isBn ? m.bn : m.en}
                                </option>
                              ))}
                            </Select>
                          </div>

                          <div className="space-y-1 lg:col-span-3">
                            <Label className="text-xs">
                              {isBn ? "রেফারেন্স / TrxID" : "Note / TrxID"}
                            </Label>
                            <Input
                              placeholder={
                                isBn ? "ঐচ্ছিক নোট" : "Optional note"
                              }
                              value={referenceNote}
                              onChange={(e) => setReferenceNote(e.target.value)}
                              disabled={submitting}
                            />
                          </div>

                          <div className="lg:col-span-3">
                            <Button
                              type="button"
                              disabled={submitting}
                              onClick={handleCollectExistingInvoice}
                              className="w-full rounded-full"
                            >
                              {submitting ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : (
                                <Wallet className="size-4" />
                              )}
                              {isBn ? "জমা নিন ও রসিদ" : "Collect & Receipt"}
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}

                  {/* CASE C: Month NOT Billed Yet — Permanent Multi-Item Fee Selector + 1-Click Collect */}
                  {!activeMonthInvoice && (
                    <div className="space-y-5">
                      <div className="space-y-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          {isBn
                            ? "স্কুলের ফি আইটেমসমূহ (প্রয়োজনীয়গুলো টিক দিন)"
                            : "School Fee Items (Select Applicable Charges)"}
                        </p>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {classFeeOptions.map((opt) => {
                            const checked = isCatChecked(
                              opt.id,
                              opt.defaultChecked,
                            );
                            const amtStr = getCatAmountStr(
                              opt.id,
                              opt.defaultAmount,
                            );

                            return (
                              <div
                                key={opt.id}
                                className={cn(
                                  "flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors",
                                  checked
                                    ? "border-primary/40 bg-primary-soft/35"
                                    : "border-border bg-background",
                                )}
                              >
                                <label className="flex min-w-0 flex-1 items-center gap-2.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => {
                                      setCheckedCategories((prev) => ({
                                        ...prev,
                                        [opt.id]: e.target.checked,
                                      }));
                                      setPayAmountInput("");
                                    }}
                                    className="size-4 shrink-0 rounded border-input accent-primary"
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-foreground">
                                      {opt.name}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground">
                                      {opt.frequency}
                                    </p>
                                  </div>
                                </label>

                                <div className="flex items-center gap-1">
                                  <span className="text-xs text-muted-foreground">
                                    ৳
                                  </span>
                                  <Input
                                    type="number"
                                    min={0}
                                    step="any"
                                    disabled={!checked}
                                    value={amtStr}
                                    onChange={(e) => {
                                      setCustomAmounts((prev) => ({
                                        ...prev,
                                        [opt.id]: e.target.value,
                                      }));
                                      setPayAmountInput("");
                                    }}
                                    className="h-8 w-24 text-right text-sm font-semibold"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Optional extra custom fee row */}
                        <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-dashed border-border bg-surface/40 p-3 sm:grid-cols-12">
                          <div className="sm:col-span-8">
                            <Input
                              placeholder={
                                isBn
                                  ? "অতিরিক্ত কোনো ফি (ঐচ্ছিক, যেমন: জরিমানা / বই / আইডি কার্ড)"
                                  : "Optional extra charge (e.g. Late Fine, Diary, Transport)"
                              }
                              value={extraFeeTitle}
                              onChange={(e) => {
                                setExtraFeeTitle(e.target.value);
                                setPayAmountInput("");
                              }}
                              className="h-9 bg-background text-sm"
                            />
                          </div>
                          <div className="flex items-center gap-1.5 sm:col-span-4">
                            <span className="text-xs text-muted-foreground">
                              ৳
                            </span>
                            <Input
                              type="number"
                              min={0}
                              step="any"
                              placeholder="0"
                              value={extraFeeAmount}
                              onChange={(e) => {
                                setExtraFeeAmount(e.target.value);
                                setPayAmountInput("");
                              }}
                              className="h-9 bg-background text-right text-sm font-semibold"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Auto-Calculated Total Summary Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary-soft/45 px-4 py-3">
                        <span className="text-sm font-medium text-foreground">
                          {isBn
                            ? `${getMonthLabel(selectedMonth, locale)} ${billingYear}-এর সর্বমোট ফি`
                            : `Total Fee for ${getMonthLabel(selectedMonth, locale)} ${billingYear}`}
                        </span>
                        <span className="text-lg font-semibold text-primary">
                          {formatBdt(computedDirectTotal)}
                        </span>
                      </div>

                      {/* Collect or Save Due Row */}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="space-y-1">
                          <Label className="text-xs">
                            {isBn
                              ? "জমার পরিমাণ (৳ — আংশিকও দেওয়া যাবে)"
                              : "Paying Now (৳ — partial allowed)"}
                          </Label>
                          <Input
                            type="number"
                            min={1}
                            max={computedDirectTotal || undefined}
                            step="any"
                            value={effectivePayAmountStr}
                            onChange={(e) => setPayAmountInput(e.target.value)}
                            disabled={submitting}
                          />
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs">
                            {isBn ? "পেমেন্ট মাধ্যম" : "Payment Method"}
                          </Label>
                          <Select
                            value={paymentMethod}
                            onChange={(e) =>
                              setPaymentMethod(e.target.value as PaymentMethod)
                            }
                            disabled={submitting}
                          >
                            {PAYMENT_METHODS.map((m) => (
                              <option key={m.value} value={m.value}>
                                {isBn ? m.bn : m.en}
                              </option>
                            ))}
                          </Select>
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs">
                            {isBn ? "রেফারেন্স / TrxID" : "Note / TrxID"}
                          </Label>
                          <Input
                            placeholder={isBn ? "ঐচ্ছিক নোট" : "Optional note"}
                            value={referenceNote}
                            onChange={(e) => setReferenceNote(e.target.value)}
                            disabled={submitting}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="pill"
                          disabled={submitting || computedDirectTotal <= 0}
                          onClick={() => handleDirectCollect(true)}
                        >
                          {isBn ? "বকেয়া হিসেবে রাখুন" : "Save as Unpaid Due"}
                        </Button>

                        <Button
                          type="button"
                          size="pill"
                          disabled={submitting || computedDirectTotal <= 0}
                          onClick={() => handleDirectCollect(false)}
                        >
                          {submitting ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <Wallet className="size-4" />
                          )}
                          {isBn
                            ? "ফি গ্রহণ ও রসিদ তৈরি করুন"
                            : "Collect Fee & Issue Receipt"}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
