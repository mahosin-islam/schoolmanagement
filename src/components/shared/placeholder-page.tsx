"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

interface PlaceholderPageProps {
  pageKey: keyof Dictionary["pages"];
  showAuthShortcuts?: boolean;
}

export function PlaceholderPage({
  pageKey,
  showAuthShortcuts = false,
}: PlaceholderPageProps) {
  const { t } = useLanguage();
  const content = t.pages[pageKey];

  return (
    <section className="bg-brand-aura w-full">
      <div className="flex min-h-[calc(100vh-14rem)] w-full flex-col items-center justify-center px-4 py-20 text-center sm:px-6 lg:px-10 xl:px-14">
        <h1 className="max-w-4xl font-serif text-4xl font-medium tracking-tight text-foreground sm:text-5xl lg:text-6xl">
          {content.title}
        </h1>
        <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
          {content.description}
        </p>

        {showAuthShortcuts && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "default", size: "pill" }),
              )}
            >
              {t.nav.signIn}
            </Link>
            <Link
              href="/register"
              className={cn(
                buttonVariants({ variant: "outline", size: "pill" }),
              )}
            >
              {t.nav.guardianRegister}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
