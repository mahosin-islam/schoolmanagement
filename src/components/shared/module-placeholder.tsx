"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Dictionary } from "@/lib/i18n";
import { useLanguage } from "@/lib/i18n/language-provider";

interface ModulePlaceholderProps {
  titleKey: keyof Dictionary["sidebar"];
  description: string;
}

export function ModulePlaceholder({
  titleKey,
  description,
}: ModulePlaceholderProps) {
  const { t } = useLanguage();

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="font-serif text-3xl font-medium">
          {t.sidebar[titleKey]}
        </CardTitle>
        <CardDescription className="max-w-2xl text-sm sm:text-base">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        {t.dashboard.comingNext}
      </CardContent>
    </Card>
  );
}
