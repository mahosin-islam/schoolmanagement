"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ExternalLink,
  IdCard,
  Phone,
  Printer,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  StudentIdCard,
  type IdCardSchoolProfile,
  type IdCardStudentData,
} from "@/features/students/components/student-id-card";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type { StudentStatus } from "../../../../prisma/generated/client/client";

interface StudentIdCardsManagerProps {
  students: IdCardStudentData[];
  school: IdCardSchoolProfile;
  classes: { id: string; name: string }[];
  years: { id: string; name: string }[];
  initialStudentId?: string;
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

export function StudentIdCardsManager({
  students,
  school,
  classes,
  years,
  initialStudentId,
}: StudentIdCardsManagerProps) {
  const { t, locale } = useLanguage();
  const isBn = locale === "bn";

  const [search, setSearch] = useState("");
  const [classId, setClassId] = useState("ALL");
  const [yearId, setYearId] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ACTIVE");
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (!initialStudentId) return null;
    return students.some((s) => s.id === initialStudentId)
      ? initialStudentId
      : null;
  });
  const [printMode, setPrintMode] = useState<"SINGLE" | "BATCH">("SINGLE");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((st) => {
      const latest = st.enrollments[0];
      if (classId !== "ALL" && latest?.class.id !== classId) return false;
      if (yearId !== "ALL" && latest?.academicYear.id !== yearId) return false;
      if (statusFilter !== "ALL" && st.status !== statusFilter) return false;
      if (!q) return true;
      return (
        st.studentCode.toLowerCase().includes(q) ||
        st.fullName.toLowerCase().includes(q) ||
        String(latest?.rollNumber ?? "").includes(q)
      );
    });
  }, [students, search, classId, yearId, statusFilter]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedId) ?? null,
    [students, selectedId],
  );

  function handleSelectStudent(id: string) {
    setSelectedId(id);
    setPrintMode("SINGLE");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handlePrintSingle() {
    setPrintMode("SINGLE");
    requestAnimationFrame(() => window.print());
  }

  function handlePrintBatch() {
    if (filtered.length === 0) return;
    setPrintMode("BATCH");
    requestAnimationFrame(() => window.print());
  }

  return (
    <div className="space-y-6">
      {/* Header (hidden in print) */}
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="font-serif text-3xl font-medium text-foreground">
            {t.modules.idCards.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.modules.idCards.subtitle}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="pill"
          disabled={filtered.length === 0}
          onClick={handlePrintBatch}
        >
          <Printer className="size-4" />
          {t.modules.idCards.printSelected} ({filtered.length})
        </Button>
      </div>

      {/* Generated ID Card Preview Studio */}
      {selectedStudent && (
        <Card
          className={cn(
            "border-primary/30 bg-card",
            printMode === "BATCH" && "print:hidden",
            printMode === "SINGLE" && "print:border-none print:shadow-none",
          )}
        >
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 print:hidden">
            <div>
              <CardTitle className="flex flex-wrap items-center gap-2">
                <span>{selectedStudent.fullName}</span>
                <Badge className="font-mono">
                  {selectedStudent.studentCode}
                </Badge>
              </CardTitle>
              <CardDescription>
                {t.modules.idCards.frontSide} &amp; {t.modules.idCards.backSide}
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/admin/students/${selectedStudent.id}`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "pill" }),
                )}
              >
                <ExternalLink className="size-3.5" />
                {isBn ? "পূর্ণ প্রোফাইল" : "Full Profile"}
              </Link>
              <Button type="button" size="pill" onClick={handlePrintSingle}>
                <Printer className="size-4" />
                {t.modules.idCards.printCard}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setSelectedId(null)}
                aria-label={t.modules.common.cancel}
                className="rounded-full"
              >
                <X className="size-4" />
              </Button>
            </div>
          </CardHeader>

          <CardContent className="bg-surface/60 py-8 print:bg-white print:p-0">
            <StudentIdCard student={selectedStudent} school={school} />
          </CardContent>
        </Card>
      )}

      {/* Batch print container (visible ONLY when batch printing) */}
      {printMode === "BATCH" && filtered.length > 0 && (
        <div className="hidden space-y-8 print:block">
          {filtered.map((student) => (
            <div key={student.id} className="py-2">
              <StudentIdCard student={student} school={school} />
            </div>
          ))}
        </div>
      )}

      {/* Filters (hidden in print) */}
      <Card className="print:hidden">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={
                  isBn
                    ? "আইডি (SM-0001), নাম বা রোল..."
                    : "ID (SM-0001), name, or roll..."
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
            >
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
              <option value="INACTIVE">{t.modules.common.inactive}</option>
              <option value="TRANSFERRED">
                {t.modules.common.transferred}
              </option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Registered Students Grid (hidden in print) */}
      <div className="print:hidden">
        {filtered.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              {t.modules.common.noData}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((st) => {
              const latest = st.enrollments[0];
              const guardian = st.guardians[0]?.guardian;
              const isSelected = selectedId === st.id;

              return (
                <Card
                  key={st.id}
                  className={cn(
                    "transition-colors",
                    isSelected && "border-primary ring-1 ring-primary/25",
                  )}
                >
                  <CardContent className="space-y-4 p-5">
                    <div className="flex items-start gap-3.5">
                      <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary-soft text-base font-bold text-primary">
                        {st.photoUrl ? (
                          <Image
                            src={st.photoUrl}
                            alt={st.fullName}
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        ) : (
                          st.fullName.trim().charAt(0).toUpperCase() || "S"
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="truncate font-semibold text-foreground">
                            {st.fullName}
                          </h2>
                          <Badge variant={STATUS_BADGE[st.status]}>
                            {st.status}
                          </Badge>
                        </div>

                        <p className="font-mono text-xs font-semibold text-primary">
                          {st.studentCode}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {latest
                            ? `${latest.class.name} • Roll #${latest.rollNumber} (${latest.academicYear.name})`
                            : "—"}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 rounded-xl border border-border/70 bg-surface/60 p-3 text-xs">
                      <div>
                        <span className="text-muted-foreground">
                          {t.modules.students.bloodGroup}:{" "}
                        </span>
                        <span className="font-semibold text-foreground">
                          {st.bloodGroup || "—"}
                        </span>
                      </div>
                      <div className="truncate">
                        <span className="text-muted-foreground">
                          {t.modules.students.fatherName}:{" "}
                        </span>
                        <span className="font-medium text-foreground">
                          {st.fatherName || "—"}
                        </span>
                      </div>
                      <div className="col-span-2 flex items-center gap-1.5 text-muted-foreground">
                        <Phone className="size-3 shrink-0 text-primary" />
                        <span className="truncate text-foreground">
                          {guardian?.fullName
                            ? `${guardian.fullName} — ${guardian.phone}`
                            : st.emergencyContact || st.fatherPhone || "—"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleSelectStudent(st.id)}
                        className="flex-1 rounded-full"
                      >
                        <IdCard className="size-4" />
                        {t.modules.idCards.generateCard}
                      </Button>

                      <Link
                        href={`/admin/students/${st.id}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "rounded-full",
                        )}
                      >
                        {t.modules.common.view}
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
