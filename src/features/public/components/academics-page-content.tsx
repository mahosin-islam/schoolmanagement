"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Clock, GraduationCap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ScrollReveal } from "@/features/landing/components/scroll-reveal";
import { ImagePlaceholderSlot } from "@/features/public/components/image-placeholder-slot";
import type { PublicAcademicsOverview } from "@/features/public/queries";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

/**
 * Paste your real Cloudinary image URL here later to display a classroom/curriculum photo.
 */
const ACADEMICS_FEATURE_PHOTO_URL: string | null = null;

const GRADING_SCALE = [
  { range: "80 – 100%", grade: "A+", gpa: "5.00", remarkEn: "Outstanding", remarkBn: "অসাধারণ" },
  { range: "70 – 79%", grade: "A", gpa: "4.00", remarkEn: "Very Good", remarkBn: "অতি উত্তম" },
  { range: "60 – 69%", grade: "A-", gpa: "3.50", remarkEn: "Good", remarkBn: "উত্তম" },
  { range: "50 – 59%", grade: "B", gpa: "3.00", remarkEn: "Satisfactory", remarkBn: "সন্তোষজনক" },
  { range: "40 – 49%", grade: "C", gpa: "2.00", remarkEn: "Average", remarkBn: "গড় মান" },
  { range: "33 – 39%", grade: "D", gpa: "1.00", remarkEn: "Pass", remarkBn: "উত্তীর্ণ" },
  { range: "0 – 32%", grade: "F", gpa: "0.00", remarkEn: "Needs Improvement", remarkBn: "অকৃতকার্য" },
] as const;

function getClassDescription(order: number, isBn: boolean): string {
  const descriptions: Record<number, { en: string; bn: string }> = {
    1: {
      en: "Class 1 introduces joyful reading, handwriting, foundational Bangla and English vocabulary, and early number sense through guided classroom activities.",
      bn: "প্রথম শ্রেণিতে আনন্দময় পরিবেশে বাংলা ও ইংরেজি বর্ণমালা, সুন্দর হাতের লেখা এবং প্রাথমিক গণিতের ধারণা গড়ে তোলা হয়।",
    },
    2: {
      en: "Class 2 builds sentence reading fluency, basic arithmetic operations, everyday observation, and good classroom habits.",
      bn: "দ্বিতীয় শ্রেণিতে সাবলীল পঠন দক্ষতা, যোগ-বিয়োগ-গুণ ও নৈতিক শিক্ষার মজবুত ভিত্তি তৈরি করা হয়।",
    },
    3: {
      en: "Class 3 expands into structured Science, Social Studies, and English grammar alongside steady writing and problem-solving practice.",
      bn: "তৃতীয় শ্রেণিতে প্রাথমিক বিজ্ঞান, বাংলাদেশ ও বিশ্বপরিচয় এবং ইংরেজি গ্রামারের সুসংগঠিত পাঠদান শুরু হয়।",
    },
    4: {
      en: "Class 4 deepens comprehension, multi-step mathematics, scientific curiosity, and independent homework responsibility.",
      bn: "চতুর্থ শ্রেণিতে গাণিতিক যুক্তি, সৃজনশীল লেখালেখি, বিজ্ঞানমনস্কতা এবং নিয়মিত মূল্যায়নের মাধ্যমে দক্ষতা বাড়ানো হয়।",
    },
    5: {
      en: "Class 5 prepares students thoroughly for secondary school with complete syllabus mastery, structured term exams, and analytical thinking.",
      bn: "পঞ্চম শ্রেণিতে মাধ্যমিক পর্যায়ের প্রস্তুতি হিসেবে সম্পূর্ণ সিলেবাস আয়ত্ত, নিয়মিত মূল্যায়ন ও বিশ্লেষণধর্মী শিক্ষার ওপর গুরুত্ব দেওয়া হয়।",
    },
  };

  const match = descriptions[order];
  if (match) return isBn ? match.bn : match.en;

  return isBn
    ? "এই শ্রেণির সকল নির্ধারিত বিষয়, পূর্ণমান এবং পাস নম্বর স্কুলের একাডেমিক সেটআপ অনুযায়ী নিচে দেওয়া হলো।"
    : "All assigned subjects, full marks, and pass marks for this class are synced directly from our school curriculum.";
}

interface AcademicsPageContentProps {
  data: PublicAcademicsOverview;
}

export function AcademicsPageContent({ data }: AcademicsPageContentProps) {
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const [selectedClassId, setSelectedClassId] = useState<string>(
    data.classes[0]?.id ?? "",
  );

  const selectedClass = useMemo(
    () =>
      data.classes.find((c) => c.id === selectedClassId) ??
      data.classes[0] ??
      null,
    [data.classes, selectedClassId],
  );

  const totalFullMarks = useMemo(() => {
    if (!selectedClass) return 0;
    return selectedClass.subjects.reduce((sum, s) => sum + s.fullMarks, 0);
  }, [selectedClass]);

  return (
    <div className="w-full">
      {/* 1. Opening Editorial Header */}
      <section className="bg-brand-aura w-full px-4 pt-14 pb-14 sm:px-6 sm:pt-20 sm:pb-20 lg:px-10 xl:px-14">
        <ScrollReveal className="mx-auto max-w-6xl">
          <div className="max-w-3xl space-y-4">
            <h1 className="font-serif text-4xl font-medium tracking-tight text-foreground sm:text-5xl">
              {isBn ? "একাডেমিক কার্যক্রম ও পাঠ্যক্রম" : "Academic Programs & Curriculum"}
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              {isBn
                ? `${data.schoolName}-এ শিক্ষাবর্ষ ${data.currentYearName}-এর জন্য প্রথম থেকে পঞ্চম শ্রেণি পর্যন্ত একটি সুসংগঠিত ও আধুনিক প্রাথমিক পাঠ্যক্রম অনুসরণ করা হয়। প্রতিটি শ্রেণির বিষয়, নম্বর বণ্টন ও পরীক্ষার মূল্যায়ন পদ্ধতি অভিভাবক ও শিক্ষার্থীদের জন্য সম্পূর্ণ স্বচ্ছভাবে এখানে তুলে ধরা হয়েছে।`
                : `For the ${data.currentYearName} academic session, ${data.schoolName} follows a structured primary curriculum spanning Classes 1 through 5. Every class's subjects, mark distribution, and assessment standards are kept transparent for parents and students alike.`}
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* 2. Interactive Live Class & Subject Explorer */}
      <section className="w-full border-t border-border/70 bg-background px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
        <div className="mx-auto max-w-6xl space-y-8">
          <ScrollReveal className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
                {isBn
                  ? "শ্রেণিভিত্তিক বিষয় ও নম্বর বণ্টন"
                  : "Classes & Subject Curriculum"}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {isBn
                  ? "যেকোনো শ্রেণি নির্বাচন করে সেই শ্রেণির নির্ধারিত বিষয়, পূর্ণমান এবং পাস নম্বর দেখুন।"
                  : "Select any class below to inspect its active subjects, full marks, and pass marks for the current session."}
              </p>
            </div>

            <Badge variant="outline" className="px-3 py-1 text-xs">
              <Calendar className="mr-1.5 size-3.5 text-primary" />
              {isBn ? `শিক্ষাবর্ষ: ${data.currentYearName}` : `Session: ${data.currentYearName}`}
            </Badge>
          </ScrollReveal>

          {/* Class Selector Tabs */}
          {data.classes.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {data.classes.map((cls) => {
                const isActive = cls.id === selectedClass?.id;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => setSelectedClassId(cls.id)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all cursor-pointer",
                      isActive
                        ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                        : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-surface",
                    )}
                  >
                    <GraduationCap className="size-4" />
                    <span>{cls.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Selected Class Curriculum Card */}
          {selectedClass && (
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xs">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/80 bg-surface/60 px-6 py-5">
                <div className="max-w-2xl space-y-1.5">
                  <h3 className="font-serif text-2xl font-medium text-foreground">
                    {selectedClass.name}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {getClassDescription(selectedClass.displayOrder, isBn)}
                  </p>
                </div>

                <div className="flex items-center gap-4 text-sm">
                  <div className="rounded-xl border border-border bg-background px-4 py-2 text-center">
                    <p className="text-[11px] text-muted-foreground">
                      {isBn ? "মোট বিষয়" : "Subjects"}
                    </p>
                    <p className="font-semibold text-foreground">
                      {selectedClass.subjects.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-primary/25 bg-primary-soft/45 px-4 py-2 text-center">
                    <p className="text-[11px] text-muted-foreground">
                      {isBn ? "মোট পূর্ণমান" : "Total Marks"}
                    </p>
                    <p className="font-semibold text-primary">
                      {totalFullMarks}
                    </p>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto px-6 py-4">
                {selectedClass.subjects.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    {isBn
                      ? "এই শ্রেণির বিষয়গুলো শীঘ্রই যুক্ত করা হবে।"
                      : "Subjects for this class will be published shortly."}
                  </p>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                        <th className="py-3 pr-4 font-medium">
                          {isBn ? "বিষয়ের নাম" : "Subject"}
                        </th>
                        <th className="py-3 pr-4 font-medium">
                          {isBn ? "কোড" : "Code"}
                        </th>
                        <th className="py-3 pr-4 text-center font-medium">
                          {isBn ? "পূর্ণমান" : "Full Marks"}
                        </th>
                        <th className="py-3 pr-4 text-center font-medium">
                          {isBn ? "পাস নম্বর" : "Pass Marks"}
                        </th>
                        <th className="py-3 text-right font-medium">
                          {isBn ? "ধরন" : "Category"}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {selectedClass.subjects.map((cs) => (
                        <tr key={cs.id} className="hover:bg-surface/50">
                          <td className="py-3.5 pr-4 font-medium text-foreground">
                            <span className="inline-flex items-center gap-2">
                              <BookOpen className="size-4 text-primary/80" />
                              {cs.subject.name}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4 font-mono text-xs text-muted-foreground">
                            {cs.subject.code}
                          </td>
                          <td className="py-3.5 pr-4 text-center font-medium text-foreground">
                            {cs.fullMarks}
                          </td>
                          <td className="py-3.5 pr-4 text-center text-muted-foreground">
                            {cs.passMarks}
                          </td>
                          <td className="py-3.5 text-right">
                            <Badge variant={cs.isOptional ? "outline" : "secondary"}>
                              {cs.isOptional
                                ? isBn
                                  ? "ঐচ্ছিক"
                                  : "Optional"
                                : isBn
                                  ? "আবশ্যিক"
                                  : "Compulsory"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. Examinations & Official Bangladesh GPA 5.00 Grading Scale */}
      <section className="w-full border-y border-border/70 bg-surface/55 px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Assessment Narrative + Live Examinations */}
          <ScrollReveal className="space-y-5 lg:col-span-6">
            <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
              {isBn
                ? "পরীক্ষা পদ্ধতি ও জিপিএ ৫.০০ মূল্যায়ন"
                : "Examinations & GPA 5.00 Grading"}
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              {isBn
                ? "বছরজুড়ে ধারাবাহিক মূল্যায়ন এবং নির্ধারিত সাময়িক পরীক্ষার মাধ্যমে প্রতিটি শিক্ষার্থীর অগ্রগতি পরিমাপ করা হয়। পরীক্ষার খাতা মূল্যায়নের পর অফিস স্টাফ নম্বর এন্ট্রি করেন এবং প্রধান শিক্ষক/অ্যাডমিন প্রতিটি বিষয়ের নম্বর যাচাই করে রেজাল্ট প্রকাশ করেন।"
                : "Student progress is evaluated steadily across scheduled term examinations throughout the academic year. After teachers grade exam scripts, Office Staff records scores and the Administrator verifies every subject before publishing official marksheets."}
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {isBn
                ? "রেজাল্ট প্রকাশিত হওয়ার সাথে সাথেই লিংক করা অভিভাবকেরা নিজ নিজ পোর্টাল থেকে সন্তানের বিষয়ভিত্তিক নম্বর, জিপিএ ও প্রিন্টযোগ্য মার্কশিট দেখতে পান।"
                : "The moment results are published, linked Guardians can immediately view and print official subject-by-subject transcripts from their Guardian Portal."}
            </p>

            {/* Live Examination Sessions */}
            {data.examinations.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {isBn
                    ? `শিক্ষাবর্ষ ${data.currentYearName}-এর নির্ধারিত পরীক্ষাসমূহ`
                    : `Scheduled Examinations (${data.currentYearName})`}
                </p>
                <div className="flex flex-wrap gap-2">
                  {data.examinations.map((exam) => (
                    <span
                      key={exam.id}
                      className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-3.5 py-2 text-sm font-medium text-foreground"
                    >
                      <span
                        className={cn(
                          "size-2 rounded-full",
                          exam.status === "PUBLISHED"
                            ? "bg-emerald-500"
                            : "bg-primary",
                        )}
                      />
                      <span>{exam.name}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </ScrollReveal>

          {/* Right: Bangladesh GPA 5.00 Scale Table */}
          <ScrollReveal delayMs={90} className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-2xs">
              <div className="border-b border-border/80 bg-surface/60 px-5 py-4">
                <h3 className="text-base font-medium text-foreground">
                  {isBn
                    ? "অফিশিয়াল গ্রেডিং স্কেল (GPA 5.00)"
                    : "Official Grading Scale (GPA 5.00)"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {isBn
                    ? "প্রতিটি বিষয়ে উত্তীর্ণ হতে ন্যূনতম ৩৩% নম্বর প্রয়োজন।"
                    : "Minimum 33% marks required in each subject to pass."}
                </p>
              </div>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="px-5 py-2.5 font-medium">
                      {isBn ? "নম্বর সীমা" : "Marks Range"}
                    </th>
                    <th className="px-3 py-2.5 text-center font-medium">
                      {isBn ? "গ্রেড" : "Grade"}
                    </th>
                    <th className="px-3 py-2.5 text-center font-medium">GPA</th>
                    <th className="px-5 py-2.5 text-right font-medium">
                      {isBn ? "মন্তব্য" : "Remark"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {GRADING_SCALE.map((row) => (
                    <tr key={row.grade}>
                      <td className="px-5 py-2.5 font-medium text-foreground">
                        {row.range}
                      </td>
                      <td className="px-3 py-2.5 text-center font-semibold text-primary">
                        {row.grade}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-xs text-foreground">
                        {row.gpa}
                      </td>
                      <td className="px-5 py-2.5 text-right text-xs text-muted-foreground">
                        {isBn ? row.remarkBn : row.remarkEn}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 4. School Timings & Academic Environment + Photo Slot */}
      <section className="w-full bg-background px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <ScrollReveal className="lg:col-span-6">
            <ImagePlaceholderSlot
              imageUrl={ACADEMICS_FEATURE_PHOTO_URL}
              alt="Classroom teaching and academic activity photo"
              aspectClass="aspect-[16/10]"
              slotTitle={
                isBn
                  ? "একাডেমিক ক্লাস বা পাঠদানের ছবি বসাবেন"
                  : "Place Classroom / Academic Photo Here"
              }
              slotHint={
                isBn
                  ? "প্রস্তাবিত: শ্রেণিকক্ষে পাঠদান বা শিক্ষার্থীদের বই পড়ার ল্যান্ডস্কেপ ছবি (১২০০×৭৫০ px)"
                  : "Recommended: Landscape photo of classroom teaching or students studying (1200×750 px)"
              }
            />
          </ScrollReveal>

          <ScrollReveal delayMs={90} className="space-y-4 lg:col-span-6">
            <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
              {isBn
                ? "প্রতিদিনের পাঠদান সময়সূচি ও শৃঙ্খলা"
                : "Daily school hours and classroom rhythm"}
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              {isBn
                ? "প্রতিটি কর্মদিবস শুরু হয় সকালের শৃঙ্খলাবদ্ধ অ্যাসেম্বলি ও জাতীয় সংগীতের মাধ্যমে। শিক্ষার্থীদের বয়স ও মনোযোগের কথা মাথায় রেখে প্রতিটি পিরিয়ড সাজানো হয়—যাতে পড়াশোনার পাশাপাশি বিশ্রাম, টিফিন বিরতি এবং সৃজনশীল চর্চার পর্যাপ্ত সুযোগ থাকে।"
                : "Every school day opens with a calm morning assembly that sets a positive tone for learning. Class periods are paced thoughtfully for primary learners, balancing focused study with a refreshed tiffin break and interactive classroom exercises."}
            </p>

            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-surface/60 p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Clock className="size-4 text-primary" />
                  <span>{isBn ? "স্কুল সময়" : "School Hours"}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {isBn
                    ? "রবিবার – বৃহস্পতিবার: সকাল ৮:৩০ – দুপুর ১:৩০"
                    : "Sunday – Thursday: 8:30 AM – 1:30 PM"}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface/60 p-4">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Calendar className="size-4 text-primary" />
                  <span>{isBn ? "সাপ্তাহিক ছুটি" : "Weekly Holidays"}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {isBn
                    ? "শুক্রবার ও শনিবার (অফিস শনিবার সকাল ৯টা–১টা খোলা)"
                    : "Friday & Saturday (Office open Sat 9 AM – 1 PM)"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-3">
              <Link
                href="/admissions"
                className={cn(
                  buttonVariants({ variant: "default", size: "pill" }),
                  "h-11 px-6 text-sm",
                )}
              >
                {isBn ? "ভর্তির জন্য আবেদন করুন" : "Apply for Admission"}
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "outline", size: "pill" }),
                  "h-11 px-6 text-sm",
                )}
              >
                {isBn ? "অভিভাবক পোর্টাল লগইন" : "Guardian Portal Login"}
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
}
