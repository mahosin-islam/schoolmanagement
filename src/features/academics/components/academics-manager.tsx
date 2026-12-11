"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Trash2,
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
import {
  assignSubjectToClassAction,
  createAcademicYearAction,
  createAndAssignSubjectAction,
  createClassAction,
  removeSubjectFromClassAction,
  setCurrentAcademicYearAction,
  updateClassAction,
  updateClassSubjectMarksAction,
} from "@/features/academics/actions";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

interface ClassSubjectItem {
  id: string;
  subjectId: string;
  fullMarks: number;
  passMarks: number;
  subject: {
    id: string;
    name: string;
    code: string;
  };
}

interface ClassItem {
  id: string;
  name: string;
  code: string;
  displayOrder: number;
  _count: { enrollments: number; subjects: number };
  subjects: ClassSubjectItem[];
}

interface AcademicsManagerProps {
  years: {
    id: string;
    name: string;
    isCurrent: boolean;
    _count: { enrollments: number };
  }[];
  classes: ClassItem[];
  subjects: {
    id: string;
    name: string;
    code: string;
  }[];
}

function SubjectMarksRow({
  item,
  busyKey,
  onSaveMarks,
  onRemove,
}: {
  item: ClassSubjectItem;
  busyKey: string | null;
  onSaveMarks: (id: string, fullMarks: number, passMarks: number) => void;
  onRemove: (id: string) => void;
}) {
  const [fullMarks, setFullMarks] = useState(String(item.fullMarks));
  const [passMarks, setPassMarks] = useState(String(item.passMarks));

  const isDirty =
    Number(fullMarks) !== item.fullMarks ||
    Number(passMarks) !== item.passMarks;

  const isSaving = busyKey === `save-${item.id}`;
  const isRemoving = busyKey === `remove-${item.id}`;

  return (
    <tr className="hover:bg-surface/60">
      <td className="py-3 pr-4">
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground">
            {item.subject.name}
          </span>
          <Badge variant="indigo">{item.subject.code}</Badge>
        </div>
      </td>
      <td className="py-3 pr-3">
        <Input
          type="number"
          min={1}
          max={500}
          value={fullMarks}
          onChange={(e) => setFullMarks(e.target.value)}
          className="h-9 w-24"
          aria-label={`Full marks for ${item.subject.name}`}
        />
      </td>
      <td className="py-3 pr-3">
        <Input
          type="number"
          min={0}
          max={500}
          value={passMarks}
          onChange={(e) => setPassMarks(e.target.value)}
          className="h-9 w-24"
          aria-label={`Pass marks for ${item.subject.name}`}
        />
      </td>
      <td className="py-3 text-right">
        <div className="inline-flex items-center justify-end gap-1.5">
          {isDirty && (
            <Button
              type="button"
              size="sm"
              disabled={isSaving}
              onClick={() =>
                onSaveMarks(item.id, Number(fullMarks), Number(passMarks))
              }
            >
              {isSaving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              Save
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isRemoving}
            onClick={() => onRemove(item.id)}
            title="Remove subject from this class"
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            {isRemoving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Trash2 className="size-4" />
            )}
          </Button>
        </div>
      </td>
    </tr>
  );
}

export function AcademicsManager({
  years,
  classes,
  subjects,
}: AcademicsManagerProps) {
  const router = useRouter();
  const { locale, t } = useLanguage();
  const isBn = locale === "bn";

  const [selectedClassId, setSelectedClassId] = useState<string>(
    classes[0]?.id ?? "",
  );
  const [showAddYear, setShowAddYear] = useState(false);
  const [yearName, setYearName] = useState("");

  const [showAddClass, setShowAddClass] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [newClassCode, setNewClassCode] = useState("");

  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [editClassName, setEditClassName] = useState("");
  const [editClassCode, setEditClassCode] = useState("");

  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectCode, setNewSubjectCode] = useState("");
  const [newFullMarks, setNewFullMarks] = useState("100");
  const [newPassMarks, setNewPassMarks] = useState("33");

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) ?? classes[0] ?? null,
    [classes, selectedClassId],
  );

  const unassignedSubjects = useMemo(() => {
    if (!selectedClass) return [];
    const assignedIds = new Set(selectedClass.subjects.map((s) => s.subjectId));
    return subjects.filter((s) => !assignedIds.has(s.id));
  }, [selectedClass, subjects]);

  const currentYear = years.find((y) => y.isCurrent) ?? years[0];

  async function handleAddYear(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setBusyKey("year");
    try {
      const res = await createAcademicYearAction({ name: yearName });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setYearName("");
      setShowAddYear(false);
      setFeedback({ type: "success", text: res.message || "Year added." });
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSetCurrentYear(id: string) {
    setFeedback(null);
    setBusyKey(`current-${id}`);
    try {
      const res = await setCurrentAcademicYearAction(id);
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setFeedback({
        type: "success",
        text: res.message || "Active academic year updated.",
      });
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleAddClass(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setBusyKey("add-class");
    try {
      const res = await createClassAction({
        name: newClassName,
        code: newClassCode,
      });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setNewClassName("");
      setNewClassCode("");
      setShowAddClass(false);
      setSelectedClassId(res.data.id);
      setFeedback({ type: "success", text: res.message || "Class added." });
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  function startEditClass(cls: ClassItem) {
    setEditingClassId(cls.id);
    setEditClassName(cls.name);
    setEditClassCode(cls.code);
  }

  async function handleSaveClassEdit(event: FormEvent) {
    event.preventDefault();
    if (!editingClassId) return;
    setFeedback(null);
    setBusyKey("edit-class");
    try {
      const res = await updateClassAction({
        classId: editingClassId,
        name: editClassName,
        code: editClassCode,
      });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setEditingClassId(null);
      setFeedback({ type: "success", text: res.message || "Class updated." });
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleQuickAssignSubject(subjectId: string) {
    if (!selectedClass) return;
    setFeedback(null);
    setBusyKey(`assign-${subjectId}`);
    try {
      const res = await assignSubjectToClassAction({
        classId: selectedClass.id,
        subjectId,
        fullMarks: 100,
        passMarks: 33,
      });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setFeedback({
        type: "success",
        text: res.message || "Subject assigned.",
      });
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCreateAndAssignSubject(event: FormEvent) {
    event.preventDefault();
    if (!selectedClass) return;
    setFeedback(null);
    setBusyKey("create-subject");
    try {
      const res = await createAndAssignSubjectAction({
        classId: selectedClass.id,
        name: newSubjectName,
        code: newSubjectCode,
        fullMarks: Number(newFullMarks),
        passMarks: Number(newPassMarks),
      });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setNewSubjectName("");
      setNewSubjectCode("");
      setNewFullMarks("100");
      setNewPassMarks("33");
      setFeedback({
        type: "success",
        text: res.message || "Subject added to class.",
      });
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSaveSubjectMarks(
    classSubjectId: string,
    fullMarks: number,
    passMarks: number,
  ) {
    setFeedback(null);
    setBusyKey(`save-${classSubjectId}`);
    try {
      const res = await updateClassSubjectMarksAction({
        classSubjectId,
        fullMarks,
        passMarks,
      });
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setFeedback({ type: "success", text: res.message || "Marks saved." });
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRemoveSubject(classSubjectId: string) {
    setFeedback(null);
    setBusyKey(`remove-${classSubjectId}`);
    try {
      const res = await removeSubjectFromClassAction(classSubjectId);
      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setFeedback({
        type: "success",
        text: res.message || "Subject removed from class.",
      });
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium text-foreground">
          {t.modules.academics.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isBn
            ? "বাম পাশ থেকে যেকোনো শ্রেণি সিলেক্ট করে ওই শ্রেণির বিষয় ও পূর্ণমান/পাস নম্বর নির্ধারণ করুন। শিক্ষকরা ঠিক এই বিষয়গুলোতে পরীক্ষার নম্বর এন্ট্রি করতে পারবেন।"
            : "Select any class on the left to configure its subjects, full marks, and pass marks. Office Staff will enter exam marks for these exact class subjects."}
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

      {/* Compact Once-a-Year Academic Session Bar */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Calendar className="size-4.5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">
                {isBn ? "চলমান শিক্ষাবর্ষ:" : "Active Academic Year:"}{" "}
                <span className="text-primary">{currentYear?.name}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                {isBn
                  ? "নতুন ভর্তি ও পরীক্ষার ডিফল্ট শিক্ষাবর্ষ (বছরে একবার পরিবর্তন করলেই যথেষ্ট)।"
                  : "Default year for new admissions and exams (only needs changing once a year)."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {years.map((year) => (
              <button
                key={year.id}
                type="button"
                disabled={year.isCurrent || busyKey === `current-${year.id}`}
                onClick={() => handleSetCurrentYear(year.id)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:cursor-default",
                  year.isCurrent
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-foreground hover:border-primary/50 hover:bg-primary-soft/50",
                )}
              >
                {year.name}
                {year.isCurrent
                  ? isBn
                    ? " (চলমান)"
                    : " (Active)"
                  : ""}
              </button>
            ))}

            {showAddYear ? (
              <form onSubmit={handleAddYear} className="flex items-center gap-1.5">
                <Input
                  placeholder="2028"
                  value={yearName}
                  onChange={(e) => setYearName(e.target.value)}
                  className="h-8 w-24 text-xs"
                  required
                />
                <Button
                  type="submit"
                  size="sm"
                  className="h-8"
                  disabled={busyKey === "year"}
                >
                  {busyKey === "year" ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    t.modules.common.save
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2"
                  onClick={() => setShowAddYear(false)}
                >
                  <X className="size-3.5" />
                </Button>
              </form>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 rounded-full"
                onClick={() => setShowAddYear(true)}
              >
                <Plus className="size-3.5" />
                {isBn ? "নতুন বছর" : "Add Year"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Main 2-Column Workspace: Left Classes -> Right Class Subjects */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Class Selector */}
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <div>
              <CardTitle>{t.modules.academics.classesTitle}</CardTitle>
              <CardDescription>
                {isBn
                  ? "সাবজেক্ট সেট করতে ক্লাসে ক্লিক করুন"
                  : "Click a class to manage its subjects"}
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => setShowAddClass((prev) => !prev)}
            >
              <Plus className="size-3.5" />
              {isBn ? "ক্লাস" : "Class"}
            </Button>
          </CardHeader>

          <CardContent className="space-y-3">
            {showAddClass && (
              <form
                onSubmit={handleAddClass}
                className="space-y-2.5 rounded-xl border border-border bg-surface/70 p-3"
              >
                <p className="text-xs font-semibold text-foreground">
                  {isBn ? "নতুন ক্লাস যোগ করুন" : "Add New Class"}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <Input
                    placeholder="Class 6"
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    className="col-span-2 h-9 text-xs"
                    required
                  />
                  <Input
                    placeholder="C6"
                    value={newClassCode}
                    onChange={(e) => setNewClassCode(e.target.value)}
                    className="h-9 text-xs"
                    required
                  />
                </div>
                <div className="flex justify-end gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAddClass(false)}
                  >
                    {t.modules.common.cancel}
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={busyKey === "add-class"}
                  >
                    {busyKey === "add-class" && (
                      <Loader2 className="size-3.5 animate-spin" />
                    )}
                    {t.modules.common.create}
                  </Button>
                </div>
              </form>
            )}

            <ul className="space-y-2">
              {classes.map((cls) => {
                const isSelected = selectedClass?.id === cls.id;
                const isEditing = editingClassId === cls.id;

                if (isEditing) {
                  return (
                    <li
                      key={cls.id}
                      className="rounded-xl border border-primary bg-primary-soft/30 p-3"
                    >
                      <form onSubmit={handleSaveClassEdit} className="space-y-2">
                        <div className="grid grid-cols-3 gap-2">
                          <Input
                            value={editClassName}
                            onChange={(e) => setEditClassName(e.target.value)}
                            className="col-span-2 h-9 text-xs"
                            required
                          />
                          <Input
                            value={editClassCode}
                            onChange={(e) => setEditClassCode(e.target.value)}
                            className="h-9 text-xs"
                            required
                          />
                        </div>
                        <div className="flex justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingClassId(null)}
                          >
                            {t.modules.common.cancel}
                          </Button>
                          <Button
                            type="submit"
                            size="sm"
                            disabled={busyKey === "edit-class"}
                          >
                            {t.modules.common.save}
                          </Button>
                        </div>
                      </form>
                    </li>
                  );
                }

                return (
                  <li key={cls.id}>
                    <div
                      className={cn(
                        "flex items-center justify-between rounded-xl border px-3.5 py-3 transition-colors",
                        isSelected
                          ? "border-primary bg-primary-soft/60"
                          : "border-border bg-surface/50 hover:border-primary/40 hover:bg-surface",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedClassId(cls.id)}
                        className="flex flex-1 items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-foreground">
                              {cls.name}
                            </span>
                            <Badge variant="secondary">{cls.code}</Badge>
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {cls._count.subjects}{" "}
                            {isBn ? "টি বিষয়" : "subjects"} •{" "}
                            {cls._count.enrollments}{" "}
                            {isBn ? "জন শিক্ষার্থী" : "students"}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => startEditClass(cls)}
                        title="Rename class"
                        aria-label={`Edit ${cls.name}`}
                        className="ml-2 inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-background hover:text-foreground cursor-pointer"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        {/* Right: Selected Class Subject Manager */}
        <div className="space-y-6 lg:col-span-8">
          {selectedClass ? (
            <>
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
                        <BookOpen className="size-4.5" />
                      </span>
                      <div>
                        <CardTitle>
                          {isBn
                            ? `${selectedClass.name}-এর বিষয়সমূহ`
                            : `Subjects for ${selectedClass.name}`}
                        </CardTitle>
                        <CardDescription>
                          {isBn
                            ? `পরীক্ষায় শিক্ষকরা ${selectedClass.name}-এর শিক্ষার্থীদের জন্য নিচের বিষয়গুলোতে নম্বর এন্ট্রি করবেন।`
                            : `Office Staff will enter exam marks for these subjects for ${selectedClass.name} students.`}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant="indigo">
                      {selectedClass.subjects.length}{" "}
                      {isBn ? "টি বিষয়" : "Subjects"}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-5">
                  {/* Assigned subjects list with editable marks */}
                  {selectedClass.subjects.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border bg-surface/50 px-4 py-8 text-center text-sm text-muted-foreground">
                      {isBn
                        ? `${selectedClass.name}-এ এখনো কোনো বিষয় যুক্ত করা হয়নি। নিচে থেকে ক্লিক করে বিষয় যোগ করুন।`
                        : `No subjects assigned to ${selectedClass.name} yet. Add subjects below.`}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                            <th className="pb-3 pr-4 font-medium">
                              {isBn ? "বিষয়" : "Subject"}
                            </th>
                            <th className="pb-3 pr-3 font-medium">
                              {isBn ? "পূর্ণমান" : "Full Marks"}
                            </th>
                            <th className="pb-3 pr-3 font-medium">
                              {isBn ? "পাস নম্বর" : "Pass Marks"}
                            </th>
                            <th className="pb-3 text-right font-medium">
                              {t.modules.common.actions}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/70">
                          {selectedClass.subjects.map((item) => (
                            <SubjectMarksRow
                              key={`${item.id}-${item.fullMarks}-${item.passMarks}`}
                              item={item}
                              busyKey={busyKey}
                              onSaveMarks={handleSaveSubjectMarks}
                              onRemove={handleRemoveSubject}
                            />
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Quick one-click assign from existing subjects */}
                  {unassignedSubjects.length > 0 && (
                    <div className="border-t border-border pt-4">
                      <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {isBn
                          ? `${selectedClass.name}-এ দ্রুত বিষয় যোগ করুন (এক ক্লিকে)`
                          : `Quick-add existing subjects to ${selectedClass.name}`}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {unassignedSubjects.map((subject) => {
                          const isBusy = busyKey === `assign-${subject.id}`;
                          return (
                            <Button
                              key={subject.id}
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              onClick={() =>
                                handleQuickAssignSubject(subject.id)
                              }
                              className="rounded-full"
                            >
                              {isBusy ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <Plus className="size-3.5 text-primary" />
                              )}
                              {subject.name}
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Create & assign a brand-new custom subject directly to this class */}
                  <div className="border-t border-border pt-4">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {isBn
                        ? `নতুন বিষয় তৈরি করে ${selectedClass.name}-এ যোগ করুন`
                        : `Create & add a new subject to ${selectedClass.name}`}
                    </p>
                    <form
                      onSubmit={handleCreateAndAssignSubject}
                      className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
                    >
                      <div className="space-y-1 sm:col-span-4">
                        <Label htmlFor="new-subj-name" className="text-xs">
                          {isBn ? "বিষয়ের নাম" : "Subject Name"}
                        </Label>
                        <Input
                          id="new-subj-name"
                          placeholder="e.g. Drawing / ICT"
                          value={newSubjectName}
                          onChange={(e) => setNewSubjectName(e.target.value)}
                          required
                        />
                      </div>

                      <div className="space-y-1 sm:col-span-2">
                        <Label htmlFor="new-subj-code" className="text-xs">
                          {isBn ? "কোড" : "Code"}
                        </Label>
                        <Input
                          id="new-subj-code"
                          placeholder="ICT"
                          value={newSubjectCode}
                          onChange={(e) => setNewSubjectCode(e.target.value)}
                          required
                        />
                      </div>

                      <div className="space-y-1 sm:col-span-2">
                        <Label htmlFor="new-subj-full" className="text-xs">
                          {isBn ? "পূর্ণমান" : "Full Marks"}
                        </Label>
                        <Input
                          id="new-subj-full"
                          type="number"
                          min={1}
                          value={newFullMarks}
                          onChange={(e) => setNewFullMarks(e.target.value)}
                          required
                        />
                      </div>

                      <div className="space-y-1 sm:col-span-2">
                        <Label htmlFor="new-subj-pass" className="text-xs">
                          {isBn ? "পাস" : "Pass"}
                        </Label>
                        <Input
                          id="new-subj-pass"
                          type="number"
                          min={0}
                          value={newPassMarks}
                          onChange={(e) => setNewPassMarks(e.target.value)}
                          required
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <Button
                          type="submit"
                          className="w-full rounded-full"
                          disabled={busyKey === "create-subject"}
                        >
                          {busyKey === "create-subject" ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <Plus className="size-4" />
                          )}
                          {isBn ? "যোগ করুন" : "Add"}
                        </Button>
                      </div>
                    </form>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
