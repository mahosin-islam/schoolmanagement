"use client";

import { useState } from "react";
import { Award, GraduationCap, Printer, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { UnlinkedGuardianNotice } from "@/features/guardians/components/unlinked-guardian-notice";
import type { IdCardSchoolProfile } from "@/features/students/components/student-id-card";
import { useLanguage } from "@/lib/i18n/language-provider";

interface PublishedResultRow {
  key: string;
  examinationId: string;
  examName: string;
  academicYearName: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  className: string;
  rollNumber: number;
  totalFull: number;
  totalObtained: number;
  percentage: number;
  gpa: number;
  finalGrade: string;
  passed: boolean;
  subjects: {
    classSubjectId: string;
    subjectName: string;
    fullMarks: number;
    passMarks: number;
    obtained: number;
    isAbsent: boolean;
    entered: boolean;
    grade: string;
    gradePoint: number;
  }[];
}

interface GuardianResultsViewProps {
  userEmail: string;
  hasLinkedChildren: boolean;
  school: IdCardSchoolProfile;
  results: PublishedResultRow[];
}

export function GuardianResultsView({
  userEmail,
  hasLinkedChildren,
  school,
  results,
}: GuardianResultsViewProps) {
  const { locale } = useLanguage();
  const isBn = locale === "bn";
  const [activeKey, setActiveKey] = useState<string | null>(
    results[0]?.key ?? null,
  );

  if (!hasLinkedChildren) {
    return (
      <div className="space-y-6">
        <h1 className="font-serif text-3xl font-medium text-foreground">
          {isBn ? "প্রকাশিত ফলাফল" : "Published Results"}
        </h1>
        <UnlinkedGuardianNotice userEmail={userEmail} />
      </div>
    );
  }

  const activeResult = results.find((r) => r.key === activeKey) ?? null;

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="font-serif text-3xl font-medium text-foreground">
          {isBn ? "প্রকাশিত পরীক্ষার ফলাফল" : "Published Results"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isBn
            ? "স্কুল অ্যাডমিন কর্তৃক প্রকাশিত আপনার সন্তানের সকল পরীক্ষার ফলাফল ও প্রিন্টেবল মার্কশিট।"
            : "Official published examination results and printable marksheets for your linked children."}
        </p>
      </div>

      {/* Printable Official Marksheet */}
      {activeResult && (
        <Card className="border-primary/30 print:border-none print:shadow-none">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 print:hidden">
            <div>
              <CardTitle>
                {activeResult.studentName} — {activeResult.examName}
              </CardTitle>
              <CardDescription>
                {activeResult.studentCode} • {activeResult.className} (#
                {activeResult.rollNumber}) • {activeResult.academicYearName}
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
                onClick={() => setActiveKey(null)}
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
                      <p className="text-xs text-zinc-500">{school.address}</p>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#c2410c]">
                    {isBn ? "একাডেমিক মার্কশিট" : "Academic Marksheet"}
                  </p>
                  <p className="text-base font-semibold text-zinc-900">
                    {activeResult.examName}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {isBn ? "শিক্ষাবর্ষ:" : "Session:"}{" "}
                    {activeResult.academicYearName}
                  </p>
                </div>
              </div>

              <div className="my-5 grid grid-cols-2 gap-3 rounded-xl border border-zinc-200 bg-[#f8f7f4] p-4 text-xs sm:grid-cols-3">
                <div>
                  <p className="text-zinc-500">
                    {isBn ? "শিক্ষার্থীর নাম" : "Student Name"}
                  </p>
                  <p className="mt-0.5 font-semibold text-zinc-900">
                    {activeResult.studentName}
                  </p>
                </div>
                <div>
                  <p className="text-zinc-500">
                    {isBn ? "স্টুডেন্ট আইডি" : "Student ID"}
                  </p>
                  <p className="mt-0.5 font-mono font-semibold text-[#c2410c]">
                    {activeResult.studentCode}
                  </p>
                </div>
                <div>
                  <p className="text-zinc-500">
                    {isBn ? "শ্রেণি ও রোল" : "Class & Roll"}
                  </p>
                  <p className="mt-0.5 font-semibold text-zinc-900">
                    {activeResult.className} (#{activeResult.rollNumber})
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
                  {activeResult.subjects.map((s) => (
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
                    {activeResult.totalObtained} / {activeResult.totalFull}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-600">
                    {isBn ? "শতকরা" : "Percentage"}
                  </p>
                  <p className="text-base font-semibold text-zinc-900">
                    {activeResult.percentage}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-600">GPA (5.00)</p>
                  <p className="text-base font-semibold text-[#c2410c]">
                    {activeResult.gpa.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-600">
                    {isBn ? "চূড়ান্ত গ্রেড" : "Final Grade"}
                  </p>
                  <p className="text-base font-semibold text-emerald-700">
                    {activeResult.finalGrade}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Published Exam Cards List */}
      <Card className="print:hidden">
        <CardHeader>
          <CardTitle>
            {isBn ? "প্রকাশিত পরীক্ষার তালিকা" : "All Published Examinations"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {results.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              {isBn
                ? "এখনো কোনো পরীক্ষার ফলাফল প্রকাশিত হয়নি। স্কুল অ্যাডমিন ফলাফল প্রকাশ করলেই এখানে দেখা যাবে।"
                : "No examination results have been published yet. Once published by the School Administrator, marksheets will appear here."}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {results.map((r) => (
                <div
                  key={r.key}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface/60 p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-foreground">
                        {r.examName} ({r.academicYearName})
                      </p>
                      <Badge variant={r.passed ? "success" : "secondary"}>
                        {r.finalGrade} ({r.gpa.toFixed(2)})
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {r.studentName} ({r.studentCode}) • {r.className} (#
                      {r.rollNumber})
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {isBn ? "মোট নম্বর:" : "Total:"} {r.totalObtained} /{" "}
                      {r.totalFull} ({r.percentage}%)
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => {
                      setActiveKey(r.key);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    <Award className="size-3.5" />
                    {isBn ? "মার্কশিট দেখুন" : "View Marksheet"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
