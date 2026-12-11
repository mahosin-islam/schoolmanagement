"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  MailCheck,
} from "lucide-react";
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
import { sendVerificationEmail, signUp } from "@/lib/auth/auth-client";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

export function RegisterForm() {
  const { locale, t } = useLanguage();
  const isBn = locale === "bn";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [duplicateState, setDuplicateState] = useState<
    "verified" | "unverified" | null
  >(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setDuplicateState(null);
    setResendMessage(null);

    if (password.length < 8) {
      setErrorMessage(t.auth.register.passwordMinError);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage(t.auth.register.passwordMismatchError);
      return;
    }

    setSubmitting(true);

    try {
      const trimmedEmail = email.trim().toLowerCase();
      const { error } = await signUp.email({
        name: name.trim(),
        email: trimmedEmail,
        password,
        callbackURL: "/dashboard",
      });

      if (error) {
        if (error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
          setDuplicateState("verified");
          setErrorMessage(
            isBn
              ? "এই ইমেইল দিয়ে ইতিমধ্যেই অ্যাকাউন্ট তৈরি করা আছে। অনুগ্রহ করে সাইন ইন করুন।"
              : "This email is already registered. Please sign in instead.",
          );
          return;
        }

        if (error.code === "EMAIL_ALREADY_REGISTERED_UNVERIFIED") {
          setDuplicateState("unverified");
          setErrorMessage(
            isBn
              ? "এই ইমেইলটি ইতিমধ্যেই রেজিস্টার করা আছে, তবে এখনো ভেরিফাই করা হয়নি। ইনবক্স চেক করুন অথবা নিচে থেকে ভেরিফিকেশন ইমেইল আবার পাঠান।"
              : "This email is already registered but not verified yet. Check your inbox or resend the verification email below.",
          );
          return;
        }

        setErrorMessage(error.message || t.auth.register.registerError);
        return;
      }

      setRegisteredEmail(trimmedEmail);
    } catch {
      setErrorMessage(t.auth.common.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend(targetEmail: string) {
    const clean = targetEmail.trim().toLowerCase();
    if (!clean) return;
    setResending(true);
    setResendMessage(null);

    try {
      const { error } = await sendVerificationEmail({
        email: clean,
        callbackURL: "/dashboard",
      });

      if (error) {
        setErrorMessage(error.message || t.auth.register.resendError);
        return;
      }

      setResendMessage(t.auth.register.resendSuccess);
    } finally {
      setResending(false);
    }
  }

  if (registeredEmail) {
    return (
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <MailCheck className="size-6" />
          </div>
          <CardTitle className="font-serif text-3xl font-medium">
            {t.auth.register.verifyTitle}
          </CardTitle>
          <CardDescription>
            {t.auth.register.verifyDescriptionPrefix}{" "}
            <span className="font-medium text-foreground">
              {registeredEmail}
            </span>
            . {t.auth.register.verifyDescriptionSuffix}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {resendMessage && (
            <div className="flex items-start gap-2 rounded-xl border border-success/25 bg-success-soft p-3 text-sm text-success">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              <p>{resendMessage}</p>
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleResend(registeredEmail)}
              disabled={resending}
              className="w-full rounded-full"
            >
              {resending && <Loader2 className="size-4 animate-spin" />}
              {resending
                ? t.auth.register.resendingButton
                : t.auth.register.resendButton}
            </Button>

            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "default", size: "pill" }),
                "w-full",
              )}
            >
              {t.auth.common.backToSignIn}
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="space-y-1">
        <CardTitle className="font-serif text-3xl font-medium">
          {t.auth.register.title}
        </CardTitle>
        <CardDescription>{t.auth.register.description}</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-destructive/25 bg-destructive/5 p-3.5 text-sm text-destructive"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <div className="space-y-2">
                  <p>{errorMessage}</p>
                  {duplicateState === "verified" && (
                    <Link
                      href="/login"
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "h-8 border-destructive/30 text-foreground",
                      )}
                    >
                      {t.auth.register.signInLink}
                    </Link>
                  )}
                  {duplicateState === "unverified" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleResend(email)}
                      disabled={resending}
                      className="h-8 border-destructive/30 text-foreground"
                    >
                      {resending ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Mail className="size-3.5" />
                      )}
                      {resending
                        ? t.auth.register.resendingButton
                        : t.auth.register.resendButton}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {resendMessage && (
            <div className="flex items-start gap-2 rounded-xl border border-success/25 bg-success-soft p-3 text-sm text-success">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              <p>{resendMessage}</p>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="register-name">{t.auth.register.nameLabel}</Label>
            <Input
              id="register-name"
              type="text"
              autoComplete="name"
              placeholder={t.auth.register.namePlaceholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-email">{t.auth.common.emailLabel}</Label>
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder={t.auth.common.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-password">
              {t.auth.common.passwordLabel}
            </Label>
            <div className="relative">
              <Input
                id="register-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder={t.auth.register.passwordPlaceholder}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
            <Label htmlFor="register-confirm-password">
              {t.auth.common.confirmPasswordLabel}
            </Label>
            <Input
              id="register-confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder={t.auth.register.confirmPasswordPlaceholder}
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
            {submitting ? t.auth.register.submitting : t.auth.register.submit}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t border-border/70 pt-5 text-sm text-muted-foreground">
        {t.auth.register.alreadyHaveAccount}{" "}
        <Link
          href="/login"
          className="ml-1 font-medium text-primary hover:underline"
        >
          {t.auth.register.signInLink}
        </Link>
      </CardFooter>
    </Card>
  );
}
