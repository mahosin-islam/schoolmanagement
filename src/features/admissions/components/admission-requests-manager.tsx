"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  IdCard,
  Loader2,
  Phone,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  approveAdmissionApplicationAction,
  rejectAdmissionApplicationAction,
} from "@/features/admissions/actions";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type {
  ApplicationStatus,
  Gender,
} from "../../../../prisma/generated/client/client";

interface AdmissionApplicationRow {
  id: string;
  applicationNo: string;
  fullName: string;
  photoUrl: string | null;
  gender: Gender | null;
  dateOfBirth: Date | null;
  bloodGroup: string | null;
  presentAddress: string | null;
  fatherName: string | null;
  fatherPhone: string | null;
  motherName: string | null;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string | null;
  guardianRelation: string;
  academicYearId: string;
  classId: string;
  status: ApplicationStatus;
  reviewNote: string | null;
  approvedStudentId: string | null;
  approvedStudentCode: string | null;
  createdAt: Date;
  academicYear: { id: string; name: string };
  class: { id: string; name: string };
}

interface AdmissionRequestsManagerProps {
  applications: AdmissionApplicationRow[];
  counts: {
    PENDING: number;
    APPROVED: number;
    REJECTED: number;
  };
  years: { id: string; name: string; isCurrent: boolean }[];
  classes: { id: string; name: string }[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function AdmissionRequestsManager({
  applications,
  counts,
  years,
  classes,
}: AdmissionRequestsManagerProps) {
  const router = useRouter();
  const { t, locale } = useLanguage();
  const isBn = locale === "bn";

  const [tab, setTab] = useState<ApplicationStatus>("PENDING");
  const [classOverrides, setClassOverrides] = useState<Record<string, string>>(
    {},
  );
  const [yearOverrides, setYearOverrides] = useState<Record<string, string>>(
    {},
  );
  const [rollInputs, setRollInputs] = useState<Record<string, string>>({});
  const [rejectNotes, setRejectNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyMode, setBusyMode] = useState<"APPROVE" | "REJECT" | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
    studentId?: string;
  } | null>(null);

  const visibleApplications = useMemo(
    () => applications.filter((a) => a.status === tab),
    [applications, tab],
  );

  async function handleApprove(app: AdmissionApplicationRow) {
    setFeedback(null);
    setBusyId(app.id);
    setBusyMode("APPROVE");
    try {
      const rollRaw = rollInputs[app.id]?.trim();
      const rollNumber = rollRaw ? Number(rollRaw) : null;
      const res = await approveAdmissionApplicationAction({
        applicationId: app.id,
        academicYearId: yearOverrides[app.id] || app.academicYearId,
        classId: classOverrides[app.id] || app.classId,
        rollNumber,
      });

      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setFeedback({
        type: "success",
        text:
          res.message ||
          `Approved! Student ID: ${res.data.studentCode} (Roll #${res.data.rollNumber})`,
        studentId: res.data.studentId,
      });
      router.refresh();
    } finally {
      setBusyId(null);
      setBusyMode(null);
    }
  }

  async function handleReject(app: AdmissionApplicationRow) {
    setFeedback(null);
    setBusyId(app.id);
    setBusyMode("REJECT");
    try {
      const res = await rejectAdmissionApplicationAction({
        applicationId: app.id,
        reviewNote: rejectNotes[app.id] || "",
      });

      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setFeedback({
        type: "success",
        text: res.message || "Application rejected.",
      });
      router.refresh();
    } finally {
      setBusyId(null);
      setBusyMode(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-foreground">
            {t.modules.admissions.queueTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.modules.admissions.queueSubtitle}
          </p>
        </div>

        <Link
          href="/admissions"
          target="_blank"
          className={cn(buttonVariants({ variant: "outline", size: "pill" }))}
        >
          <ExternalLink className="size-4" />
          {isBn ? "পাবলিক ফর্ম দেখুন" : "View Public Form"}
        </Link>
      </div>

      {/* Status tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            {
              key: "PENDING" as const,
              label: t.modules.admissions.pending,
              count: counts.PENDING,
            },
            {
              key: "APPROVED" as const,
              label: t.modules.admissions.approved,
              count: counts.APPROVED,
            },
            {
              key: "REJECTED" as const,
              label: t.modules.admissions.rejected,
              count: counts.REJECTED,
            },
          ] as const
        ).map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-muted",
              )}
            >
              <span>{item.label}</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-semibold",
                  active
                    ? "bg-white/20 text-white"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
            feedback.type === "success"
              ? "border-success/25 bg-success-soft text-success"
              : "border-destructive/25 bg-destructive/5 text-destructive",
          )}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : (
              <AlertCircle className="size-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          {feedback.studentId && (
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/admin/students/id-cards?student=${feedback.studentId}`}
                className={cn(
                  buttonVariants({ variant: "default", size: "sm" }),
                )}
              >
                <IdCard className="size-3.5" />
                {t.modules.idCards.generateCard}
              </Link>
              <Link
                href={`/admin/students/${feedback.studentId}`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                )}
              >
                {isBn ? "শিক্ষার্থীর প্রোফাইল দেখুন" : "View Student Profile"}
              </Link>
            </div>
          )}
        </div>
      )}

      {visibleApplications.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            {t.modules.common.noData}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {visibleApplications.map((app) => {
            const isBusy = busyId === app.id;
            const selectedClassId = classOverrides[app.id] || app.classId;
            const selectedYearId = yearOverrides[app.id] || app.academicYearId;

            return (
              <Card key={app.id}>
                <CardContent className="space-y-4 p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary-soft text-sm font-semibold text-primary">
                        {app.photoUrl ? (
                          <Image
                            src={app.photoUrl}
                            alt={app.fullName}
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        ) : (
                          getInitials(app.fullName)
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-semibold text-foreground">
                            {app.fullName}
                          </h2>
                          <Badge variant="outline" className="font-mono text-xs">
                            {app.applicationNo}
                          </Badge>
                          <Badge
                            variant={
                              app.status === "APPROVED"
                                ? "success"
                                : app.status === "REJECTED"
                                  ? "secondary"
                                  : "default"
                            }
                          >
                            {app.status}
                          </Badge>
                        </div>

                        <p className="text-xs text-muted-foreground">
                          {app.class.name} ({app.academicYear.name})
                          {app.gender ? ` • ${app.gender}` : ""}
                          {app.bloodGroup ? ` • ${app.bloodGroup}` : ""}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5 text-foreground">
                            <Phone className="size-3.5 text-primary" />
                            {app.guardianName} ({app.guardianRelation}):{" "}
                            <strong>{app.guardianPhone}</strong>
                          </span>
                          {app.guardianEmail && (
                            <span>Email: {app.guardianEmail}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {app.status === "APPROVED" && app.approvedStudentId && (
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/admin/students/id-cards?student=${app.approvedStudentId}`}
                          className={cn(
                            buttonVariants({ variant: "default", size: "sm" }),
                            "rounded-full",
                          )}
                        >
                          <IdCard className="size-3.5" />
                          {t.modules.idCards.generateCard}
                        </Link>
                        <Link
                          href={`/admin/students/${app.approvedStudentId}`}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "rounded-full",
                          )}
                        >
                          {app.approvedStudentCode
                            ? `${app.approvedStudentCode} — `
                            : ""}
                          {isBn ? "প্রোফাইল দেখুন" : "View Profile"}
                        </Link>
                      </div>
                    )}
                  </div>

                  {/* Extra details row */}
                  {(app.fatherName || app.motherName || app.presentAddress) && (
                    <div className="grid grid-cols-1 gap-2 rounded-xl border border-border/70 bg-surface/60 p-3 text-xs sm:grid-cols-3">
                      <div>
                        <span className="text-muted-foreground">
                          {t.modules.students.fatherName}:{" "}
                        </span>
                        <span className="font-medium text-foreground">
                          {app.fatherName || "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">
                          {t.modules.students.motherName}:{" "}
                        </span>
                        <span className="font-medium text-foreground">
                          {app.motherName || "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">
                          {t.modules.students.presentAddress}:{" "}
                        </span>
                        <span className="font-medium text-foreground">
                          {app.presentAddress || "—"}
                        </span>
                      </div>
                    </div>
                  )}

                  {app.status === "REJECTED" && app.reviewNote && (
                    <p className="rounded-xl border border-border bg-surface px-3 py-2 text-xs text-muted-foreground">
                      <strong>{isBn ? "নোট:" : "Note:"}</strong>{" "}
                      {app.reviewNote}
                    </p>
                  )}

                  {app.status === "PENDING" && (
                    <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 lg:grid-cols-12 lg:items-end">
                      <div className="space-y-1 lg:col-span-2">
                        <Label htmlFor={`year-${app.id}`} className="text-xs">
                          {t.modules.students.academicYear}
                        </Label>
                        <Select
                          id={`year-${app.id}`}
                          value={selectedYearId}
                          onChange={(e) =>
                            setYearOverrides((prev) => ({
                              ...prev,
                              [app.id]: e.target.value,
                            }))
                          }
                          disabled={isBusy}
                        >
                          {years.map((y) => (
                            <option key={y.id} value={y.id}>
                              {y.name}
                            </option>
                          ))}
                        </Select>
                      </div>

                      <div className="space-y-1 lg:col-span-2">
                        <Label htmlFor={`class-${app.id}`} className="text-xs">
                          {t.modules.students.className}
                        </Label>
                        <Select
                          id={`class-${app.id}`}
                          value={selectedClassId}
                          onChange={(e) =>
                            setClassOverrides((prev) => ({
                              ...prev,
                              [app.id]: e.target.value,
                            }))
                          }
                          disabled={isBusy}
                        >
                          {classes.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </Select>
                      </div>

                      <div className="space-y-1 lg:col-span-2">
                        <Label htmlFor={`roll-${app.id}`} className="text-xs">
                          {t.modules.students.rollNumber}
                        </Label>
                        <Input
                          id={`roll-${app.id}`}
                          type="number"
                          min={1}
                          placeholder={isBn ? "অটো রোল" : "Auto roll"}
                          value={rollInputs[app.id] ?? ""}
                          onChange={(e) =>
                            setRollInputs((prev) => ({
                              ...prev,
                              [app.id]: e.target.value,
                            }))
                          }
                          disabled={isBusy}
                        />
                      </div>

                      <div className="space-y-1 lg:col-span-3">
                        <Label htmlFor={`note-${app.id}`} className="text-xs">
                          {isBn ? "নোট (বাতিলের ক্ষেত্রে)" : "Note (if rejecting)"}
                        </Label>
                        <Input
                          id={`note-${app.id}`}
                          placeholder={
                            isBn ? "ঐচ্ছিক কারণ..." : "Optional reason..."
                          }
                          value={rejectNotes[app.id] ?? ""}
                          onChange={(e) =>
                            setRejectNotes((prev) => ({
                              ...prev,
                              [app.id]: e.target.value,
                            }))
                          }
                          disabled={isBusy}
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 lg:col-span-3 lg:justify-end">
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleApprove(app)}
                          className="rounded-full"
                        >
                          {isBusy && busyMode === "APPROVE" ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <UserCheck className="size-3.5" />
                          )}
                          {isBusy && busyMode === "APPROVE"
                            ? t.modules.admissions.approving
                            : t.modules.admissions.approveAdmit}
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleReject(app)}
                          className="rounded-full text-destructive hover:bg-destructive/5 hover:text-destructive"
                        >
                          {isBusy && busyMode === "REJECT" ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <XCircle className="size-3.5" />
                          )}
                          {isBusy && busyMode === "REJECT"
                            ? t.modules.admissions.rejecting
                            : t.modules.admissions.reject}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
