"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset } from "@/lib/auth/auth-client";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

export function ForgotPasswordForm() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const { error } = await requestPasswordReset({
        email: email.trim(),
        redirectTo: "/reset-password",
      });

      if (error) {
        setErrorMessage(error.message || t.auth.forgotPassword.error);
        return;
      }

      setSubmitted(true);
    } catch {
      setErrorMessage(t.auth.common.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-success-soft text-success">
            <CheckCircle2 className="size-6" />
          </div>
          <CardTitle className="font-serif text-3xl font-medium">
            {t.auth.forgotPassword.sentTitle}
          </CardTitle>
          <CardDescription>
            {t.auth.forgotPassword.sentPrefix}{" "}
            <span className="font-medium text-foreground">{email.trim()}</span>,{" "}
            {t.auth.forgotPassword.sentSuffix}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "default", size: "pill" }),
              "w-full",
            )}
          >
            {t.auth.common.backToSignIn}
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="space-y-1">
        <CardTitle className="font-serif text-3xl font-medium">
          {t.auth.forgotPassword.title}
        </CardTitle>
        <CardDescription>{t.auth.forgotPassword.description}</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 p-3.5 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p>{errorMessage}</p>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="forgot-email">{t.auth.common.emailLabel}</Label>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder={t.auth.common.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full rounded-full"
            disabled={submitting}
          >
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {submitting
              ? t.auth.forgotPassword.submitting
              : t.auth.forgotPassword.submit}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t border-border/70 pt-5 text-sm text-muted-foreground">
        <Link href="/login" className="font-medium text-primary hover:underline">
          {t.auth.common.backToSignIn}
        </Link>
      </CardFooter>
    </Card>
  );
}
