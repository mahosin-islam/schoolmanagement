"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, IdCard, Search, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type { StudentStatus } from "../../../../prisma/generated/client/client";

export interface StudentDirectoryRow {
  id: string;
  studentCode: string;
  fullName: string;
  photoUrl?: string | null;
  status: StudentStatus;
  enrollments: {
    rollNumber: number;
    class: { id: string; name: string };
    academicYear: { id: string; name: string };
  }[];
  guardians: {
    guardian: { fullName: string; phone: string };
  }[];
}

interface StudentsDirectoryProps {
  students: StudentDirectoryRow[];
  classes: { id: string; name: string }[];
  years: { id: string; name: string }[];
  canManage: boolean;
}

const STATUS_BADGE: Record<
  StudentStatus,
  "success" | "secondary" | "indigo" | "outline"
> = {
  ACTIVE: "success",
  GRADUATED: "indigo",
  INACTIVE: "secondary",
  TRANSFERRED: "outline",
  WITHDRAWN: "outline",
};

export function StudentsDirectory({
  students,
  classes,
  years,
  canManage,
}: StudentsDirectoryProps) {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [classId, setClassId] = useState("ALL");
  const [yearId, setYearId] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((st) => {
      const latest = st.enrollments[0];
      if (classId !== "ALL" && latest?.class.id !== classId) return false;
      if (yearId !== "ALL" && latest?.academicYear.id !== yearId) return false;
      if (statusFilter !== "ALL" && st.status !== statusFilter) return false;
      if (!query) return true;

      return (
        st.studentCode.toLowerCase().includes(query) ||
        st.fullName.toLowerCase().includes(query) ||
        String(latest?.rollNumber ?? "").includes(query)
      );
    });
  }, [students, search, classId, yearId, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-foreground">
            {t.modules.students.listTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.modules.students.listSubtitle}
          </p>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/students/promote"
              className={cn(
                buttonVariants({ variant: "outline", size: "pill" }),
              )}
            >
              <ArrowUpRight className="size-4" />
              {t.sidebar.promotion}
            </Link>
            <Link
              href="/admin/students/new"
              className={cn(
                buttonVariants({ variant: "default", size: "pill" }),
              )}
            >
              <UserPlus className="size-4" />
              {t.sidebar.admission}
            </Link>
          </div>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="ID (SM-0001), name, or roll..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select value={classId} onChange={(e) => setClassId(e.target.value)}>
              <option value="ALL">
                {t.modules.students.className}: {t.modules.common.all}
              </option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>

            <Select value={yearId} onChange={(e) => setYearId(e.target.value)}>
              <option value="ALL">
                {t.modules.students.academicYear}: {t.modules.common.all}
              </option>
              {years.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}
                </option>
              ))}
            </Select>

            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">
                {t.modules.common.status}: {t.modules.common.all}
              </option>
              <option value="ACTIVE">{t.modules.common.active}</option>
              <option value="GRADUATED">{t.modules.common.graduated}</option>
              <option value="TRANSFERRED">{t.modules.common.transferred}</option>
              <option value="INACTIVE">{t.modules.common.inactive}</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="pt-6">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {t.modules.common.noData}
            </p>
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
                    <th className="pb-3 pr-4 font-medium">
                      {t.modules.students.rollNumber}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {t.modules.students.guardianName}
                    </th>
                    <th className="pb-3 pr-4 font-medium">
                      {t.modules.common.status}
                    </th>
                    {canManage && (
                      <th className="pb-3 text-right font-medium">
                        {t.modules.common.actions}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {filtered.map((st) => {
                    const latest = st.enrollments[0];
                    const guardian = st.guardians[0]?.guardian;
                    return (
                      <tr key={st.id} className="hover:bg-surface/60">
                        <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-primary">
                          {st.studentCode}
                        </td>
                        <td className="py-3.5 pr-4 font-medium text-foreground">
                          <div className="flex items-center gap-2.5">
                            <span className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary-soft text-xs font-semibold text-primary">
                              {st.photoUrl ? (
                                <Image
                                  src={st.photoUrl}
                                  alt={st.fullName}
                                  fill
                                  sizes="32px"
                                  className="object-cover"
                                />
                              ) : (
                                st.fullName.trim().charAt(0).toUpperCase() || "S"
                              )}
                            </span>
                            <span>{st.fullName}</span>
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 text-muted-foreground">
                          {latest ? (
                            <>
                              {latest.class.name}{" "}
                              <span className="text-xs">
                                ({latest.academicYear.name})
                              </span>
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="py-3.5 pr-4 text-muted-foreground">
                          {latest ? `#${latest.rollNumber}` : "—"}
                        </td>
                        <td className="py-3.5 pr-4 text-muted-foreground">
                          {guardian ? (
                            <div>
                              <span className="text-foreground">
                                {guardian.fullName}
                              </span>
                              <span className="block text-xs">
                                {guardian.phone}
                              </span>
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="py-3.5 pr-4">
                          <Badge variant={STATUS_BADGE[st.status]}>
                            {st.status}
                          </Badge>
                        </td>
                        {canManage && (
                          <td className="py-3.5 text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              <Link
                                href={`/admin/students/id-cards?student=${st.id}`}
                                className={cn(
                                  buttonVariants({
                                    variant: "outline",
                                    size: "sm",
                                  }),
                                )}
                              >
                                <IdCard className="size-3.5" />
                                {t.sidebar.idCards}
                              </Link>
                              <Link
                                href={`/admin/students/${st.id}`}
                                className={cn(
                                  buttonVariants({
                                    variant: "outline",
                                    size: "sm",
                                  }),
                                )}
                              >
                                {t.modules.common.view}
                              </Link>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
