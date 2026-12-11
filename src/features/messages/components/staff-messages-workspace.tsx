"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Inbox,
  Loader2,
  Mail,
  Reply,
  Search,
  Send,
  User,
  Users,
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
import {
  markAllMessagesReadAction,
  markMessageReadAction,
  sendStaffMessageAction,
} from "@/features/messages/actions";
import type { StaffMessageRecipientOption } from "@/features/messages/queries";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type { MessageTargetScope } from "../../../../prisma/generated/client/client";

interface StaffInboxItem {
  recipientId: string;
  messageId: string;
  subject: string;
  body: string;
  isUrgent: boolean;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  student: {
    id: string;
    studentCode: string;
    fullName: string;
    className: string;
  } | null;
  replies: {
    id: string;
    senderName: string;
    subject: string;
    body: string;
    createdAt: string;
  }[];
}

interface StaffSentItem {
  id: string;
  targetScope: MessageTargetScope;
  targetLabel: string;
  subject: string;
  body: string;
  isUrgent: boolean;
  sendEmailAlert: boolean;
  senderName: string;
  createdAt: string;
  totalRecipients: number;
  readCount: number;
  emailSentCount: number;
  recipients: {
    id: string;
    name: string;
    email: string;
    matchedStudentsNote: string | null;
    isRead: boolean;
    emailSent: boolean;
  }[];
}

interface StaffMessagesWorkspaceProps {
  classes: { id: string; name: string; code: string }[];
  students: StaffMessageRecipientOption[];
  inbox: StaffInboxItem[];
  sent: StaffSentItem[];
  unreadCount: number;
}

type ActiveTab = "compose" | "inbox" | "sent";
type TargetMode = "ALL_SCHOOL" | "CLASS" | "INDIVIDUAL";

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function StaffMessagesWorkspace({
  classes,
  students,
  inbox,
  sent,
  unreadCount,
}: StaffMessagesWorkspaceProps) {
  const router = useRouter();
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const [activeTab, setActiveTab] = useState<ActiveTab>(
    unreadCount > 0 ? "inbox" : "compose",
  );

  // Compose state
  const [targetMode, setTargetMode] = useState<TargetMode>("ALL_SCHOOL");
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>(
    classes[0] ? [classes[0].id] : [],
  );
  const [studentClassFilter, setStudentClassFilter] = useState<string>("ALL");
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [isUrgent, setIsUrgent] = useState(false);
  const [sendEmailAlert, setSendEmailAlert] = useState(true);
  const [sending, setSending] = useState(false);

  // Inbox & reply state
  const [localReadIds, setLocalReadIds] = useState<Set<string>>(new Set());
  const [selectedInboxId, setSelectedInboxId] = useState<string | null>(
    inbox[0]?.recipientId ?? null,
  );
  const [replyText, setReplyText] = useState("");
  const [replyEmailAlert, setReplyEmailAlert] = useState(true);
  const [sendingReply, setSendingReply] = useState(false);
  const [markingAllRead, setMarkingAllRead] = useState(false);

  // Sent history expanded state
  const [expandedSentId, setExpandedSentId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const effectiveUnreadCount = useMemo(
    () =>
      inbox.filter((item) => !item.isRead && !localReadIds.has(item.recipientId))
        .length,
    [inbox, localReadIds],
  );

  const filteredStudentsForPicker = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (studentClassFilter !== "ALL" && s.classId !== studentClassFilter) {
        return false;
      }
      if (!q) return true;
      const guardianMatch = s.guardians.some(
        (g) =>
          g.name.toLowerCase().includes(q) || g.email.toLowerCase().includes(q),
      );
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        String(s.rollNumber).includes(q) ||
        guardianMatch
      );
    });
  }, [students, studentClassFilter, studentSearch]);

  // Live deduplicated recipient preview (proves 2+ children with same guardian email = 1 notification!)
  const recipientPreview = useMemo(() => {
    let matchedStudents: StaffMessageRecipientOption[] = [];

    if (targetMode === "ALL_SCHOOL") {
      matchedStudents = students;
    } else if (targetMode === "CLASS") {
      const classSet = new Set(selectedClassIds);
      matchedStudents = students.filter((s) => classSet.has(s.classId));
    } else if (targetMode === "INDIVIDUAL") {
      matchedStudents = students.filter((s) => s.studentId === selectedStudentId);
    }

    const dedupMap = new Map<
      string,
      { email: string; name: string; children: string[] }
    >();
    let totalLinks = 0;

    for (const st of matchedStudents) {
      const childTag = `${st.studentName} (${st.className})`;
      for (const g of st.guardians) {
        totalLinks += 1;
        const existing = dedupMap.get(g.email);
        if (existing) {
          if (!existing.children.includes(childTag)) {
            existing.children.push(childTag);
          }
        } else {
          dedupMap.set(g.email, {
            email: g.email,
            name: g.name,
            children: [childTag],
          });
        }
      }
    }

    const uniqueRecipients = Array.from(dedupMap.values());
    const multiChildGuardians = uniqueRecipients.filter(
      (r) => r.children.length > 1,
    ).length;

    return {
      matchedStudentCount: matchedStudents.length,
      uniqueRecipients,
      deduplicatedCount: Math.max(0, totalLinks - uniqueRecipients.length),
      multiChildGuardians,
    };
  }, [targetMode, students, selectedClassIds, selectedStudentId]);

  const selectedInboxItem = useMemo(
    () => inbox.find((item) => item.recipientId === selectedInboxId) ?? null,
    [inbox, selectedInboxId],
  );

  function toggleClassId(id: string) {
    setSelectedClassIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function handleSelectInboxItem(item: StaffInboxItem) {
    setSelectedInboxId(item.recipientId);
    setReplyText("");
    if (!item.isRead && !localReadIds.has(item.recipientId)) {
      setLocalReadIds((prev) => new Set(prev).add(item.recipientId));
      await markMessageReadAction(item.recipientId);
      router.refresh();
    }
  }

  async function handleMarkAllRead() {
    setMarkingAllRead(true);
    try {
      const res = await markAllMessagesReadAction();
      if (res.success) {
        setLocalReadIds(new Set(inbox.map((i) => i.recipientId)));
        router.refresh();
      }
    } finally {
      setMarkingAllRead(false);
    }
  }

  async function handleSendBroadcast(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);

    if (recipientPreview.uniqueRecipients.length === 0) {
      setFeedback({
        type: "error",
        text: isBn
          ? "নির্বাচিত লক্ষ্যবস্তুর কোনো শিক্ষার্থীর গার্ডিয়ান ইমেইল পাওয়া যায়নি।"
          : "No guardian email addresses found for your selection.",
      });
      return;
    }

    setSending(true);
    try {
      const res = await sendStaffMessageAction({
        targetScope: targetMode,
        classIds: targetMode === "CLASS" ? selectedClassIds : undefined,
        studentId: targetMode === "INDIVIDUAL" ? selectedStudentId : undefined,
        subject,
        body,
        isUrgent,
        sendEmailAlert,
      });

      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setSubject("");
      setBody("");
      setIsUrgent(false);
      setFeedback({
        type: "success",
        text: res.message || "Message sent successfully.",
      });
      router.refresh();
    } finally {
      setSending(false);
    }
  }

  async function handleSendReply(event: FormEvent) {
    event.preventDefault();
    if (!selectedInboxItem || !replyText.trim()) return;
    setFeedback(null);
    setSendingReply(true);
    try {
      const replySubject = selectedInboxItem.subject.startsWith("Re:")
        ? selectedInboxItem.subject
        : `Re: ${selectedInboxItem.subject}`;

      const res = await sendStaffMessageAction({
        targetScope: "INDIVIDUAL",
        directRecipientEmail: selectedInboxItem.senderEmail,
        directRecipientUserId: selectedInboxItem.senderId,
        directRecipientName: selectedInboxItem.senderName,
        studentId: selectedInboxItem.student?.id,
        replyToId: selectedInboxItem.messageId,
        subject: replySubject,
        body: replyText,
        isUrgent: false,
        sendEmailAlert: replyEmailAlert,
      });

      if (!res.success) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setReplyText("");
      setFeedback({
        type: "success",
        text: isBn
          ? `${selectedInboxItem.senderName}-এর কাছে উত্তর পাঠানো হয়েছে।`
          : `Reply sent to ${selectedInboxItem.senderName}.`,
      });
      router.refresh();
    } finally {
      setSendingReply(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-foreground">
            {isBn ? "মেসেজ ও জরুরি নোটিফিকেশন" : "Messages & Guardian Alerts"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isBn
              ? "পুরো স্কুল, নির্দিষ্ট শ্রেণি বা একক শিক্ষার্থীর অভিভাবককে নোটিফিকেশন ও ইমেইল পাঠান এবং অভিভাবকদের মেসেজের উত্তর দিন।"
              : "Send notices & email alerts to all guardians, specific classes, or an individual student's guardian — and reply to guardian inquiries."}
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-border bg-card p-1">
          <button
            type="button"
            onClick={() => setActiveTab("compose")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              activeTab === "compose"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Send className="size-3.5" />
            {isBn ? "মেসেজ পাঠান" : "Send Message"}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("inbox")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              activeTab === "inbox"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Inbox className="size-3.5" />
            <span>{isBn ? "গার্ডিয়ান ইনবক্স" : "Guardian Inbox"}</span>
            {effectiveUnreadCount > 0 && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none",
                  activeTab === "inbox"
                    ? "bg-white text-primary"
                    : "bg-red-500 text-white",
                )}
              >
                {effectiveUnreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("sent")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              activeTab === "sent"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Mail className="size-3.5" />
            {isBn ? `পাঠানো (${sent.length})` : `Sent (${sent.length})`}
          </button>
        </div>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm",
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

      {/* TAB 1: COMPOSE & SEND */}
      {activeTab === "compose" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle className="text-base">
                {isBn
                  ? "অভিভাবকদের কাছে নতুন মেসেজ / নোটিশ পাঠান"
                  : "Compose Notice or Direct Message"}
              </CardTitle>
              <CardDescription>
                {isBn
                  ? "কোন অভিভাবকদের কাছে যাবে তা নির্বাচন করুন। একই ইমেইলে একাধিক সন্তান থাকলেও প্রতিটি অভিভাবক মাত্র ১টি নোটিফিকেশন ও ১টি ইমেইল পাবেন।"
                  : "Choose recipients below. Guardians with 2+ children under the same email are automatically deduplicated to receive exactly 1 notification & 1 email."}
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSendBroadcast} className="space-y-5">
                {/* Step 1: Audience Mode Selector */}
                <div className="space-y-2">
                  <Label>
                    {isBn ? "১. প্রাপক নির্বাচন করুন" : "1. Select Recipients"}
                  </Label>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {(
                      [
                        {
                          mode: "ALL_SCHOOL" as const,
                          icon: Users,
                          title: isBn ? "পুরো স্কুল (সকল অভিভাবক)" : "All School",
                          sub: isBn
                            ? "সকল শ্রেণির অভিভাবক ইমেইল"
                            : "All linked guardian emails",
                        },
                        {
                          mode: "CLASS" as const,
                          icon: Users,
                          title: isBn ? "নির্দিষ্ট শ্রেণি" : "Specific Class(es)",
                          sub: isBn
                            ? "এক বা একাধিক শ্রেণি বাছুন"
                            : "Pick one or more classes",
                        },
                        {
                          mode: "INDIVIDUAL" as const,
                          icon: User,
                          title: isBn ? "নির্দিষ্ট শিক্ষার্থী" : "Individual Student",
                          sub: isBn
                            ? "একজন অভিভাবককে পাঠান"
                            : "Message 1 student's guardian",
                        },
                      ] as const
                    ).map((option) => {
                      const Icon = option.icon;
                      const active = targetMode === option.mode;
                      return (
                        <button
                          key={option.mode}
                          type="button"
                          onClick={() => setTargetMode(option.mode)}
                          className={cn(
                            "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer",
                            active
                              ? "border-primary bg-primary-soft/50 ring-1 ring-primary/30"
                              : "border-border bg-background hover:bg-surface",
                          )}
                        >
                          <Icon
                            className={cn(
                              "mt-0.5 size-4 shrink-0",
                              active ? "text-primary" : "text-muted-foreground",
                            )}
                          />
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {option.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {option.sub}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Class Multi-Select */}
                {targetMode === "CLASS" && (
                  <div className="space-y-2 rounded-xl border border-border bg-surface/50 p-4">
                    <Label className="text-xs text-muted-foreground">
                      {isBn
                        ? "শ্রেণি নির্বাচন করুন (এক বা একাধিক)"
                        : "Select one or more classes"}
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {classes.map((cls) => {
                        const checked = selectedClassIds.includes(cls.id);
                        return (
                          <button
                            key={cls.id}
                            type="button"
                            onClick={() => toggleClassId(cls.id)}
                            className={cn(
                              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                              checked
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-background text-foreground hover:bg-surface",
                            )}
                          >
                            {cls.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Individual Student Picker */}
                {targetMode === "INDIVIDUAL" && (
                  <div className="space-y-3 rounded-xl border border-border bg-surface/50 p-4">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <Select
                        value={studentClassFilter}
                        onChange={(e) => setStudentClassFilter(e.target.value)}
                      >
                        <option value="ALL">
                          {isBn ? "সকল শ্রেণি" : "All Classes"}
                        </option>
                        {classes.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            {cls.name}
                          </option>
                        ))}
                      </Select>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          value={studentSearch}
                          onChange={(e) => setStudentSearch(e.target.value)}
                          placeholder={
                            isBn
                              ? "নাম, আইডি বা ইমেইল খুঁজুন..."
                              : "Search student, ID, or email..."
                          }
                          className="pl-9"
                        />
                      </div>
                    </div>

                    <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                      {filteredStudentsForPicker.length === 0 ? (
                        <p className="py-4 text-center text-xs text-muted-foreground">
                          {isBn
                            ? "কোনো শিক্ষার্থী পাওয়া যায়নি।"
                            : "No matching students found."}
                        </p>
                      ) : (
                        filteredStudentsForPicker.map((st) => {
                          const isChosen = st.studentId === selectedStudentId;
                          const hasEmail = st.guardians.length > 0;
                          return (
                            <button
                              key={st.studentId}
                              type="button"
                              onClick={() => setSelectedStudentId(st.studentId)}
                              className={cn(
                                "flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                                isChosen
                                  ? "border-primary bg-primary-soft/60"
                                  : "border-border bg-background hover:bg-surface",
                              )}
                            >
                              <div className="min-w-0">
                                <p className="font-medium text-foreground">
                                  {st.studentName}{" "}
                                  <span className="font-mono text-primary">
                                    ({st.studentCode})
                                  </span>
                                </p>
                                <p className="truncate text-muted-foreground">
                                  {st.className} • Roll #{st.rollNumber}
                                  {hasEmail
                                    ? ` • ${st.guardians.map((g) => g.email).join(", ")}`
                                    : ""}
                                </p>
                              </div>
                              {!hasEmail && (
                                <Badge variant="outline" className="shrink-0">
                                  {isBn ? "ইমেইল নেই" : "No email"}
                                </Badge>
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* Subject & Body */}
                <div className="space-y-2">
                  <Label htmlFor="staff-msg-subject">
                    {isBn ? "২. মেসেজের বিষয় (Subject)" : "2. Subject"}
                  </Label>
                  <Input
                    id="staff-msg-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={
                      isBn
                        ? "যেমন: আগামীকাল জরুরি ছুটি / পরীক্ষার রুটিন নোটিশ"
                        : "e.g. Emergency School Closure Tomorrow / Exam Schedule"
                    }
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="staff-msg-body">
                    {isBn ? "৩. বিস্তারিত মেসেজ" : "3. Message Details"}
                  </Label>
                  <textarea
                    id="staff-msg-body"
                    rows={5}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    required
                    placeholder={
                      isBn
                        ? "অভিভাবকদের জন্য বিস্তারিত বার্তা লিখুন..."
                        : "Write the full announcement or notice for guardians..."
                    }
                    className="flex w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                  />
                </div>

                {/* Options */}
                <div className="flex flex-wrap items-center gap-5 rounded-xl border border-border bg-surface/40 px-4 py-3 text-sm">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isUrgent}
                      onChange={(e) => setIsUrgent(e.target.checked)}
                      className="size-4 accent-red-600"
                    />
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                      <AlertTriangle className="size-3.5 text-red-500" />
                      {isBn
                        ? "জরুরি নোটিশ (Urgent) হিসেবে চিহ্নিত করুন"
                        : "Mark as Urgent / Emergency Notice"}
                    </span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sendEmailAlert}
                      onChange={(e) => setSendEmailAlert(e.target.checked)}
                      className="size-4 accent-[#f15a24]"
                    />
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                      <Mail className="size-3.5 text-primary" />
                      {isBn
                        ? "সাথে ইমেইলেও অ্যালার্ট পাঠান"
                        : "Also send Email alert to guardian email(s)"}
                    </span>
                  </label>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    size="pill"
                    disabled={
                      sending || recipientPreview.uniqueRecipients.length === 0
                    }
                  >
                    {sending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Send className="size-4" />
                    )}
                    {isBn
                      ? `${recipientPreview.uniqueRecipients.length} জন অভিভাবককে পাঠান`
                      : `Send to ${recipientPreview.uniqueRecipients.length} Guardian(s)`}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Right: Live Unique Recipient Preview */}
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle className="text-base">
                {isBn ? "প্রাপক তালিকা (প্রিভিউ)" : "Recipient Preview"}
              </CardTitle>
              <CardDescription>
                {isBn
                  ? "ডুপ্লিকেট ইমেইল অটোমেটিক ফিল্টার করা হয়।"
                  : "Duplicate guardian emails are merged automatically."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-surface/50 p-3">
                  <p className="text-xs text-muted-foreground">
                    {isBn ? "শিক্ষার্থী ম্যাচ" : "Students Matched"}
                  </p>
                  <p className="mt-1 text-xl font-semibold text-foreground">
                    {recipientPreview.matchedStudentCount}
                  </p>
                </div>
                <div className="rounded-xl border border-primary/25 bg-primary-soft/40 p-3">
                  <p className="text-xs text-muted-foreground">
                    {isBn ? "ইউনিক গার্ডিয়ান ইমেইল" : "Unique Guardians"}
                  </p>
                  <p className="mt-1 text-xl font-semibold text-primary">
                    {recipientPreview.uniqueRecipients.length}
                  </p>
                </div>
              </div>

              {recipientPreview.multiChildGuardians > 0 && (
                <div className="rounded-xl border border-success/25 bg-success-soft px-3 py-2.5 text-xs text-success">
                  {isBn
                    ? `${recipientPreview.multiChildGuardians} জন অভিভাবকের একাধিক সন্তান রয়েছে — তাঁদের কাছে ডুপ্লিকেট না গিয়ে মাত্র ১টি করে মেসেজ ও ইমেইল যাবে।`
                    : `${recipientPreview.multiChildGuardians} guardian(s) have multiple children matched — deduplicated so each receives only 1 notice & 1 email.`}
                </div>
              )}

              {recipientPreview.uniqueRecipients.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  {isBn
                    ? "নির্বাচিত অংশে কোনো গার্ডিয়ান ইমেইল পাওয়া যায়নি।"
                    : "No guardian emails found for current selection."}
                </p>
              ) : (
                <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                  {recipientPreview.uniqueRecipients.map((r) => (
                    <div
                      key={r.email}
                      className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
                    >
                      <p className="font-medium text-foreground">{r.name}</p>
                      <p className="truncate font-mono text-[11px] text-primary">
                        {r.email}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {r.children.join(", ")}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: GUARDIAN INBOX (INCOMING FROM GUARDIANS + DIRECT REPLY) */}
      {activeTab === "inbox" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Incoming List */}
          <Card className="lg:col-span-5">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="text-base">
                  {isBn ? "অভিভাবকদের পাঠানো মেসেজ" : "Messages from Guardians"}
                </CardTitle>
                <CardDescription>
                  {isBn
                    ? "মেসেজে ক্লিক করলে পড়া হিসেবে চিহ্নিত হবে।"
                    : "Click a message to read and reply."}
                </CardDescription>
              </div>
              {effectiveUnreadCount > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={markingAllRead}
                  onClick={handleMarkAllRead}
                  className="rounded-full text-xs"
                >
                  <CheckCheck className="size-3.5" />
                  {isBn ? "সব পড়া" : "Mark all read"}
                </Button>
              )}
            </CardHeader>

            <CardContent className="space-y-2">
              {inbox.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  {isBn
                    ? "এখনো কোনো অভিভাবক মেসেজ পাঠাননি।"
                    : "No messages from guardians yet."}
                </p>
              ) : (
                inbox.map((item) => {
                  const isUnread =
                    !item.isRead && !localReadIds.has(item.recipientId);
                  const isActive = item.recipientId === selectedInboxId;

                  return (
                    <button
                      key={item.recipientId}
                      type="button"
                      onClick={() => handleSelectInboxItem(item)}
                      className={cn(
                        "w-full rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                        isActive
                          ? "border-primary bg-primary-soft/50"
                          : isUnread
                            ? "border-red-200 bg-red-50/40 hover:bg-red-50/70"
                            : "border-border bg-background hover:bg-surface/60",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {isUnread && (
                            <span className="size-2 shrink-0 rounded-full bg-red-500" />
                          )}
                          <p
                            className={cn(
                              "truncate text-sm text-foreground",
                              isUnread ? "font-semibold" : "font-medium",
                            )}
                          >
                            {item.subject}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {formatShortDate(item.createdAt)}
                        </span>
                      </div>

                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {item.senderName} ({item.senderEmail})
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {item.isUrgent && (
                          <Badge variant="destructive" className="text-[10px]">
                            {isBn ? "জরুরি" : "Urgent"}
                          </Badge>
                        )}
                        {item.student && (
                          <Badge variant="outline" className="text-[10px]">
                            {item.student.fullName} ({item.student.className})
                          </Badge>
                        )}
                        {item.replies.length > 0 && (
                          <Badge variant="success" className="text-[10px]">
                            {isBn
                              ? `${item.replies.length}টি উত্তর দেওয়া হয়েছে`
                              : `${item.replies.length} reply(s)`}
                          </Badge>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Right: Selected Message Thread & Direct Reply */}
          <Card className="lg:col-span-7">
            {!selectedInboxItem ? (
              <CardContent className="py-16 text-center text-sm text-muted-foreground">
                {isBn
                  ? "বাম পাশ থেকে যেকোনো একটি মেসেজ নির্বাচন করুন।"
                  : "Select a guardian message on the left to read and reply."}
              </CardContent>
            ) : (
              <>
                <CardHeader className="border-b border-border/70">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-lg">
                        {selectedInboxItem.subject}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {isBn ? "প্রেরক:" : "From:"}{" "}
                        <span className="font-medium text-foreground">
                          {selectedInboxItem.senderName}
                        </span>{" "}
                        ({selectedInboxItem.senderEmail}) •{" "}
                        {formatShortDate(selectedInboxItem.createdAt)}
                      </CardDescription>
                    </div>
                    {selectedInboxItem.isUrgent && (
                      <Badge variant="destructive">
                        {isBn ? "জরুরি" : "Urgent"}
                      </Badge>
                    )}
                  </div>
                  {selectedInboxItem.student && (
                    <div className="mt-2">
                      <Badge variant="outline">
                        {isBn ? "শিক্ষার্থী:" : "Student:"}{" "}
                        {selectedInboxItem.student.fullName} (
                        {selectedInboxItem.student.studentCode} •{" "}
                        {selectedInboxItem.student.className})
                      </Badge>
                    </div>
                  )}
                </CardHeader>

                <CardContent className="space-y-5 pt-5">
                  <div className="rounded-xl border border-border bg-surface/50 p-4 text-sm whitespace-pre-wrap text-foreground">
                    {selectedInboxItem.body}
                  </div>

                  {/* Previous Replies */}
                  {selectedInboxItem.replies.length > 0 && (
                    <div className="space-y-2.5">
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {isBn ? "অফিসের উত্তরসমূহ" : "Office Replies"}
                      </p>
                      {selectedInboxItem.replies.map((rep) => (
                        <div
                          key={rep.id}
                          className="rounded-xl border border-primary/20 bg-primary-soft/35 p-3.5 text-sm"
                        >
                          <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">
                              {rep.senderName} ({isBn ? "অফিস" : "Office"})
                            </span>
                            <span>{formatShortDate(rep.createdAt)}</span>
                          </div>
                          <p className="whitespace-pre-wrap text-foreground">
                            {rep.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Quick Reply Form */}
                  <form
                    onSubmit={handleSendReply}
                    className="space-y-3 border-t border-border pt-4"
                  >
                    <Label htmlFor="staff-reply-box">
                      {isBn
                        ? `${selectedInboxItem.senderName}-কে সরাসরি উত্তর দিন`
                        : `Reply directly to ${selectedInboxItem.senderName}`}
                    </Label>
                    <textarea
                      id="staff-reply-box"
                      rows={3}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      required
                      placeholder={
                        isBn
                          ? "আপনার উত্তর লিখুন..."
                          : "Write your reply to this guardian..."
                      }
                      className="flex w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          checked={replyEmailAlert}
                          onChange={(e) => setReplyEmailAlert(e.target.checked)}
                          className="size-3.5 accent-[#f15a24]"
                        />
                        {isBn
                          ? "অভিভাবকের ইমেইলেও উত্তর পাঠান"
                          : "Also send reply via Email"}
                      </label>
                      <Button
                        type="submit"
                        size="pill"
                        disabled={sendingReply || !replyText.trim()}
                      >
                        {sendingReply ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Reply className="size-4" />
                        )}
                        {isBn ? "উত্তর পাঠান" : "Send Reply"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </>
            )}
          </Card>
        </div>
      )}

      {/* TAB 3: SENT HISTORY */}
      {activeTab === "sent" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {isBn ? "পাঠানো নোটিশ ও মেসেজের ইতিহাস" : "Sent Notices & Messages"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "কতজন অভিভাবক মেসেজটি পড়েছেন এবং ইমেইল গেছে কিনা দেখুন।"
                : "Track delivery, email alerts, and read receipts across guardians."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3">
            {sent.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {isBn
                  ? "এখনো কোনো মেসেজ পাঠানো হয়নি।"
                  : "No notices or messages sent yet."}
              </p>
            ) : (
              sent.map((item) => {
                const isExpanded = expandedSentId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border bg-background p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium text-foreground">
                            {item.subject}
                          </p>
                          {item.isUrgent && (
                            <Badge variant="destructive" className="text-[10px]">
                              {isBn ? "জরুরি" : "Urgent"}
                            </Badge>
                          )}
                          <Badge variant="outline" className="text-[10px]">
                            {item.targetLabel}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {item.senderName} • {formatShortDate(item.createdAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="text-[11px]">
                          {item.readCount} / {item.totalRecipients}{" "}
                          {isBn ? "পড়েছে" : "read"}
                        </Badge>
                        {item.sendEmailAlert && (
                          <Badge variant="outline" className="text-[11px]">
                            <Mail className="mr-1 size-3" />
                            {item.emailSentCount} {isBn ? "ইমেইল" : "emailed"}
                          </Badge>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="rounded-full text-xs"
                          onClick={() =>
                            setExpandedSentId(isExpanded ? null : item.id)
                          }
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="size-3.5" />
                              {isBn ? "লুকান" : "Hide"}
                            </>
                          ) : (
                            <>
                              <ChevronDown className="size-3.5" />
                              {isBn ? "প্রাপক দেখুন" : "Recipients"}
                            </>
                          )}
                        </Button>
                      </div>
                    </div>

                    <p className="mt-2.5 text-sm whitespace-pre-wrap text-muted-foreground">
                      {item.body}
                    </p>

                    {isExpanded && (
                      <div className="mt-3 grid grid-cols-1 gap-2 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-3">
                        {item.recipients.map((rec) => (
                          <div
                            key={rec.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-surface/50 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">
                                {rec.name}
                              </p>
                              <p className="truncate font-mono text-[11px] text-primary">
                                {rec.email}
                              </p>
                              {rec.matchedStudentsNote && (
                                <p className="truncate text-[10px] text-muted-foreground">
                                  {rec.matchedStudentsNote}
                                </p>
                              )}
                            </div>
                            <Badge
                              variant={rec.isRead ? "success" : "outline"}
                              className="shrink-0 text-[10px]"
                            >
                              {rec.isRead
                                ? isBn
                                  ? "পড়েছে"
                                  : "Read"
                                : isBn
                                  ? "অপঠিত"
                                  : "Unread"}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
