"use client";

import { ScrollReveal } from "@/features/landing/components/scroll-reveal";
import { useLanguage } from "@/lib/i18n/language-provider";

export function HowItWorksSection() {
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const steps = [
    {
      num: "01",
      title: isBn ? "অনলাইনে ভর্তি আবেদন" : "Apply Online or at Office",
      desc: isBn
        ? "অভিভাবক লগইন ছাড়াই অনলাইনে সন্তানের তথ্য ও ছবি দিয়ে আবেদন জমা দেন এবং তাৎক্ষণিক অ্যাপ্লিকেশন নম্বর পান।"
        : "Parents submit an admission application online with optional student photo and receive an instant tracking number.",
    },
    {
      num: "02",
      title: isBn ? "অ্যাডমিন অনুমোদন ও স্থায়ী আইডি" : "Admin Approves & Issues ID",
      desc: isBn
        ? "অ্যাডমিন আবেদনটি অনুমোদন করলেই স্থায়ী স্টুডেন্ট আইডি (SM-0001), শ্রেণির রোল ও প্রিন্টযোগ্য আইডি কার্ড তৈরি হয়।"
        : "The Administrator approves the request — generating a permanent SM-0001 Student ID, class roll, and printable ID card.",
    },
    {
      num: "03",
      title: isBn ? "স্টাফ ফি ও মার্কস পরিচালনা" : "Staff Manages Fees & Marks",
      desc: isBn
        ? "অফিস স্টাফ মাসিক ফি সংগ্রহ করে রশিদ দেন, বকেয়া শিট ডাউনলোড করেন এবং পরীক্ষার নম্বর এন্ট্রি করেন।"
        : "Office Staff collects monthly fees with receipts, exports class due sheets, enters exam marks, and sends school notices.",
    },
    {
      num: "04",
      title: isBn ? "অভিভাবকের লাইভ অ্যাক্সেস" : "Guardians Track Everything Live",
      desc: isBn
        ? "অভিভাবক পোর্টালে লগইন করেই সন্তানের রশিদ, অ্যাডমিন প্রকাশিত মার্কশিট এবং স্কুলের জরুরি মেসেজ দেখতে পান।"
        : "Linked Guardians sign in from mobile or desktop to view fee receipts, published GPA marksheets, and school alerts.",
    },
  ] as const;

  return (
    <section className="w-full border-t border-border/70 bg-surface/65 px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
      <div className="mx-auto max-w-6xl">
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {isBn
              ? "শুরু থেকে শেষ পর্যন্ত পুরো প্রক্রিয়াটি যেভাবে চলে"
              : "How the entire school lifecycle stays connected"}
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            {isBn
              ? "চারটি সহজ ধাপে ভর্তি থেকে শুরু করে ফলাফল প্রকাশ পর্যন্ত সব তথ্য স্বয়ংক্রিয়ভাবে যুক্ত থাকে।"
              : "Four connected stages keep student records, fees, and exam results accurate without duplicate data entry."}
          </p>
        </ScrollReveal>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, idx) => (
            <ScrollReveal key={step.num} delayMs={idx * 85}>
              <div className="relative flex h-full flex-col rounded-2xl border border-border bg-background p-6">
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary-soft font-mono text-sm font-semibold text-primary">
                  {step.num}
                </span>
                <h3 className="mt-4 text-base font-medium text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.desc}
                </p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
