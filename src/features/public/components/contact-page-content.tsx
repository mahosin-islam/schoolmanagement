"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Send,
} from "lucide-react";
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
import { ScrollReveal } from "@/features/landing/components/scroll-reveal";
import {
  submitContactInquiryAction,
  type ContactInquiryInput,
} from "@/features/public/actions";
import type { PublicSchoolProfile } from "@/features/public/components/about-page-content";
import { ImagePlaceholderSlot } from "@/features/public/components/image-placeholder-slot";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

/**
 * Paste your campus location photo URL here later (or swap this slot for a Google Maps iframe).
 */
const CAMPUS_MAP_IMAGE_URL: string | null = null;

interface ContactPageContentProps {
  school: PublicSchoolProfile;
}

export function ContactPageContent({ school }: ContactPageContentProps) {
  const { locale } = useLanguage();
  const isBn = locale === "bn";
  const schoolName = school.name || "School Management";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState("General Inquiry");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof ContactInquiryInput, string>>
  >({});
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await submitContactInquiryAction({
        fullName,
        email,
        phone,
        topic,
        message,
      });

      if (!res.success) {
        if (res.fieldErrors) {
          setFieldErrors(res.fieldErrors);
        } else {
          setFeedback({ type: "error", text: res.error });
        }
        return;
      }

      setFullName("");
      setEmail("");
      setPhone("");
      setTopic("General Inquiry");
      setMessage("");
      setFeedback({
        type: "success",
        text: isBn
          ? "ধন্যবাদ! আপনার বার্তাটি স্কুল অফিসে সফলভাবে পৌঁছেছে। খুব শীঘ্রই আমাদের অফিস থেকে আপনার সাথে যোগাযোগ করা হবে।"
          : res.message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full">
      {/* Top Editorial Intro */}
      <section className="bg-brand-aura w-full px-4 pt-14 pb-12 sm:px-6 sm:pt-20 sm:pb-16 lg:px-10 xl:px-14">
        <ScrollReveal className="mx-auto max-w-6xl">
          <div className="max-w-3xl space-y-3">
            <h1 className="font-serif text-4xl font-medium tracking-tight text-foreground sm:text-5xl">
              {isBn ? "আমাদের স্কুল অফিসে যোগাযোগ করুন" : "Contact Our School Office"}
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              {isBn
                ? `ভর্তি সংক্রান্ত তথ্য, শিক্ষার্থীর ফি হিসাব, একাডেমিক প্রশ্ন কিংবা অভিভাবক পোর্টাল নিয়ে যেকোনো সহায়তার জন্য ${schoolName} অফিস সবসময় আপনার পাশে আছে। সরাসরি ফর্মে বার্তা লিখুন অথবা অফিস চলাকালীন যোগাযোগ করুন।`
                : `Whether you have questions about admissions, monthly fees, student records, or the Guardian Portal, the ${schoolName} office is ready to help. Send us a note below or reach us during office hours.`}
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* Main Contact Grid: Office Info + Working Inquiry Form */}
      <section className="w-full border-t border-border/70 bg-background px-4 py-14 sm:px-6 sm:py-20 lg:px-10 xl:px-14">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Direct Office Details & Campus Map Slot */}
          <ScrollReveal className="space-y-6 lg:col-span-5">
            <div className="space-y-4 rounded-2xl border border-border bg-surface/60 p-6 sm:p-7">
              <h2 className="font-serif text-2xl font-medium text-foreground">
                {isBn ? "অফিসের ঠিকানা ও সময়সূচি" : "Office Details & Hours"}
              </h2>

              <div className="space-y-4 pt-1 text-sm">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <MapPin className="size-4" />
                  </span>
                  <div>
                    <p className="font-medium text-foreground">
                      {isBn ? "ক্যাম্পাসের ঠিকানা" : "Campus Address"}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      {school.address ||
                        (isBn
                          ? "মেইন ক্যাম্পাস রোড, ঢাকা, বাংলাদেশ (অ্যাডমিন সেটিংস থেকে আপডেট করুন)"
                          : "Main Campus Road, Dhaka, Bangladesh (update anytime in Admin Settings)")}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Phone className="size-4" />
                  </span>
                  <div>
                    <p className="font-medium text-foreground">
                      {isBn ? "ফোন নম্বর" : "Phone Number"}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      {school.phone ||
                        (isBn
                          ? "+৮৮০ ১৭XX-XXXXXX (অ্যাডমিন সেটিংস থেকে যোগ করুন)"
                          : "+880 17XX-XXXXXX (update in Admin Settings)")}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Mail className="size-4" />
                  </span>
                  <div>
                    <p className="font-medium text-foreground">
                      {isBn ? "অফিশিয়াল ইমেইল" : "Official Email"}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      {school.email || "office@schoolmanagement.edu.bd"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Clock className="size-4" />
                  </span>
                  <div>
                    <p className="font-medium text-foreground">
                      {isBn ? "অফিস সময়সূচি" : "Office Hours"}
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      {isBn
                        ? "রবিবার – বৃহস্পতিবার: সকাল ৮:০০ – বিকেল ৪:০০"
                        : "Sunday – Thursday: 8:00 AM – 4:00 PM"}
                    </p>
                    <p className="text-muted-foreground">
                      {isBn
                        ? "শনিবার: সকাল ৯:০০ – দুপুর ১:০০ • শুক্রবার বন্ধ"
                        : "Saturday: 9:00 AM – 1:00 PM • Closed Friday"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-border/80 pt-4 text-xs leading-relaxed text-muted-foreground">
                {isBn ? (
                  <>
                    ইতিমধ্যে ভর্তি থাকা শিক্ষার্থীর অভিভাবক হলে{" "}
                    <Link
                      href="/login"
                      className="font-medium text-primary hover:underline"
                    >
                      অভিভাবক পোর্টালে লগইন
                    </Link>{" "}
                    করে সরাসরি অফিস স্টাফকে প্রাইভেট মেসেজ পাঠাতে পারবেন।
                  </>
                ) : (
                  <>
                    Already a linked parent?{" "}
                    <Link
                      href="/login"
                      className="font-medium text-primary hover:underline"
                    >
                      Sign in to your Guardian Portal
                    </Link>{" "}
                    to message the School Office directly with read receipts.
                  </>
                )}
              </div>
            </div>

            {/* Campus Map / Location Photo Placeholder */}
            <ImagePlaceholderSlot
              imageUrl={CAMPUS_MAP_IMAGE_URL}
              alt="School campus map or front gate photo"
              aspectClass="aspect-[16/9]"
              slotTitle={
                isBn
                  ? "ক্যাম্পাস ম্যাপ বা স্কুলের ছবি এখানে বসাবেন"
                  : "Place Campus Map or Gate Photo Here"
              }
              slotHint={
                isBn
                  ? "পরবর্তীতে এখানে গুগল ম্যাপ অথবা আপনার স্কুলের প্রবেশপথের ল্যান্ডস্কেপ ছবি (১২০০×৬৭৫ px) বসাতে পারবেন।"
                  : "Add a Google Maps embed or a 16:9 photo of your school campus entrance (1200×675 px) here later."
              }
            />
          </ScrollReveal>

          {/* Right: Contact Form */}
          <ScrollReveal delayMs={90} className="lg:col-span-7">
            <Card className="border-border/90 shadow-sm">
              <CardHeader>
                <CardTitle className="font-serif text-2xl font-medium">
                  {isBn ? "আমাদের বার্তা পাঠান" : "Send Us a Message"}
                </CardTitle>
                <CardDescription>
                  {isBn
                    ? "নিচের ফর্মটি পূরণ করে পাঠালে সরাসরি আমাদের স্কুল অফিসের ইমেইলে পৌঁছে যাবে।"
                    : "Fill out the form below and your inquiry will be delivered directly to our school office."}
                </CardDescription>
              </CardHeader>

              <CardContent>
                {feedback && (
                  <div
                    className={cn(
                      "mb-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm",
                      feedback.type === "success"
                        ? "border-success/25 bg-success-soft text-success"
                        : "border-destructive/25 bg-destructive/5 text-destructive",
                    )}
                  >
                    {feedback.type === "success" ? (
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                    ) : (
                      <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="contact-name">
                        {isBn ? "আপনার নাম *" : "Full Name *"}
                      </Label>
                      <Input
                        id="contact-name"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (fieldErrors.fullName) {
                            setFieldErrors((p) => ({
                              ...p,
                              fullName: undefined,
                            }));
                          }
                        }}
                        placeholder={
                          isBn ? "আপনার পূর্ণ নাম লিখুন" : "Enter your full name"
                        }
                        className={
                          fieldErrors.fullName
                            ? "border-destructive focus-visible:ring-destructive/30"
                            : undefined
                        }
                        required
                      />
                      {fieldErrors.fullName && (
                        <p className="text-xs text-destructive">
                          {fieldErrors.fullName}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="contact-email">
                        {isBn ? "ইমেইল অ্যাড্রেস *" : "Email Address *"}
                      </Label>
                      <Input
                        id="contact-email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (fieldErrors.email) {
                            setFieldErrors((p) => ({ ...p, email: undefined }));
                          }
                        }}
                        placeholder="name@example.com"
                        className={
                          fieldErrors.email
                            ? "border-destructive focus-visible:ring-destructive/30"
                            : undefined
                        }
                        required
                      />
                      {fieldErrors.email && (
                        <p className="text-xs text-destructive">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="contact-phone">
                        {isBn ? "ফোন নম্বর (ঐচ্ছিক)" : "Phone Number (Optional)"}
                      </Label>
                      <Input
                        id="contact-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (fieldErrors.phone) {
                            setFieldErrors((p) => ({ ...p, phone: undefined }));
                          }
                        }}
                        placeholder="01XXXXXXXXX"
                        className={
                          fieldErrors.phone
                            ? "border-destructive focus-visible:ring-destructive/30"
                            : undefined
                        }
                      />
                      {fieldErrors.phone && (
                        <p className="text-xs text-destructive">
                          {fieldErrors.phone}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="contact-topic">
                        {isBn ? "বিষয় নির্বাচন করুন" : "Inquiry Topic"}
                      </Label>
                      <Select
                        id="contact-topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                      >
                        <option value="General Inquiry">
                          {isBn ? "সাধারণ জিজ্ঞাসা" : "General Inquiry"}
                        </option>
                        <option value="Admission Question">
                          {isBn ? "ভর্তি সংক্রান্ত তথ্য" : "Admission Question"}
                        </option>
                        <option value="Fees & Accounts">
                          {isBn ? "বেতন ও ফি হিসাব" : "Fees & Accounts"}
                        </option>
                        <option value="Guardian Portal Support">
                          {isBn
                            ? "অভিভাবক পোর্টাল সহায়তা"
                            : "Guardian Portal Support"}
                        </option>
                        <option value="Other">
                          {isBn ? "অন্যান্য" : "Other"}
                        </option>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="contact-message">
                      {isBn ? "আপনার বার্তা *" : "Your Message *"}
                    </Label>
                    <textarea
                      id="contact-message"
                      rows={6}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (fieldErrors.message) {
                          setFieldErrors((p) => ({ ...p, message: undefined }));
                        }
                      }}
                      placeholder={
                        isBn
                          ? "আপনার প্রশ্ন বা বার্তাটি বিস্তারিত লিখুন..."
                          : "Write your question, admission inquiry, or feedback in detail..."
                      }
                      required
                      className={cn(
                        "flex w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                        fieldErrors.message &&
                          "border-destructive focus-visible:ring-destructive/30",
                      )}
                    />
                    {fieldErrors.message && (
                      <p className="text-xs text-destructive">
                        {fieldErrors.message}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <p className="text-xs text-muted-foreground">
                      {isBn
                        ? "আমরা সাধারণত ১ কর্মদিবসের মধ্যে উত্তর দিয়ে থাকি।"
                        : "Our office typically responds within 1 working day."}
                    </p>
                    <Button
                      type="submit"
                      size="pill"
                      disabled={submitting}
                      className="h-11 px-6"
                    >
                      {submitting ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Send className="size-4" />
                      )}
                      {isBn ? "বার্তা পাঠান" : "Send Message"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </ScrollReveal>
        </div>
      </section>
    </div>
  );
}
