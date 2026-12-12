export interface DashboardShowcaseSlide {
  id: "admin" | "staff" | "guardian";
  order: string;
  imageUrl: string;
  urlPath: string;
  roleEn: string;
  roleBn: string;
  captionEn: string;
  captionBn: string;
  accentDotClass: string;
}

export const DASHBOARD_SHOWCASE_SLIDES: readonly DashboardShowcaseSlide[] = [
  {
    id: "admin",
    order: "01",
    imageUrl:
      "https://res.cloudinary.com/dzoigbkep/image/upload/v1797049576/vek9t50ila9omd8h31jj.png",
    urlPath: "schoolmanagement.app/admin",
    roleEn: "Administrator",
    roleBn: "অ্যাডমিনিস্ট্রেটর",
    captionEn: "Full school overview, admissions, academics & result publishing",
    captionBn: "সম্পূর্ণ স্কুল ওভারভিউ, ভর্তি অনুমোদন, একাডেমিক ও রেজাল্ট পাবলিশ",
    accentDotClass: "bg-[#f15a24]",
  },
  {
    id: "staff",
    order: "02",
    imageUrl:
      "https://res.cloudinary.com/dzoigbkep/image/upload/v1797049560/zfxpecgoh9pc08j4guq8.png",
    urlPath: "schoolmanagement.app/staff",
    roleEn: "Office Staff",
    roleBn: "অফিস স্টাফ",
    captionEn: "Daily fee collection, due sheets, marks entry & guardian alerts",
    captionBn: "দৈনিক ফি সংগ্রহ, বকেয়া শিট, মার্কস এন্ট্রি ও গার্ডিয়ান নোটিফিকেশন",
    accentDotClass: "bg-amber-500",
  },
  {
    id: "guardian",
    order: "03",
    imageUrl:
      "https://res.cloudinary.com/dzoigbkep/image/upload/v1797049648/g22url7oj2q1qyxxebp8.png",
    urlPath: "schoolmanagement.app/guardian",
    roleEn: "Guardian Portal",
    roleBn: "অভিভাবক পোর্টাল",
    captionEn: "Linked children profiles, fee receipts, published marksheets & notices",
    captionBn: "সন্তানের প্রোফাইল, ফি রশিদ, প্রকাশিত মার্কশিট ও স্কুল নোটিশ",
    accentDotClass: "bg-emerald-500",
  },
] as const;
