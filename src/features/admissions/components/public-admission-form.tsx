"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Send,
  ShieldCheck,
} from "lucide-react";
import { PhotoUploadField } from "@/components/shared/photo-upload-field";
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
import { Textarea } from "@/components/ui/textarea";
import { submitPublicAdmissionAction } from "@/features/admissions/actions";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type { Gender } from "../../../../prisma/generated/client/client";

function isValidPhone(phone: string): boolean {
  const cleaned = phone.trim().replace(/[\s-]/g, "");
  return /^\+?[0-9]{10,15}$/.test(cleaned);
}

interface PublicAdmissionFormProps {
  years: { id: string; name: string; isCurrent: boolean }[];
  classes: { id: string; name: string }[];
}

export function PublicAdmissionForm({
  years,
  classes,
}: PublicAdmissionFormProps) {
  const { t, locale } = useLanguage();
  const isBn = locale === "bn";

  const defaultYearId = years.find((y) => y.isCurrent)?.id ?? years[0]?.id ?? "";
  const defaultClassId = classes[0]?.id ?? "";

  const [fullName, setFullName] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [academicYearId, setAcademicYearId] = useState(defaultYearId);
  const [classId, setClassId] = useState(defaultClassId);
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
  // Hidden honeypot anti-bot field
  const [website, setWebsite] = useState("");

  const guardianPhoneRef = useRef<HTMLInputElement | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submittedApp, setSubmittedApp] = useState<{
    applicationNo: string;
    fullName: string;
  } | null>(null);

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage(null);

    const nextFieldErrors: Record<string, string> = {};
    if (fullName.trim().length < 2) {
      nextFieldErrors.fullName = isBn
        ? "শিক্ষার্থীর পূর্ণ নাম দিন।"
        : "Student full name is required.";
    }
    if (guardianName.trim().length < 2) {
      nextFieldErrors.guardianName = isBn
        ? "অভিভাবকের নাম দিন।"
        : "Guardian name is required.";
    }
    if (!isValidPhone(guardianPhone)) {
      nextFieldErrors.guardianPhone = isBn
        ? "সঠিক মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX)।"
        : "Please enter a valid phone number (e.g. 01XXXXXXXXX).";
    }
    if (
      guardianEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guardianEmail.trim())
    ) {
      nextFieldErrors.guardianEmail = isBn
        ? "সঠিক ইমেইল অ্যাড্রেস দিন।"
        : "Please enter a valid email address.";
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      if (nextFieldErrors.guardianPhone) {
        guardianPhoneRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await submitPublicAdmissionAction({
        fullName,
        photoUrl: photoUrl || null,
        academicYearId,
        classId,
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
        website,
      });

      if (!res.success) {
        if (res.fieldErrors && Object.keys(res.fieldErrors).length > 0) {
          const localizedErrors: Record<string, string> = {
            ...res.fieldErrors,
          };
          if (localizedErrors.guardianPhone && isBn) {
            localizedErrors.guardianPhone =
              "সঠিক মোবাইল নম্বর দিন (যেমন: 01XXXXXXXXX)।";
          }
          setFieldErrors(localizedErrors);
          if (localizedErrors.guardianPhone) {
            guardianPhoneRef.current?.focus();
          }
          return;
        }
        setErrorMessage(res.error);
        return;
      }

      setSubmittedApp({
        applicationNo: res.data.applicationNo,
        fullName: fullName.trim(),
      });
      setFullName("");
      setPhotoUrl("");
      setGender("");
      setDateOfBirth("");
      setBloodGroup("");
      setPresentAddress("");
      setFatherName("");
      setFatherPhone("");
      setMotherName("");
      setGuardianName("");
      setGuardianPhone("");
      setGuardianEmail("");
      setGuardianRelation("Father");
      setFieldErrors({});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="w-full px-4 py-10 sm:px-6 sm:py-14 lg:px-10 xl:px-14">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="max-w-3xl space-y-2">
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {t.pages.admissions.title}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t.pages.admissions.description}
          </p>
        </div>

        {submittedApp ? (
          <Card className="border-success/30 bg-success-soft/40">
            <CardContent className="space-y-5 p-6 sm:p-8">
              <div className="flex flex-wrap items-start gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-success/15 text-success">
                  <CheckCircle2 className="size-6" />
                </span>
                <div className="space-y-1.5">
                  <h2 className="font-serif text-2xl font-medium text-foreground">
                    {isBn
                      ? "ভর্তি আবেদন সফলভাবে জমা হয়েছে!"
                      : "Admission Application Submitted!"}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {isBn
                      ? `${submittedApp.fullName}-এর আবেদনটি স্কুল অ্যাডমিনের অনুমোদনের জন্য অপেক্ষমাণ রয়েছে। অনুমোদন সম্পন্ন হলে স্থায়ী স্টুডেন্ট আইডি ও রোল নম্বর নির্ধারণ করা হবে।`
                      : `The application for ${submittedApp.fullName} is now pending review by the School Administrator. A permanent Student ID and Roll Number will be assigned once approved.`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-background px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="text-sm text-muted-foreground">
                    {t.modules.admissions.applicationNo}:
                  </span>
                  <Badge className="font-mono text-sm">
                    {submittedApp.applicationNo}
                  </Badge>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="pill"
                  onClick={() => setSubmittedApp(null)}
                >
                  {isBn
                    ? "আরেকটি আবেদন জমা দিন"
                    : "Submit Another Application"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Honeypot input hidden from human users */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="pub-website">Website</label>
              <input
                id="pub-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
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

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <Card className="xl:col-span-7">
                <CardHeader>
                  <CardTitle>
                    {isBn
                      ? "শিক্ষার্থী ও শ্রেণির তথ্য"
                      : "Student & Class Information"}
                  </CardTitle>
                  <CardDescription>
                    {isBn
                      ? "রোল নম্বর ও স্থায়ী স্টুডেন্ট আইডি অ্যাডমিন অনুমোদনের পর স্বয়ংক্রিয়ভাবে তৈরি হবে।"
                      : "Roll number and permanent Student ID will be assigned by the school after verification."}
                  </CardDescription>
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
                    <Label htmlFor="pub-st-name">
                      {t.modules.students.fullName} *
                    </Label>
                    <Input
                      id="pub-st-name"
                      placeholder={
                        isBn
                          ? "শিক্ষার্থীর পূর্ণ নাম (বাংলা বা ইংরেজি)"
                          : "Student full name (Bangla or English)"
                      }
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        clearFieldError("fullName");
                      }}
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      className={cn(
                        fieldErrors.fullName &&
                          "border-destructive focus-visible:ring-destructive/20",
                      )}
                      required
                    />
                    {fieldErrors.fullName && (
                      <p role="alert" className="text-xs font-medium text-destructive">
                        {fieldErrors.fullName}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pub-st-year">
                      {t.modules.students.academicYear} *
                    </Label>
                    <Select
                      id="pub-st-year"
                      value={academicYearId}
                      onChange={(e) => setAcademicYearId(e.target.value)}
                      required
                    >
                      {years.map((y) => (
                        <option key={y.id} value={y.id}>
                          {y.name}{" "}
                          {y.isCurrent ? `(${t.modules.common.current})` : ""}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pub-st-class">
                      {t.modules.students.className} *
                    </Label>
                    <Select
                      id="pub-st-class"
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
                    <Label htmlFor="pub-st-gender">
                      {t.modules.students.gender}
                    </Label>
                    <Select
                      id="pub-st-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value as Gender | "")}
                    >
                      <option value="">{isBn ? "নির্বাচন করুন" : "Select"}</option>
                      <option value="MALE">{isBn ? "ছাত্র (Male)" : "Male"}</option>
                      <option value="FEMALE">
                        {isBn ? "ছাত্রী (Female)" : "Female"}
                      </option>
                      <option value="OTHER">{isBn ? "অন্যান্য" : "Other"}</option>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pub-st-dob">
                      {t.modules.students.dateOfBirth}
                    </Label>
                    <Input
                      id="pub-st-dob"
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="pub-st-blood">
                      {t.modules.students.bloodGroup}
                    </Label>
                    <Input
                      id="pub-st-blood"
                      placeholder="e.g. B+, O+, A+"
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="pub-st-address">
                      {t.modules.students.presentAddress}
                    </Label>
                    <Textarea
                      id="pub-st-address"
                      placeholder={
                        isBn
                          ? "বাসা, রোড, গ্রাম/এলাকা..."
                          : "House, road, area..."
                      }
                      value={presentAddress}
                      onChange={(e) => setPresentAddress(e.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card className="xl:col-span-5">
                <CardHeader>
                  <CardTitle>{t.modules.students.guardianDetails}</CardTitle>
                  <CardDescription>
                    {isBn
                      ? "যোগাযোগের জন্য অভিভাবকের সচল মোবাইল নম্বর অবশ্যই দিন। ইমেইল ঐচ্ছিক।"
                      : "Provide an active guardian phone number for verification. Email is optional."}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="pub-father">
                        {t.modules.students.fatherName}
                      </Label>
                      <Input
                        id="pub-father"
                        value={fatherName}
                        onChange={(e) => {
                          setFatherName(e.target.value);
                          if (!guardianName) setGuardianName(e.target.value);
                        }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="pub-father-phone">
                        {t.modules.students.fatherPhone}
                      </Label>
                      <Input
                        id="pub-father-phone"
                        placeholder="01XXXXXXXXX"
                        value={fatherPhone}
                        onChange={(e) => {
                          setFatherPhone(e.target.value);
                          if (!guardianPhone) {
                            setGuardianPhone(e.target.value);
                            clearFieldError("guardianPhone");
                          }
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pub-mother">
                      {t.modules.students.motherName}
                    </Label>
                    <Input
                      id="pub-mother"
                      value={motherName}
                      onChange={(e) => setMotherName(e.target.value)}
                    />
                  </div>

                  <div className="space-y-4 border-t border-border pt-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="pub-g-name">
                          {t.modules.students.guardianName} *
                        </Label>
                        <Input
                          id="pub-g-name"
                          value={guardianName}
                          onChange={(e) => {
                            setGuardianName(e.target.value);
                            clearFieldError("guardianName");
                          }}
                          aria-invalid={Boolean(fieldErrors.guardianName)}
                          className={cn(
                            fieldErrors.guardianName &&
                              "border-destructive focus-visible:ring-destructive/20",
                          )}
                          required
                        />
                        {fieldErrors.guardianName && (
                          <p
                            role="alert"
                            className="text-xs font-medium text-destructive"
                          >
                            {fieldErrors.guardianName}
                          </p>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="pub-g-relation">
                          {t.modules.students.guardianRelation}
                        </Label>
                        <Input
                          id="pub-g-relation"
                          value={guardianRelation}
                          onChange={(e) => setGuardianRelation(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="pub-g-phone">
                        {t.modules.students.guardianPhone} *
                      </Label>
                      <Input
                        ref={guardianPhoneRef}
                        id="pub-g-phone"
                        type="tel"
                        placeholder="01XXXXXXXXX"
                        value={guardianPhone}
                        onChange={(e) => {
                          setGuardianPhone(e.target.value);
                          clearFieldError("guardianPhone");
                        }}
                        aria-invalid={Boolean(fieldErrors.guardianPhone)}
                        className={cn(
                          fieldErrors.guardianPhone &&
                            "border-destructive focus-visible:ring-destructive/20",
                        )}
                        required
                      />
                      {fieldErrors.guardianPhone && (
                        <p
                          role="alert"
                          className="text-xs font-medium text-destructive"
                        >
                          {fieldErrors.guardianPhone}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="pub-g-email">
                        {t.modules.students.guardianEmail}
                      </Label>
                      <Input
                        id="pub-g-email"
                        type="email"
                        placeholder="guardian@example.com"
                        value={guardianEmail}
                        onChange={(e) => {
                          setGuardianEmail(e.target.value);
                          clearFieldError("guardianEmail");
                        }}
                        aria-invalid={Boolean(fieldErrors.guardianEmail)}
                        className={cn(
                          fieldErrors.guardianEmail &&
                            "border-destructive focus-visible:ring-destructive/20",
                        )}
                      />
                      {fieldErrors.guardianEmail && (
                        <p
                          role="alert"
                          className="text-xs font-medium text-destructive"
                        >
                          {fieldErrors.guardianEmail}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface/60 p-3 text-xs text-muted-foreground">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                    <p>
                      {isBn
                        ? "আপনি যদি একই ইমেইল দিয়ে অভিভাবক অ্যাকাউন্ট তৈরি করেন, তবে ভর্তি অনুমোদনের পর সন্তানের তথ্য আপনার পোর্টালে স্বয়ংক্রিয়ভাবে যুক্ত হবে।"
                        : "If you register a Guardian account with the same email, your child's profile will automatically link to your portal once approved."}
                    </p>
                  </div>

                  <Button
                    type="submit"
                    size="pill"
                    disabled={submitting}
                    className="w-full"
                  >
                    {submitting ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Send className="size-4" />
                    )}
                    {submitting
                      ? t.modules.admissions.submittingApplication
                      : t.modules.admissions.submitApplication}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
