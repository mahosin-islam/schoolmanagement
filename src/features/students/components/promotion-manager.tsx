"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowUpRight, CheckCircle2, GraduationCap, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { promoteStudentsAction } from "@/features/students/actions";
import { useLanguage } from "@/lib/i18n/language-provider";

interface ActiveEnrollmentItem {
  id: string;
  rollNumber: number;
  academicYearId: string;
  classId: string;
  student: {
    id: string;
    studentCode: string;
    fullName: string;
  };
  academicYear: { id: string; name: string };
  class: { id: string; name: string; displayOrder: number };
}

interface PromotionManagerProps {
  years: { id: string; name: string; isCurrent: boolean }[];
  classes: { id: string; name: string; displayOrder: number }[];
  activeEnrollments: ActiveEnrollmentItem[];
}

export function PromotionManager({
  years,
  classes,
  activeEnrollments,
}: PromotionManagerProps) {
  const router = useRouter();
  const { t } = useLanguage();

  const currentYearId =
    years.find((y) => y.isCurrent)?.id ?? years[0]?.id ?? "";
  const [sourceYearId, setSourceYearId] = useState(currentYearId);
  const [sourceClassId, setSourceClassId] = useState(classes[0]?.id ?? "");
  const [mode, setMode] = useState<"PROMOTE" | "GRADUATE">("PROMOTE");
  const [targetYearId, setTargetYearId] = useState(
    years.find((y) => y.id !== currentYearId)?.id ?? currentYearId,
  );
  const [targetClassId, setTargetClassId] = useState(
    classes[1]?.id ?? classes[0]?.id ?? "",
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const eligible = useMemo(
    () =>
      activeEnrollments.filter(
        (e) => e.academicYearId === sourceYearId && e.classId === sourceClassId,
      ),
    [activeEnrollments, sourceYearId, sourceClassId],
  );

  function toggleStudent(enrollmentId: string) {
    setSelectedIds((prev) =>
      prev.includes(enrollmentId)
        ? prev.filter((id) => id !== enrollmentId)
        : [...prev, enrollmentId],
    );
  }

  function selectAllEligible() {
    setSelectedIds(eligible.map((e) => e.id));
  }

  async function handleConfirm() {
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await promoteStudentsAction({
        enrollmentIds: selectedIds,
        mode,
        targetAcademicYearId: mode === "PROMOTE" ? targetYearId : undefined,
        targetClassId: mode === "PROMOTE" ? targetClassId : undefined,
      });

      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setSelectedIds([]);
      setFeedback({ type: "success", text: res.message || "Completed." });
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium text-foreground">
          {t.modules.students.promoteTitle}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t.modules.students.promoteSubtitle}
        </p>
      </div>

      {feedback && (
        <div
          className={
            feedback.type === "success"
              ? "flex items-center gap-2 rounded-xl border border-success/25 bg-success-soft px-4 py-3 text-sm text-success"
              : "flex items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          }
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="size-4 shrink-0" />
          ) : (
            <AlertCircle className="size-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Source selection & student list */}
        <Card className="xl:col-span-8">
          <CardHeader>
            <CardTitle>1. Select Students to Promote or Graduate</CardTitle>
            <CardDescription>
              Choose source academic year and class.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Source Academic Year</Label>
                <Select
                  value={sourceYearId}
                  onChange={(e) => {
                    setSourceYearId(e.target.value);
                    setSelectedIds([]);
                  }}
                >
                  {years.map((y) => (
                    <option key={y.id} value={y.id}>
                      {y.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Source Class</Label>
                <Select
                  value={sourceClassId}
                  onChange={(e) => {
                    setSourceClassId(e.target.value);
                    setSelectedIds([]);
                  }}
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {eligible.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No active students enrolled in this year and class.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    {selectedIds.length} of {eligible.length} selected
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={selectAllEligible}
                    >
                      Select All
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedIds([])}
                    >
                      Clear
                    </Button>
                  </div>
                </div>

                <ul className="divide-y divide-border rounded-xl border border-border">
                  {eligible.map((item) => {
                    const checked = selectedIds.includes(item.id);
                    return (
                      <li key={item.id}>
                        <label className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 hover:bg-surface/70">
                          <span className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleStudent(item.id)}
                              className="size-4 accent-primary"
                            />
                            <span className="font-mono text-xs font-semibold text-primary">
                              {item.student.studentCode}
                            </span>
                            <span className="text-sm font-medium text-foreground">
                              {item.student.fullName}
                            </span>
                          </span>
                          <Badge variant="secondary">
                            Roll #{item.rollNumber}
                          </Badge>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Destination panel */}
        <Card className="xl:col-span-4">
          <CardHeader>
            <CardTitle>2. Action &amp; Destination</CardTitle>
            <CardDescription>
              Add a next academic year (e.g. 2027) in Academics before promoting
              to a new year.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Action</Label>
              <Select
                value={mode}
                onChange={(e) =>
                  setMode(e.target.value as "PROMOTE" | "GRADUATE")
                }
              >
                <option value="PROMOTE">Promote to Next Class &amp; Year</option>
                <option value="GRADUATE">Mark as Graduated (Keep History)</option>
              </Select>
            </div>

            {mode === "PROMOTE" && (
              <>
                <div className="space-y-1.5">
                  <Label>Target Academic Year</Label>
                  <Select
                    value={targetYearId}
                    onChange={(e) => setTargetYearId(e.target.value)}
                  >
                    {years.map((y) => (
                      <option key={y.id} value={y.id}>
                        {y.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Target Class</Label>
                  <Select
                    value={targetClassId}
                    onChange={(e) => setTargetClassId(e.target.value)}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </div>
              </>
            )}

            <Button
              type="button"
              onClick={handleConfirm}
              disabled={submitting || selectedIds.length === 0}
              className="w-full rounded-full"
            >
              {submitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : mode === "GRADUATE" ? (
                <GraduationCap className="size-4" />
              ) : (
                <ArrowUpRight className="size-4" />
              )}
              {mode === "GRADUATE"
                ? `Graduate Selected (${selectedIds.length})`
                : `Promote Selected (${selectedIds.length})`}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
