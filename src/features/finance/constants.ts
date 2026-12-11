import type { PaymentMethod } from "../../../prisma/generated/client/client";

export const MONTH_OPTIONS = [
  { value: 1, en: "January", bn: "জানুয়ারি" },
  { value: 2, en: "February", bn: "ফেব্রুয়ারি" },
  { value: 3, en: "March", bn: "মার্চ" },
  { value: 4, en: "April", bn: "এপ্রিল" },
  { value: 5, en: "May", bn: "মে" },
  { value: 6, en: "June", bn: "জুন" },
  { value: 7, en: "July", bn: "জুলাই" },
  { value: 8, en: "August", bn: "আগস্ট" },
  { value: 9, en: "September", bn: "সেপ্টেম্বর" },
  { value: 10, en: "October", bn: "অক্টোবর" },
  { value: 11, en: "November", bn: "নভেম্বর" },
  { value: 12, en: "December", bn: "ডিসেম্বর" },
] as const;

export const PAYMENT_METHODS: { value: PaymentMethod; en: string; bn: string }[] = [
  { value: "CASH", en: "Cash", bn: "নগদ (Cash)" },
  { value: "BKASH", en: "bKash", bn: "বিকাশ (bKash)" },
  { value: "NAGAD", en: "Nagad", bn: "নগদ (Nagad)" },
  { value: "ROCKET", en: "Rocket", bn: "রকেট (Rocket)" },
  { value: "BANK_TRANSFER", en: "Bank Transfer", bn: "ব্যাংক ট্রান্সফার" },
  { value: "CHEQUE", en: "Cheque", bn: "চেক" },
  { value: "OTHER", en: "Other", bn: "অন্যান্য" },
];

export function getMonthLabel(month: number | null | undefined, locale: "en" | "bn" = "en"): string {
  if (!month) return locale === "bn" ? "এককালীন" : "One-time";
  const found = MONTH_OPTIONS.find((m) => m.value === month);
  if (!found) return String(month);
  return locale === "bn" ? found.bn : found.en;
}

export function getPaymentMethodLabel(
  method: PaymentMethod,
  locale: "en" | "bn" = "en",
): string {
  const found = PAYMENT_METHODS.find((m) => m.value === method);
  if (!found) return method;
  return locale === "bn" ? found.bn : found.en;
}

export function formatBdt(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `৳${safe.toLocaleString("en-BD", {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export interface ReceiptSnapshotData {
  receiptNumber: string;
  issuedAt: string;
  invoiceNumber: string;
  invoiceTitle: string;
  billingYear: number;
  billingMonth: number | null;
  studentCode: string;
  studentName: string;
  className: string;
  rollNumber: number;
  academicYearName: string;
  paymentMethod: PaymentMethod;
  referenceNote: string | null;
  paidAmountNow: number;
  invoiceTotal: number;
  invoicePaidTotal: number;
  invoiceDueAfter: number;
  collectedByName: string;
  items: { title: string; amount: number }[];
}
