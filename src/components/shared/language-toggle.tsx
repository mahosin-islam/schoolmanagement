"use client";

import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

interface LanguageToggleProps {
  className?: string;
  compact?: boolean;
}

export function LanguageToggle({
  className,
  compact = false,
}: LanguageToggleProps) {
  const { locale, setLocale } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={cn(
        "inline-flex items-center rounded-full border border-border bg-surface p-0.5 text-xs font-medium",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-pressed={locale === "en"}
        className={cn(
          "rounded-full transition-colors cursor-pointer whitespace-nowrap",
          compact ? "px-1.5 py-0.5 text-[11px] sm:px-2 sm:py-1" : "px-2.5 py-1 text-xs",
          locale === "en"
            ? "bg-background font-semibold text-foreground shadow-2xs"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLocale("bn")}
        aria-pressed={locale === "bn"}
        className={cn(
          "rounded-full transition-colors cursor-pointer whitespace-nowrap",
          compact ? "px-1.5 py-0.5 text-[11px] sm:px-2 sm:py-1" : "px-2.5 py-1 text-xs",
          locale === "bn"
            ? "bg-background font-semibold text-primary shadow-2xs"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        {compact ? "বাং" : "বাংলা"}
      </button>
    </div>
  );
}
