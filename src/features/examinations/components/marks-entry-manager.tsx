"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ClipboardEdit,
  Clock,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Loader2,
  Lock,
  Printer,
  Save,
  Search,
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
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { saveSubjectMarksAction } from "@/features/examinations/actions";
import {
  computeSubjectGrade,
  gradeFromGpa,
} from "@/features/examinations/grading";
import type { IdCardSchoolProfile } from "@/features/students/components/student-id-card";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type { ExamStatus } from "../../../../prisma/generated/client/client";

interface ExamOption {
  id: string;
  academicYearId: string;
  name: string;
  code: string;
  status: ExamStatus;
  academicYear: { name: string };
}

interface ClassWithSubjects {
  id: string;
  name: string;
  subjects: {
    id: string;
    fullMarks: number;
    passMarks: number;
    isOptional: boolean;
    subject: { id: string; name: string; code: string };
  }[];
}

interface EnrollmentRow {
  id: string;
  academicYearId: string;
  classId: string;
  rollNumber: number;
  student: {
    id: string;
    studentCode: string;
    fullName: string;
    photoUrl: string | null;
  };
}

interface ExistingMarkRow {
  id: string;
  examinationId: string;
  enrollmentId: string;
  classSubjectId: string;
  obtainedMarks: number;
  isAbsent: boolean;
  remarks: string | null;
}

interface MarksEntryManagerProps {
  school: IdCardSchoolProfile;
  examinations: ExamOption[];
  classes: ClassWithSubjects[];
  enrollments: EnrollmentRow[];
  marks: ExistingMarkRow[];
  isAdmin?: boolean;
}

interface DraftMarkState {
  marks: string;
  isAbsent: boolean;
  remarks: string;
}

type PrintTarget = "NONE" | "SUBJECT_SHEET" | "CLASS_SHEET" | "MARKSHEET";

function escapeCsvCell(val: string | number): string {
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsvFile(filename: string, headers: string[], rows: (string | number)[][]) {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function MarksEntryManager({
  school,
  examinations,
  classes,
  enrollments,
  marks,
  isAdmin = false,
}: MarksEntryManagerProps) {
  const router = useRouter();
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const [viewTab, setViewTab] = useState<"ENTRY" | "CLASS_SHEET">("ENTRY");
  const [examId, setExamId] = useState(examinations[0]?.id ?? "");
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [classSubjectId, setClassSubjectId] = useState(
    classes[0]?.subjects[0]?.id ?? "",
  );
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState<Record<string, DraftMarkState>>({});
  const [saving, setSaving] = useState(false);
  const [marksheetEnrollmentId, setMarksheetEnrollmentId] = useState<string | null>(
    null,
  );
  const [printTarget, setPrintTarget] = useState<PrintTarget>("NONE");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const selectedExam = useMemo(
    () => examinations.find((e) => e.id === examId) ?? null,
    [examinations, examId],
  );

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === classId) ?? null,
    [classes, classId],
  );

  const activeSubject = useMemo(() => {
    if (!selectedClass) return null;
    return (
      selectedClass.subjects.find((s) => s.id === classSubjectId) ??
      selectedClass.subjects[0] ??
      null
    );
  }, [selectedClass, classSubjectId]);

  const marksByKey = useMemo(() => {
    const map = new Map<string, ExistingMarkRow>();
    for (const m of marks) {
      map.set(`${m.examinationId}:${m.enrollmentId}:${m.classSubjectId}`, m);
    }
    return map;
  }, [marks]);

  const classEnrollments = useMemo(() => {
    if (!selectedExam || !selectedClass) return [];
    const q = search.trim().toLowerCase();
    return enrollments.filter((enr) => {
      if (enr.academicYearId !== selectedExam.academicYearId) return false;
      if (enr.classId !== selectedClass.id) return false;
      if (!q) return true;
      return (
        enr.student.studentCode.toLowerCase().includes(q) ||
        enr.student.fullName.toLowerCase().includes(q) ||
        String(enr.rollNumber).includes(q)
      );
    });
  }, [enrollments, selectedExam, selectedClass, search]);

  // Full Class Tabulation across ALL subjects for selected Exam & Class
  const classTabulation = useMemo(() => {
    if (!selectedExam || !selectedClass) return [];

    const rows = classEnrollments.map((enr) => {
      let totalFull = 0;
      let totalObtained = 0;
      let gpaSum = 0;
      let gradedCount = 0;
      let anyFailed = false;

      const subjectDetails = selectedClass.subjects.map((cs) => {
        const key = `${selectedExam.id}:${enr.id}:${cs.id}`;
        const existing = marksByKey.get(key);
        if (!existing) {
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
          };
        }

        const obtained = existing.isAbsent ? 0 : existing.obtainedMarks;
        const g = computeSubjectGrade(
          obtained,
          cs.fullMarks,
          cs.passMarks,
          existing.isAbsent,
        );
        totalFull += cs.fullMarks;
        totalObtained += obtained;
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
          obtained,
          isAbsent: existing.isAbsent,
          grade: g.grade,
          gradePoint: g.gradePoint,
          passed: g.passed,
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
  }, [selectedExam, selectedClass, classEnrollments, marksByKey]);

  const activeMarksheet = useMemo(
    () =>
      classTabulation.find((r) => r.enrollment.id === marksheetEnrollmentId) ??
      null,
    [classTabulation, marksheetEnrollmentId],
  );

  const isLocked = selectedExam?.status === "PUBLISHED" && !isAdmin;

  function getRowState(enrollmentId: string): DraftMarkState {
    const subjectId = activeSubject?.id ?? "";
    const key = `${examId}:${enrollmentId}:${subjectId}`;
    if (drafts[key]) return drafts[key];
    const existing = marksByKey.get(key);
    if (existing) {
      return {
        marks: existing.isAbsent ? "" : String(existing.obtainedMarks),
        isAbsent: existing.isAbsent,
        remarks: existing.remarks ?? "",
      };
    }
    return { marks: "", isAbsent: false, remarks: "" };
  }

  function updateRowState(
    enrollmentId: string,
    patch: Partial<DraftMarkState>,
  ) {
    const subjectId = activeSubject?.id ?? "";
    const key = `${examId}:${enrollmentId}:${subjectId}`;
    const current = getRowState(enrollmentId);
    setDrafts((prev) => ({
      ...prev,
      [key]: { ...current, ...patch },
    }));
  }

  function triggerPrint(target: PrintTarget) {
    setPrintTarget(target);
    requestAnimationFrame(() => window.print());
  }

  function handleExportSubjectExcel() {
    if (!selectedExam || !selectedClass || !activeSubject) return;
    const headers = [
      "SL",
      "Roll",
      "Student ID",
      "Student Name",
      "Class",
      "Subject",
      `Obtained (/${activeSubject.fullMarks})`,
      "Absent",
      "Grade",
      "GPA",
      "Remarks",
    ];
    const rows = classEnrollments.map((enr, idx) => {
      const row = getRowState(enr.id);
      const hasVal = row.isAbsent || row.marks.trim() !== "";
      const computed = hasVal
        ? computeSubjectGrade(
            Number(row.marks || 0),
            activeSubject.fullMarks,
            activeSubject.passMarks,
            row.isAbsent,
          )
        : null;
      return [
        idx + 1,
        enr.rollNumber,
        enr.student.studentCode,
        enr.student.fullName,
        selectedClass.name,
        activeSubject.subject.name,
        row.isAbsent ? "AB" : row.marks || "",
        row.isAbsent ? "Yes" : "No",
        computed ? computed.grade : "",
        computed ? computed.gradePoint.toFixed(2) : "",
        row.remarks,
      ];
    });

    const cleanCls = selectedClass.name.replace(/\s+/g, "_");
    const cleanSub = activeSubject.subject.name.replace(/\s+/g, "_");
    downloadCsvFile(
      `Marks_${cleanCls}_${cleanSub}_${selectedExam.code}_${selectedExam.academicYear.name}.csv`,
      headers,
      rows,
    );
  }

  function handleExportClassTabulationExcel() {
    if (!selectedExam || !selectedClass) return;
    const subjectHeaders = selectedClass.subjects.map(
      (cs) => `${cs.subject.name} (/${cs.fullMarks})`,
    );
    const headers = [
      "SL",
      "Roll",
      "Student ID",
      "Student Name",
      ...subjectHeaders,
      "Total Obtained",
      "Total Full",
      "Percentage (%)",
      "GPA",
      "Final Grade",
      "Merit",
    ];

    const rows = classTabulation.map((row, idx) => [
      idx + 1,
      row.enrollment.rollNumber,
      row.enrollment.student.studentCode,
      row.enrollment.student.fullName,
      ...row.subjectDetails.map((s) =>
        !s.entered ? "" : s.isAbsent ? "AB" : s.obtained,
      ),
      row.gradedCount > 0 ? row.totalObtained : "",
      row.gradedCount > 0 ? row.totalFull : "",
      row.gradedCount > 0 ? row.percentage : "",
      row.gradedCount > 0 ? row.gpa.toFixed(2) : "",
      row.finalGrade,
      row.meritPosition ? `#${row.meritPosition}` : "",
    ]);

    const cleanCls = selectedClass.name.replace(/\s+/g, "_");
    downloadCsvFile(
      `Class_Result_${cleanCls}_${selectedExam.code}_${selectedExam.academicYear.name}.csv`,
      headers,
      rows,
    );
  }

  async function handleSaveAll() {
    if (!selectedExam || !activeSubject) return;
    setFeedback(null);

    const entries: {
      enrollmentId: string;
      studentId: string;
      obtainedMarks: number;
      isAbsent: boolean;
      remarks?: string;
    }[] = [];

    for (const enr of classEnrollments) {
      const row = getRowState(enr.id);
      if (!row.isAbsent && row.marks.trim() === "") {
        continue;
      }
      const num = row.isAbsent ? 0 : Number(row.marks);
      if (
        !row.isAbsent &&
        (!Number.isFinite(num) || num < 0 || num > activeSubject.fullMarks)
      ) {
        setFeedback({
          type: "error",
          text: isBn
            ? `${enr.student.fullName}-এর নম্বর ০ থেকে ${activeSubject.fullMarks}-এর মধ্যে হতে হবে।`
            : `Marks for ${enr.student.fullName} must be between 0 and ${activeSubject.fullMarks}.`,
        });
        return;
      }
      entries.push({
        enrollmentId: enr.id,
        studentId: enr.student.id,
        obtainedMarks: num,
        isAbsent: row.isAbsent,
        remarks: row.remarks,
      });
    }

    if (entries.length === 0) {
      setFeedback({
        type: "error",
        text: isBn
          ? "কমপক্ষে একজন শিক্ষার্থীর নম্বর দিন।"
          : "Enter marks for at least one student before saving.",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await saveSubjectMarksAction({
        examinationId: selectedExam.id,
        classSubjectId: activeSubject.id,
        entries,
      });

      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setFeedback({
        type: "success",
        text: isBn
          ? `${res.data.savedCount} জন শিক্ষার্থীর নম্বর সংরক্ষণ করা হয়েছে। অ্যাডমিন রিভিউ করে পাবলিশ করলে অভিভাবকেরা দেখতে পাবেন।`
          : `Saved marks for ${res.data.savedCount} student(s). Marks remain private until Admin reviews and publishes this exam.`,
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="font-serif text-3xl font-medium text-foreground">
            {isBn ? "পরীক্ষার নম্বর এন্ট্রি ও মার্কশিট" : "Marks Entry & Marksheets"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isBn
              ? "পরীক্ষা, শ্রেণি ও বিষয় নির্বাচন করে নম্বর এন্ট্রি করুন, সাবজেক্ট বা পুরো ক্লাসের মার্কশিট PDF/Excel প্রিন্ট করুন।"
              : "Enter exam marks by class & subject, export Subject or full Class Result sheets (PDF/Excel), and print student marksheets."}
          </p>
        </div>

        {/* Status Pill */}
        {selectedExam && (
          <div className="flex flex-wrap items-center gap-2">
            {selectedExam.status === "PUBLISHED" ? (
              <Badge variant="success" className="gap-1.5 px-3 py-1">
                <CheckCircle2 className="size-3.5" />
                {isBn
                  ? "অ্যাডমিন কর্তৃক প্রকাশিত (Live)"
                  : "Published by Admin (Live)"}
              </Badge>
            ) : (
              <Badge variant="outline" className="gap-1.5 px-3 py-1">
                <Clock className="size-3.5 text-primary" />
                {isBn
                  ? "অ্যাডমিন অনুমোদনের অপেক্ষায় (অভিভাবক দেখবে না)"
                  : "Pending Admin Publish (Hidden from Guardians)"}
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <button
          type="button"
          onClick={() => {
            setViewTab("ENTRY");
            setMarksheetEnrollmentId(null);
          }}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
            viewTab === "ENTRY"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-foreground hover:bg-muted",
          )}
        >
          <ClipboardEdit className="size-4" />
          <span>
            {isBn ? "বিষয়ভিত্তিক নম্বর এন্ট্রি ও শিট" : "Marks Entry & Subject Sheet"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setViewTab("CLASS_SHEET")}
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
            viewTab === "CLASS_SHEET"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-foreground hover:bg-muted",
          )}
        >
          <FileSpreadsheet className="size-4" />
          <span>
            {isBn
              ? "ক্লাস রেজাল্ট শিট ও মার্কশিট প্রিন্ট"
              : "Class Result Sheet & Marksheets"}
          </span>
        </button>
      </div>

      {/* Selector Bar */}
      <Card className="print:hidden">
        <CardContent className="grid grid-cols-1 gap-3 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label className="text-xs">
              {isBn ? "পরীক্ষা নির্বাচন" : "Examination"}
            </Label>
            <Select
              value={examId}
              onChange={(e) => {
                setExamId(e.target.value);
                setMarksheetEnrollmentId(null);
                setFeedback(null);
              }}
            >
              {examinations.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.academicYear.name}) — {ex.status}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">{isBn ? "শ্রেণি" : "Class"}</Label>
            <Select
              value={classId}
              onChange={(e) => {
                const nextClassId = e.target.value;
                setClassId(nextClassId);
                const cls = classes.find((c) => c.id === nextClassId);
                setClassSubjectId(cls?.subjects[0]?.id ?? "");
                setMarksheetEnrollmentId(null);
                setFeedback(null);
              }}
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          {viewTab === "ENTRY" && (
            <div className="space-y-1.5">
              <Label className="text-xs">{isBn ? "বিষয়" : "Subject"}</Label>
              <Select
                value={activeSubject?.id ?? ""}
                onChange={(e) => {
                  setClassSubjectId(e.target.value);
                  setFeedback(null);
                }}
              >
                {selectedClass?.subjects.map((cs) => (
                  <option key={cs.id} value={cs.id}>
                    {cs.subject.name} ({cs.fullMarks})
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div
            className={cn(
              "space-y-1.5",
              viewTab === "CLASS_SHEET" && "sm:col-span-2",
            )}
          >
            <Label className="text-xs">
              {isBn ? "শিক্ষার্থী খুঁজুন" : "Search Student"}
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={
                  isBn ? "আইডি (SM-0001), নাম বা রোল..." : "ID, name, or roll..."
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {isLocked && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-800 print:hidden">
          <Lock className="size-4 shrink-0" />
          <span>
            {isBn
              ? "অ্যাডমিন এই পরীক্ষার রেজাল্ট পাবলিশ করে দিয়েছেন — এখন শুধু প্রিন্ট/এক্সেল ডাউনলোড করা যাবে। নম্বর পরিবর্তন করতে অ্যাডমিনকে রি-ওপেন করতে হবে।"
              : "Admin has published this examination — marks are locked for editing, but you can still print sheets and marksheets."}
          </span>
        </div>
      )}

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

      {/* TAB 1: SUBJECT MARKS ENTRY + PRINTABLE SUBJECT SHEET & EXCEL */}
      {viewTab === "ENTRY" && (
        <Card
          className={cn(
            printTarget !== "SUBJECT_SHEET" && "print:hidden",
            printTarget === "SUBJECT_SHEET" &&
              "print:border-none print:shadow-none",
          )}
        >
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 print:hidden">
            <div>
              <CardTitle>
                {selectedClass?.name} — {activeSubject?.subject.name}
              </CardTitle>
              <CardDescription>
                {selectedExam?.name} ({selectedExam?.academicYear.name}) •{" "}
                {isBn ? "পূর্ণমান" : "Full"}: {activeSubject?.fullMarks ?? 100}{" "}
                • {isBn ? "পাস" : "Pass"}: {activeSubject?.passMarks ?? 33} •{" "}
                {classEnrollments.length}{" "}
                {isBn ? "জন শিক্ষার্থী" : "student(s)"}
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                disabled={classEnrollments.length === 0}
                onClick={() => triggerPrint("SUBJECT_SHEET")}
              >
                <Printer className="size-3.5" />
                {isBn ? "প্রিন্ট / PDF" : "Print / PDF"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                disabled={classEnrollments.length === 0}
                onClick={handleExportSubjectExcel}
              >
                <Download className="size-3.5" />
                {isBn ? "Excel ডাউনলোড" : "Excel"}
              </Button>
              <Button
                type="button"
                size="pill"
                disabled={saving || isLocked || classEnrollments.length === 0}
                onClick={handleSaveAll}
              >
                {saving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                {saving
                  ? isBn
                    ? "সংরক্ষণ হচ্ছে..."
                    : "Saving..."
                  : isBn
                    ? "নম্বর সংরক্ষণ করুন"
                    : "Save Marks"}
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Print-only Official Subject Marks Sheet Header */}
            <div className="hidden items-center justify-between border-b-2 border-[#f15a24] pb-4 print:flex">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#f15a24] text-white">
                  <GraduationCap className="size-5" />
                </span>
                <div>
                  <p className="text-lg font-semibold text-zinc-900">
                    {school.name}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {selectedExam?.name} ({selectedExam?.academicYear.name})
                  </p>
                </div>
              </div>
              <div className="text-right text-xs">
                <p className="font-semibold uppercase text-[#c2410c]">
                  {isBn ? "বিষয়ভিত্তিক নম্বর শিট" : "Subject Marks Sheet"}
                </p>
                <p className="font-medium text-zinc-900">
                  {selectedClass?.name} — {activeSubject?.subject.name}
                </p>
                <p className="text-zinc-500">
                  Full: {activeSubject?.fullMarks} • Pass:{" "}
                  {activeSubject?.passMarks}
                </p>
              </div>
            </div>

            {!activeSubject ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {isBn
                  ? "এই শ্রেণিতে কোনো বিষয় নির্ধারিত নেই।"
                  : "No subjects configured for this class."}
              </p>
            ) : classEnrollments.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {isBn
                  ? "এই শ্রেণি ও শিক্ষাবর্ষে কোনো সক্রিয় শিক্ষার্থী পাওয়া যায়নি।"
                  : "No active students enrolled in this class for this academic year."}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                      <th className="pb-3 pr-4 font-medium">
                        {isBn ? "রোল" : "Roll"}
                      </th>
                      <th className="pb-3 pr-4 font-medium">
                        {isBn ? "স্টুডেন্ট আইডি" : "Student ID"}
                      </th>
                      <th className="pb-3 pr-4 font-medium">
                        {isBn ? "নাম" : "Student Name"}
                      </th>
                      <th className="pb-3 pr-4 font-medium">
                        {isBn
                          ? `প্রাপ্ত নম্বর (/${activeSubject.fullMarks})`
                          : `Marks (/${activeSubject.fullMarks})`}
                      </th>
                      <th className="pb-3 pr-4 font-medium print:hidden">
                        {isBn ? "অনুপস্থিত" : "Absent"}
                      </th>
                      <th className="pb-3 pr-4 font-medium">
                        {isBn ? "গ্রেড" : "Grade"}
                      </th>
                      <th className="pb-3 font-medium">
                        {isBn ? "মন্তব্য" : "Remarks"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {classEnrollments.map((enr) => {
                      const row = getRowState(enr.id);
                      const hasValue = row.isAbsent || row.marks.trim() !== "";
                      const computed = hasValue
                        ? computeSubjectGrade(
                            Number(row.marks || 0),
                            activeSubject.fullMarks,
                            activeSubject.passMarks,
                            row.isAbsent,
                          )
                        : null;

                      return (
                        <tr key={enr.id} className="hover:bg-surface/60">
                          <td className="py-3 pr-4 font-medium text-foreground">
                            #{enr.rollNumber}
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs font-medium text-primary">
                            {enr.student.studentCode}
                          </td>
                          <td className="py-3 pr-4 font-medium text-foreground">
                            {enr.student.fullName}
                          </td>
                          <td className="py-3 pr-4">
                            <span className="hidden font-medium print:inline">
                              {row.isAbsent ? "AB" : row.marks || "—"}
                            </span>
                            <Input
                              type="number"
                              min={0}
                              max={activeSubject.fullMarks}
                              step="0.5"
                              placeholder="0"
                              disabled={isLocked || row.isAbsent}
                              value={row.isAbsent ? "" : row.marks}
                              onChange={(e) =>
                                updateRowState(enr.id, { marks: e.target.value })
                              }
                              className="w-28 print:hidden"
                            />
                          </td>
                          <td className="py-3 pr-4 print:hidden">
                            <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                              <input
                                type="checkbox"
                                checked={row.isAbsent}
                                disabled={isLocked}
                                onChange={(e) =>
                                  updateRowState(enr.id, {
                                    isAbsent: e.target.checked,
                                    marks: e.target.checked ? "" : row.marks,
                                  })
                                }
                                className="size-4 rounded border-input accent-primary"
                              />
                              <span>{isBn ? "অনুপস্থিত" : "Absent"}</span>
                            </label>
                          </td>
                          <td className="py-3 pr-4">
                            {computed ? (
                              <Badge
                                variant={
                                  computed.passed ? "success" : "secondary"
                                }
                              >
                                {row.isAbsent
                                  ? "AB (F)"
                                  : `${computed.grade} (${computed.gradePoint.toFixed(1)})`}
                              </Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </td>
                          <td className="py-3">
                            <span className="hidden text-xs print:inline">
                              {row.remarks || "—"}
                            </span>
                            <Input
                              placeholder={isBn ? "ঐচ্ছিক..." : "Optional..."}
                              disabled={isLocked}
                              value={row.remarks}
                              onChange={(e) =>
                                updateRowState(enr.id, {
                                  remarks: e.target.value,
                                })
                              }
                              className="min-w-[140px] print:hidden"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Print-only signatures */}
            <div className="hidden items-end justify-between pt-10 text-xs text-zinc-500 print:flex">
              <div>
                <div className="mb-1 h-px w-36 bg-zinc-400" />
                <p>{isBn ? "অফিস স্টাফ / বিষয় শিক্ষক" : "Office Staff / Subject Teacher"}</p>
              </div>
              <div className="text-right">
                <div className="mb-1 ml-auto h-px w-36 bg-zinc-400" />
                <p>{isBn ? "প্রধান শিক্ষকের স্বাক্ষর" : "Principal Signature"}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 2: FULL CLASS TABULATION SHEET & INDIVIDUAL STUDENT MARKSHEETS */}
      {viewTab === "CLASS_SHEET" && (
        <div className="space-y-6">
          {/* Individual Student Printable Marksheet Preview */}
          {activeMarksheet && selectedExam && selectedClass && (
            <Card
              className={cn(
                "border-primary/30",
                printTarget !== "MARKSHEET" && "print:hidden",
                printTarget === "MARKSHEET" &&
                  "print:border-none print:shadow-none",
              )}
            >
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 print:hidden">
                <div>
                  <CardTitle>
                    {activeMarksheet.enrollment.student.fullName} —{" "}
                    {selectedExam.name}
                  </CardTitle>
                  <CardDescription>
                    {activeMarksheet.enrollment.student.studentCode} •{" "}
                    {selectedClass.name} (#
                    {activeMarksheet.enrollment.rollNumber})
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="pill"
                    onClick={() => triggerPrint("MARKSHEET")}
                  >
                    <Printer className="size-4" />
                    {isBn ? "মার্কশিট প্রিন্ট / PDF" : "Print / Save PDF"}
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
                      <span className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#f9733a] to-[#e54d1a] text-white">
                        <GraduationCap className="size-6" />
                      </span>
                      <div>
                        <h2 className="text-lg font-semibold text-zinc-900">
                          {school.name}
                        </h2>
                        {school.address && (
                          <p className="text-xs text-zinc-500">
                            {school.address}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#c2410c]">
                        {isBn ? "একাডেমিক মার্কশিট" : "Academic Marksheet"}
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
                          <td className="py-2.5 pr-3 text-center font-medium text-zinc-900">
                            {!s.entered ? "—" : s.isAbsent ? "AB" : s.obtained}
                          </td>
                          <td className="py-2.5 pr-3 text-center font-medium">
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
                      <p className="text-base font-semibold text-zinc-900">
                        {activeMarksheet.totalObtained} /{" "}
                        {activeMarksheet.totalFull}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-zinc-600">
                        {isBn ? "শতকরা" : "Percentage"}
                      </p>
                      <p className="text-base font-semibold text-zinc-900">
                        {activeMarksheet.percentage}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-zinc-600">GPA (5.00)</p>
                      <p className="text-base font-semibold text-[#c2410c]">
                        {activeMarksheet.gpa.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-zinc-600">
                        {isBn ? "চূড়ান্ত গ্রেড" : "Final Grade"}
                      </p>
                      <p className="text-base font-semibold text-emerald-700">
                        {activeMarksheet.finalGrade}
                      </p>
                    </div>
                  </div>

                  <div className="mt-10 flex items-end justify-between text-xs text-zinc-500">
                    <div>
                      <div className="mb-1 h-px w-32 bg-zinc-400" />
                      <p>
                        {isBn
                          ? "অফিস স্টাফ / শ্রেণি শিক্ষক"
                          : "Office Staff / Class Teacher"}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="mb-1 ml-auto h-px w-32 bg-zinc-400" />
                      <p>
                        {isBn ? "প্রধান শিক্ষকের স্বাক্ষর" : "Principal Signature"}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Full Class Tabulation Table */}
          <Card
            className={cn(
              printTarget !== "CLASS_SHEET" && "print:hidden",
              printTarget === "CLASS_SHEET" &&
                "print:border-none print:shadow-none",
            )}
          >
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 print:hidden">
              <div>
                <CardTitle>
                  {selectedClass?.name} — {selectedExam?.name}
                </CardTitle>
                <CardDescription>
                  {isBn
                    ? "সব বিষয়ের সমন্বিত ফলাফল শিট। প্রিন্ট, Excel ডাউনলোড বা একক শিক্ষার্থীর মার্কশিট প্রিন্ট করুন।"
                    : "Combined tabulation across all subjects. Print the full class sheet, export Excel, or print individual student marksheets."}
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  className="rounded-full"
                  disabled={classTabulation.length === 0}
                  onClick={() => triggerPrint("CLASS_SHEET")}
                >
                  <Printer className="size-3.5" />
                  {isBn ? "ক্লাস শিট প্রিন্ট / PDF" : "Print Class Sheet / PDF"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  disabled={classTabulation.length === 0}
                  onClick={handleExportClassTabulationExcel}
                >
                  <Download className="size-3.5" />
                  {isBn ? "Excel (CSV)" : "Download Excel"}
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Print-only Class Tabulation Header */}
              <div className="hidden items-center justify-between border-b-2 border-[#f15a24] pb-4 print:flex">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-[#f15a24] text-white">
                    <GraduationCap className="size-5" />
                  </span>
                  <div>
                    <p className="text-lg font-semibold text-zinc-900">
                      {school.name}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {selectedExam?.name} ({selectedExam?.academicYear.name})
                    </p>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <p className="font-semibold uppercase text-[#c2410c]">
                    {isBn ? "ক্লাস রেজাল্ট ট্যাবুলেশন শিট" : "Class Result Tabulation Sheet"}
                  </p>
                  <p className="font-medium text-zinc-900">
                    {selectedClass?.name}
                  </p>
                </div>
              </div>

              {classTabulation.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  {isBn
                    ? "এই শ্রেণিতে কোনো শিক্ষার্থী পাওয়া যায়নি।"
                    : "No students enrolled in this class yet."}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-border text-[11px] uppercase text-muted-foreground">
                        <th className="pb-2.5 pr-3 font-medium">Roll</th>
                        <th className="pb-2.5 pr-3 font-medium">Student</th>
                        {selectedClass?.subjects.map((cs) => (
                          <th
                            key={cs.id}
                            className="pb-2.5 pr-2 text-center font-medium"
                            title={cs.subject.name}
                          >
                            {cs.subject.code}
                          </th>
                        ))}
                        <th className="pb-2.5 pr-3 text-center font-medium">
                          Total
                        </th>
                        <th className="pb-2.5 pr-3 text-center font-medium">
                          Grade / GPA
                        </th>
                        <th className="pb-2.5 pr-3 text-center font-medium">
                          Merit
                        </th>
                        <th className="pb-2.5 text-right font-medium print:hidden">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {classTabulation.map((row) => (
                        <tr
                          key={row.enrollment.id}
                          className="hover:bg-surface/60"
                        >
                          <td className="py-3 pr-3 font-medium">
                            #{row.enrollment.rollNumber}
                          </td>
                          <td className="py-3 pr-3">
                            <p className="font-medium text-foreground">
                              {row.enrollment.student.fullName}
                            </p>
                            <p className="font-mono text-[11px] text-primary">
                              {row.enrollment.student.studentCode}
                            </p>
                          </td>
                          {row.subjectDetails.map((s) => (
                            <td
                              key={s.classSubjectId}
                              className="py-3 pr-2 text-center text-xs"
                            >
                              {!s.entered ? (
                                <span className="text-muted-foreground">—</span>
                              ) : s.isAbsent ? (
                                <span className="text-destructive">AB</span>
                              ) : (
                                <span
                                  className={
                                    s.passed
                                      ? "font-medium text-foreground"
                                      : "font-medium text-destructive"
                                  }
                                >
                                  {s.obtained}
                                </span>
                              )}
                            </td>
                          ))}
                          <td className="py-3 pr-3 text-center text-xs font-medium">
                            {row.gradedCount > 0
                              ? `${row.totalObtained}/${row.totalFull}`
                              : "—"}
                          </td>
                          <td className="py-3 pr-3 text-center">
                            {row.gradedCount > 0 ? (
                              <Badge
                                variant={row.passed ? "success" : "secondary"}
                              >
                                {row.finalGrade} ({row.gpa.toFixed(2)})
                              </Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="py-3 pr-3 text-center text-xs font-medium">
                            {row.meritPosition ? `#${row.meritPosition}` : "—"}
                          </td>
                          <td className="py-3 text-right print:hidden">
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

              {/* Print-only signatures */}
              <div className="hidden items-end justify-between pt-10 text-xs text-zinc-500 print:flex">
                <div>
                  <div className="mb-1 h-px w-36 bg-zinc-400" />
                  <p>{isBn ? "অফিস স্টাফের স্বাক্ষর" : "Office Staff Signature"}</p>
                </div>
                <div className="text-right">
                  <div className="mb-1 ml-auto h-px w-36 bg-zinc-400" />
                  <p>{isBn ? "প্রধান শিক্ষকের স্বাক্ষর" : "Principal Signature"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
