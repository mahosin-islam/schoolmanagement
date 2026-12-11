"use client";

import Link from "next/link";
import { MailCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

export function VerifyEmailCard() {
  const { t } = useLanguage();

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="items-center text-center">
        <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
          <MailCheck className="size-6" />
        </div>
        <CardTitle className="font-serif text-3xl font-medium">
          {t.auth.verifyEmail.title}
        </CardTitle>
        <CardDescription>{t.auth.verifyEmail.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Link
          href="/login"
          className={cn(
            buttonVariants({ variant: "default", size: "pill" }),
            "w-full",
          )}
        >
          {t.auth.verifyEmail.goToSignIn}
        </Link>
      </CardContent>
    </Card>
  );
}
