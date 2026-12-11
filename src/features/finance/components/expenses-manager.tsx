"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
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
import { Textarea } from "@/components/ui/textarea";
import {
  createExpenseAction,
  createExpenseCategoryAction,
  deleteExpenseAction,
} from "@/features/finance/actions";
import {
  formatBdt,
  getPaymentMethodLabel,
  PAYMENT_METHODS,
} from "@/features/finance/constants";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type { PaymentMethod } from "../../../../prisma/generated/client/client";

interface ExpenseRow {
  id: string;
  title: string;
  categoryId: string;
  categoryName: string;
  amount: number;
  expenseDate: Date;
  paymentMethod: PaymentMethod;
  description: string | null;
}

interface ExpensesManagerProps {
  categories: { id: string; name: string }[];
  expenses: ExpenseRow[];
}

export function ExpensesManager({
  categories,
  expenses,
}: ExpensesManagerProps) {
  const router = useRouter();
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const todayStr = new Date().toISOString().slice(0, 10);

  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(todayStr);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const [newCategoryName, setNewCategoryName] = useState("");
  const [addingCat, setAddingCat] = useState(false);

  const [catFilter, setCatFilter] = useState("ALL");
  const [monthFilter, setMonthFilter] = useState(todayStr.slice(0, 7)); // YYYY-MM
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      if (catFilter !== "ALL" && e.categoryId !== catFilter) return false;
      if (monthFilter) {
        const yyyymm = new Date(e.expenseDate).toISOString().slice(0, 7);
        if (yyyymm !== monthFilter) return false;
      }
      return true;
    });
  }, [expenses, catFilter, monthFilter]);

  const totalFiltered = useMemo(
    () => filtered.reduce((sum, e) => sum + e.amount, 0),
    [filtered],
  );

  async function handleSaveExpense(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await createExpenseAction({
        title,
        categoryId,
        amount: Number(amount),
        expenseDate,
        paymentMethod,
        description,
      });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setTitle("");
      setAmount("");
      setDescription("");
      setFeedback({
        type: "success",
        text: res.message || "Expense recorded.",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleAddCategory(event: FormEvent) {
    event.preventDefault();
    if (!newCategoryName.trim()) return;
    setFeedback(null);
    setAddingCat(true);
    try {
      const res = await createExpenseCategoryAction({ name: newCategoryName });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setNewCategoryName("");
      setFeedback({ type: "success", text: res.message || "Category added." });
      router.refresh();
    } finally {
      setAddingCat(false);
    }
  }

  async function handleDelete(id: string) {
    setFeedback(null);
    setDeletingId(id);
    try {
      const res = await deleteExpenseAction({ expenseId: id });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium text-foreground">
          {isBn ? "স্কুলের ব্যয় ব্যবস্থাপনা" : "School Expenses"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isBn
            ? "শিক্ষার্থীদের ফি হিসাব থেকে সম্পূর্ণ আলাদাভাবে স্কুলের দৈনন্দিন ব্যয় রেকর্ড করুন।"
            : "Record daily operational expenses separately from student fee collections for clear monthly accounts."}
        </p>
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
        {/* Left: Record Expense + Add Category */}
        <div className="space-y-6 xl:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {isBn ? "নতুন ব্যয় যোগ করুন" : "Record New Expense"}
              </CardTitle>
              <CardDescription>
                {isBn
                  ? "বিদ্যুৎ বিল, স্টেশনারি, মেরামত বা অন্যান্য অফিস খরচ।"
                  : "Electricity, stationery, campus maintenance, or office supplies."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveExpense} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="exp-title">
                    {isBn ? "খরচের বিবরণ *" : "Expense Title *"}
                  </Label>
                  <Input
                    id="exp-title"
                    placeholder={
                      isBn ? "যেমন: প্রিন্টার কাগজ ও কালি" : "e.g. A4 paper & toner"
                    }
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="exp-cat">
                    {isBn ? "ক্যাটাগরি *" : "Category *"}
                  </Label>
                  <Select
                    id="exp-cat"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    required
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="exp-amt">
                      {isBn ? "পরিমাণ (৳) *" : "Amount (৳) *"}
                    </Label>
                    <Input
                      id="exp-amt"
                      type="number"
                      min={1}
                      step="any"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="exp-date">
                      {isBn ? "তারিখ" : "Date"}
                    </Label>
                    <Input
                      id="exp-date"
                      type="date"
                      value={expenseDate}
                      onChange={(e) => setExpenseDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="exp-method">
                    {isBn ? "পেমেন্ট মাধ্যম" : "Payment Method"}
                  </Label>
                  <Select
                    id="exp-method"
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as PaymentMethod)
                    }
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {isBn ? m.bn : m.en}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="exp-desc">
                    {isBn ? "বিস্তারিত নোট (ঐচ্ছিক)" : "Notes (Optional)"}
                  </Label>
                  <Textarea
                    id="exp-desc"
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <Button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-full"
                >
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                  {isBn ? "খরচ সংরক্ষণ করুন" : "Save Expense"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                {isBn ? "নতুন ক্যাটাগরি যোগ করুন" : "Add Expense Category"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddCategory} className="flex gap-2">
                <Input
                  placeholder={isBn ? "ক্যাটাগরির নাম" : "Category name"}
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                />
                <Button
                  type="submit"
                  variant="outline"
                  disabled={addingCat}
                  className="shrink-0 rounded-full"
                >
                  {addingCat ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right: Expense Ledger */}
        <Card className="xl:col-span-8">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">
                {isBn ? "ব্যয়ের তালিকা" : "Expense Ledger"} ({filtered.length})
              </CardTitle>
              <CardDescription>
                {isBn ? "নির্বাচিত সময়ের মোট ব্যয়:" : "Total for filter:"}{" "}
                <strong className="text-foreground">
                  {formatBdt(totalFiltered)}
                </strong>
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="w-40"
              />
              <Select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="w-44"
              >
                <option value="ALL">
                  {isBn ? "সব ক্যাটাগরি" : "All Categories"}
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
          </CardHeader>

          <CardContent>
            {filtered.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {isBn
                  ? "এই মাসে এখনো কোনো ব্যয় রেকর্ড করা হয়নি।"
                  : "No expenses recorded for this period."}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                      <th className="pb-3 pr-4 font-medium">
                        {isBn ? "তারিখ" : "Date"}
                      </th>
                      <th className="pb-3 pr-4 font-medium">
                        {isBn ? "বিবরণ" : "Title"}
                      </th>
                      <th className="pb-3 pr-4 font-medium">
                        {isBn ? "ক্যাটাগরি" : "Category"}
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
                    {filtered.map((exp) => (
                      <tr key={exp.id} className="hover:bg-surface/60">
                        <td className="py-3 pr-4 text-xs text-muted-foreground">
                          {new Date(exp.expenseDate).toLocaleDateString("en-GB")}
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-foreground">
                            {exp.title}
                          </p>
                          {exp.description && (
                            <p className="text-xs text-muted-foreground">
                              {exp.description}
                            </p>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant="outline">{exp.categoryName}</Badge>
                          <span className="ml-1.5 text-[11px] text-muted-foreground">
                            {getPaymentMethodLabel(exp.paymentMethod, locale)}
                          </span>
                        </td>
                        <td className="py-3 pr-4 font-semibold text-foreground">
                          {formatBdt(exp.amount)}
                        </td>
                        <td className="py-3 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={deletingId === exp.id}
                            onClick={() => handleDelete(exp.id)}
                            aria-label="Delete expense"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          >
                            {deletingId === exp.id ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : (
                              <Trash2 className="size-4" />
                            )}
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
    </div>
  );
}
