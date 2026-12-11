"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getDashboardPathForRole } from "@/config/navigation";
import type { UserRole } from "@/lib/auth/roles";
import { useLanguage } from "@/lib/i18n/language-provider";

const ROLE_KEY_MAP: Record<UserRole, "admin" | "staff" | "guardian"> = {
  ADMIN: "admin",
  STAFF: "staff",
  GUARDIAN: "guardian",
};

export function DashboardWelcomeCard({ role }: { role: UserRole }) {
  const { t } = useLanguage();
  const content = t.dashboard[ROLE_KEY_MAP[role]];
  const path = getDashboardPathForRole(role);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="font-serif text-3xl font-medium">
          {content.title}
        </CardTitle>
        <CardDescription className="max-w-3xl text-sm sm:text-base">
          {content.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        {t.dashboard.guardActive}{" "}
        <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">
          {path}
        </code>
      </CardContent>
    </Card>
  );
}
