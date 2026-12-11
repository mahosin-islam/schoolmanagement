"use client";

import Image from "next/image";
import Link from "next/link";
import { Award, GraduationCap, Receipt } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatBdt } from "@/features/finance/constants";
import { UnlinkedGuardianNotice } from "@/features/guardians/components/unlinked-guardian-notice";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type { StudentStatus } from "../../../../prisma/generated/client/client";

interface GuardianOverviewDashboardProps {
  userEmail: string;
  hasLinkedChildren: boolean;
  childrenList: {
    id: string;
    studentCode: string;
    fullName: string;
    photoUrl: string | null;
    status: StudentStatus;
    className: string;
    rollNumber: number;
    academicYearName: string;
    pendingDue: number;
  }[];
  stats: {
    childrenCount: number;
    totalPaid: number;
    totalDue: number;
    receiptCount: number;
    publishedExamCount: number;
  };
}

export function GuardianOverviewDashboard({
  userEmail,
  hasLinkedChildren,
  childrenList,
  stats,
}: GuardianOverviewDashboardProps) {
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  if (!hasLinkedChildren) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-medium text-foreground">
            {isBn ? "অভিভাবক পোর্টাল" : "Guardian Portal"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isBn
              ? "আপনার অ্যাকাউন্টটি সফলভাবে ভেরিফাইড হয়েছে।"
              : "Your Guardian account is active and verified."}
          </p>
        </div>

        <UnlinkedGuardianNotice userEmail={userEmail} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium text-foreground">
          {isBn ? "অভিভাবক ড্যাশবোর্ড" : "Guardian Portal"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isBn
            ? "আপনার সন্তানের একাডেমিক তথ্য, মাসিক ফি রসিদ এবং প্রকাশিত পরীক্ষার ফলাফল এক নজরে দেখুন।"
            : "Track your children's academic profiles, monthly fee receipts, and published examination results."}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "যুক্ত সন্তান" : "Linked Children"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              {stats.childrenCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "মোট পরিশোধিত ফি" : "Total Fees Paid"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-success">
              {formatBdt(stats.totalPaid)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.receiptCount} {isBn ? "টি রসিদ" : "receipt(s)"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "বর্তমান বকেয়া" : "Pending Due"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-primary">
              {formatBdt(stats.totalDue)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">
              {isBn ? "প্রকাশিত পরীক্ষার ফলাফল" : "Published Results"}
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
              {stats.publishedExamCount}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Linked Children Summary */}
      <Card>
        <CardHeader>
          <CardTitle>{isBn ? "আমার সন্তানসমূহ" : "My Children"}</CardTitle>
          <CardDescription>
            {isBn
              ? "সন্তানের প্রোফাইল, ফি রসিদ বা প্রকাশিত মার্কশিট দেখতে নিচের বাটন ব্যবহার করুন।"
              : "Quick access to your linked children's profiles, fee receipts, and published marksheets."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {childrenList.map((child) => (
            <div
              key={child.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface/60 p-4"
            >
              <div className="flex items-start gap-3.5">
                <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary-soft text-sm font-medium text-primary">
                  {child.photoUrl ? (
                    <Image
                      src={child.photoUrl}
                      alt={child.fullName}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  ) : (
                    child.fullName.trim().charAt(0).toUpperCase() || "S"
                  )}
                </span>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="truncate font-medium text-foreground">
                      {child.fullName}
                    </h3>
                    <Badge
                      variant={child.status === "ACTIVE" ? "success" : "indigo"}
                    >
                      {child.status}
                    </Badge>
                  </div>
                  <p className="font-mono text-xs text-primary">
                    {child.studentCode}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {child.className} • Roll #{child.rollNumber} (
                    {child.academicYearName})
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <span className="text-xs text-muted-foreground">
                  {child.pendingDue > 0 ? (
                    <>
                      {isBn ? "বকেয়া:" : "Due:"}{" "}
                      <strong className="text-primary">
                        {formatBdt(child.pendingDue)}
                      </strong>
                    </>
                  ) : (
                    <span className="text-success">
                      {isBn ? "কোনো বকেয়া নেই" : "No pending due"}
                    </span>
                  )}
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/guardian/children"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "rounded-full",
                    )}
                  >
                    <GraduationCap className="size-3.5" />
                    {isBn ? "প্রোফাইল" : "Profile"}
                  </Link>
                  <Link
                    href="/guardian/fees"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "rounded-full",
                    )}
                  >
                    <Receipt className="size-3.5" />
                    {isBn ? "ফি ও রসিদ" : "Fees"}
                  </Link>
                  <Link
                    href="/guardian/results"
                    className={cn(
                      buttonVariants({ variant: "default", size: "sm" }),
                      "rounded-full",
                    )}
                  >
                    <Award className="size-3.5" />
                    {isBn ? "ফলাফল" : "Results"}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
