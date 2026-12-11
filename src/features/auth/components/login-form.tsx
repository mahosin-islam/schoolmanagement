"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { sendVerificationEmail, signIn } from "@/lib/auth/auth-client";
import { useLanguage } from "@/lib/i18n/language-provider";

export function LoginForm() {
  const router = useRouter();
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setResendSuccess(null);
    setNeedsVerification(false);
    setSubmitting(true);

    try {
      const { error } = await signIn.email({
        email: email.trim(),
        password,
      });

      if (error) {
        const message = error.message || t.auth.login.invalidCredentials;
        setErrorMessage(message);

        if (
          error.code === "EMAIL_NOT_VERIFIED" ||
          message.toLowerCase().includes("verify") ||
          message.toLowerCase().includes("verified")
        ) {
          setNeedsVerification(true);
        }
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMessage(t.auth.common.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendVerification() {
    if (!email.trim()) return;
    setResending(true);
    setResendSuccess(null);

    try {
      const { error } = await sendVerificationEmail({
        email: email.trim(),
        callbackURL: "/dashboard",
      });

      if (error) {
        setErrorMessage(error.message || t.auth.login.resendError);
        return;
      }

      setResendSuccess(t.auth.login.resendSuccess);
    } finally {
      setResending(false);
    }
  }

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="space-y-1">
        <CardTitle className="font-serif text-3xl font-medium">
          {t.auth.login.title}
        </CardTitle>
        <CardDescription>{t.auth.login.description}</CardDescription>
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
                  {needsVerification && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleResendVerification}
                      disabled={resending}
                      className="h-8 border-destructive/30 text-foreground"
                    >
                      {resending ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Mail className="size-3.5" />
                      )}
                      {resending
                        ? t.auth.login.resending
                        : t.auth.login.resendVerification}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          {resendSuccess && (
            <div className="flex items-start gap-2.5 rounded-xl border border-success/25 bg-success-soft p-3.5 text-sm text-success">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              <p>{resendSuccess}</p>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="login-email">{t.auth.common.emailLabel}</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder={t.auth.common.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">
                {t.auth.common.passwordLabel}
              </Label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-primary hover:underline"
              >
                {t.auth.login.forgotPassword}
              </Link>
            </div>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder={t.auth.login.passwordPlaceholder}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-10"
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

          <Button
            type="submit"
            size="lg"
            className="w-full rounded-full"
            disabled={submitting}
          >
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {submitting ? t.auth.login.submitting : t.auth.login.submit}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t border-border/70 pt-5 text-sm text-muted-foreground">
        {t.auth.login.newGuardian}{" "}
        <Link
          href="/register"
          className="ml-1 font-medium text-primary hover:underline"
        >
          {t.auth.login.createAccount}
        </Link>
      </CardFooter>
    </Card>
  );
}
