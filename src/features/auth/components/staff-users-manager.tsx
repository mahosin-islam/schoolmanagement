"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { createStaffUserAction } from "@/features/auth/actions";
import type { UserRole } from "@/lib/auth/roles";
import { useLanguage } from "@/lib/i18n/language-provider";

interface StaffUsersManagerProps {
  users: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    emailVerified: boolean;
    createdAt: Date;
  }[];
}

const ROLE_BADGE_VARIANT: Record<
  UserRole,
  "default" | "secondary" | "indigo" | "success"
> = {
  ADMIN: "default",
  STAFF: "indigo",
  GUARDIAN: "success",
};

export function StaffUsersManager({ users }: StaffUsersManagerProps) {
  const router = useRouter();
  const { t } = useLanguage();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("STAFF");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      const res = await createStaffUserAction({ name, email, password, role });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setName("");
      setEmail("");
      setPassword("");
      setFeedback({ type: "success", text: res.message || "Account created." });
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium text-foreground">
          {t.modules.users.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t.modules.users.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Create privileged account form */}
        <Card className="xl:col-span-4">
          <CardHeader>
            <CardTitle>{t.modules.users.createTitle}</CardTitle>
            <CardDescription>
              Admin-provisioned accounts are verified automatically.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {feedback && (
                <div
                  className={
                    feedback.type === "success"
                      ? "flex items-start gap-2 rounded-xl border border-success/25 bg-success-soft p-3 text-sm text-success"
                      : "flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive"
                  }
                >
                  {feedback.type === "success" ? (
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                  ) : (
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="staff-role">{t.modules.users.roleLabel}</Label>
                <Select
                  id="staff-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                >
                  <option value="STAFF">{t.roles.STAFF}</option>
                  <option value="ADMIN">{t.roles.ADMIN}</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff-name">{t.auth.register.nameLabel}</Label>
                <Input
                  id="staff-name"
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff-email">{t.auth.common.emailLabel}</Label>
                <Input
                  id="staff-email"
                  type="email"
                  placeholder="staff@school.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff-password">
                  {t.auth.common.passwordLabel}
                </Label>
                <Input
                  id="staff-password"
                  type="password"
                  placeholder="At least 8 characters"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <Button
                type="submit"
                className="w-full rounded-full"
                disabled={submitting}
              >
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <UserPlus className="size-4" />
                )}
                {submitting
                  ? t.modules.users.creating
                  : t.modules.users.createButton}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Users list */}
        <Card className="xl:col-span-8">
          <CardHeader>
            <CardTitle>
              {t.modules.users.allUsers} ({users.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">Name</th>
                    <th className="pb-3 pr-4 font-medium">Email</th>
                    <th className="pb-3 pr-4 font-medium">Role</th>
                    <th className="pb-3 font-medium">Verified</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-4 font-medium text-foreground">
                        {u.name}
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {u.email}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={ROLE_BADGE_VARIANT[u.role]}>
                          {t.roles[u.role]}
                        </Badge>
                      </td>
                      <td className="py-3">
                        <Badge variant={u.emailVerified ? "success" : "outline"}>
                          {u.emailVerified ? "Verified" : "Pending"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
