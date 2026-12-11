import type { Metadata } from "next";
import { VerifyEmailCard } from "@/features/auth/components/verify-email-card";

export const metadata: Metadata = {
  title: "Verify email",
};

export default function VerifyEmailPage() {
  return <VerifyEmailCard />;
}
