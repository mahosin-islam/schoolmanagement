"use client";

import Image from "next/image";
import { GraduationCap, Mail, MapPin, Phone } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-provider";
import type {
  Gender,
  StudentStatus,
} from "../../../../prisma/generated/client/client";

export interface IdCardSchoolProfile {
  name: string;
  shortName: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
}

export interface IdCardStudentData {
  id: string;
  studentCode: string;
  fullName: string;
  photoUrl: string | null;
  gender: Gender | null;
  dateOfBirth: Date | null;
  bloodGroup: string | null;
  presentAddress: string | null;
  fatherName: string | null;
  fatherPhone: string | null;
  motherName: string | null;
  emergencyContact: string | null;
  status: StudentStatus;
  enrollments: {
    rollNumber: number;
    class: { id: string; name: string };
    academicYear: { id: string; name: string };
  }[];
  guardians: {
    guardian: { fullName: string; phone: string; email: string | null };
  }[];
}

interface StudentIdCardProps {
  student: IdCardStudentData;
  school: IdCardSchoolProfile;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function formatDob(dob: Date | null): string {
  if (!dob) return "—";
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Generates a crisp deterministic decorative barcode SVG representing the permanent studentCode.
 */
function CodeBars({ code }: { code: string }) {
  const bars: { x: number; width: number }[] = [];
  let cursor = 6;
  const seed = `${code}-SCHOOL-ID`;

  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    const w1 = (ch % 3) + 1.5;
    const gap1 = ((ch >> 2) % 2) + 1.5;
    const w2 = ((ch >> 3) % 2) + 1;
    const gap2 = ((ch >> 4) % 2) + 1.5;

    if (cursor + w1 < 214) {
      bars.push({ x: cursor, width: w1 });
      cursor += w1 + gap1;
    }
    if (cursor + w2 < 214) {
      bars.push({ x: cursor, width: w2 });
      cursor += w2 + gap2;
    }
  }

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 220 34"
        className="h-8 w-48 text-foreground"
        aria-hidden="true"
      >
        {bars.map((bar, idx) => (
          <rect
            key={idx}
            x={bar.x}
            y={2}
            width={bar.width}
            height={30}
            rx={0.5}
            fill="currentColor"
          />
        ))}
      </svg>
      <span className="mt-0.5 font-mono text-[11px] font-semibold tracking-[0.2em] text-foreground">
        {code}
      </span>
    </div>
  );
}

export function StudentIdCard({ student, school }: StudentIdCardProps) {
  const { t, locale } = useLanguage();
  const isBn = locale === "bn";
  const latest = student.enrollments[0];
  const primaryGuardian = student.guardians[0]?.guardian;
  const emergencyPhone =
    primaryGuardian?.phone || student.emergencyContact || student.fatherPhone || "—";

  return (
    <div className="id-card-sheet flex flex-wrap items-stretch justify-center gap-6">
      {/* FRONT SIDE */}
      <div className="flex w-[310px] shrink-0 flex-col overflow-hidden rounded-2xl border border-border bg-white text-zinc-900 shadow-sm print:shadow-none">
        {/* Top orange curved header */}
        <div className="relative bg-gradient-to-br from-[#f9733a] to-[#e54d1a] px-5 pb-12 pt-5 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs">
              <GraduationCap className="size-5 text-white" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight tracking-tight">
                {school.name}
              </p>
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/85">
                {isBn ? "শিক্ষার্থী পরিচয়পত্র" : "Student Identity Card"}
              </p>
            </div>
          </div>
        </div>

        {/* Overlapping Student Photo */}
        <div className="-mt-10 flex justify-center">
          <div className="relative flex size-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#fff2eb] text-xl font-bold text-[#f15a24] shadow-md">
            {student.photoUrl ? (
              <Image
                src={student.photoUrl}
                alt={student.fullName}
                fill
                unoptimized
                sizes="96px"
                className="object-cover"
              />
            ) : (
              getInitials(student.fullName)
            )}
          </div>
        </div>

        {/* Name & Permanent ID */}
        <div className="mt-2.5 px-5 text-center">
          <h3 className="truncate text-lg font-bold leading-snug text-zinc-900">
            {student.fullName}
          </h3>
          <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#fff2eb] px-3 py-0.5 font-mono text-xs font-bold text-[#c2410c]">
            <span>ID:</span>
            <span>{student.studentCode}</span>
          </div>
        </div>

        {/* Academic & Personal Info Grid */}
        <div className="mt-4 flex-1 px-5 pb-4">
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-xl border border-zinc-200/80 bg-[#f8f7f4] p-3 text-xs">
            <div>
              <dt className="text-[10px] uppercase tracking-wider text-zinc-500">
                {t.modules.students.className}
              </dt>
              <dd className="font-semibold text-zinc-900">
                {latest?.class.name || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-wider text-zinc-500">
                {t.modules.students.rollNumber}
              </dt>
              <dd className="font-semibold text-zinc-900">
                {latest ? `#${latest.rollNumber}` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-wider text-zinc-500">
                {t.modules.idCards.session}
              </dt>
              <dd className="font-semibold text-zinc-900">
                {latest?.academicYear.name || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-wider text-zinc-500">
                {t.modules.students.bloodGroup}
              </dt>
              <dd className="font-semibold text-[#c2410c]">
                {student.bloodGroup || "—"}
              </dd>
            </div>
            <div className="col-span-2 flex items-center justify-between border-t border-zinc-200/80 pt-2">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                {t.modules.students.dateOfBirth}
              </span>
              <span className="font-medium text-zinc-800">
                {formatDob(student.dateOfBirth)}
              </span>
            </div>
          </dl>

          {/* Signature footer */}
          <div className="mt-5 flex items-end justify-between text-[10px] text-zinc-500">
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
              {student.status}
            </span>
            <div className="text-right">
              <div className="mb-1 h-px w-24 bg-zinc-400" />
              <p className="font-medium text-zinc-600">
                {t.modules.idCards.principalSignature}
              </p>
            </div>
          </div>
        </div>

        <div className="h-2 bg-gradient-to-r from-[#f9733a] to-[#e54d1a]" />
      </div>

      {/* BACK SIDE */}
      <div className="flex w-[310px] shrink-0 flex-col overflow-hidden rounded-2xl border border-border bg-white text-zinc-900 shadow-sm print:shadow-none">
        <div className="bg-zinc-900 px-5 py-3.5 text-white">
          <p className="text-xs font-bold tracking-tight">{school.name}</p>
          <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-300">
            {t.modules.idCards.emergencyContact}
          </p>
        </div>

        <div className="flex flex-1 flex-col justify-between px-5 py-4">
          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between gap-2 border-b border-zinc-100 pb-1.5">
              <dt className="text-zinc-500">{t.modules.students.fatherName}</dt>
              <dd className="text-right font-semibold text-zinc-900">
                {student.fatherName || "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-zinc-100 pb-1.5">
              <dt className="text-zinc-500">{t.modules.students.motherName}</dt>
              <dd className="text-right font-semibold text-zinc-900">
                {student.motherName || "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-zinc-100 pb-1.5">
              <dt className="text-zinc-500">{t.modules.students.guardianName}</dt>
              <dd className="text-right font-semibold text-zinc-900">
                {primaryGuardian?.fullName || "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-2 rounded-lg bg-[#fff2eb] px-2.5 py-2">
              <dt className="font-medium text-[#c2410c]">
                {t.modules.idCards.emergencyContact}
              </dt>
              <dd className="font-mono font-bold text-[#c2410c]">
                {emergencyPhone}
              </dd>
            </div>
            <div className="pt-1">
              <dt className="text-[10px] uppercase tracking-wider text-zinc-500">
                {t.modules.students.presentAddress}
              </dt>
              <dd className="mt-0.5 line-clamp-2 font-medium text-zinc-800">
                {student.presentAddress || "—"}
              </dd>
            </div>
          </dl>

          <div className="my-3 rounded-xl border border-zinc-200/80 bg-[#f8f7f4] py-2.5">
            <CodeBars code={student.studentCode} />
          </div>

          <div className="space-y-1 border-t border-zinc-200 pt-2.5 text-[10px] text-zinc-600">
            <p className="font-medium text-zinc-700">
              {t.modules.idCards.returnNotice}
            </p>
            {school.address && (
              <p className="flex items-center gap-1.5">
                <MapPin className="size-3 shrink-0 text-[#f15a24]" />
                <span className="truncate">{school.address}</span>
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
              {school.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="size-3 shrink-0 text-[#f15a24]" />
                  {school.phone}
                </span>
              )}
              {school.email && (
                <span className="flex items-center gap-1 truncate">
                  <Mail className="size-3 shrink-0 text-[#f15a24]" />
                  {school.email}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="h-2 bg-zinc-900" />
      </div>
    </div>
  );
}
