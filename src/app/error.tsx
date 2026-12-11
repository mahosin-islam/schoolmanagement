"use client";

import Link from "next/link";
import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useLanguage();

  return (
    <div className="bg-brand-aura flex min-h-screen w-full flex-col bg-background">
      <header className="flex h-16 w-full items-center justify-between border-b border-border/70 px-4 sm:px-6 lg:px-10 xl:px-14">
        <BrandLogo />
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertCircle className="size-7" />
        </div>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
          {t.system.errorTitle}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
          {t.system.errorDescription}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button onClick={reset} size="pill">
            <RefreshCw className="size-4" />
            {t.system.tryAgain}
          </Button>
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "outline", size: "pill" }))}
          >
            <ArrowLeft className="size-4" />
            {t.system.backHome}
          </Link>
        </div>
      </main>
    </div>
  );
}
