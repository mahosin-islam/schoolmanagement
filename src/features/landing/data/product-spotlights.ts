export interface ProductSpotlightItem {
  id: string;
  imageUrl: string;
  imageAlt: string;
  urlHint: string;
  titleEn: string;
  titleBn: string;
  paragraphEn: string;
  paragraphBn: string;
  ctaLabelEn: string;
  ctaLabelBn: string;
  ctaHref: string;
}

export const PRODUCT_SPOTLIGHTS: readonly ProductSpotlightItem[] = [
  {
    id: "admission",
    imageUrl:
      "https://res.cloudinary.com/dzoigbkep/image/upload/v1797049608/lrpdkl1xqc6p9ht2nnza.png",
    imageAlt: "New student admission and automatic Student ID assignment screen",
    urlHint: "schoolmanagement.app/admissions",
    titleEn: "Streamlined Student Admission & Auto Guardian Linking",
    titleBn: "সহজ অনলাইন ভর্তি ও অটো গার্ডিয়ান লিংকিং",
    paragraphEn:
      "Accept admission applications online or directly from the school office with optional student photo upload. Every public submission waits safely in the Admin approval queue, and the moment it is approved, the system automatically assigns a permanent sequential Student ID (SM-0001), class roll number, printable ID card, and links the matching Guardian account email.",
    paragraphBn:
      "অনলাইনে অথবা সরাসরি অফিস থেকে শিক্ষার্থীর ছবি ও তথ্যসহ ভর্তি আবেদন গ্রহণ করুন। প্রতিটি পাবলিক আবেদন অ্যাডমিনের রিভিউ লিস্টে নিরাপদে জমা থাকে এবং অনুমোদন করামাত্রই স্থায়ী স্টুডেন্ট আইডি (SM-0001), শ্রেণির রোল নম্বর, প্রিন্টযোগ্য আইডি কার্ড ও অভিভাবকের ইমেইল অটোমেটিক সংযুক্ত হয়ে যায়।",
    ctaLabelEn: "Try Online Admission Form",
    ctaLabelBn: "অনলাইন ভর্তি ফর্ম দেখুন",
    ctaHref: "/admissions",
  },
  {
    id: "academics",
    imageUrl:
      "https://res.cloudinary.com/dzoigbkep/image/upload/v1797049591/bpoythzku7w2cn5tze2g.png",
    imageAlt: "Structured class, academic year, and student intake management screen",
    urlHint: "schoolmanagement.app/admin/academics",
    titleEn: "Structured Classes, Subjects & Multi-Year Enrollment",
    titleBn: "সুশৃঙ্খল শ্রেণি, বিষয় ও শিক্ষাবর্ষ ব্যবস্থাপনা",
    paragraphEn:
      "Organize Academic Years, Classes 1 through 5, custom subject allocations, and full or pass marks from one clean workspace. At the end of each year, promote entire classes in a single click while keeping every student's permanent ID and full enrollment history preserved across sessions without accidental deletions.",
    paragraphBn:
      "শিক্ষাবর্ষ, প্রথম থেকে পঞ্চম শ্রেণি, প্রতিটি ক্লাসের আলাদা বিষয় এবং পূর্ণমান ও পাস নম্বর একটি পরিচ্ছন্ন ড্যাশবোর্ড থেকেই পরিচালনা করুন। বছর শেষে এক ক্লিকেই পুরো শ্রেণির প্রমোশন সম্পন্ন করা যায় এবং প্রতিটি শিক্ষার্থীর স্থায়ী আইডি ও পুরনো শিক্ষাবর্ষের ইতিহাস চিরকাল সংরক্ষিত থাকে।",
    ctaLabelEn: "Explore Academic Programs",
    ctaLabelBn: "একাডেমিক কার্যক্রম দেখুন",
    ctaHref: "/academics",
  },
  {
    id: "marksheet",
    imageUrl:
      "https://res.cloudinary.com/dzoigbkep/image/upload/v1797049662/vh6fmzrntebbj4qgmfq0.png",
    imageAlt: "Official printable academic marksheet with GPA 5.00 grading",
    urlHint: "schoolmanagement.app/guardian/results",
    titleEn: "Verified Exam Results & Official Printable Marksheets",
    titleBn: "যাচাইকৃত পরীক্ষার ফলাফল ও অফিশিয়াল মার্কশিট",
    paragraphEn:
      "Office Staff enters subject marks and exports subject or class tabulation sheets in Excel and PDF, while results stay completely hidden until the Administrator reviews every score and clicks Publish. Once live, Bangladesh GPA (5.00), letter grades, and merit positions calculate automatically so linked parents can view and print official transcripts straight from their phone.",
    paragraphBn:
      "অফিস স্টাফ বিষয়ভিত্তিক নম্বর এন্ট্রি করে এক্সেল বা পিডিএফ শিট তৈরি করতে পারেন, তবে অ্যাডমিন প্রতিটি নম্বর যাচাই করে পাবলিশ না করা পর্যন্ত ফলাফল গোপন থাকে। পাবলিশ হওয়ার সাথে সাথেই অটোমেটিক জিপিএ ৫.০০, লেটার গ্রেড ও মেধাক্রম হিসাব হয়ে যায় এবং অভিভাবকেরা মোবাইল থেকেই অফিশিয়াল মার্কশিট প্রিন্ট করতে পারেন।",
    ctaLabelEn: "Sign in to View Portal",
    ctaLabelBn: "পোর্টালে সাইন ইন করুন",
    ctaHref: "/login",
  },
] as const;
