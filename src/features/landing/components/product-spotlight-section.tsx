"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";
import { ScrollReveal } from "@/features/landing/components/scroll-reveal";
import { PRODUCT_SPOTLIGHTS } from "@/features/landing/data/product-spotlights";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

export function ProductSpotlightSection() {
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  return (
    <section className="w-full overflow-x-clip border-y border-border/70 bg-surface/55 px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
      <div className="mx-auto max-w-6xl space-y-20 sm:space-y-28">
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <h2 className="font-serif text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
            {isBn
              ? "বাস্তব স্কুলের কাজের জন্য তৈরি প্রতিটি স্ক্রিন"
              : "Designed for real school workflows, not generic templates"}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            {isBn
              ? "অ্যাডমিশন ফর্ম, একাডেমিক সেটআপ এবং অফিশিয়াল মার্কশিট — প্রতিটি ধাপ কীভাবে কাজ করে দেখে নিন।"
              : "See how admissions, class setup, and official GPA marksheets work smoothly together inside one platform."}
          </p>
        </ScrollReveal>

        {PRODUCT_SPOTLIGHTS.map((item, idx) => {
          const isReversed = idx % 2 === 1;
          const isMarksheet = item.id === "marksheet";

          return (
            <div
              key={item.id}
              className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12"
            >
              {/* Visual Frame */}
              <ScrollReveal
                direction={isReversed ? "right" : "left"}
                className={cn(
                  "lg:col-span-7",
                  isReversed ? "lg:order-2" : "lg:order-1",
                )}
              >
                <div
                  className={cn(
                    "overflow-hidden rounded-2xl border border-zinc-200/90 bg-white",
                    "shadow-[0_20px_60px_-24px_rgba(24,24,27,0.16),0_4px_16px_-4px_rgba(24,24,27,0.06)]",
                    "transition-transform duration-500 hover:-translate-y-1",
                  )}
                >
                  {!isMarksheet && (
                    <div className="flex items-center justify-between border-b border-zinc-200/80 bg-[#fcfcfb] px-4 py-2.5">
                      <div
                        aria-hidden="true"
                        className="flex items-center gap-1.5"
                      >
                        <span className="size-2.5 rounded-full bg-[#ff5f57]" />
                        <span className="size-2.5 rounded-full bg-[#febc2e]" />
                        <span className="size-2.5 rounded-full bg-[#28c840]" />
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-zinc-200/80 bg-zinc-100/75 px-3 py-0.5 text-[11px] text-zinc-500">
                        <Lock className="size-2.5 text-zinc-400" />
                        {item.urlHint}
                      </span>
                      <span className="w-8" aria-hidden="true" />
                    </div>
                  )}

                  <div
                    className={cn(
                      "w-full",
                      isMarksheet ? "bg-white p-2 sm:p-4" : "bg-[#f8f7f4]",
                    )}
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.imageAlt}
                      width={1360}
                      height={840}
                      sizes="(max-width: 1024px) 96vw, 660px"
                      className="block h-auto w-full rounded-xl"
                    />
                  </div>
                </div>
              </ScrollReveal>

              {/* Centered Editorial Paragraph Copy */}
              <ScrollReveal
                direction={isReversed ? "left" : "right"}
                delayMs={100}
                className={cn(
                  "flex flex-col items-center justify-center text-center lg:col-span-5",
                  isReversed ? "lg:order-1" : "lg:order-2",
                )}
              >
                <div className="mx-auto max-w-md space-y-4">
                  <h3 className="font-serif text-2xl font-normal leading-snug tracking-tight text-foreground sm:text-[1.75rem]">
                    {isBn ? item.titleBn : item.titleEn}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                    {isBn ? item.paragraphBn : item.paragraphEn}
                  </p>
                  <div className="pt-1">
                    <Link
                      href={item.ctaHref}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-hover"
                    >
                      <span>{isBn ? item.ctaLabelBn : item.ctaLabelEn}</span>
                      <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          );
        })}
      </div>
    </section>
  );
}
