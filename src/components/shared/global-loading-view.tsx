"use client";

import { GraduationCap } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-provider";

export function GlobalLoadingView() {
  const { t } = useLanguage();

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-brand-aura flex min-h-screen w-full flex-col items-center justify-center bg-background px-4 text-center"
    >
      <div className="relative flex size-14 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-2xl bg-primary/20" />
        <span className="relative flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f9733a] to-[#e54d1a] text-white shadow-sm">
          <GraduationCap className="size-7" strokeWidth={2.2} />
        </span>
      </div>

      <p className="mt-5 text-base font-semibold text-foreground">
        {t.system.loadingTitle}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {t.system.loadingSubtitle}
      </p>

      <div className="mt-6 h-1.5 w-44 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-[#f9733a] to-[#e54d1a]" />
      </div>
    </div>
  );
}
