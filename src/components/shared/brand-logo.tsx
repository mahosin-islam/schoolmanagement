"use client";

import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  className?: string;
  compact?: boolean;
}

export function BrandLogo({
  href = "/",
  className,
  compact = false,
}: BrandLogoProps) {
  const { t } = useLanguage();

  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-w-0 items-center gap-2 sm:gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        className,
      )}
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#f9733a] to-[#e54d1a] text-white shadow-xs">
        <GraduationCap className="size-4.5" strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className="text-sm leading-tight font-semibold tracking-tight text-foreground sm:text-base sm:font-bold">
          <span className="text-primary">{t.brand.first}</span>{" "}
          {t.brand.second}
        </span>
      )}
    </Link>
  );
}
