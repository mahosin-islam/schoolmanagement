"use client";

import { ScrollReveal } from "@/features/landing/components/scroll-reveal";
import { useLanguage } from "@/lib/i18n/language-provider";

export function SchoolMetricsStrip() {
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const metrics = [
    {
      value: isBn ? "৩টি" : "3",
      label: isBn ? "রোল-ভিত্তিক পোর্টাল" : "Role-Based Portals",
      sub: isBn ? "অ্যাডমিন, অফিস স্টাফ ও অভিভাবক" : "Admin, Office Staff & Guardian",
    },
    {
      value: "SM-0001",
      label: isBn ? "স্থায়ী স্টুডেন্ট আইডি" : "Permanent Student ID",
      sub: isBn ? "প্রতি বছর একই আইডি ও ইতিহাস" : "Preserved across all promotions",
    },
    {
      value: isBn ? "১২ মাস" : "12 Months",
      label: isBn ? "ডিজিটাল ফি লেজার" : "Interactive Fee Ledger",
      sub: isBn ? "আংশিক/পূর্ণ পেমেন্ট ও রশিদ" : "Partial payments & instant receipts",
    },
    {
      value: isBn ? "বাংলা + EN" : "EN + বাংলা",
      label: isBn ? "দ্বিভাষিক ইন্টারফেস" : "Bilingual Ready",
      sub: isBn ? "এক ক্লিকে ভাষা পরিবর্তন" : "Switch languages in one click",
    },
  ] as const;

  return (
    <section className="w-full border-y border-border/80 bg-surface/75 px-4 py-10 sm:px-6 sm:py-12 lg:px-10 xl:px-14">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 sm:gap-8 lg:grid-cols-4">
        {metrics.map((item, idx) => (
          <ScrollReveal key={item.label} delayMs={idx * 70}>
            <div className="space-y-1 text-center lg:text-left">
              <p className="font-serif text-2xl font-medium tracking-tight text-primary sm:text-3xl">
                {item.value}
              </p>
              <p className="text-sm font-medium text-foreground">
                {item.label}
              </p>
              <p className="text-xs text-muted-foreground">{item.sub}</p>
            </div>
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}
