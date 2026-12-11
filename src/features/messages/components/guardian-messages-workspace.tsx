"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CheckCheck,
  CheckCircle2,
  Inbox,
  Loader2,
  Mail,
  MessageSquarePlus,
  Reply,
  Send,
  ShieldCheck,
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
  sendGuardianMessageAction,
} from "@/features/messages/actions";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";
import type { MessageTargetScope } from "../../../../prisma/generated/client/client";

interface GuardianInboxItem {
  recipientId: string;
  messageId: string;
  subject: string;
  body: string;
  isUrgent: boolean;
  targetScope: MessageTargetScope;
  targetLabel: string;
  matchedStudentsNote: string | null;
  senderName: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  replyToSubject: string | null;
}

interface GuardianSentItem {
  id: string;
  subject: string;
  body: string;
  isUrgent: boolean;
  createdAt: string;
  studentName: string | null;
  officeRead: boolean;
  replies: {
    id: string;
    senderName: string;
    body: string;
    createdAt: string;
  }[];
}

interface GuardianMessagesWorkspaceProps {
  childrenList: {
    id: string;
    studentCode: string;
    fullName: string;
    className: string;
    rollNumber: number;
  }[];
  inbox: GuardianInboxItem[];
  sent: GuardianSentItem[];
  unreadCount: number;
}

type GuardianTab = "inbox" | "compose" | "sent";

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function GuardianMessagesWorkspace({
  childrenList,
  inbox,
  sent,
}: GuardianMessagesWorkspaceProps) {
  const router = useRouter();
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const [activeTab, setActiveTab] = useState<GuardianTab>("inbox");
  const [localReadIds, setLocalReadIds] = useState<Set<string>>(new Set());
  const [selectedInboxId, setSelectedInboxId] = useState<string | null>(
    inbox[0]?.recipientId ?? null,
  );
  const [markingAllRead, setMarkingAllRead] = useState(false);

  // Compose to School Office state
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    childrenList[0]?.id ?? "",
  );
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [isUrgent, setIsUrgent] = useState(false);
  const [sending, setSending] = useState(false);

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

  const selectedMessage = useMemo(
    () => inbox.find((item) => item.recipientId === selectedInboxId) ?? null,
    [inbox, selectedInboxId],
  );

  async function handleSelectInboxMessage(item: GuardianInboxItem) {
    setSelectedInboxId(item.recipientId);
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

  function handleQuickReply(item: GuardianInboxItem) {
    setSubject(
      item.subject.startsWith("Re:") ? item.subject : `Re: ${item.subject}`,
    );
    setBody("");
    setActiveTab("compose");
  }

  async function handleSendToOffice(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setSending(true);
    try {
      const res = await sendGuardianMessageAction({
        studentId: selectedStudentId || undefined,
        subject,
        body,
        isUrgent,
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
        text: isBn
          ? "আপনার মেসেজটি স্কুল অফিসে সফলভাবে পাঠানো হয়েছে।"
          : res.message || "Your message has been sent to the School Office.",
      });
      setActiveTab("sent");
      router.refresh();
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-foreground">
            {isBn ? "স্কুল মেসেজ ও নোটিশ" : "School Messages & Notices"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isBn
              ? "স্কুল অফিস থেকে পাঠানো জরুরি নোটিশ দেখুন অথবা সরাসরি স্কুল অফিসে মেসেজ পাঠান।"
              : "Read school announcements and notices for your children, or send a private inquiry to the School Office."}
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-border bg-card p-1">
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
            <span>{isBn ? "ইনবক্স" : "Inbox"}</span>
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
            onClick={() => setActiveTab("compose")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              activeTab === "compose"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <MessageSquarePlus className="size-3.5" />
            {isBn ? "অফিসে মেসেজ পাঠান" : "Message Office"}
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

      {/* TAB 1: INBOX FROM SCHOOL OFFICE */}
      {activeTab === "inbox" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="text-base">
                  {isBn ? "স্কুল থেকে প্রাপ্ত নোটিশ" : "From School Office"}
                </CardTitle>
                <CardDescription>
                  {isBn
                    ? "নতুন নোটিশে ক্লিক করলে লাল চিহ্নটি চলে যাবে।"
                    : "Click any unread notice to read and clear the notification badge."}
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
                    ? "এখনো স্কুল থেকে কোনো মেসেজ বা নোটিশ আসেনি।"
                    : "No notices or messages from the school yet."}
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
                      onClick={() => handleSelectInboxMessage(item)}
                      className={cn(
                        "w-full rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                        isActive
                          ? "border-primary bg-primary-soft/50"
                          : isUnread
                            ? "border-red-200 bg-red-50/50 hover:bg-red-50/80"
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

                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {item.body}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {item.isUrgent && (
                          <Badge variant="destructive" className="text-[10px]">
                            {isBn ? "জরুরি" : "Urgent"}
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-[10px]">
                          {item.targetScope === "ALL_SCHOOL"
                            ? isBn
                              ? "সকল শিক্ষার্থী"
                              : "All School"
                            : item.targetLabel}
                        </Badge>
                      </div>
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Right: Message Details */}
          <Card className="lg:col-span-7">
            {!selectedMessage ? (
              <CardContent className="py-16 text-center text-sm text-muted-foreground">
                {isBn
                  ? "বাম পাশ থেকে যেকোনো একটি নোটিশ বা মেসেজ সিলেক্ট করুন।"
                  : "Select a message from the list to read its full details."}
              </CardContent>
            ) : (
              <>
                <CardHeader className="border-b border-border/70">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-lg">
                        {selectedMessage.subject}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {isBn ? "প্রেরক:" : "From:"}{" "}
                        <span className="font-medium text-foreground">
                          {selectedMessage.senderName} ({isBn ? "স্কুল অফিস" : "School Office"})
                        </span>{" "}
                        • {formatShortDate(selectedMessage.createdAt)}
                      </CardDescription>
                    </div>
                    {selectedMessage.isUrgent && (
                      <Badge variant="destructive">
                        <AlertTriangle className="mr-1 size-3" />
                        {isBn ? "জরুরি নোটিশ" : "Urgent Notice"}
                      </Badge>
                    )}
                  </div>

                  {selectedMessage.matchedStudentsNote && (
                    <div className="mt-2 rounded-lg border border-border bg-surface/60 px-3 py-1.5 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {isBn ? "সংশ্লিষ্ট শিক্ষার্থী:" : "Regarding:"}
                      </span>{" "}
                      {selectedMessage.matchedStudentsNote}
                    </div>
                  )}
                </CardHeader>

                <CardContent className="space-y-5 pt-5">
                  <div className="rounded-xl border border-border bg-surface/40 p-4 text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                    {selectedMessage.body}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <span className="text-xs text-muted-foreground">
                      {isBn
                        ? "এই বিষয়ে কোনো প্রশ্ন থাকলে সরাসরি স্কুল অফিসে উত্তর পাঠাতে পারেন।"
                        : "Have a question about this notice? Reply directly to the School Office."}
                    </span>
                    <Button
                      type="button"
                      size="pill"
                      onClick={() => handleQuickReply(selectedMessage)}
                    >
                      <Reply className="size-4" />
                      {isBn ? "স্কুল অফিসে উত্তর দিন" : "Reply to Office"}
                    </Button>
                  </div>
                </CardContent>
              </>
            )}
          </Card>
        </div>
      )}

      {/* TAB 2: MESSAGE SCHOOL OFFICE (PRIVATE 1-TO-OFFICE) */}
      {activeTab === "compose" && (
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle className="text-base">
              {isBn
                ? "স্কুল অফিসে মেসেজ পাঠান"
                : "Send a Message to School Office"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "আপনার মেসেজটি শুধুমাত্র স্কুল অফিস স্টাফ দেখতে ও উত্তর দিতে পারবেন।"
                : "Messages are private between you and the School Office staff."}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSendToOffice} className="space-y-4">
              <div className="flex items-center gap-2 rounded-xl border border-border bg-surface/50 px-3.5 py-2.5 text-xs text-muted-foreground">
                <ShieldCheck className="size-4 shrink-0 text-primary" />
                <span>
                  {isBn
                    ? "প্রাপক: স্কুল অফিস স্টাফ (অন্য কোনো অভিভাবক এই মেসেজ দেখতে পারবেন না)"
                    : "Recipient: School Office Staff only (private — never visible to other guardians)"}
                </span>
              </div>

              <div className="space-y-2">
                <Label htmlFor="guardian-child-select">
                  {isBn ? "সংশ্লিষ্ট সন্তান নির্বাচন করুন" : "Regarding Child"}
                </Label>
                <Select
                  id="guardian-child-select"
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                >
                  {childrenList.map((child) => (
                    <option key={child.id} value={child.id}>
                      {child.fullName} ({child.studentCode} • {child.className})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="guardian-msg-subject">
                  {isBn ? "বিষয় (Subject)" : "Subject"}
                </Label>
                <Input
                  id="guardian-msg-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={
                    isBn
                      ? "যেমন: ছুটির আবেদন / ফি সংক্রান্ত প্রশ্ন"
                      : "e.g. Leave request / Fee inquiry"
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="guardian-msg-body">
                  {isBn ? "মেসেজ লিখুন" : "Message"}
                </Label>
                <textarea
                  id="guardian-msg-body"
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={
                    isBn
                      ? "আপনার বার্তা বিস্তারিত লিখুন..."
                      : "Write your message to the School Office..."
                  }
                  required
                  className="flex w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={isUrgent}
                  onChange={(e) => setIsUrgent(e.target.checked)}
                  className="size-4 accent-red-600"
                />
                {isBn ? "জরুরি (Urgent)" : "Mark as Urgent"}
              </label>

              <div className="flex justify-end">
                <Button type="submit" size="pill" disabled={sending}>
                  {sending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" />
                  )}
                  {isBn ? "অফিসে পাঠান" : "Send to School Office"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* TAB 3: SENT TO SCHOOL OFFICE */}
      {activeTab === "sent" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {isBn ? "স্কুল অফিসে পাঠানো মেসেজ" : "Sent to School Office"}
            </CardTitle>
            <CardDescription>
              {isBn
                ? "আপনার পাঠানো মেসেজ এবং স্কুল অফিসের উত্তর এখানে দেখুন।"
                : "Track your inquiries and replies from the School Office."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3">
            {sent.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                {isBn
                  ? "আপনি এখনো স্কুল অফিসে কোনো মেসেজ পাঠাননি।"
                  : "You haven't sent any messages to the School Office yet."}
              </p>
            ) : (
              sent.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-border bg-background p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-foreground">
                          {item.subject}
                        </p>
                        {item.isUrgent && (
                          <Badge variant="destructive" className="text-[10px]">
                            {isBn ? "জরুরি" : "Urgent"}
                          </Badge>
                        )}
                        {item.studentName && (
                          <Badge variant="outline" className="text-[10px]">
                            {item.studentName}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatShortDate(item.createdAt)}
                      </p>
                    </div>

                    <Badge variant={item.officeRead ? "success" : "outline"}>
                      {item.officeRead
                        ? isBn
                          ? "অফিস দেখেছে"
                          : "Seen by Office"
                        : isBn
                          ? "পেন্ডিং"
                          : "Pending"}
                    </Badge>
                  </div>

                  <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                    {item.body}
                  </p>

                  {item.replies.length > 0 && (
                    <div className="space-y-2 border-t border-border pt-3">
                      {item.replies.map((rep) => (
                        <div
                          key={rep.id}
                          className="rounded-xl border border-primary/20 bg-primary-soft/35 p-3 text-sm"
                        >
                          <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">
                              {rep.senderName} ({isBn ? "স্কুল অফিস" : "School Office"})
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
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
