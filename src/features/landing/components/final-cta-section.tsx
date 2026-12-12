"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ScrollReveal } from "@/features/landing/components/scroll-reveal";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

export function FinalCtaSection() {
  const { locale, t } = useLanguage();
  const isBn = locale === "bn";

  return (
    <section className="w-full bg-background px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
      <ScrollReveal className="mx-auto max-w-5xl">
        <div className="bg-brand-aura overflow-hidden rounded-3xl border border-primary/20 px-6 py-12 text-center shadow-sm sm:px-12 sm:py-16">
          <h2 className="mx-auto max-w-2xl font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {isBn
              ? "ডিজিটাল স্কুল ব্যবস্থাপনায় যুক্ত হোন আজই"
              : "Ready to run your school with clarity?"}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {isBn
              ? "অভিভাবক হিসেবে অ্যাকাউন্ট খুলুন, নতুন শিক্ষার্থীর অনলাইন ভর্তি আবেদন জমা দিন অথবা আপনার পোর্টালে সাইন ইন করুন।"
              : "Sign in to your Admin, Office Staff, or Guardian portal — or submit a new student admission application online right now."}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "default", size: "pill" }),
                "h-11 px-6 text-sm",
              )}
            >
              {t.nav.signIn}
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/admissions"
              className={cn(
                buttonVariants({ variant: "outline", size: "pill" }),
                "h-11 bg-background/85 px-6 text-sm",
              )}
            >
              {isBn ? "অনলাইন ভর্তি আবেদন" : "Online Admission"}
            </Link>
            <Link
              href="/register"
              className={cn(
                buttonVariants({ variant: "outline", size: "pill" }),
                "h-11 bg-background/85 px-6 text-sm",
              )}
            >
              {t.nav.guardianRegister}
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
