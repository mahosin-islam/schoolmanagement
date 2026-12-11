"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  GraduationCap,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import type { StudentStatus } from "../../../../prisma/generated/client/client";

interface AdminOverviewProps {
  stats: {
    totalStudents: number;
    activeStudents: number;
    activeClasses: number;
    totalUsers: number;
    currentYearName: string;
    recentStudents: {
      id: string;
      studentCode: string;
      fullName: string;
      status: StudentStatus;
      enrollments: {
        rollNumber: number;
        class: { name: string };
        academicYear: { name: string };
      }[];
    }[];
  };
}

export function AdminOverview({ stats }: AdminOverviewProps) {
  const { t } = useLanguage();

  const statCards = [
    {
      label: t.modules.stats.totalStudents,
      value: stats.totalStudents,
      icon: GraduationCap,
    },
    {
      label: t.modules.stats.activeStudents,
      value: stats.activeStudents,
      icon: Users,
    },
    {
      label: t.modules.stats.activeClasses,
      value: stats.activeClasses,
      icon: BookOpen,
    },
    {
      label: t.modules.stats.totalUsers,
      value: stats.totalUsers,
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-foreground">
            {t.dashboard.admin.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.dashboard.admin.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="secondary">
            {t.modules.stats.currentYear}: {stats.currentYearName}
          </Badge>
          <Link
            href="/admin/students/new"
            className={cn(buttonVariants({ variant: "default", size: "pill" }))}
          >
            <UserPlus className="size-4" />
            {t.sidebar.admission}
          </Link>
        </div>
      </div>

      {/* Live metric cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {label}
                </p>
                <p className="mt-1 text-3xl font-bold tracking-tight text-foreground">
                  {value}
                </p>
              </div>
              <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon className="size-5" />
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick actions + Recent admissions */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>{t.modules.students.listTitle}</CardTitle>
              <CardDescription>Recent student admissions</CardDescription>
            </div>
            <Link
              href="/admin/students"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              {t.modules.common.view}
            </Link>
          </CardHeader>
          <CardContent>
            {stats.recentStudents.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-muted-foreground">
                  {t.modules.common.noData}
                </p>
                <Link
                  href="/admin/students/new"
                  className={cn(
                    buttonVariants({ variant: "default", size: "pill" }),
                    "mt-4",
                  )}
                >
                  <UserPlus className="size-4" />
                  {t.sidebar.admission}
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                      <th className="pb-3 pr-4 font-medium">
                        {t.modules.students.studentId}
                      </th>
                      <th className="pb-3 pr-4 font-medium">
                        {t.modules.students.fullName}
                      </th>
                      <th className="pb-3 pr-4 font-medium">
                        {t.modules.students.className}
                      </th>
                      <th className="pb-3 font-medium">
                        {t.modules.common.status}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {stats.recentStudents.map((st) => {
                      const latest = st.enrollments[0];
                      return (
                        <tr key={st.id}>
                          <td className="py-3 pr-4 font-mono text-xs font-semibold text-primary">
                            <Link
                              href={`/admin/students/${st.id}`}
                              className="hover:underline"
                            >
                              {st.studentCode}
                            </Link>
                          </td>
                          <td className="py-3 pr-4 font-medium text-foreground">
                            {st.fullName}
                          </td>
                          <td className="py-3 pr-4 text-muted-foreground">
                            {latest
                              ? `${latest.class.name} • #${latest.rollNumber}`
                              : "—"}
                          </td>
                          <td className="py-3">
                            <Badge variant="success">{st.status}</Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <Link
              href="/admin/students/new"
              className="flex items-center justify-between rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft/50"
            >
              <span>{t.sidebar.admission}</span>
              <ArrowUpRight className="size-4 text-primary" />
            </Link>
            <Link
              href="/admin/students/promote"
              className="flex items-center justify-between rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft/50"
            >
              <span>{t.sidebar.promotion}</span>
              <ArrowUpRight className="size-4 text-primary" />
            </Link>
            <Link
              href="/admin/academics"
              className="flex items-center justify-between rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft/50"
            >
              <span>{t.sidebar.academics}</span>
              <ArrowUpRight className="size-4 text-primary" />
            </Link>
            <Link
              href="/admin/users"
              className="flex items-center justify-between rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft/50"
            >
              <span>{t.sidebar.staffUsers}</span>
              <ArrowUpRight className="size-4 text-primary" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
