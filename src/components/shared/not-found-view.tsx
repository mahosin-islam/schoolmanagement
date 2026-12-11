"use client";

import Link from "next/link";
import { ArrowLeft, LayoutDashboard } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

export function NotFoundView() {
  const { t } = useLanguage();

  return (
    <div className="bg-brand-aura flex min-h-screen w-full flex-col bg-background">
      <header className="flex h-16 w-full items-center justify-between gap-3 border-b border-border/70 px-4 sm:px-6 lg:px-10 xl:px-14">
        <BrandLogo />
        <LanguageToggle />
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <p className="font-serif text-7xl font-medium tracking-tight text-primary sm:text-8xl">
          404
        </p>
        <h1 className="mt-3 font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          {t.system.notFoundTitle}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
          {t.system.notFoundDescription}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "default", size: "pill" }))}
          >
            <ArrowLeft className="size-4" />
            {t.system.backHome}
          </Link>
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "outline", size: "pill" }))}
          >
            <LayoutDashboard className="size-4" />
            {t.system.goToDashboard}
          </Link>
        </div>
      </main>
    </div>
  );
}
