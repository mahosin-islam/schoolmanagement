"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bell,
  Calendar,
  Megaphone,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollReveal } from "@/features/landing/components/scroll-reveal";
import type { PublicNoticeItem, PublicNoticesData } from "@/features/public/queries";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

type FilterCategory = "ALL" | "URGENT" | "ANNOUNCEMENT" | "RESULT";

function formatNoticeDate(iso: string, isBn: boolean): string {
  const date = new Date(iso);
  return date.toLocaleDateString(isBn ? "bn-BD" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

interface NoticesPageContentProps {
  data: PublicNoticesData;
}

export function NoticesPageContent({ data }: NoticesPageContentProps) {
  const { locale } = useLanguage();
  const isBn = locale === "bn";

  const [category, setCategory] = useState<FilterCategory>("ALL");
  const [search, setSearch] = useState("");
  const [selectedNoticeId, setSelectedNoticeId] = useState<string | null>(
    data.notices[0]?.id ?? null,
  );

  const filteredNotices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.notices.filter((item) => {
      if (category !== "ALL" && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q)
      );
    });
  }, [data.notices, category, search]);

  const activeNotice: PublicNoticeItem | null = useMemo(() => {
    if (filteredNotices.length === 0) return null;
    return (
      filteredNotices.find((n) => n.id === selectedNoticeId) ??
      filteredNotices[0] ??
      null
    );
  }, [filteredNotices, selectedNoticeId]);

  const counts = useMemo(
    () => ({
      ALL: data.notices.length,
      URGENT: data.notices.filter((n) => n.category === "URGENT").length,
      ANNOUNCEMENT: data.notices.filter((n) => n.category === "ANNOUNCEMENT")
        .length,
      RESULT: data.notices.filter((n) => n.category === "RESULT").length,
    }),
    [data.notices],
  );

  return (
    <div className="w-full">
      {/* 1. Opening Editorial Header */}
      <section className="bg-brand-aura w-full px-4 pt-14 pb-12 sm:px-6 sm:pt-20 sm:pb-16 lg:px-10 xl:px-14">
        <ScrollReveal className="mx-auto max-w-6xl">
          <div className="max-w-3xl space-y-3">
            <h1 className="font-serif text-4xl font-medium tracking-tight text-foreground sm:text-5xl">
              {isBn ? "স্কুল নোটিশ ও ঘোষণা" : "School Notices & Announcements"}
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              {isBn
                ? `${data.schoolName}-এর সকল জরুরি ঘোষণা, ছুটির নোটিশ এবং প্রকাশিত পরীক্ষার ফলাফলের আপডেট এখানে সরাসরি প্রকাশিত হয়। শ্রেণিভিত্তিক বা ব্যক্তিগত বার্তার জন্য অভিভাবক পোর্টালে লগইন করুন।`
                : `Official whole-school announcements, emergency alerts, and published examination result updates from ${data.schoolName}. Sign in to the Guardian Portal for class-specific or private student notices.`}
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* 2. Interactive Live Notice Board */}
      <section className="w-full border-t border-border/70 bg-background px-4 py-12 sm:px-6 sm:py-16 lg:px-10 xl:px-14">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Filter Pills + Search */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  {
                    key: "ALL" as const,
                    label: isBn ? "সব নোটিশ" : "All Notices",
                  },
                  {
                    key: "URGENT" as const,
                    label: isBn ? "জরুরি" : "Urgent",
                  },
                  {
                    key: "ANNOUNCEMENT" as const,
                    label: isBn ? "সাধারণ ঘোষণা" : "Announcements",
                  },
                  {
                    key: "RESULT" as const,
                    label: isBn ? "পরীক্ষার ফলাফল" : "Exam Results",
                  },
                ] as const
              ).map((tab) => {
                const isActive = category === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setCategory(tab.key)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      isActive
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-foreground hover:bg-surface",
                    )}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px]",
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-surface text-muted-foreground",
                      )}
                    >
                      {counts[tab.key]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isBn ? "নোটিশ খুঁজুন..." : "Search notices..."
                }
                className="pl-9"
              />
            </div>
          </div>

          {/* Empty State OR 2-Column Editorial Board */}
          {filteredNotices.length === 0 ? (
            <div className="rounded-2xl border border-border bg-surface/55 px-6 py-16 text-center">
              <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                <Bell className="size-5" />
              </span>
              <h2 className="mt-4 font-serif text-2xl font-medium text-foreground">
                {data.notices.length === 0
                  ? isBn
                    ? "এখনো কোনো পাবলিক নোটিশ প্রকাশিত হয়নি"
                    : "No public notices published yet"
                  : isBn
                    ? "আপনার অনুসন্ধানে কোনো নোটিশ পাওয়া যায়নি"
                    : "No notices match your filter"}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                {data.notices.length === 0
                  ? isBn
                    ? "অফিস স্টাফ যখন পুরো স্কুলের জন্য কোনো নোটিশ পাঠাবেন অথবা অ্যাডমিন কোনো পরীক্ষার ফলাফল পাবলিশ করবেন, তা স্বয়ংক্রিয়ভাবে এখানে দেখাবে।"
                    : "Whenever Office Staff sends an All-School announcement or the Administrator publishes exam results, it appears here automatically."
                  : isBn
                    ? "অন্য কোনো ক্যাটাগরি নির্বাচন করুন বা সার্চ টেক্সট পরিবর্তন করুন।"
                    : "Try switching the filter tab or clearing your search keywords."}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: "default", size: "pill" }),
                  )}
                >
                  {isBn ? "অভিভাবক পোর্টালে লগইন" : "Sign in to Guardian Portal"}
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/admissions"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "pill" }),
                  )}
                >
                  {isBn ? "অনলাইন ভর্তি আবেদন" : "Online Admission"}
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left List */}
              <div className="space-y-2.5 lg:col-span-5">
                {filteredNotices.map((item) => {
                  const isSelected = activeNotice?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedNoticeId(item.id)}
                      className={cn(
                        "w-full rounded-2xl border p-4 text-left transition-all cursor-pointer",
                        isSelected
                          ? "border-primary bg-primary-soft/45 ring-1 ring-primary/25"
                          : "border-border bg-card hover:border-primary/35 hover:bg-surface/60",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant={
                            item.category === "URGENT"
                              ? "destructive"
                              : item.category === "RESULT"
                                ? "success"
                                : "outline"
                          }
                          className="text-[10px]"
                        >
                          {item.category === "URGENT" ? (
                            <span className="inline-flex items-center gap-1">
                              <AlertTriangle className="size-3" />
                              {isBn ? "জরুরি" : "Urgent"}
                            </span>
                          ) : item.category === "RESULT" ? (
                            <span className="inline-flex items-center gap-1">
                              <Award className="size-3" />
                              {isBn ? "ফলাফল প্রকাশিত" : "Exam Result"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <Megaphone className="size-3" />
                              {isBn ? "ঘোষণা" : "Notice"}
                            </span>
                          )}
                        </Badge>

                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Calendar className="size-3" />
                          {formatNoticeDate(item.publishedAt, isBn)}
                        </span>
                      </div>

                      <p className="mt-2.5 font-medium text-foreground">
                        {item.title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {item.body}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Right Full Notice Reader */}
              {activeNotice && (
                <div className="lg:col-span-7">
                  <article className="sticky top-24 rounded-2xl border border-border bg-card p-6 shadow-2xs sm:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-4">
                      <Badge
                        variant={
                          activeNotice.category === "URGENT"
                            ? "destructive"
                            : activeNotice.category === "RESULT"
                              ? "success"
                              : "default"
                        }
                      >
                        {activeNotice.category === "URGENT"
                          ? isBn
                            ? "জরুরি নোটিশ"
                            : "Urgent Notice"
                          : activeNotice.category === "RESULT"
                            ? isBn
                              ? "পরীক্ষার ফলাফল প্রকাশিত"
                              : "Published Examination Result"
                            : isBn
                              ? "অফিশিয়াল স্কুল ঘোষণা"
                              : "Official School Notice"}
                      </Badge>

                      <span className="text-xs text-muted-foreground">
                        {formatNoticeDate(activeNotice.publishedAt, isBn)}
                      </span>
                    </div>

                    <h2 className="mt-5 font-serif text-2xl font-medium leading-snug text-foreground sm:text-3xl">
                      {activeNotice.title}
                    </h2>

                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {isBn ? "প্রকাশক:" : "Issued by:"}{" "}
                      <span className="font-medium text-foreground">
                        {activeNotice.authorLabel}
                      </span>{" "}
                      • {data.schoolName}
                    </p>

                    <div className="mt-6 rounded-xl border border-border/80 bg-surface/50 p-5 text-sm leading-relaxed whitespace-pre-wrap text-foreground sm:text-base">
                      {activeNotice.body}
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-5">
                      <p className="text-xs text-muted-foreground">
                        {isBn
                          ? "ব্যক্তিগত নোটিশ ও মার্কশিটের জন্য অভিভাবক পোর্টালে লগইন করুন।"
                          : "Sign in to the Guardian Portal for private student updates & marksheets."}
                      </p>
                      <Link
                        href={activeNotice.actionHref || "/login"}
                        className={cn(
                          buttonVariants({ variant: "default", size: "pill" }),
                          "text-xs",
                        )}
                      >
                        {isBn ? "অভিভাবক পোর্টালে যান" : "Open Guardian Portal"}
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  </article>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
