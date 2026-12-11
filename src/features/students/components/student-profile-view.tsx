"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  IdCard,
  Link2,
  Loader2,
  Pencil,
  Save,
  X,
} from "lucide-react";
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
import {
  linkGuardianEmailToStudentAction,
  updateStudentProfileAction,
  updateStudentStatusAction,
} from "@/features/students/actions";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type {
  EnrollmentStatus,
  Gender,
  StudentStatus,
} from "../../../../prisma/generated/client/client";

interface StudentProfileViewProps {
  student: {
    id: string;
    studentCode: string;
    fullName: string;
    photoUrl: string | null;
    status: StudentStatus;
    gender: Gender | null;
    dateOfBirth: Date | null;
    bloodGroup: string | null;
    presentAddress: string | null;
    fatherName: string | null;
    fatherPhone: string | null;
    motherName: string | null;
    admissionDate: Date;
    enrollments: {
      id: string;
      rollNumber: number;
      status: EnrollmentStatus;
      academicYear: { id: string; name: string };
      class: { id: string; name: string };
    }[];
    guardians: {
      id: string;
      relationship: string;
      guardian: {
        fullName: string;
        phone: string;
        email: string | null;
        user: { email: string; name: string } | null;
      };
    }[];
  };
  classes: { id: string; name: string }[];
}

function toDateInputValue(date: Date | null): string {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export function StudentProfileView({
  student,
  classes,
}: StudentProfileViewProps) {
  const router = useRouter();
  const { t, locale } = useLanguage();
  const isBn = locale === "bn";

  const latestEnrollment = student.enrollments[0] ?? null;

  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(student.fullName);
  const [photoUrl, setPhotoUrl] = useState(student.photoUrl ?? "");
  const [gender, setGender] = useState<Gender | "">(student.gender ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(
    toDateInputValue(student.dateOfBirth),
  );
  const [bloodGroup, setBloodGroup] = useState(student.bloodGroup ?? "");
  const [presentAddress, setPresentAddress] = useState(
    student.presentAddress ?? "",
  );
  const [fatherName, setFatherName] = useState(student.fatherName ?? "");
  const [fatherPhone, setFatherPhone] = useState(student.fatherPhone ?? "");
  const [motherName, setMotherName] = useState(student.motherName ?? "");
  const [status, setStatus] = useState<StudentStatus>(student.status);
  const [classId, setClassId] = useState(latestEnrollment?.class.id ?? "");
  const [rollNumber, setRollNumber] = useState(
    latestEnrollment ? String(latestEnrollment.rollNumber) : "",
  );

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [guardianEmail, setGuardianEmail] = useState("");
  const [linking, setLinking] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function resetEditForm() {
    setFullName(student.fullName);
    setPhotoUrl(student.photoUrl ?? "");
    setGender(student.gender ?? "");
    setDateOfBirth(toDateInputValue(student.dateOfBirth));
    setBloodGroup(student.bloodGroup ?? "");
    setPresentAddress(student.presentAddress ?? "");
    setFatherName(student.fatherName ?? "");
    setFatherPhone(student.fatherPhone ?? "");
    setMotherName(student.motherName ?? "");
    setStatus(student.status);
    setClassId(latestEnrollment?.class.id ?? "");
    setRollNumber(latestEnrollment ? String(latestEnrollment.rollNumber) : "");
  }

  async function handleSaveProfile(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setSavingProfile(true);
    try {
      const res = await updateStudentProfileAction({
        studentId: student.id,
        fullName,
        photoUrl: photoUrl || null,
        gender,
        dateOfBirth,
        bloodGroup,
        presentAddress,
        fatherName,
        fatherPhone,
        motherName,
        status,
        enrollmentId: latestEnrollment?.id,
        classId: classId || undefined,
        rollNumber: rollNumber ? Number(rollNumber) : null,
      });

      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setFeedback({
        type: "success",
        text: res.message || "Student profile updated successfully.",
      });
      setIsEditing(false);
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleStatusUpdate(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setSavingStatus(true);
    try {
      const res = await updateStudentStatusAction({
        studentId: student.id,
        status,
      });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setFeedback({ type: "success", text: res.message || "Status updated." });
      router.refresh();
    } finally {
      setSavingStatus(false);
    }
  }

  async function handleLinkGuardian(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setLinking(true);
    try {
      const res = await linkGuardianEmailToStudentAction({
        studentId: student.id,
        guardianEmail,
      });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setGuardianEmail("");
      setFeedback({ type: "success", text: res.message || "Guardian linked." });
      router.refresh();
    } finally {
      setLinking(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Link
            href="/admin/students"
            className={cn(
              buttonVariants({ variant: "outline", size: "icon" }),
              "rounded-full",
            )}
            aria-label="Back to students"
          >
            <ArrowLeft className="size-4" />
          </Link>

          <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary-soft text-lg font-semibold text-primary">
            {student.photoUrl ? (
              <Image
                src={student.photoUrl}
                alt={student.fullName}
                fill
                sizes="56px"
                className="object-cover"
              />
            ) : (
              student.fullName.trim().charAt(0).toUpperCase() || "S"
            )}
          </div>

          <div>
            <h1 className="font-serif text-3xl font-medium text-foreground">
              {student.fullName}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="font-mono font-semibold text-primary">
                {student.studentCode}
              </span>
              <span>•</span>
              <Badge
                variant={student.status === "ACTIVE" ? "success" : "indigo"}
              >
                {student.status}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/admin/students/id-cards?student=${student.id}`}
            className={cn(
              buttonVariants({ variant: "outline", size: "pill" }),
            )}
          >
            <IdCard className="size-4" />
            {t.modules.idCards.generateCard}
          </Link>

          <Button
            type="button"
            variant={isEditing ? "outline" : "default"}
            size="pill"
            onClick={() => {
              if (isEditing) {
                resetEditForm();
                setIsEditing(false);
              } else {
                resetEditForm();
                setIsEditing(true);
              }
            }}
          >
            {isEditing ? (
              <>
                <X className="size-4" />
                {t.modules.common.cancel}
              </>
            ) : (
              <>
                <Pencil className="size-4" />
                {t.modules.students.editProfile}
              </>
            )}
          </Button>
        </div>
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

      {isEditing && (
        <Card className="border-primary/30">
          <CardHeader>
            <CardTitle>{t.modules.students.editProfile}</CardTitle>
            <CardDescription>
              {isBn
                ? `স্থায়ী স্টুডেন্ট আইডি (${student.studentCode}) অপরিবর্তনীয় থাকবে। বাকি সব তথ্য, শ্রেণি, রোল নম্বর ও স্ট্যাটাস আপডেট করা যাবে।`
                : `Permanent Student ID (${student.studentCode}) stays locked. You can update all profile details, current class, roll number, and status.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <PhotoUploadField
                value={photoUrl}
                onChange={setPhotoUrl}
                disabled={savingProfile}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-code">
                    {t.modules.students.studentId}
                  </Label>
                  <Input
                    id="edit-code"
                    value={student.studentCode}
                    disabled
                    className="font-mono font-semibold"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="edit-name">
                    {t.modules.students.fullName} *
                  </Label>
                  <Input
                    id="edit-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                {latestEnrollment && (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-class">
                        {t.modules.students.className} (
                        {latestEnrollment.academicYear.name})
                      </Label>
                      <Select
                        id="edit-class"
                        value={classId}
                        onChange={(e) => setClassId(e.target.value)}
                      >
                        {classes.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="edit-roll">
                        {t.modules.students.rollNumber} (
                        {latestEnrollment.academicYear.name})
                      </Label>
                      <Input
                        id="edit-roll"
                        type="number"
                        min={1}
                        value={rollNumber}
                        onChange={(e) => setRollNumber(e.target.value)}
                        required
                      />
                    </div>
                  </>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="edit-status">
                    {t.modules.common.status}
                  </Label>
                  <Select
                    id="edit-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as StudentStatus)}
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                    <option value="GRADUATED">GRADUATED</option>
                    <option value="TRANSFERRED">TRANSFERRED</option>
                    <option value="WITHDRAWN">WITHDRAWN</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-gender">
                    {t.modules.students.gender}
                  </Label>
                  <Select
                    id="edit-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value as Gender | "")}
                  >
                    <option value="">{isBn ? "নির্বাচন করুন" : "Select"}</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-dob">
                    {t.modules.students.dateOfBirth}
                  </Label>
                  <Input
                    id="edit-dob"
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-blood">
                    {t.modules.students.bloodGroup}
                  </Label>
                  <Input
                    id="edit-blood"
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-father">
                    {t.modules.students.fatherName}
                  </Label>
                  <Input
                    id="edit-father"
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-father-phone">
                    {t.modules.students.fatherPhone}
                  </Label>
                  <Input
                    id="edit-father-phone"
                    value={fatherPhone}
                    onChange={(e) => setFatherPhone(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-mother">
                    {t.modules.students.motherName}
                  </Label>
                  <Input
                    id="edit-mother"
                    value={motherName}
                    onChange={(e) => setMotherName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                  <Label htmlFor="edit-address">
                    {t.modules.students.presentAddress}
                  </Label>
                  <Textarea
                    id="edit-address"
                    value={presentAddress}
                    onChange={(e) => setPresentAddress(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="pill"
                  disabled={savingProfile}
                  onClick={() => {
                    resetEditForm();
                    setIsEditing(false);
                  }}
                >
                  {t.modules.common.cancel}
                </Button>
                <Button type="submit" size="pill" disabled={savingProfile}>
                  {savingProfile ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Save className="size-4" />
                  )}
                  {savingProfile ? t.modules.common.saving : t.modules.common.save}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Enrollment history + Personal details */}
        <div className="space-y-6 xl:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle>{t.modules.students.enrollmentHistory}</CardTitle>
              <CardDescription>
                Permanent ID ({student.studentCode}) remains identical across
                all academic years and promotions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                      <th className="pb-3 pr-4 font-medium">
                        {t.modules.students.academicYear}
                      </th>
                      <th className="pb-3 pr-4 font-medium">
                        {t.modules.students.className}
                      </th>
                      <th className="pb-3 pr-4 font-medium">
                        {t.modules.students.rollNumber}
                      </th>
                      <th className="pb-3 font-medium">
                        {t.modules.common.status}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {student.enrollments.map((enrollment) => (
                      <tr key={enrollment.id}>
                        <td className="py-3 pr-4 font-semibold text-foreground">
                          {enrollment.academicYear.name}
                        </td>
                        <td className="py-3 pr-4 text-foreground">
                          {enrollment.class.name}
                        </td>
                        <td className="py-3 pr-4 text-muted-foreground">
                          #{enrollment.rollNumber}
                        </td>
                        <td className="py-3">
                          <Badge
                            variant={
                              enrollment.status === "ACTIVE"
                                ? "success"
                                : "secondary"
                            }
                          >
                            {enrollment.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.modules.students.profileTitle}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">
                  {t.modules.students.gender}
                </p>
                <p className="font-medium text-foreground">
                  {student.gender || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  {t.modules.students.dateOfBirth}
                </p>
                <p className="font-medium text-foreground">
                  {student.dateOfBirth
                    ? new Date(student.dateOfBirth).toLocaleDateString()
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  {t.modules.students.bloodGroup}
                </p>
                <p className="font-medium text-foreground">
                  {student.bloodGroup || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  {t.modules.students.fatherPhone}
                </p>
                <p className="font-medium text-foreground">
                  {student.fatherPhone || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  {t.modules.students.fatherName}
                </p>
                <p className="font-medium text-foreground">
                  {student.fatherName || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  {t.modules.students.motherName}
                </p>
                <p className="font-medium text-foreground">
                  {student.motherName || "—"}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-muted-foreground">
                  {t.modules.students.presentAddress}
                </p>
                <p className="font-medium text-foreground">
                  {student.presentAddress || "—"}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Status & Guardians */}
        <div className="space-y-6 xl:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>{t.modules.students.updateStatus}</CardTitle>
              <CardDescription>
                Records are never deleted—set Graduated or Transferred to
                preserve full history.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleStatusUpdate} className="space-y-3">
                <Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as StudentStatus)}
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="GRADUATED">GRADUATED</option>
                  <option value="TRANSFERRED">TRANSFERRED</option>
                  <option value="INACTIVE">INACTIVE</option>
                  <option value="WITHDRAWN">WITHDRAWN</option>
                </Select>
                <Button
                  type="submit"
                  className="w-full rounded-full"
                  disabled={savingStatus}
                >
                  {savingStatus && <Loader2 className="size-4 animate-spin" />}
                  {savingStatus ? t.modules.common.saving : t.modules.common.save}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.modules.students.guardianDetails}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2.5 text-sm">
                {student.guardians.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-border bg-surface/60 p-3"
                  >
                    <p className="font-semibold text-foreground">
                      {item.guardian.fullName}{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        ({item.relationship})
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.guardian.phone}
                    </p>
                    {item.guardian.user ? (
                      <Badge variant="success" className="mt-2">
                        Portal Linked: {item.guardian.user.email}
                      </Badge>
                    ) : item.guardian.email ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Email: {item.guardian.email} (waiting for Guardian
                        registration)
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>

              <form
                onSubmit={handleLinkGuardian}
                className="space-y-2 border-t border-border pt-4"
              >
                <p className="text-xs font-medium text-foreground">
                  {t.modules.students.linkGuardian}
                </p>
                <Input
                  type="email"
                  placeholder="Registered guardian email"
                  value={guardianEmail}
                  onChange={(e) => setGuardianEmail(e.target.value)}
                  required
                />
                <Button
                  type="submit"
                  variant="outline"
                  className="w-full rounded-full"
                  disabled={linking}
                >
                  {linking ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Link2 className="size-4" />
                  )}
                  {t.modules.students.linkGuardian}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
