"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { useLanguage } from "@/lib/i18n/language-provider";

export function AuthHeader() {
  const { t } = useLanguage();

  return (
    <header className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-10 xl:px-14">
      <BrandLogo />
      <div className="flex items-center gap-2.5">
        <LanguageToggle />
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          <span className="hidden sm:inline">{t.nav.backToHome}</span>
        </Link>
      </div>
    </header>
  );
}
