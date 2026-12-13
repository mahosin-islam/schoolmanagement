"use client";

import Image from "next/image";
import { ScrollReveal } from "@/features/landing/components/scroll-reveal";
import { PRODUCT_SPOTLIGHTS } from "@/features/landing/data/product-spotlights";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

export function ProductSpotlightSection() {
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  return (
    <section className="w-full overflow-x-clip border-y border-border/70 bg-background px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
      <div className="mx-auto max-w-6xl space-y-16 sm:space-y-24 lg:space-y-28">
        {PRODUCT_SPOTLIGHTS.map((item, idx) => {
          // Row 1: Text Left, Image Right | Row 2: Image Left, Text Right (matches editorial rhythm)
          const imageOnRight = idx % 2 === 0;

          return (
            <div
              key={item.id}
              className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-14"
            >
              {/* Left-aligned text, vertically centered beside the image */}
              <ScrollReveal
                direction={imageOnRight ? "left" : "right"}
                className={cn(
                  "flex flex-col justify-center text-left lg:col-span-5",
                  imageOnRight ? "lg:order-1" : "lg:order-2",
                )}
              >
                <div className="max-w-md space-y-4">
                  <h2 className="font-serif text-3xl font-normal leading-[1.16] tracking-tight text-foreground sm:text-[2.15rem]">
                    {isBn ? item.titleBn : item.titleEn}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15.5px]">
                    {isBn ? item.paragraphBn : item.paragraphEn}
                  </p>
                </div>
              </ScrollReveal>

              {/* Clean Raw Screenshot (no extra background padding or corner clipping) */}
              <ScrollReveal
                direction={imageOnRight ? "right" : "left"}
                delayMs={90}
                className={cn(
                  "lg:col-span-7",
                  imageOnRight ? "lg:order-2" : "lg:order-1",
                )}
              >
                <Image
                  src={item.imageUrl}
                  alt={item.imageAlt}
                  width={1360}
                  height={840}
                  sizes="(max-width: 1024px) 100vw, 700px"
                  className="block h-auto w-full rounded-lg border border-border/70 shadow-sm"
                />
              </ScrollReveal>
            </div>
          );
        })}
      </div>
    </section>
  );
}
