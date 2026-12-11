"use client";

import Link from "next/link";
import { ShieldAlert, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

interface UnlinkedGuardianNoticeProps {
  userEmail: string;
}

export function UnlinkedGuardianNotice({
  userEmail,
}: UnlinkedGuardianNoticeProps) {
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  return (
    <Card className="border-primary/25">
      <CardContent className="space-y-5 p-6 sm:p-8">
        <div className="flex flex-wrap items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <ShieldAlert className="size-6" />
          </span>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif text-2xl font-medium text-foreground">
                {isBn
                  ? "এখনো কোনো শিক্ষার্থী আপনার অ্যাকাউন্টের সাথে যুক্ত হয়নি"
                  : "No Student Linked to Your Account Yet"}
              </h2>
              <Badge variant="outline">
                {isBn ? "লিংক অপেক্ষমাণ" : "Pending Link"}
              </Badge>
            </div>

            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {isBn
                ? "শিক্ষার্থীদের ব্যক্তিগত তথ্য, মাসিক ফি রসিদ এবং ফলাফলের নিরাপত্তার জন্য কেবল স্কুল অ্যাডমিন কর্তৃক যুক্ত (Verified) অভিভাবকরাই সন্তানের ড্যাশবোর্ড দেখতে পারেন।"
                : "To protect student privacy, fee receipts and published exam results are unlocked only after the School Administrator links your verified email to your child's profile."}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface/70 p-4 text-sm">
          <p className="text-xs text-muted-foreground">
            {isBn ? "আপনার রেজিস্টার্ড ইমেইল:" : "Your registered email:"}
          </p>
          <p className="mt-0.5 font-mono text-sm font-medium text-foreground">
            {userEmail}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {isBn
              ? "• সন্তান ইতিমধ্যে ভর্তি হয়ে থাকলে এই ইমেইলটি স্কুল অফিসে দিন — অ্যাডমিন লিংক করে দিলেই সব মেনু খুলে যাবে।  • নতুন ভর্তি করতে চাইলে নিচের বাটনে ক্লিক করে অনলাইন ভর্তি আবেদন জমা দিন।"
              : "• If your child is already enrolled, share this email with the School Office to unlock full portal access. • For a new admission, submit an online application below using this same email."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admissions"
            className={cn(buttonVariants({ variant: "default", size: "pill" }))}
          >
            <UserPlus className="size-4" />
            {isBn ? "অনলাইন ভর্তি আবেদন করুন" : "Apply for Online Admission"}
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
