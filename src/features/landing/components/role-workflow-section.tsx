"use client";

import { Check, ClipboardCheck, ShieldCheck, Users } from "lucide-react";
import { ScrollReveal } from "@/features/landing/components/scroll-reveal";
import { useLanguage } from "@/lib/i18n/language-provider";

export function RoleWorkflowSection() {
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const roles = [
    {
      icon: ShieldCheck,
      accent: "bg-primary-soft text-primary",
      title: isBn ? "অ্যাডমিনিস্ট্রেটর" : "Administrator",
      subtitle: isBn
        ? "স্কুলের সম্পূর্ণ নিয়ন্ত্রণ ও অনুমোদন"
        : "Full institutional governance & approvals",
      items: isBn
        ? [
            "অনলাইন ভর্তি আবেদন যাচাই ও অনুমোদন",
            "শ্রেণি, বিষয় ও ফি কাঠামো সেটআপ",
            "অফিস স্টাফ অ্যাকাউন্ট তৈরি ও পরিচালনা",
            "স্টুডেন্ট আইডি কার্ড ও ক্লাস প্রমোশন",
            "রেজাল্ট রিভিউ করে চূড়ান্ত পাবলিশ করা",
          ]
        : [
            "Review & approve online admission applications",
            "Configure academic years, classes, subjects & fee structures",
            "Provision and manage Office Staff accounts securely",
            "Generate printable ID cards & year-end promotions",
            "Verify entered marks before publishing exam results",
          ],
    },
    {
      icon: ClipboardCheck,
      accent: "bg-amber-100/80 text-amber-700",
      title: isBn ? "অফিস স্টাফ" : "Office Staff",
      subtitle: isBn
        ? "দৈনিক ফি সংগ্রহ, মার্কস এন্ট্রি ও নোটিশ"
        : "Daily fee collection, marks entry & alerts",
      items: isBn
        ? [
            "১২-মাসের গ্রিড থেকে দ্রুত ফি সংগ্রহ ও রশিদ প্রিন্ট",
            "ক্লাসভিত্তিক মাসিক বকেয়া শিট (PDF ও Excel)",
            "স্কুলের দৈনন্দিন ব্যয় ও খরচের হিসাব",
            "পরীক্ষার নম্বর এন্ট্রি ও ক্লাস ট্যাবুলেশন শিট",
            "সকল বা নির্দিষ্ট শ্রেণির অভিভাবককে জরুরি নোটিশ ও ইমেইল",
          ]
        : [
            "Collect monthly fees from an interactive 12-month grid",
            "Export class Paid/Unpaid sheets to PDF & Excel",
            "Record daily operational expenses cleanly",
            "Enter subject marks & print full class tabulation sheets",
            "Send deduplicated school notices & email alerts to guardians",
          ],
    },
    {
      icon: Users,
      accent: "bg-emerald-100/75 text-emerald-700",
      title: isBn ? "অভিভাবক (গার্ডিয়ান)" : "Guardian",
      subtitle: isBn
        ? "সন্তানের সব তথ্য মোবাইল থেকেই নিরাপদে"
        : "Private, mobile-friendly parent access",
      items: isBn
        ? [
            "নিজের লিংক করা সন্তানের প্রোফাইল ও স্টুডেন্ট আইডি",
            "মাসিক ফি স্ট্যাটাস, বকেয়া ও অফিশিয়াল রশিদ প্রিন্ট",
            "অ্যাডমিন প্রকাশিত মার্কশিট ও জিপিএ ৫.০০ রেজাল্ট",
            "স্কুলের জরুরি নোটিশ ও লাল আনরিড অ্যালার্ট",
            "সরাসরি স্কুল অফিসে প্রাইভেট মেসেজ পাঠানোর সুবিধা",
          ]
        : [
            "View linked children's profiles and permanent Student IDs",
            "Check monthly fee status & reprint official receipts anytime",
            "Access verified GPA 5.00 marksheets once published by Admin",
            "Receive urgent school notices with instant unread badges",
            "Message the School Office privately from one portal",
          ],
    },
  ] as const;

  return (
    <section className="w-full bg-background px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
      <div className="mx-auto max-w-6xl">
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {isBn
              ? "প্রত্যেক রোলের জন্য আলাদা নিরাপদ ড্যাশবোর্ড"
              : "Built around three clear roles with strict access control"}
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            {isBn
              ? "অপ্রয়োজনীয় জটিলতা ছাড়াই অ্যাডমিন, অফিস স্টাফ এবং অভিভাবক প্রত্যেকে নিজের প্রয়োজনীয় টুলগুলো এক জায়গায় পাবেন।"
              : "No bloated permissions — every person sees only the workspace and data they are authorized to manage."}
          </p>
        </ScrollReveal>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {roles.map((role, idx) => {
            const Icon = role.icon;
            return (
              <ScrollReveal key={role.title} delayMs={idx * 90}>
                <div className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition-all duration-300 hover:border-primary/35 hover:shadow-md sm:p-7">
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${role.accent}`}
                    >
                      <Icon className="size-5" />
                    </span>
                    <div>
                      <h3 className="text-lg font-medium text-foreground">
                        {role.title}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {role.subtitle}
                      </p>
                    </div>
                  </div>

                  <ul className="mt-6 space-y-3 border-t border-border/70 pt-5">
                    {role.items.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2.5 text-sm text-muted-foreground"
                      >
                        <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                        <span className="text-foreground/90">{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
