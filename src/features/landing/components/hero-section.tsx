"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

export function HeroSection() {
  const { t, locale } = useLanguage();
  const isBn = locale === "bn";

  return (
    <section className="w-full px-4 pt-12 pb-6 text-center sm:px-6 sm:pt-16 sm:pb-8 lg:px-10 xl:px-14">
      <div className="mx-auto flex max-w-4xl flex-col items-center">
        <h1 className="max-w-4xl font-serif text-4xl font-medium tracking-tight text-foreground sm:text-5xl lg:text-[3.75rem] lg:leading-[1.08]">
          {t.pages.home.title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {t.pages.home.description}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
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
              "h-11 bg-background/80 px-6 text-sm",
            )}
          >
            {isBn ? "অনলাইন ভর্তি আবেদন" : "Online Admission"}
          </Link>
        </div>
      </div>
    </section>
  );
}
