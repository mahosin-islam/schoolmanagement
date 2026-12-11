"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, IdCard, Loader2, UserPlus } from "lucide-react";
import { PhotoUploadField } from "@/components/shared/photo-upload-field";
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
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { admitStudentAction } from "@/features/students/actions";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type { Gender } from "../../../../prisma/generated/client/client";

interface AdmissionFormProps {
  nextCodePreview: string;
  years: { id: string; name: string; isCurrent: boolean }[];
  classes: { id: string; name: string }[];
}

export function AdmissionForm({
  nextCodePreview,
  years,
  classes,
}: AdmissionFormProps) {
  const router = useRouter();
  const { t } = useLanguage();

  const defaultYearId = years.find((y) => y.isCurrent)?.id ?? years[0]?.id ?? "";
  const defaultClassId = classes[0]?.id ?? "";

  const [fullName, setFullName] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [academicYearId, setAcademicYearId] = useState(defaultYearId);
  const [classId, setClassId] = useState(defaultClassId);
  const [rollNumber, setRollNumber] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [presentAddress, setPresentAddress] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [fatherPhone, setFatherPhone] = useState("");
  const [motherName, setMotherName] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianEmail, setGuardianEmail] = useState("");
  const [guardianRelation, setGuardianRelation] = useState("Father");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdStudent, setCreatedStudent] = useState<{
    id: string;
    studentCode: string;
    rollNumber: number;
  } | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setCreatedStudent(null);
    setSubmitting(true);

    try {
      const res = await admitStudentAction({
        fullName,
        photoUrl: photoUrl || null,
        academicYearId,
        classId,
        rollNumber: rollNumber ? Number(rollNumber) : null,
        gender,
        dateOfBirth,
        bloodGroup,
        presentAddress,
        fatherName,
        fatherPhone,
        motherName,
        guardianName,
        guardianPhone,
        guardianEmail,
        guardianRelation,
      });

      if (!res.success) {
        setErrorMessage(res.error);
        return;
      }

      setCreatedStudent(res.data);
      setFullName("");
      setPhotoUrl("");
      setRollNumber("");
      setDateOfBirth("");
      setBloodGroup("");
      setPresentAddress("");
      setFatherName("");
      setFatherPhone("");
      setMotherName("");
      setGuardianName("");
      setGuardianPhone("");
      setGuardianEmail("");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-foreground">
            {t.modules.students.admitTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.modules.students.admitSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm">
          <span className="text-muted-foreground">
            {t.modules.students.studentId}:
          </span>
          <Badge>{nextCodePreview}</Badge>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p>{errorMessage}</p>
        </div>
      )}

      {createdStudent && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/25 bg-success-soft p-4 text-sm text-success">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="size-4 shrink-0" />
            <p className="font-medium">
              Student admitted! Permanent ID:{" "}
              <strong>{createdStudent.studentCode}</strong> (Roll #
              {createdStudent.rollNumber})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/admin/students/id-cards?student=${createdStudent.id}`}
              className={cn(buttonVariants({ variant: "default", size: "sm" }))}
            >
              <IdCard className="size-3.5" />
              {t.modules.idCards.generateCard}
            </Link>
            <Link
              href={`/admin/students/${createdStudent.id}`}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              View Profile
            </Link>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Student & Enrollment info */}
          <Card className="xl:col-span-7">
            <CardHeader>
              <CardTitle>Student &amp; Class Information</CardTitle>
              <CardDescription>{t.modules.students.nextIdNote}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <PhotoUploadField
                  value={photoUrl}
                  onChange={setPhotoUrl}
                  disabled={submitting}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="st-name">{t.modules.students.fullName} *</Label>
                <Input
                  id="st-name"
                  placeholder="Student full name (Bangla or English)"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="st-year">
                  {t.modules.students.academicYear} *
                </Label>
                <Select
                  id="st-year"
                  value={academicYearId}
                  onChange={(e) => setAcademicYearId(e.target.value)}
                  required
                >
                  {years.map((y) => (
                    <option key={y.id} value={y.id}>
                      {y.name} {y.isCurrent ? `(${t.modules.common.current})` : ""}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="st-class">
                  {t.modules.students.className} *
                </Label>
                <Select
                  id="st-class"
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  required
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="st-roll">
                  {t.modules.students.rollNumber} (auto if blank)
                </Label>
                <Input
                  id="st-roll"
                  type="number"
                  min={1}
                  placeholder="Auto next roll"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="st-gender">{t.modules.students.gender}</Label>
                <Select
                  id="st-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender | "")}
                >
                  <option value="">Select</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="st-dob">{t.modules.students.dateOfBirth}</Label>
                <Input
                  id="st-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="st-blood">{t.modules.students.bloodGroup}</Label>
                <Input
                  id="st-blood"
                  placeholder="e.g. B+"
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="st-address">
                  {t.modules.students.presentAddress}
                </Label>
                <Textarea
                  id="st-address"
                  placeholder="House, road, area..."
                  value={presentAddress}
                  onChange={(e) => setPresentAddress(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Parents & Guardian */}
          <Card className="xl:col-span-5">
            <CardHeader>
              <CardTitle>{t.modules.students.guardianDetails}</CardTitle>
              <CardDescription>
                If the Guardian email matches a registered Guardian account, it
                links automatically.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="st-father">
                    {t.modules.students.fatherName}
                  </Label>
                  <Input
                    id="st-father"
                    value={fatherName}
                    onChange={(e) => {
                      setFatherName(e.target.value);
                      if (!guardianName) setGuardianName(e.target.value);
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="st-father-phone">
                    {t.modules.students.fatherPhone}
                  </Label>
                  <Input
                    id="st-father-phone"
                    value={fatherPhone}
                    onChange={(e) => {
                      setFatherPhone(e.target.value);
                      if (!guardianPhone) setGuardianPhone(e.target.value);
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="st-mother">
                  {t.modules.students.motherName}
                </Label>
                <Input
                  id="st-mother"
                  value={motherName}
                  onChange={(e) => setMotherName(e.target.value)}
                />
              </div>

              <div className="border-t border-border pt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="g-name">
                      {t.modules.students.guardianName} *
                    </Label>
                    <Input
                      id="g-name"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="g-relation">
                      {t.modules.students.guardianRelation}
                    </Label>
                    <Input
                      id="g-relation"
                      value={guardianRelation}
                      onChange={(e) => setGuardianRelation(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="g-phone">
                    {t.modules.students.guardianPhone} *
                  </Label>
                  <Input
                    id="g-phone"
                    placeholder="01XXXXXXXXX"
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="g-email">
                    {t.modules.students.guardianEmail}
                  </Label>
                  <Input
                    id="g-email"
                    type="email"
                    placeholder="guardian@example.com"
                    value={guardianEmail}
                    onChange={(e) => setGuardianEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Link
                  href="/admin/students"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "pill" }),
                  )}
                >
                  {t.modules.common.cancel}
                </Link>
                <Button
                  type="submit"
                  size="pill"
                  disabled={submitting}
                >
                  {submitting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <UserPlus className="size-4" />
                  )}
                  {submitting
                    ? t.modules.students.admitting
                    : t.modules.students.admitButton}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}
