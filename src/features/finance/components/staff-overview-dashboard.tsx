"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ClipboardEdit,
  FileText,
  Receipt,
  Users,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatBdt,
  getPaymentMethodLabel,
} from "@/features/finance/constants";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type { PaymentMethod } from "../../../../prisma/generated/client/client";

interface StaffOverviewProps {
  stats: {
    activeStudents: number;
    todayCollection: number;
    todayReceiptCount: number;
    monthCollection: number;
    totalDue: number;
    unpaidInvoiceCount: number;
    monthExpenses: number;
    activeExams: number;
    recentReceipts: {
      id: string;
      receiptNumber: string;
      issuedAt: Date;
      amount: number;
      paymentMethod: PaymentMethod;
      studentCode: string;
      studentName: string;
      invoiceTitle: string;
    }[];
  };
}

export function StaffOverviewDashboard({ stats }: StaffOverviewProps) {
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const quickLinks = [
    {
      href: "/staff/collect",
      icon: Wallet,
      title: isBn ? "ফি সংগ্রহ ও রসিদ" : "Collect Fee",
      desc: isBn
        ? "শিক্ষার্থীর মাসিক ফি গ্রহণ ও তাৎক্ষণিক রসিদ প্রিন্ট"
        : "Collect full/partial monthly fees & issue receipts",
    },
    {
      href: "/staff/invoices",
      icon: FileText,
      title: isBn ? "ইনভয়েস ও বকেয়া" : "Invoices & Dues",
      desc: isBn
        ? "মাসিক বিল জেনারেট ও বকেয়া তালিকা"
        : "Bulk-generate monthly bills & track dues",
    },
    {
      href: "/staff/marks",
      icon: ClipboardEdit,
      title: isBn ? "পরীক্ষার নম্বর এন্ট্রি" : "Marks Entry",
      desc: isBn
        ? "ক্লাস ও বিষয় অনুযায়ী খাতার নম্বর এন্ট্রি"
        : "Enter student exam marks by class & subject",
    },
    {
      href: "/staff/expenses",
      icon: BookOpen,
      title: isBn ? "স্কুলের ব্যয় হিসাব" : "School Expenses",
      desc: isBn
        ? "দৈনন্দিন অফিস ও ক্যাম্পাস ব্যয় রেকর্ড"
        : "Record operational expenses separately from fees",
    },
    {
      href: "/staff/receipts",
      icon: Receipt,
      title: isBn ? "রসিদ ও হিস্ট্রি" : "Receipts & History",
      desc: isBn
        ? "পূর্ববর্তী যেকোনো পেমেন্ট রসিদ খুঁজুন ও প্রিন্ট করুন"
        : "Search & reprint official fee payment receipts",
    },
    {
      href: "/staff/students",
      icon: Users,
      title: isBn ? "শিক্ষার্থী তালিকা" : "Students Directory",
      desc: isBn
        ? `সক্রিয় শিক্ষার্থী: ${stats.activeStudents} জন`
        : `${stats.activeStudents} active enrolled student(s)`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-foreground">
            {isBn ? "অফিস স্টাফ ড্যাশবোর্ড" : "Office Staff Dashboard"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isBn
              ? "দৈনন্দিন ফি আদায়, বকেয়া ট্র্যাকিং, ব্যয় হিসাব এবং পরীক্ষার নম্বর এন্ট্রি এক জায়গা থেকে পরিচালনা করুন।"
              : "Manage daily fee collection, dues, school expenses, and examination marks entry from one workspace."}
          </p>
        </div>

        <Link
          href="/staff/collect"
          className={cn(buttonVariants({ variant: "default", size: "pill" }))}
        >
          <Wallet className="size-4" />
          {isBn ? "ফি সংগ্রহ করুন" : "Collect Fee"}
        </Link>
      </div>

      {/* Live KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "আজকের ফি আদায়" : "Today's Collection"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-success">
              {formatBdt(stats.todayCollection)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.todayReceiptCount} {isBn ? "টি রসিদ" : "receipt(s) today"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "চলতি মাসের আদায়" : "This Month Collected"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              {formatBdt(stats.monthCollection)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.activeStudents}{" "}
              {isBn ? "জন সক্রিয় শিক্ষার্থী" : "active student(s)"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "মোট বকেয়া ফি" : "Pending Fee Dues"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-primary">
              {formatBdt(stats.totalDue)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.unpaidInvoiceCount}{" "}
              {isBn ? "টি অপরিশোধিত বিল" : "open invoice(s)"}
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
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.activeExams}{" "}
              {isBn ? "টি চলমান পরীক্ষা" : "active examination(s)"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {quickLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className="group block">
              <Card className="h-full transition-colors group-hover:border-primary/40">
                <CardContent className="flex items-start gap-3.5 p-5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-medium text-foreground">
                        {item.title}
                      </h2>
                      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.desc}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Recent Receipts */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">
              {isBn ? "সাম্প্রতিক ফি রসিদসমূহ" : "Recent Payment Receipts"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "সর্বশেষ ইস্যুকৃত ৬টি রসিদ।"
                : "Latest 6 official payment receipts."}
            </CardDescription>
          </div>
          <Link
            href="/staff/receipts"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "rounded-full",
            )}
          >
            {isBn ? "সব দেখুন" : "View All"}
          </Link>
        </CardHeader>
        <CardContent>
          {stats.recentReceipts.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {isBn ? "এখনো কোনো রসিদ ইস্যু হয়নি।" : "No receipts issued yet."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="pb-2.5 pr-4 font-medium">
                      {isBn ? "রসিদ" : "Receipt"}
                    </th>
                    <th className="pb-2.5 pr-4 font-medium">
                      {isBn ? "শিক্ষার্থী" : "Student"}
                    </th>
                    <th className="pb-2.5 pr-4 font-medium">
                      {isBn ? "বিবরণ" : "Bill"}
                    </th>
                    <th className="pb-2.5 pr-4 font-medium">
                      {isBn ? "মাধ্যম" : "Method"}
                    </th>
                    <th className="pb-2.5 text-right font-medium">
                      {isBn ? "পরিমাণ" : "Amount"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {stats.recentReceipts.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-primary">
                        {r.receiptNumber}
                      </td>
                      <td className="py-3 pr-4">
                        <span className="font-medium text-foreground">
                          {r.studentName}
                        </span>{" "}
                        <span className="font-mono text-xs text-muted-foreground">
                          ({r.studentCode})
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-xs text-muted-foreground">
                        {r.invoiceTitle}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant="outline">
                          {getPaymentMethodLabel(r.paymentMethod, locale)}
                        </Badge>
                      </td>
                      <td className="py-3 text-right font-semibold text-success">
                        {formatBdt(r.amount)}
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
