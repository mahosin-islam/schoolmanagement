"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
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
  createFeeCategoryAction,
  upsertFeeStructureAction,
} from "@/features/finance/actions";
import { formatBdt } from "@/features/finance/constants";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type { FeeFrequency } from "../../../../prisma/generated/client/client";

interface AdminFinanceSetupProps {
  years: { id: string; name: string; isCurrent: boolean }[];
  classes: { id: string; name: string }[];
  categories: { id: string; name: string; code: string; frequency: FeeFrequency }[];
  structures: {
    id: string;
    academicYearId: string;
    classId: string;
    feeCategoryId: string;
    amount: number;
    academicYear: { id: string; name: string };
    class: { id: string; name: string };
    feeCategory: { id: string; name: string; frequency: FeeFrequency };
  }[];
  stats: {
    monthCollected: number;
    totalDue: number;
    unpaidInvoiceCount: number;
    monthExpenses: number;
  };
}

export function AdminFinanceSetup({
  years,
  classes,
  categories,
  structures,
  stats,
}: AdminFinanceSetupProps) {
  const router = useRouter();
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const defaultYearId = years.find((y) => y.isCurrent)?.id ?? years[0]?.id ?? "";

  const [yearId, setYearId] = useState(defaultYearId);
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [amount, setAmount] = useState("1000");
  const [savingStructure, setSavingStructure] = useState(false);

  const [catName, setCatName] = useState("");
  const [catCode, setCatCode] = useState("");
  const [catFreq, setCatFreq] = useState<FeeFrequency>("MONTHLY");
  const [savingCat, setSavingCat] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSaveStructure(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setSavingStructure(true);
    try {
      const res = await upsertFeeStructureAction({
        academicYearId: yearId,
        classId,
        feeCategoryId: categoryId,
        amount: Number(amount),
      });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setFeedback({
        type: "success",
        text: res.message || "Fee structure saved.",
      });
      router.refresh();
    } finally {
      setSavingStructure(false);
    }
  }

  async function handleCreateCategory(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setSavingCat(true);
    try {
      const res = await createFeeCategoryAction({
        name: catName,
        code: catCode,
        frequency: catFreq,
      });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setCatName("");
      setCatCode("");
      setFeedback({ type: "success", text: res.message || "Category added." });
      router.refresh();
    } finally {
      setSavingCat(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium text-foreground">
          {isBn ? "ফি সেটআপ ও আর্থিক সারসংক্ষেপ" : "Finance & Fee Structure"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isBn
            ? "শ্রেণি অনুযায়ী মাসিক টিউশন ফি ও অন্যান্য ফি নির্ধারণ করুন। অফিস স্টাফ এই ফি অনুযায়ী বিল ও রসিদ তৈরি করবেন।"
            : "Configure class-wise monthly tuition and other fees. Office Staff use these structures when generating bills and collecting payments."}
        </p>
      </div>

      {/* Live Financial Overview */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "চলতি মাসের আদায়" : "This Month Collected"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-success">
              {formatBdt(stats.monthCollected)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "মোট বকেয়া ফি" : "Total Pending Dues"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-primary">
              {formatBdt(stats.totalDue)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "অপরিশোধিত বিল" : "Unpaid Invoices"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              {stats.unpaidInvoiceCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "চলতি মাসের ব্যয়" : "This Month Expenses"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              {formatBdt(stats.monthExpenses)}
            </p>
          </CardContent>
        </Card>
      </div>

      {feedback && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm",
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

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Forms */}
        <div className="space-y-6 xl:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {isBn ? "শ্রেণির ফি নির্ধারণ / আপডেট" : "Set Class Fee Amount"}
              </CardTitle>
              <CardDescription>
                {isBn
                  ? "যেকোনো শ্রেণির মাসিক বা পরীক্ষার ফি সেট করুন।"
                  : "Set or update fee amount for any class and academic year."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveStructure} className="space-y-4">
                <div className="space-y-1.5">
                  <Label>{isBn ? "শিক্ষাবর্ষ" : "Academic Year"}</Label>
                  <Select
                    value={yearId}
                    onChange={(e) => setYearId(e.target.value)}
                  >
                    {years.map((y) => (
                      <option key={y.id} value={y.id}>
                        {y.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>{isBn ? "শ্রেণি" : "Class"}</Label>
                  <Select
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>{isBn ? "ফি-এর ধরন" : "Fee Category"}</Label>
                  <Select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name} ({cat.frequency})
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>{isBn ? "টাকার পরিমাণ (৳)" : "Amount (৳)"}</Label>
                  <Input
                    type="number"
                    min={1}
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>

                <Button
                  type="submit"
                  disabled={savingStructure}
                  className="w-full rounded-full"
                >
                  {savingStructure ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Save className="size-4" />
                  )}
                  {isBn ? "ফি সংরক্ষণ করুন" : "Save Fee"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                {isBn ? "নতুন ফি ক্যাটাগরি যোগ" : "Add Fee Category"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateCategory} className="space-y-3">
                <Input
                  placeholder={
                    isBn ? "নাম (যেমন: পরিবহন ফি)" : "Name (e.g. Transport Fee)"
                  }
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="CODE (TRANS)"
                    value={catCode}
                    onChange={(e) => setCatCode(e.target.value)}
                    required
                  />
                  <Select
                    value={catFreq}
                    onChange={(e) => setCatFreq(e.target.value as FeeFrequency)}
                  >
                    <option value="MONTHLY">MONTHLY</option>
                    <option value="EXAM">EXAM</option>
                    <option value="ANNUAL">ANNUAL</option>
                    <option value="ONE_TIME">ONE_TIME</option>
                  </Select>
                </div>
                <Button
                  type="submit"
                  variant="outline"
                  disabled={savingCat}
                  className="w-full rounded-full"
                >
                  {savingCat ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                  {isBn ? "ক্যাটাগরি যোগ করুন" : "Add Category"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right: Configured Fee Structure Table */}
        <Card className="xl:col-span-8">
          <CardHeader>
            <CardTitle className="text-base">
              {isBn ? "নির্ধারিত শ্রেণিভিত্তিক ফি তালিকা" : "Configured Fee Structures"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "মাসিক বিল জেনারেটের সময় MONTHLY ফিগুলো স্বয়ংক্রিয়ভাবে যুক্ত হবে।"
                : "MONTHLY fee items are automatically included when generating monthly invoices."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "শিক্ষাবর্ষ" : "Year"}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "শ্রেণি" : "Class"}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "ফি-এর ধরন" : "Fee Category"}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {isBn ? "ধরন" : "Frequency"}
                    </th>
                    <th className="pb-3 text-right font-medium">
                      {isBn ? "পরিমাণ" : "Amount"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {structures.map((s) => (
                    <tr key={s.id} className="hover:bg-surface/60">
                      <td className="py-3 pr-4 font-medium text-foreground">
                        {s.academicYear.name}
                      </td>
                      <td className="py-3 pr-4 text-foreground">
                        {s.class.name}
                      </td>
                      <td className="py-3 pr-4 text-foreground">
                        {s.feeCategory.name}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="outline">{s.feeCategory.frequency}</Badge>
                      </td>
                      <td className="py-3 text-right font-semibold text-primary">
                        {formatBdt(s.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
