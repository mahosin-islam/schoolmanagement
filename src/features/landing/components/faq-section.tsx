"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ScrollReveal } from "@/features/landing/components/scroll-reveal";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

interface FaqItem {
  id: string;
  questionEn: string;
  questionBn: string;
  answerEn: string;
  answerBn: string;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: "setup",
    questionEn: "How long does it take to set up our school?",
    questionBn: "আমাদের স্কুল সেটআপ করতে কত সময় লাগে?",
    answerEn:
      "Your school is ready in minutes. Academic years, Classes 1 through 5, core subjects, and standard monthly fee categories are pre-configured automatically — and you can customize subjects or class fees anytime from the Admin panel.",
    answerBn:
      "মাত্র কয়েক মিনিটেই পুরো স্কুল চালু করা যায়। শিক্ষাবর্ষ, প্রথম থেকে পঞ্চম শ্রেণি, মূল বিষয়সমূহ এবং মাসিক ফি ক্যাটাগরি অটোমেটিক তৈরি হয়ে যায় — এবং অ্যাডমিন প্যানেল থেকে যেকোনো সময় সব কাস্টমাইজ করা যাবে।",
  },
  {
    id: "guardian-access",
    questionEn: "Can guardians see results, fee receipts, and school notices?",
    questionBn: "অভিভাবকেরা কি রেজাল্ট, ফি রশিদ ও স্কুলের নোটিশ দেখতে পারবেন?",
    answerEn:
      "Yes. Once a guardian creates an account and their email is linked to their child's student profile, they get private access to monthly fee receipts, Admin-published GPA 5.00 marksheets, and instant school messages from their phone.",
    answerBn:
      "হ্যাঁ। অভিভাবক তাঁর ইমেইল দিয়ে অ্যাকাউন্ট খুলে সন্তানের প্রোফাইলের সাথে লিংক হয়ে গেলেই মোবাইল থেকে মাসিক ফি রশিদ, অ্যাডমিন প্রকাশিত জিপিএ ৫.০০ মার্কশিট এবং স্কুলের জরুরি নোটিশ দেখতে পারবেন।",
  },
  {
    id: "multi-child",
    questionEn:
      "What if one guardian has two or more children in different classes?",
    questionBn:
      "একজন অভিভাবকের যদি একাধিক সন্তান ভিন্ন ক্লাসে পড়ে, তাহলে কী হবে?",
    answerEn:
      "All siblings can be linked under one single Guardian account email. The parent manages every child from one dashboard, and when Office Staff sends an All-School notice, smart deduplication ensures they receive exactly one notification and one email.",
    answerBn:
      "একই গার্ডিয়ান ইমেইলের অধীনে সব সন্তানকে একসাথে লিংক করা যায়। অভিভাবক একটি ড্যাশবোর্ড থেকেই সব সন্তানের তথ্য দেখবেন, আর অফিস স্টাফ পুরো স্কুলে নোটিশ পাঠালেও ডুপ্লিকেট না হয়ে মাত্র ১টি নোটিফিকেশন ও ১টি ইমেইল যাবে।",
  },
  {
    id: "result-control",
    questionEn: "Can Office Staff publish exam results without Admin review?",
    questionBn: "অফিস স্টাফ কি অ্যাডমিনের রিভিউ ছাড়া রেজাল্ট পাবলিশ করতে পারবেন?",
    answerEn:
      "No. Office Staff enters subject marks and can print or export class tabulation sheets to Excel and PDF, while results stay strictly hidden from guardians until the Administrator reviews every score and clicks Publish Result.",
    answerBn:
      "না। অফিস স্টাফ শুধু নম্বর এন্ট্রি করতে এবং ক্লাস শিট Excel/PDF করতে পারবেন। অ্যাডমিন প্রতিটি নম্বর যাচাই করে 'Publish Result' ক্লিক না করা পর্যন্ত অভিভাবকেরা ফলাফল দেখতে পারবেন না।",
  },
  {
    id: "online-admission",
    questionEn: "How does online student admission and Student ID work?",
    questionBn: "অনলাইন ভর্তি ও স্থায়ী স্টুডেন্ট আইডি কীভাবে কাজ করে?",
    answerEn:
      "Parents submit an online admission form without logging in and receive an application code (APP-0001). Once the Administrator approves it, the student receives a permanent sequential Student ID (SM-0001), class roll number, and printable ID card.",
    answerBn:
      "অভিভাবকেরা লগইন ছাড়াই অনলাইন ফর্ম জমা দিলে একটি আবেদন নম্বর (APP-0001) পান। অ্যাডমিন অনুমোদন করলেই শিক্ষার্থীর স্থায়ী আইডি (SM-0001), রোল নম্বর এবং প্রিন্টযোগ্য আইডি কার্ড তৈরি হয়ে যায়।",
  },
  {
    id: "bilingual-mobile",
    questionEn: "Does the platform support both Bangla and English on mobile?",
    questionBn: "এটি কি মোবাইলে বাংলা ও ইংরেজি দুই ভাষাতেই ব্যবহার করা যাবে?",
    answerEn:
      "Yes. Every public page and role dashboard supports instant switching between English and Bangla via the top EN | বাংলা toggle, and is fully responsive across phones, tablets, and desktops.",
    answerBn:
      "হ্যাঁ। উপরের EN | বাংলা টগল ব্যবহার করে এক ক্লিকে যেকোনো পেজে বাংলা ও ইংরেজি বদলানো যায় এবং এটি মোবাইল, ট্যাবলেট ও কম্পিউটার সব ডিভাইসের জন্য সম্পূর্ণ রেসপন্সিভ।",
  },
] as const;

export function FaqSection() {
  const { locale } = useLanguage();
  const isBn = locale === "bn";
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[1]?.id ?? null);

  function toggleItem(id: string) {
    setOpenId((prev) => (prev === id ? null : id));
  }

  return (
    <section className="w-full bg-background px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
      <div className="mx-auto max-w-4xl">
        <ScrollReveal>
          <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem]">
            {isBn ? "স্কুলগুলোর সাধারণ জিজ্ঞাসা" : "Questions schools ask us"}
          </h2>
        </ScrollReveal>

        <ScrollReveal delayMs={80} className="mt-10 border-t border-border/80">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id} className="border-b border-border/80">
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-primary sm:py-6 cursor-pointer"
                >
                  <span className="text-base font-medium text-foreground sm:text-[17px]">
                    {isBn ? item.questionBn : item.questionEn}
                  </span>
                  <ChevronRight
                    className={cn(
                      "size-4.5 shrink-0 text-muted-foreground transition-transform duration-300",
                      isOpen && "rotate-90 text-primary",
                    )}
                  />
                </button>

                <div
                  className={cn(
                    "grid transition-all duration-300 ease-out",
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0",
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="max-w-3xl pb-6 pr-8 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                      {isBn ? item.answerBn : item.answerEn}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </ScrollReveal>

        <ScrollReveal delayMs={140}>
          <p className="mt-8 text-sm text-muted-foreground">
            {isBn ? "আরও কিছু জানতে চান? " : "Something else? "}
            <Link
              href="/contact"
              className="font-medium text-primary underline-offset-4 transition-colors hover:text-primary-hover hover:underline"
            >
              {isBn ? "আমাদের অফিসে যোগাযোগ করুন" : "Contact our office"}
            </Link>
            {isBn ? " অথবা " : " or "}
            <Link
              href="/admissions"
              className="font-medium text-primary underline-offset-4 transition-colors hover:text-primary-hover hover:underline"
            >
              {isBn ? "অনলাইন ভর্তি আবেদন করুন" : "submit an online admission"}
            </Link>
            .
          </p>
        </ScrollReveal>
      </div>
    </section>
  );
}
