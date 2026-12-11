"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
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
import { resetPassword } from "@/lib/auth/auth-client";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

export function ResetPasswordForm() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const tokenError = searchParams.get("error");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (tokenError || !token) {
    return (
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <AlertCircle className="size-6" />
          </div>
          <CardTitle className="font-serif text-3xl font-medium">
            {t.auth.resetPassword.invalidTitle}
          </CardTitle>
          <CardDescription>
            {t.auth.resetPassword.invalidDescription}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/forgot-password"
            className={cn(
              buttonVariants({ variant: "default", size: "pill" }),
              "w-full",
            )}
          >
            {t.auth.resetPassword.requestNewLink}
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (success) {
    return (
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-success-soft text-success">
            <CheckCircle2 className="size-6" />
          </div>
          <CardTitle className="font-serif text-3xl font-medium">
            {t.auth.resetPassword.successTitle}
          </CardTitle>
          <CardDescription>
            {t.auth.resetPassword.successDescription}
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
            {t.auth.resetPassword.signInWithNew}
          </Link>
        </CardContent>
      </Card>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (newPassword.length < 8) {
      setErrorMessage(t.auth.register.passwordMinError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage(t.auth.register.passwordMismatchError);
      return;
    }

    setSubmitting(true);

    try {
      const { error } = await resetPassword({
        newPassword,
        token: token as string,
      });

      if (error) {
        setErrorMessage(error.message || t.auth.resetPassword.error);
        return;
      }

      setSuccess(true);
    } catch {
      setErrorMessage(t.auth.common.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="space-y-1">
        <CardTitle className="font-serif text-3xl font-medium">
          {t.auth.resetPassword.title}
        </CardTitle>
        <CardDescription>{t.auth.resetPassword.description}</CardDescription>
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
            <Label htmlFor="reset-password">
              {t.auth.resetPassword.newPasswordLabel}
            </Label>
            <div className="relative">
              <Input
                id="reset-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder={t.auth.resetPassword.newPasswordPlaceholder}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="pr-10"
                minLength={8}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? t.auth.common.hidePassword
                    : t.auth.common.showPassword
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reset-confirm-password">
              {t.auth.resetPassword.confirmNewPasswordLabel}
            </Label>
            <Input
              id="reset-confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder={t.auth.resetPassword.confirmNewPasswordPlaceholder}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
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
              ? t.auth.resetPassword.submitting
              : t.auth.resetPassword.submit}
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
