"use client";

import Link from "next/link";
import { ArrowRight, MapPin, Mail, Phone } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ScrollReveal } from "@/features/landing/components/scroll-reveal";
import { ImagePlaceholderSlot } from "@/features/public/components/image-placeholder-slot";
import { useLanguage } from "@/lib/i18n/language-provider";
import { cn } from "@/lib/utils";

/**
 * Paste your real Cloudinary image URLs here anytime to replace the placeholder slots automatically.
 */
const ABOUT_PHOTO_SLOTS = {
  campusHero:
    "https://res.cloudinary.com/dzoigbkep/image/upload/v1797073093/bukacygfuhwc2nzum2mh.png" as
      | string
      | null,
  principalPortrait: null as string | null,
  classrooms: null as string | null,
  libraryAndLab: null as string | null,
  playgroundAndEvents: null as string | null,
};

export interface PublicSchoolProfile {
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
}

interface AboutPageContentProps {
  school: PublicSchoolProfile;
}

export function AboutPageContent({ school }: AboutPageContentProps) {
  const { locale } = useLanguage();
  const isBn = locale === "bn";
  const schoolName = school.name || "School Management";

  return (
    <div className="w-full">
      {/* 1. Opening Editorial Introduction + Campus Main Photo Slot */}
      <section className="bg-brand-aura w-full px-4 pt-14 pb-16 sm:px-6 sm:pt-20 sm:pb-24 lg:px-10 xl:px-14">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <ScrollReveal className="space-y-5 lg:col-span-6">
            <h1 className="font-serif text-4xl font-medium leading-[1.12] tracking-tight text-foreground sm:text-5xl">
              {isBn
                ? `${schoolName} — যত্ন, শৃঙ্খলা ও আধুনিক শিক্ষার সমন্বয়`
                : `Shaping confident young learners at ${schoolName}`}
            </h1>

            <p className="text-base leading-relaxed text-muted-foreground">
              {isBn
                ? `${schoolName} একটি শিক্ষার্থী-কেন্দ্রিক প্রাথমিক শিক্ষা প্রতিষ্ঠান, যেখানে প্রথম থেকে পঞ্চম শ্রেণি পর্যন্ত প্রতিটি শিশুর মৌলিক জ্ঞান, নৈতিক মূল্যবোধ ও সৃজনশীল চিন্তাধারা গড়ে তোলার ওপর সর্বাধিক গুরুত্ব দেওয়া হয়। আমাদের বিশ্বাস, সুন্দর পরিবেশ এবং শিক্ষক-অভিভাবকের নিয়মিত সমন্বয়ই একটি শিশুর ভবিষ্যতের শক্ত ভিত্তি তৈরি করে।`
                : `${schoolName} is a student-focused primary school dedicated to building strong academic foundations, curiosity, and character from Class 1 through Class 5. We believe every child thrives best when attentive classroom teaching is paired with clear, transparent communication between teachers, office staff, and families.`}
            </p>

            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {isBn
                ? "কাগজপত্রের জটিলতা কমিয়ে প্রতিটি শিক্ষার্থীর ভর্তি, স্থায়ী আইডি কার্ড, মাসিক বেতন রশিদ, পরীক্ষার ফলাফল এবং জরুরি নোটিশকে আমরা একটি আধুনিক ডিজিটাল প্ল্যাটফর্মে নিয়ে এসেছি—যাতে অভিভাবকেরা ঘরে বসেই সন্তানের পড়াশোনার প্রতিটি আপডেট জানতে পারেন।"
                : "To remove guesswork and paperwork delays for parents, we run our admissions, permanent student IDs, monthly fee receipts, verified GPA marksheets, and school notices on one unified digital platform—keeping families informed without needing repeated office visits."}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/admissions"
                className={cn(
                  buttonVariants({ variant: "default", size: "pill" }),
                  "h-11 px-6 text-sm",
                )}
              >
                {isBn ? "অনলাইন ভর্তি আবেদন" : "Apply for Admission"}
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/contact"
                className={cn(
                  buttonVariants({ variant: "outline", size: "pill" }),
                  "h-11 bg-background/80 px-6 text-sm",
                )}
              >
                {isBn ? "অফিসে যোগাযোগ করুন" : "Contact School Office"}
              </Link>
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={100} className="lg:col-span-6">
            <ImagePlaceholderSlot
              imageUrl={ABOUT_PHOTO_SLOTS.campusHero}
              alt="School campus main building photo"
              aspectClass="aspect-[16/11]"
              slotTitle={
                isBn
                  ? "ক্যাম্পাস বা মূল ভবনের ছবি এখানে বসাবেন"
                  : "Place School Campus Photo Here"
              }
              slotHint={
                isBn
                  ? "প্রস্তাবিত: স্কুল ভবন, গেট বা সকালের অ্যাসেম্বলির ল্যান্ডস্কেপ ছবি (১২০০×৮২৫ px)"
                  : "Recommended: Wide landscape photo of your school building or morning assembly (1200×825 px)"
              }
            />
          </ScrollReveal>
        </div>
      </section>

      {/* 2. Mission, Vision & Our Story (Flowing Editorial Paragraphs) */}
      <section className="w-full border-y border-border/70 bg-background px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
        <div className="mx-auto max-w-6xl space-y-12">
          <ScrollReveal className="max-w-3xl space-y-4">
            <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
              {isBn
                ? "আমাদের লক্ষ্য, দর্শন এবং শিক্ষাদানের ধারা"
                : "Our mission, vision, and how we teach"}
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              {isBn
                ? "একটি ভালো স্কুল শুধু মুখস্থ বিদ্যায় সীমাবদ্ধ থাকে না। প্রথম শ্রেণি থেকে পঞ্চম শ্রেণি পর্যন্ত সময়টা হলো একজন শিক্ষার্থীর ভাষা দক্ষতা, গাণিতিক যুক্তি, বিজ্ঞানমনস্কতা এবং সামাজিক আচরণ শেখার সবচেয়ে গুরুত্বপূর্ণ অধ্যায়। আমাদের অভিজ্ঞ শিক্ষকবৃন্দ প্রতিটি শ্রেণির সিলেবাসকে আনন্দদায়ক ও সহজবোধ্য করে উপস্থাপন করেন, যাতে কোনো শিক্ষার্থী পিছিয়ে না পড়ে।"
                : "A great school goes far beyond memorization. The primary years from Class 1 to Class 5 shape how a child reads, reasons with numbers, asks questions about science, and treats classmates with respect. Our teachers focus on steady, joyful classroom learning so every student builds confidence at their own pace without being left behind."}
            </p>
          </ScrollReveal>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <ScrollReveal>
              <div className="h-full rounded-2xl border border-border bg-surface/60 p-7 sm:p-8">
                <h3 className="font-serif text-2xl font-medium text-foreground">
                  {isBn ? "আমাদের লক্ষ্য (Mission)" : "Our Mission"}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {isBn
                    ? "নিরাপদ, আনন্দময় এবং সুশৃঙ্খল শ্রেণিকক্ষে বাংলা, ইংরেজি, গণিত, বিজ্ঞান ও নৈতিক শিক্ষার মজবুত ভিত্তি গড়ে তোলা—পাশাপাশি প্রতিটি শিক্ষার্থীর অগ্রগতি, ফি হিসাব ও পরীক্ষার ফলাফলে শতভাগ স্বচ্ছতা নিশ্চিত করা।"
                    : "To provide a safe, disciplined, and encouraging classroom environment where every child masters Bangla, English, Mathematics, Science, and moral values—supported by transparent academic reporting and clear parent communication."}
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={90}>
              <div className="h-full rounded-2xl border border-border bg-surface/60 p-7 sm:p-8">
                <h3 className="font-serif text-2xl font-medium text-foreground">
                  {isBn ? "আমাদের স্বপ্ন (Vision)" : "Our Vision"}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {isBn
                    ? "এমন এক প্রজন্ম গড়ে তোলা যারা একাডেমিক সাফল্যের পাশাপাশি সৎ, মানবিক এবং আধুনিক প্রযুক্তির সাথে তাল মিলিয়ে এগিয়ে যেতে সক্ষম—এবং আমাদের স্কুলকে অভিভাবকদের সবচেয়ে বিশ্বস্ত শিক্ষালয়ে পরিণত করা।"
                    : "To nurture thoughtful, capable, and compassionate young learners who transition smoothly into secondary education—while setting a modern standard for trustworthy, digitally organized schools across Bangladesh."}
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 3. Principal's Message + Portrait Placeholder Slot */}
      <section className="w-full bg-surface/55 px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <ScrollReveal className="lg:col-span-4">
            <ImagePlaceholderSlot
              imageUrl={ABOUT_PHOTO_SLOTS.principalPortrait}
              alt="Principal portrait photo"
              aspectClass="aspect-[4/5]"
              slotTitle={
                isBn
                  ? "প্রধান শিক্ষকের ছবি এখানে বসাবেন"
                  : "Place Principal Portrait Here"
              }
              slotHint={
                isBn
                  ? "প্রস্তাবিত: প্রধান শিক্ষকের ফর্মাল পোর্ট্রেট ছবি (৬০০×৭৫০ px)"
                  : "Recommended: Formal portrait photo of the Principal / Headmaster (600×750 px)"
              }
            />
          </ScrollReveal>

          <ScrollReveal delayMs={90} className="space-y-4 lg:col-span-8">
            <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
              {isBn ? "প্রধান শিক্ষকের বাণী" : "Message from the Principal"}
            </h2>

            <p className="text-base leading-relaxed text-muted-foreground">
              {isBn
                ? `প্রিয় অভিভাবক ও শুভানুধ্যায়ীবৃন্দ, ${schoolName}-এ আপনাদের স্বাগতম। একটি শিশুর জীবনের প্রথম কয়েকটি শিক্ষাবর্ষ তার পুরো ভবিষ্যতের মানসিকতা ও আত্মবিশ্বাস তৈরি করে দেয়। সেই দায়িত্ববোধ থেকেই আমরা শুধু পাঠ্যবই পড়ানোয় নয়, বরং প্রতিটি শিক্ষার্থীর ব্যক্তিগত যত্ন, নিয়মিত মূল্যায়ন ও সুন্দর আচরণ গঠনে সমানভাবে কাজ করি।`
                : `Dear Parents and Well-Wishers, welcome to ${schoolName}. A child's earliest years at school shape their curiosity, habits, and confidence for life. That is why our teachers devote as much care to encouraging questions, discipline, and kindness as they do to textbooks and examinations.`}
            </p>

            <p className="text-base leading-relaxed text-muted-foreground">
              {isBn
                ? "আমরা বিশ্বাস করি, অভিভাবকের সাথে স্কুলের যোগাযোগ যত সহজ ও স্বচ্ছ হবে, সন্তানের পড়াশোনার মান তত দ্রুত উন্নত হবে। আমাদের অনলাইন অভিভাবক পোর্টালের মাধ্যমে আপনারা যেকোনো সময় সন্তানের মাসিক ফি রশিদ, যাচাইকৃত মার্কশিট এবং স্কুলের জরুরি নোটিশ দেখতে পারবেন। আপনাদের আস্থা ও সহযোগিতার জন্য আন্তরিক ধন্যবাদ।"
                : "We strongly believe that education succeeds best as a partnership between teachers and families. Through our digital Guardian Portal, you can follow your child's monthly fee history, official published marksheets, and school announcements at any moment. Thank you for trusting us with your children's formative years."}
            </p>

            <div className="border-t border-border/80 pt-4">
              <p className="text-base font-medium text-foreground">
                {isBn ? "প্রধান শিক্ষক" : "Headmaster / Principal"}
              </p>
              <p className="text-sm text-muted-foreground">{schoolName}</p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 4. Campus Life & Facilities (3 Clean Photo Slots with Narrative Captions) */}
      <section className="w-full border-t border-border/70 bg-background px-4 py-16 sm:px-6 sm:py-24 lg:px-10 xl:px-14">
        <div className="mx-auto max-w-6xl">
          <ScrollReveal className="max-w-2xl space-y-3">
            <h2 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
              {isBn
                ? "ক্যাম্পাস পরিবেশ ও শিক্ষার সুযোগ-সুবিধা"
                : "Campus life and learning facilities"}
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              {isBn
                ? "আলো-বাতাসপূর্ণ শ্রেণিকক্ষ, বই পড়ার অভ্যাস গড়ার লাইব্রেরি এবং সহশিক্ষা কার্যক্রম—সব মিলিয়ে শিশুদের জন্য একটি প্রাণবন্ত ক্যাম্পাস।"
                : "Bright classrooms, a welcoming reading space, and active co-curricular programs help students enjoy coming to school every morning."}
            </p>
          </ScrollReveal>

          <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-3">
            <ScrollReveal>
              <div className="space-y-3.5">
                <ImagePlaceholderSlot
                  imageUrl={ABOUT_PHOTO_SLOTS.classrooms}
                  alt="Classrooms photo"
                  aspectClass="aspect-[4/3]"
                  slotTitle={
                    isBn ? "শ্রেণিকক্ষের ছবি বসাবেন" : "Place Classroom Photo Here"
                  }
                  slotHint={
                    isBn
                      ? "পাঠদান বা পরিচ্ছন্ন ক্লাসরুমের ছবি (৮০০×৬০০ px)"
                      : "Students learning in a bright classroom (800×600 px)"
                  }
                />
                <h3 className="text-lg font-medium text-foreground">
                  {isBn
                    ? "মনোরম ও আধুনিক শ্রেণিকক্ষ"
                    : "Focused, Welcoming Classrooms"}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {isBn
                    ? "পর্যাপ্ত আলো-বাতাস ও সুশৃঙ্খল আসন ব্যবস্থার মাধ্যমে প্রতিটি শিক্ষার্থীর প্রতি শিক্ষকের ব্যক্তিগত নজরদারি নিশ্চিত করা হয়।"
                    : "Well-lit, comfortable classrooms sized so teachers can notice and support every individual learner during lessons."}
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={90}>
              <div className="space-y-3.5">
                <ImagePlaceholderSlot
                  imageUrl={ABOUT_PHOTO_SLOTS.libraryAndLab}
                  alt="Library and computer room photo"
                  aspectClass="aspect-[4/3]"
                  slotTitle={
                    isBn
                      ? "লাইব্রেরি বা ল্যাবের ছবি বসাবেন"
                      : "Place Library / Activity Photo Here"
                  }
                  slotHint={
                    isBn
                      ? "বই পড়া বা বিজ্ঞান/কম্পিউটার কার্যক্রমের ছবি (৮০০×৬০০ px)"
                      : "Reading corner, library, or hands-on activity room (800×600 px)"
                  }
                />
                <h3 className="text-lg font-medium text-foreground">
                  {isBn
                    ? "পাঠাগার ও সৃজনশীল চর্চা"
                    : "Reading Corner & Practical Learning"}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {isBn
                    ? "বয়স-উপযোগী গল্পের বই, ছবি আঁকা এবং হাতে-কলমে বিজ্ঞান শিক্ষার মাধ্যমে শিশুদের কৌতূহল ও পড়ার অভ্যাস গড়ে তোলা হয়।"
                    : "Age-appropriate storybooks, drawing, and simple science demonstrations encourage curiosity beyond standard textbooks."}
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delayMs={180}>
              <div className="space-y-3.5">
                <ImagePlaceholderSlot
                  imageUrl={ABOUT_PHOTO_SLOTS.playgroundAndEvents}
                  alt="Playground and annual sports photo"
                  aspectClass="aspect-[4/3]"
                  slotTitle={
                    isBn
                      ? "খেলাধুলা বা অনুষ্ঠানের ছবি বসাবেন"
                      : "Place Sports / Cultural Event Photo Here"
                  }
                  slotHint={
                    isBn
                      ? "বার্ষিক ক্রীড়া, সাংস্কৃতিক অনুষ্ঠান বা খেলার মাঠের ছবি (৮০০×৬০০ px)"
                      : "Annual sports day, prize-giving, or campus playground (800×600 px)"
                  }
                />
                <h3 className="text-lg font-medium text-foreground">
                  {isBn
                    ? "খেলাধুলা ও সাংস্কৃতিক আয়োজন"
                    : "Sports & Cultural Programs"}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {isBn
                    ? "বার্ষিক ক্রীড়া প্রতিযোগিতা, জাতীয় দিবস উদ্‌যাপন ও সাংস্কৃতিক অনুষ্ঠানের মাধ্যমে শিক্ষার্থীদের নেতৃত্ব ও দলগত মানসিকতা বিকশিত হয়।"
                    : "Annual sports days, national observances, and cultural programs nurture teamwork, stage confidence, and healthy friendships."}
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 5. Live Campus Summary Strip */}
      <section className="w-full border-t border-border/70 bg-surface/65 px-4 py-14 sm:px-6 lg:px-10 xl:px-14">
        <ScrollReveal className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-background p-6 sm:p-8 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <h2 className="font-serif text-2xl font-medium text-foreground sm:text-3xl">
              {isBn
                ? "সরাসরি আমাদের ক্যাম্পাস ঘুরে দেখুন"
                : "Visit our campus or speak with our office"}
            </h2>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              {school.address && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4 text-primary" />
                  {school.address}
                </span>
              )}
              {school.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="size-4 text-primary" />
                  {school.phone}
                </span>
              )}
              {school.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="size-4 text-primary" />
                  {school.email}
                </span>
              )}
            </div>
          </div>

          <Link
            href="/contact"
            className={cn(
              buttonVariants({ variant: "default", size: "pill" }),
              "h-11 shrink-0 px-6 text-sm",
            )}
          >
            {isBn ? "যোগাযোগের পেজে যান" : "Go to Contact Page"}
            <ArrowRight className="size-4" />
          </Link>
        </ScrollReveal>
      </section>
    </div>
  );
}
