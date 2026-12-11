"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Download,
  Eye,
  GraduationCap,
  Loader2,
  Lock,
  Plus,
  Printer,
  Send,
  ShieldAlert,
  Unlock,
  X,
} from "lucide-react";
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
import { Select } from "@/components/ui/select";
import {
  createExaminationAction,
  updateExaminationStatusAction,
} from "@/features/examinations/actions";
import {
  computeSubjectGrade,
  gradeFromGpa,
} from "@/features/examinations/grading";
import type { IdCardSchoolProfile } from "@/features/students/components/student-id-card";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type { ExamStatus } from "../../../../prisma/generated/client/client";

interface AdminResultsManagerProps {
  school: IdCardSchoolProfile;
  years: { id: string; name: string; isCurrent: boolean }[];
  examinations: {
    id: string;
    academicYearId: string;
    name: string;
    code: string;
    status: ExamStatus;
    academicYear: { name: string };
  }[];
  classes: {
    id: string;
    name: string;
    subjects: {
      id: string;
      fullMarks: number;
      passMarks: number;
      subject: { id: string; name: string; code: string };
    }[];
  }[];
  enrollments: {
    id: string;
    academicYearId: string;
    classId: string;
    rollNumber: number;
    student: {
      id: string;
      studentCode: string;
      fullName: string;
    };
  }[];
  marks: {
    examinationId: string;
    enrollmentId: string;
    classSubjectId: string;
    obtainedMarks: number;
    isAbsent: boolean;
    remarks: string | null;
  }[];
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AdminResultsManager({
  school,
  years,
  examinations,
  classes,
  enrollments,
  marks,
}: AdminResultsManagerProps) {
  const router = useRouter();
  const { locale } = useLanguage();
  const isBn = locale === "bn";
  const reviewSectionRef = useRef<HTMLDivElement | null>(null);

  const defaultYearId =
    years.find((y) => y.isCurrent)?.id ?? years[0]?.id ?? "";

  const [selectedExamId, setSelectedExamId] = useState(
    examinations[0]?.id ?? "",
  );
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id ?? "");
  const [subjectFilterId, setSubjectFilterId] = useState<string>("ALL");
  const [marksheetEnrollmentId, setMarksheetEnrollmentId] = useState<
    string | null
  >(null);
  const [showCreateExamForm, setShowCreateExamForm] = useState(false);
  const [confirmingPublish, setConfirmingPublish] = useState(false);

  // Create Exam form
  const [newExamYearId, setNewExamYearId] = useState(defaultYearId);
  const [newExamName, setNewExamName] = useState("");
  const [newExamCode, setNewExamCode] = useState("");
  const [creatingExam, setCreatingExam] = useState(false);
  const [updatingExamId, setUpdatingExamId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const selectedExam = useMemo(
    () => examinations.find((e) => e.id === selectedExamId) ?? null,
    [examinations, selectedExamId],
  );

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) ?? null,
    [classes, selectedClassId],
  );

  // Count marks entered per exam (for exam selector cards)
  const examStatsMap = useMemo(() => {
    const map = new Map<
      string,
      { marksCount: number; studentIds: Set<string> }
    >();
    for (const m of marks) {
      const entry = map.get(m.examinationId) ?? {
        marksCount: 0,
        studentIds: new Set<string>(),
      };
      entry.marksCount += 1;
      entry.studentIds.add(m.enrollmentId);
      map.set(m.examinationId, entry);
    }
    return map;
  }, [marks]);

  // Count marks entered per class for the currently selected exam (for class tabs)
  const classMarkCountMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!selectedExam) return map;
    const enrollmentClassMap = new Map<string, string>();
    for (const enr of enrollments) {
      enrollmentClassMap.set(enr.id, enr.classId);
    }
    for (const m of marks) {
      if (m.examinationId !== selectedExam.id) continue;
      const clsId = enrollmentClassMap.get(m.enrollmentId);
      if (clsId) {
        map.set(clsId, (map.get(clsId) ?? 0) + 1);
      }
    }
    return map;
  }, [selectedExam, enrollments, marks]);

  const visibleSubjects = useMemo(() => {
    if (!selectedClass) return [];
    if (subjectFilterId === "ALL") return selectedClass.subjects;
    return selectedClass.subjects.filter((s) => s.id === subjectFilterId);
  }, [selectedClass, subjectFilterId]);

  const computedRows = useMemo(() => {
    if (!selectedExam || !selectedClass) return [];
    const classStudents = enrollments
      .filter(
        (e) =>
          e.academicYearId === selectedExam.academicYearId &&
          e.classId === selectedClass.id,
      )
      .sort((a, b) => a.rollNumber - b.rollNumber);

    const markMap = new Map<string, (typeof marks)[number]>();
    for (const m of marks) {
      if (m.examinationId === selectedExam.id) {
        markMap.set(`${m.enrollmentId}:${m.classSubjectId}`, m);
      }
    }

    const rows = classStudents.map((enr) => {
      let totalFull = 0;
      let totalObtained = 0;
      let gpaSum = 0;
      let gradedCount = 0;
      let anyFailed = false;

      const subjectDetails = selectedClass.subjects.map((cs) => {
        const found = markMap.get(`${enr.id}:${cs.id}`);
        if (!found) {
          return {
            classSubjectId: cs.id,
            subjectName: cs.subject.name,
            subjectCode: cs.subject.code,
            fullMarks: cs.fullMarks,
            passMarks: cs.passMarks,
            entered: false,
            obtained: 0,
            isAbsent: false,
            grade: "—",
            gradePoint: 0,
            passed: false,
            remarks: null as string | null,
          };
        }

        const g = computeSubjectGrade(
          found.obtainedMarks,
          cs.fullMarks,
          cs.passMarks,
          found.isAbsent,
        );
        totalFull += cs.fullMarks;
        totalObtained += found.isAbsent ? 0 : found.obtainedMarks;
        gpaSum += g.gradePoint;
        gradedCount += 1;
        if (!g.passed) anyFailed = true;

        return {
          classSubjectId: cs.id,
          subjectName: cs.subject.name,
          subjectCode: cs.subject.code,
          fullMarks: cs.fullMarks,
          passMarks: cs.passMarks,
          entered: true,
          obtained: found.isAbsent ? 0 : found.obtainedMarks,
          isAbsent: found.isAbsent,
          grade: g.grade,
          gradePoint: g.gradePoint,
          passed: g.passed,
          remarks: found.remarks,
        };
      });

      const percentage =
        totalFull > 0
          ? Number(((totalObtained / totalFull) * 100).toFixed(1))
          : 0;
      const gpa =
        gradedCount > 0 && !anyFailed
          ? Number((gpaSum / gradedCount).toFixed(2))
          : 0;
      const finalGrade =
        gradedCount === 0 ? "—" : gradeFromGpa(gpa, anyFailed);

      return {
        enrollment: enr,
        subjectDetails,
        gradedCount,
        totalSubjects: selectedClass.subjects.length,
        totalFull,
        totalObtained,
        percentage,
        gpa,
        finalGrade,
        passed: gradedCount > 0 && !anyFailed,
      };
    });

    const ranked = [...rows]
      .filter((r) => r.passed)
      .sort((a, b) => b.totalObtained - a.totalObtained || b.gpa - a.gpa);

    const meritMap = new Map<string, number>();
    ranked.forEach((r, idx) => meritMap.set(r.enrollment.id, idx + 1));

    return rows.map((r) => ({
      ...r,
      meritPosition: meritMap.get(r.enrollment.id) ?? null,
    }));
  }, [selectedExam, selectedClass, enrollments, marks]);

  const activeMarksheet = useMemo(
    () =>
      computedRows.find((r) => r.enrollment.id === marksheetEnrollmentId) ??
      null,
    [computedRows, marksheetEnrollmentId],
  );

  const selectedExamMarksCount = selectedExam
    ? (examStatsMap.get(selectedExam.id)?.marksCount ?? 0)
    : 0;

  const selectedExamStudentsWithMarks = selectedExam
    ? (examStatsMap.get(selectedExam.id)?.studentIds.size ?? 0)
    : 0;

  function handleSelectExamForReview(examId: string) {
    setSelectedExamId(examId);
    setMarksheetEnrollmentId(null);
    setConfirmingPublish(false);
    setSubjectFilterId("ALL");
    reviewSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function handleExportExcel() {
    if (!selectedExam || !selectedClass) return;
    const headers = [
      "Roll",
      "Student ID",
      "Student Name",
      ...selectedClass.subjects.map(
        (s) => `${s.subject.name} (${s.fullMarks})`,
      ),
      "Total Obtained",
      "Total Full",
      "Percentage (%)",
      "Grade",
      "GPA",
      "Merit",
    ];

    const dataRows = computedRows.map((row) => [
      row.enrollment.rollNumber,
      row.enrollment.student.studentCode,
      row.enrollment.student.fullName,
      ...row.subjectDetails.map((sd) =>
        !sd.entered ? "-" : sd.isAbsent ? "AB" : sd.obtained,
      ),
      row.gradedCount > 0 ? row.totalObtained : "-",
      row.gradedCount > 0 ? row.totalFull : "-",
      row.gradedCount > 0 ? `${row.percentage}%` : "-",
      row.finalGrade,
      row.gradedCount > 0 ? row.gpa.toFixed(2) : "-",
      row.meritPosition ? `#${row.meritPosition}` : "-",
    ]);

    const csvLines = [
      [school.name, selectedExam.name, selectedClass.name]
        .map(escapeCsvCell)
        .join(","),
      "",
      headers.map(escapeCsvCell).join(","),
      ...dataRows.map((r) => r.map(escapeCsvCell).join(",")),
    ].join("\r\n");

    const blob = new Blob(["\uFEFF" + csvLines], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${selectedExam.code}-${selectedClass.name.replace(/\s+/g, "-")}-Result-Review.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleCreateExam(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setCreatingExam(true);
    try {
      const res = await createExaminationAction({
        academicYearId: newExamYearId,
        name: newExamName,
        code: newExamCode,
      });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setNewExamName("");
      setNewExamCode("");
      setShowCreateExamForm(false);
      setFeedback({ type: "success", text: res.message || "Exam created." });
      router.refresh();
    } finally {
      setCreatingExam(false);
    }
  }

  async function handleStatusChange(examId: string, status: ExamStatus) {
    setFeedback(null);
    setUpdatingExamId(examId);
    try {
      const res = await updateExaminationStatusAction({
        examinationId: examId,
        status,
      });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setConfirmingPublish(false);
      setFeedback({ type: "success", text: res.message || "Status updated." });
      router.refresh();
    } finally {
      setUpdatingExamId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 print:hidden">
        <div>
          <h1 className="font-serif text-3xl font-medium text-foreground">
            {isBn ? "রেজাল্ট রিভিউ ও পাবলিশ" : "Results Review & Publish"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isBn
              ? "প্রথমে পরীক্ষা সিলেক্ট করে অফিস স্টাফের এন্ট্রি করা নম্বরগুলো ক্লাস ও বিষয় অনুযায়ী যাচাই করুন। সব ঠিক থাকলে রিভিউ প্যানেল থেকে পাবলিশ করুন।"
              : "Select an examination to inspect all marks entered by Office Staff by class and subject, then publish when verified."}
          </p>
        </div>

        <Button
          type="button"
          variant={showCreateExamForm ? "outline" : "secondary"}
          size="pill"
          onClick={() => setShowCreateExamForm((v) => !v)}
        >
          {showCreateExamForm ? (
            <>
              <X className="size-4" />
              {isBn ? "বন্ধ করুন" : "Close"}
            </>
          ) : (
            <>
              <Plus className="size-4" />
              {isBn ? "নতুন পরীক্ষা যোগ করুন" : "Add Examination"}
            </>
          )}
        </Button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm print:hidden",
            feedback.type === "success"
              ? "border-success/25 bg-success-soft text-success"
              : "border-destructive/25 bg-destructive/5 text-destructive",
          )}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="size-4 shrink-0" />
          ) : (
            <AlertCircle className="size-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Collapsible Create Examination Form */}
      {showCreateExamForm && (
        <Card className="border-primary/25 print:hidden">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              {isBn ? "নতুন পরীক্ষা তৈরি করুন" : "Create New Examination"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "নতুন পরীক্ষার সেশন যুক্ত করলে অফিস স্টাফ নম্বর এন্ট্রি করতে পারবেন।"
                : "New examinations start in Pending Review mode until you publish them."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCreateExam}
              className="grid grid-cols-1 gap-3 sm:grid-cols-4"
            >
              <Select
                value={newExamYearId}
                onChange={(e) => setNewExamYearId(e.target.value)}
              >
                {years.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name}
                  </option>
                ))}
              </Select>
              <Input
                placeholder={
                  isBn
                    ? "পরীক্ষার নাম (যেমন: ২য় সাময়িক)"
                    : "Exam name (e.g. 2nd Term Exam)"
                }
                value={newExamName}
                onChange={(e) => setNewExamName(e.target.value)}
                required
              />
              <Input
                placeholder="Code (e.g. TERM2)"
                value={newExamCode}
                onChange={(e) => setNewExamCode(e.target.value)}
                required
              />
              <Button
                type="submit"
                disabled={creatingExam}
                className="rounded-full"
              >
                {creatingExam ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Plus className="size-4" />
                )}
                {isBn ? "পরীক্ষা তৈরি করুন" : "Create Exam"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Step 1: Compact Horizontal Examination Selector (Never auto-publishes!) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 print:hidden">
        {examinations.map((ex) => {
          const isSelected = ex.id === selectedExamId;
          const stats = examStatsMap.get(ex.id);
          const marksCount = stats?.marksCount ?? 0;
          const studentsCount = stats?.studentIds.size ?? 0;
          const isPublished = ex.status === "PUBLISHED";

          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => handleSelectExamForReview(ex.id)}
              className={cn(
                "flex flex-col justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer",
                isSelected
                  ? "border-primary bg-primary-soft/50 ring-1 ring-primary/30"
                  : "border-border bg-card hover:border-primary/40 hover:bg-surface/60",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-foreground">{ex.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {ex.academicYear.name} • {marksCount}{" "}
                    {isBn ? "টি নম্বর" : "mark(s)"} ({studentsCount}{" "}
                    {isBn ? "জন শিক্ষার্থী" : "student(s)"})
                  </p>
                </div>
                <Badge variant={isPublished ? "success" : "outline"}>
                  {isPublished
                    ? isBn
                      ? "প্রকাশিত"
                      : "Published"
                    : isBn
                      ? "রিভিউ বাকি"
                      : "Pending"}
                </Badge>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 text-xs">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 font-medium",
                    isSelected ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  <Eye className="size-3.5" />
                  {isSelected
                    ? isBn
                      ? "নিচে রিভিউ চালু আছে"
                      : "Reviewing below"
                    : isBn
                      ? "নম্বর রিভিউ করুন"
                      : "Click to review marks"}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {ex.code}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Printable Official Single-Student Marksheet Preview */}
      {activeMarksheet && selectedExam && selectedClass && (
        <Card className="border-primary/30 print:border-none print:shadow-none">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 print:hidden">
            <div>
              <CardTitle className="text-base">
                {activeMarksheet.enrollment.student.fullName} —{" "}
                {selectedExam.name}
              </CardTitle>
              <CardDescription>
                {activeMarksheet.enrollment.student.studentCode} •{" "}
                {selectedClass.name} (#{activeMarksheet.enrollment.rollNumber})
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" size="pill" onClick={() => window.print()}>
                <Printer className="size-4" />
                {isBn ? "মার্কশিট প্রিন্ট / পিডিএফ" : "Print / Save PDF"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setMarksheetEnrollmentId(null)}
                className="rounded-full"
              >
                <X className="size-4" />
              </Button>
            </div>
          </CardHeader>

          <CardContent className="bg-surface/60 py-6 print:bg-white print:p-0">
            <div className="id-card-sheet mx-auto max-w-3xl overflow-hidden rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-900 shadow-sm sm:p-8 print:max-w-none print:shadow-none">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#f15a24] pb-5">
                <div className="flex items-center gap-3">
                  <span className="flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#f9733a] to-[#e54d1a] text-white">
                    <GraduationCap className="size-6" />
                  </span>
                  <div>
                    <h2 className="text-xl font-semibold text-zinc-900">
                      {school.name}
                    </h2>
                    {school.address && (
                      <p className="text-xs text-zinc-500">{school.address}</p>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#c2410c]">
                    {isBn
                      ? "একাডেমিক ট্রান্সক্রিপ্ট / মার্কশিট"
                      : "Academic Marksheet"}
                  </p>
                  <p className="text-base font-semibold text-zinc-900">
                    {selectedExam.name}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {isBn ? "শিক্ষাবর্ষ:" : "Session:"}{" "}
                    {selectedExam.academicYear.name}
                  </p>
                </div>
              </div>

              <div className="my-5 grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 bg-[#f8f7f4] p-4 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-zinc-500">
                    {isBn ? "শিক্ষার্থীর নাম" : "Student Name"}
                  </p>
                  <p className="mt-0.5 font-semibold text-zinc-900">
                    {activeMarksheet.enrollment.student.fullName}
                  </p>
                </div>
                <div>
                  <p className="text-zinc-500">
                    {isBn ? "স্টুডেন্ট আইডি" : "Student ID"}
                  </p>
                  <p className="mt-0.5 font-mono font-semibold text-[#c2410c]">
                    {activeMarksheet.enrollment.student.studentCode}
                  </p>
                </div>
                <div>
                  <p className="text-zinc-500">
                    {isBn ? "শ্রেণি ও রোল" : "Class & Roll"}
                  </p>
                  <p className="mt-0.5 font-semibold text-zinc-900">
                    {selectedClass.name} (#
                    {activeMarksheet.enrollment.rollNumber})
                  </p>
                </div>
                <div>
                  <p className="text-zinc-500">
                    {isBn ? "মেধাক্রম" : "Merit Position"}
                  </p>
                  <p className="mt-0.5 font-semibold text-zinc-900">
                    {activeMarksheet.meritPosition
                      ? `#${activeMarksheet.meritPosition}`
                      : "—"}
                  </p>
                </div>
              </div>

              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-300 text-xs uppercase text-zinc-500">
                    <th className="py-2 pr-3 font-medium">
                      {isBn ? "বিষয়" : "Subject"}
                    </th>
                    <th className="py-2 pr-3 text-center font-medium">
                      {isBn ? "পূর্ণমান" : "Full"}
                    </th>
                    <th className="py-2 pr-3 text-center font-medium">
                      {isBn ? "পাস" : "Pass"}
                    </th>
                    <th className="py-2 pr-3 text-center font-medium">
                      {isBn ? "প্রাপ্ত" : "Obtained"}
                    </th>
                    <th className="py-2 pr-3 text-center font-medium">
                      {isBn ? "গ্রেড" : "Grade"}
                    </th>
                    <th className="py-2 text-right font-medium">GPA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {activeMarksheet.subjectDetails.map((s) => (
                    <tr key={s.classSubjectId}>
                      <td className="py-2.5 pr-3 font-medium text-zinc-900">
                        {s.subjectName}
                      </td>
                      <td className="py-2.5 pr-3 text-center text-zinc-600">
                        {s.fullMarks}
                      </td>
                      <td className="py-2.5 pr-3 text-center text-zinc-600">
                        {s.passMarks}
                      </td>
                      <td className="py-2.5 pr-3 text-center font-semibold text-zinc-900">
                        {!s.entered ? "—" : s.isAbsent ? "AB" : s.obtained}
                      </td>
                      <td className="py-2.5 pr-3 text-center font-semibold">
                        {s.grade}
                      </td>
                      <td className="py-2.5 text-right font-mono">
                        {s.entered ? s.gradePoint.toFixed(2) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 bg-[#fff2eb]/60 p-4 text-center sm:grid-cols-4">
                <div>
                  <p className="text-[11px] text-zinc-600">
                    {isBn ? "মোট নম্বর" : "Total Marks"}
                  </p>
                  <p className="text-lg font-semibold text-zinc-900">
                    {activeMarksheet.totalObtained} /{" "}
                    {activeMarksheet.totalFull}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-600">
                    {isBn ? "শতকরা" : "Percentage"}
                  </p>
                  <p className="text-lg font-semibold text-zinc-900">
                    {activeMarksheet.percentage}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-600">
                    {isBn ? "জিপিএ (৫.০০)" : "GPA (5.00)"}
                  </p>
                  <p className="text-lg font-semibold text-[#c2410c]">
                    {activeMarksheet.gpa.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-600">
                    {isBn ? "চূড়ান্ত গ্রেড" : "Final Grade"}
                  </p>
                  <p className="text-lg font-semibold text-emerald-700">
                    {activeMarksheet.finalGrade}
                  </p>
                </div>
              </div>

              <div className="mt-10 flex items-end justify-between text-xs text-zinc-500">
                <div>
                  <div className="mb-1 h-px w-32 bg-zinc-400" />
                  <p>
                    {isBn ? "শ্রেণি শিক্ষক / অফিস স্টাফ" : "Class Teacher / Office"}
                  </p>
                </div>
                <div className="text-right">
                  <div className="mb-1 ml-auto h-px w-32 bg-zinc-400" />
                  <p>{isBn ? "প্রধান শিক্ষকের স্বাক্ষর" : "Principal Signature"}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Dedicated Full-Width Marks Review & Publish Panel */}
      {selectedExam && selectedClass && (
        <div
          ref={reviewSectionRef}
          className={cn(activeMarksheet ? "print:hidden" : "")}
        >
          <Card className="print:border-none print:shadow-none">
            <CardHeader className="space-y-4 border-b border-border/70 pb-5 print:hidden">
              {/* Top Row: Selected Exam Status + Publish / Unpublish Action */}
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <CardTitle className="text-lg">
                      {selectedExam.name} — {selectedClass.name}
                    </CardTitle>
                    <Badge
                      variant={
                        selectedExam.status === "PUBLISHED"
                          ? "success"
                          : "outline"
                      }
                    >
                      {selectedExam.status === "PUBLISHED" ? (
                        <span className="inline-flex items-center gap-1">
                          <Lock className="size-3" />
                          {isBn ? "প্রকাশিত (লাইভ)" : "Published (Live)"}
                        </span>
                      ) : isBn ? (
                        "রিভিউ বাকি (অপ্রকাশিত)"
                      ) : (
                        "Pending Review (Hidden)"
                      )}
                    </Badge>
                  </div>
                  <CardDescription className="mt-1">
                    {isBn
                      ? `এই পরীক্ষায় মোট ${selectedExamMarksCount} টি নম্বর (${selectedExamStudentsWithMarks} জন শিক্ষার্থী) এন্ট্রি হয়েছে। নিচে প্রতিটি বিষয়ের নম্বর যাচাই করে তারপর পাবলিশ করুন।`
                      : `${selectedExamMarksCount} mark entry(s) recorded across ${selectedExamStudentsWithMarks} student(s). Inspect every subject score below before publishing.`}
                  </CardDescription>
                </div>

                {/* Right Actions: Export + Publish / Unpublish */}
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={handleExportExcel}
                  >
                    <Download className="size-3.5" />
                    Excel
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => {
                      setMarksheetEnrollmentId(null);
                      setTimeout(() => window.print(), 50);
                    }}
                  >
                    <Printer className="size-3.5" />
                    {isBn ? "প্রিন্ট / পিডিএফ" : "Print / PDF"}
                  </Button>

                  {selectedExam.status !== "PUBLISHED" ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={updatingExamId === selectedExam.id}
                      onClick={() => setConfirmingPublish(true)}
                      className="rounded-full"
                    >
                      <Send className="size-3.5" />
                      {isBn ? "রেজাল্ট পাবলিশ করুন" : "Publish Result"}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={updatingExamId === selectedExam.id}
                      onClick={() =>
                        handleStatusChange(selectedExam.id, "ACTIVE")
                      }
                      className="rounded-full"
                    >
                      {updatingExamId === selectedExam.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Unlock className="size-3.5" />
                      )}
                      {isBn ? "আনপাবলিশ (স্টাফ এডিট চালু)" : "Unpublish (Re-open)"}
                    </Button>
                  )}
                </div>
              </div>

              {/* 2-Step Inline Publish Confirmation Box (Prevents Accidental Publish!) */}
              {confirmingPublish && selectedExam.status !== "PUBLISHED" && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary-soft/60 px-4 py-3 text-sm">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div>
                      <p className="font-medium text-foreground">
                        {selectedExamMarksCount === 0
                          ? isBn
                            ? `সতর্কতা: "${selectedExam.name}" পরীক্ষায় এখনো কোনো নম্বর এন্ট্রি হয়নি!`
                            : `Warning: No marks have been entered for "${selectedExam.name}" yet!`
                          : isBn
                            ? `"${selectedExam.name}" পাবলিশ করতে নিশ্চিত করুন (${selectedExamMarksCount} টি নম্বর, ${selectedExamStudentsWithMarks} জন শিক্ষার্থী)।`
                            : `Confirm publishing "${selectedExam.name}" (${selectedExamMarksCount} marks across ${selectedExamStudentsWithMarks} students)?`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {isBn
                          ? "পাবলিশ করলে অভিভাবকেরা সাথে সাথে তাদের পোর্টালে ফলাফল দেখতে পারবেন এবং অফিস স্টাফের এডিট লক হয়ে যাবে।"
                          : "Once published, linked Guardians immediately see these marksheets and Office Staff edits are locked."}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      onClick={() => setConfirmingPublish(false)}
                    >
                      {isBn ? "বাতিল" : "Cancel"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      className="rounded-full"
                      disabled={updatingExamId === selectedExam.id}
                      onClick={() =>
                        handleStatusChange(selectedExam.id, "PUBLISHED")
                      }
                    >
                      {updatingExamId === selectedExam.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="size-3.5" />
                      )}
                      {isBn ? "হ্যাঁ, পাবলিশ করুন" : "Yes, Publish Now"}
                    </Button>
                  </div>
                </div>
              )}

              {/* Class Tabs with Entered-Marks Badges + Optional Subject Filter */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  {classes.map((cls) => {
                    const clsMarks = classMarkCountMap.get(cls.id) ?? 0;
                    const active = cls.id === selectedClassId;
                    return (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => {
                          setSelectedClassId(cls.id);
                          setSubjectFilterId("ALL");
                          setMarksheetEnrollmentId(null);
                        }}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-foreground hover:bg-surface",
                        )}
                      >
                        <span>{cls.name}</span>
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 text-[10px]",
                            active
                              ? "bg-white/20 text-white"
                              : clsMarks > 0
                                ? "bg-primary-soft text-primary"
                                : "bg-surface text-muted-foreground",
                          )}
                        >
                          {clsMarks}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <Select
                    value={subjectFilterId}
                    onChange={(e) => setSubjectFilterId(e.target.value)}
                    className="h-9 w-48 text-xs"
                  >
                    <option value="ALL">
                      {isBn ? "সকল বিষয় (সম্পূর্ণ শিট)" : "All Subjects (Full Sheet)"}
                    </option>
                    {selectedClass.subjects.map((cs) => (
                      <option key={cs.id} value={cs.id}>
                        {cs.subject.name} ({cs.fullMarks})
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-5 print:p-0">
              {/* Print-Only Header for Full Class Sheet */}
              <div className="mb-4 hidden border-b-2 border-[#f15a24] pb-3 print:block">
                <h2 className="text-lg font-semibold text-zinc-900">
                  {school.name}
                </h2>
                <p className="text-xs text-zinc-600">
                  {selectedExam.name} ({selectedExam.academicYear.name}) —{" "}
                  {selectedClass.name} Result Review Sheet
                </p>
              </div>

              {computedRows.length === 0 ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  {isBn
                    ? "এই শ্রেণিতে এখনো কোনো শিক্ষার্থী ভর্তি নেই।"
                    : "No students enrolled in this class yet."}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                        <th className="pb-3 pr-3 font-medium">
                          {isBn ? "রোল" : "Roll"}
                        </th>
                        <th className="pb-3 pr-3 font-medium">
                          {isBn ? "শিক্ষার্থী" : "Student"}
                        </th>
                        {visibleSubjects.map((cs) => (
                          <th
                            key={cs.id}
                            className="pb-3 px-2 text-center font-medium whitespace-nowrap"
                          >
                            <div>{cs.subject.name}</div>
                            <div className="text-[10px] font-normal text-muted-foreground/80">
                              ({cs.fullMarks})
                            </div>
                          </th>
                        ))}
                        <th className="pb-3 px-3 text-center font-medium whitespace-nowrap">
                          {isBn ? "মোট" : "Total"}
                        </th>
                        <th className="pb-3 px-3 text-center font-medium whitespace-nowrap">
                          {isBn ? "গ্রেড / GPA" : "Grade / GPA"}
                        </th>
                        <th className="pb-3 px-2 text-center font-medium">
                          {isBn ? "মেধা" : "Merit"}
                        </th>
                        <th className="pb-3 pl-2 text-right font-medium print:hidden">
                          {isBn ? "মার্কশিট" : "Action"}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {computedRows.map((row) => (
                        <tr
                          key={row.enrollment.id}
                          className="hover:bg-surface/60"
                        >
                          <td className="py-3 pr-3 font-medium text-foreground">
                            #{row.enrollment.rollNumber}
                          </td>
                          <td className="py-3 pr-3 whitespace-nowrap">
                            <p className="font-medium text-foreground">
                              {row.enrollment.student.fullName}
                            </p>
                            <p className="font-mono text-xs text-primary">
                              {row.enrollment.student.studentCode}
                            </p>
                          </td>
                          {visibleSubjects.map((cs) => {
                            const detail = row.subjectDetails.find(
                              (sd) => sd.classSubjectId === cs.id,
                            );
                            if (!detail || !detail.entered) {
                              return (
                                <td
                                  key={cs.id}
                                  className="py-3 px-2 text-center text-xs text-muted-foreground/60"
                                >
                                  —
                                </td>
                              );
                            }
                            return (
                              <td
                                key={cs.id}
                                className="py-3 px-2 text-center whitespace-nowrap"
                              >
                                <span
                                  className={cn(
                                    "inline-flex flex-col items-center rounded-lg px-2 py-0.5 text-xs",
                                    detail.isAbsent
                                      ? "bg-destructive/10 text-destructive"
                                      : detail.passed
                                        ? "bg-success-soft/70 text-foreground"
                                        : "bg-destructive/10 text-destructive",
                                  )}
                                >
                                  <span className="font-semibold">
                                    {detail.isAbsent ? "AB" : detail.obtained}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground">
                                    {detail.grade}
                                  </span>
                                </span>
                              </td>
                            );
                          })}
                          <td className="py-3 px-3 text-center text-xs font-medium whitespace-nowrap">
                            {row.gradedCount > 0 ? (
                              <div>
                                <p className="font-semibold text-foreground">
                                  {row.totalObtained}/{row.totalFull}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  {row.percentage}%
                                </p>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            {row.gradedCount > 0 ? (
                              <Badge
                                variant={row.passed ? "success" : "secondary"}
                              >
                                {row.finalGrade} ({row.gpa.toFixed(2)})
                              </Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {isBn ? "বাকি" : "Pending"}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-2 text-center text-xs font-semibold">
                            {row.meritPosition ? `#${row.meritPosition}` : "—"}
                          </td>
                          <td className="py-3 pl-2 text-right print:hidden">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="rounded-full"
                              onClick={() => {
                                setMarksheetEnrollmentId(row.enrollment.id);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                            >
                              <Award className="size-3.5" />
                              {isBn ? "মার্কশিট" : "Marksheet"}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
