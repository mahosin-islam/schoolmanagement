"use client";

import {
  Award,
  FileSpreadsheet,
  IdCard,
  MessageSquare,
  UserPlus,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { ScrollReveal } from "@/features/landing/components/scroll-reveal";
import { useLanguage } from "@/lib/i18n/language-provider";

interface ModuleItem {
  icon: LucideIcon;
  titleEn: string;
  titleBn: string;
  descEn: string;
  descBn: string;
}

const CORE_MODULES: readonly ModuleItem[] = [
  {
    icon: UserPlus,
    titleEn: "Online Admission & Approval",
    titleBn: "অনলাইন ভর্তি ও অনুমোদন",
    descEn:
      "Guardians apply online with optional photo upload. Applications wait in Admin's review queue and receive a permanent SM-0001 ID upon approval.",
    descBn:
      "অভিভাবকেরা লগইন ছাড়াই অনলাইনে ভর্তির আবেদন করতে পারবেন। অ্যাডমিন যাচাই করে অনুমোদন করলেই স্থায়ী স্টুডেন্ট আইডি ও রোল তৈরি হয়।",
  },
  {
    icon: IdCard,
    titleEn: "Student Profiles & ID Cards",
    titleBn: "শিক্ষার্থী প্রোফাইল ও আইডি কার্ড",
    descEn:
      "Maintain complete academic history across years, promote entire classes in one click, and generate printable front & back Student ID cards.",
    descBn:
      "প্রতিটি শিক্ষার্থীর পূর্ণাঙ্গ তথ্য সংরক্ষণ, এক ক্লিকে নতুন ক্লাসে প্রমোশন এবং প্রিন্টযোগ্য ফ্রন্ট ও ব্যাক স্টুডেন্ট আইডি কার্ড।",
  },
  {
    icon: Wallet,
    titleEn: "Monthly Fee Collection & Receipts",
    titleBn: "মাসিক ফি সংগ্রহ ও রশিদ",
    descEn:
      "Interactive 12-month Jan–Dec grid per student with selectable fee items (Tuition, Utility, Exam, Library), partial payments, and official printable receipts.",
    descBn:
      "জানুয়ারি–ডিসেম্বর ১২ মাসের ফি গ্রিড, একাধিক ফি ক্যাটাগরি নির্বাচন, আংশিক পেমেন্ট এবং সাথে সাথে প্রিন্টযোগ্য অফিশিয়াল রশিদ।",
  },
  {
    icon: FileSpreadsheet,
    titleEn: "Monthly Due Sheets & Expenses",
    titleBn: "মাসিক বকেয়া শিট ও ব্যয় হিসাব",
    descEn:
      "Generate class-wise Paid vs Unpaid sheets by month, export to Excel/PDF in one click, and record school operational expenses separately.",
    descBn:
      "যেকোনো মাসের ক্লাসভিত্তিক পেইড ও আনপেইড শিট তৈরি, Excel ও PDF ডাউনলোড এবং স্কুলের অন্যান্য ব্যয়ের আলাদা হিসাব।",
  },
  {
    icon: Award,
    titleEn: "Marks Entry & Official Marksheets",
    titleBn: "মার্কস এন্ট্রি ও অফিশিয়াল মার্কশিট",
    descEn:
      "Office Staff enters marks and exports subject or class sheets. Admin reviews every subject before clicking Publish — unlocking marksheets for Guardians.",
    descBn:
      "অফিস স্টাফ নম্বর এন্ট্রি ও শিট প্রিন্ট করবেন এবং অ্যাডমিন রিভিউ করে পাবলিশ করলেই অভিভাবকেরা জিপিএ ৫.০০ মার্কশিট দেখতে পাবেন।",
  },
  {
    icon: MessageSquare,
    titleEn: "Two-Way Notices & Email Alerts",
    titleBn: "টু-ওয়ে নোটিফিকেশন ও ইমেইল অ্যালার্ট",
    descEn:
      "Send urgent notices to the whole school, selected classes, or one student — with smart email deduplication for parents with 2+ children.",
    descBn:
      "পুরো স্কুল, নির্দিষ্ট শ্রেণি বা একক শিক্ষার্থীর অভিভাবককে জরুরি নোটিশ ও ইমেইল পাঠান — একাধিক সন্তান থাকলেও ডুপ্লিকেট হবে না।",
  },
] as const;

export function CoreModulesSection() {
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  return (
    <section className="w-full bg-background px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
      <div className="mx-auto max-w-6xl">
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {isBn
              ? "একটি আধুনিক স্কুল পরিচালনার সবকিছু এক জায়গায়"
              : "Everything a school office needs every day"}
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            {isBn
              ? "ভর্তি থেকে শুরু করে মাসিক ফি, পরীক্ষার ফলাফল এবং অভিভাবকদের সাথে যোগাযোগ — সব কাজ চলবে একটি সুশৃঙ্খল সিস্টেমে।"
              : "From admissions and ID cards to monthly fees, verified exam results, and direct guardian messaging — organized without clutter."}
          </p>
        </ScrollReveal>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CORE_MODULES.map((mod, idx) => {
            const Icon = mod.icon;
            return (
              <ScrollReveal key={mod.titleEn} delayMs={idx * 70}>
                <div className="group flex h-full flex-col rounded-2xl border border-border/90 bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-md">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-base font-medium text-foreground">
                    {isBn ? mod.titleBn : mod.titleEn}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {isBn ? mod.descBn : mod.descEn}
                  </p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
