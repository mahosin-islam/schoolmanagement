export interface ProductSpotlightItem {
  id: string;
  imageUrl: string;
  imageAlt: string;
  titleEn: string;
  titleBn: string;
  paragraphEn: string;
  paragraphBn: string;
}

export const PRODUCT_SPOTLIGHTS: readonly ProductSpotlightItem[] = [
  {
    id: "academics",
    imageUrl:
      "https://res.cloudinary.com/dzoigbkep/image/upload/v1797049591/bpoythzku7w2cn5tze2g.png",
    imageAlt:
      "Structured class, academic year, and subject management workspace",
    titleEn: "Structured Classes, Subjects & Multi-Year Enrollment.",
    titleBn: "সুশৃঙ্খল শ্রেণি, বিষয় ও শিক্ষাবর্ষ ব্যবস্থাপনা।",
    paragraphEn:
      "Organize Academic Years, Classes 1 through 5, custom subject allocations, and full or pass marks from one clean workspace. At the end of each year, promote entire classes in a single click while keeping every student's permanent ID and full enrollment history preserved across sessions.",
    paragraphBn:
      "শিক্ষাবর্ষ, প্রথম থেকে পঞ্চম শ্রেণি, প্রতিটি ক্লাসের আলাদা বিষয় এবং পূর্ণমান ও পাস নম্বর একটি পরিচ্ছন্ন ড্যাশবোর্ড থেকেই পরিচালনা করুন। বছর শেষে এক ক্লিকেই পুরো শ্রেণির প্রমোশন সম্পন্ন করা যায় এবং প্রতিটি শিক্ষার্থীর স্থায়ী আইডি ও পুরনো শিক্ষাবর্ষের ইতিহাস চিরকাল সংরক্ষিত থাকে।",
  },
  {
    id: "marksheet",
    imageUrl:
      "https://res.cloudinary.com/dzoigbkep/image/upload/v1797049662/vh6fmzrntebbj4qgmfq0.png",
    imageAlt: "Official printable academic marksheet with GPA 5.00 grading",
    titleEn: "Marks in. Official results out.",
    titleBn: "নম্বর এন্ট্রি থেকে অফিশিয়াল মার্কশিট প্রকাশ।",
    paragraphEn:
      "Office Staff enters subject marks and exports subject or class tabulation sheets in Excel and PDF, while results stay hidden until the Administrator reviews every score and clicks Publish. Bangladesh GPA (5.00), letter grades, and merit positions calculate automatically so linked parents can print transcripts from their phone.",
    paragraphBn:
      "অফিস স্টাফ বিষয়ভিত্তিক নম্বর এন্ট্রি করে এক্সেল বা পিডিএফ শিট তৈরি করতে পারেন, তবে অ্যাডমিন প্রতিটি নম্বর যাচাই করে পাবলিশ না করা পর্যন্ত ফলাফল গোপন থাকে। পাবলিশ হওয়ার সাথে সাথেই অটোমেটিক জিপিএ ৫.০০, লেটার গ্রেড ও মেধাক্রম হিসাব হয়ে যায় এবং অভিভাবকেরা মোবাইল থেকেই অফিশিয়াল মার্কশিট প্রিন্ট করতে পারেন।",
  },
] as const;
