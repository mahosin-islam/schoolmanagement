"use client";

import { GraduationCap } from "lucide-react";
import {
  formatBdt,
  getMonthLabel,
  getPaymentMethodLabel,
  type ReceiptSnapshotData,
} from "@/features/finance/constants";
import type { IdCardSchoolProfile } from "@/features/students/components/student-id-card";
import { useLanguage } from "@/lib/i18n/language-provider";

interface FeeReceiptCardProps {
  receipt: ReceiptSnapshotData;
  school: IdCardSchoolProfile;
}

export function FeeReceiptCard({ receipt, school }: FeeReceiptCardProps) {
  const { locale } = useLanguage();
  const isBn = locale === "bn";
  const issuedDate = new Date(receipt.issuedAt).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="id-card-sheet mx-auto max-w-2xl overflow-hidden rounded-2xl border border-border bg-white text-zinc-900 shadow-sm print:max-w-none print:border-zinc-300 print:shadow-none">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 bg-gradient-to-r from-[#fff2eb] via-white to-white px-6 py-5">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#f9733a] to-[#e54d1a] text-white">
            <GraduationCap className="size-6" />
          </span>
          <div>
            <h3 className="text-lg font-bold tracking-tight text-zinc-900">
              {school.name}
            </h3>
            {school.address && (
              <p className="text-xs text-zinc-500">{school.address}</p>
            )}
            {(school.phone || school.email) && (
              <p className="text-xs text-zinc-500">
                {[school.phone, school.email].filter(Boolean).join(" • ")}
              </p>
            )}
          </div>
        </div>

        <div className="text-right">
          <p className="text-xs font-bold uppercase tracking-wider text-[#c2410c]">
            {isBn ? "ফি প্রদানের রসিদ" : "Official Payment Receipt"}
          </p>
          <p className="mt-0.5 font-mono text-base font-bold text-zinc-900">
            {receipt.receiptNumber}
          </p>
          <p className="text-xs text-zinc-500">
            {isBn ? "তারিখ:" : "Date:"} {issuedDate}
          </p>
        </div>
      </div>

      {/* Student & Invoice Info */}
      <div className="grid grid-cols-2 gap-3 border-b border-zinc-200 bg-[#f8f7f4] px-6 py-4 text-xs sm:grid-cols-4">
        <div>
          <p className="text-zinc-500">{isBn ? "শিক্ষার্থীর নাম" : "Student Name"}</p>
          <p className="mt-0.5 font-semibold text-zinc-900">{receipt.studentName}</p>
        </div>
        <div>
          <p className="text-zinc-500">{isBn ? "স্টুডেন্ট আইডি" : "Student ID"}</p>
          <p className="mt-0.5 font-mono font-bold text-[#c2410c]">
            {receipt.studentCode}
          </p>
        </div>
        <div>
          <p className="text-zinc-500">{isBn ? "শ্রেণি ও রোল" : "Class & Roll"}</p>
          <p className="mt-0.5 font-semibold text-zinc-900">
            {receipt.className} (#{receipt.rollNumber})
          </p>
        </div>
        <div>
          <p className="text-zinc-500">{isBn ? "বিলের মাস" : "Billing Period"}</p>
          <p className="mt-0.5 font-semibold text-zinc-900">
            {getMonthLabel(receipt.billingMonth, locale)} {receipt.billingYear}
          </p>
        </div>
      </div>

      {/* Line items */}
      <div className="px-6 py-5">
        <div className="mb-3 flex items-center justify-between text-xs text-zinc-500">
          <span>
            {isBn ? "ইনভয়েস:" : "Invoice:"}{" "}
            <strong className="font-mono text-zinc-800">
              {receipt.invoiceNumber}
            </strong>{" "}
            — {receipt.invoiceTitle}
          </span>
          <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 font-medium text-zinc-700">
            {getPaymentMethodLabel(receipt.paymentMethod, locale)}
          </span>
        </div>

        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-xs uppercase text-zinc-500">
              <th className="pb-2 font-medium">
                {isBn ? "বিবরণ" : "Fee Description"}
              </th>
              <th className="pb-2 text-right font-medium">
                {isBn ? "টাকা" : "Amount"}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {receipt.items.map((item, idx) => (
              <tr key={idx}>
                <td className="py-2.5 text-zinc-800">{item.title}</td>
                <td className="py-2.5 text-right font-medium text-zinc-900">
                  {formatBdt(item.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="mt-4 space-y-1.5 border-t border-zinc-200 pt-3 text-sm">
          <div className="flex justify-between text-zinc-600">
            <span>{isBn ? "মোট বিল" : "Invoice Total"}</span>
            <span>{formatBdt(receipt.invoiceTotal)}</span>
          </div>
          <div className="flex justify-between text-base font-bold text-emerald-700">
            <span>{isBn ? "আজ পরিশোধিত" : "Paid Now"}</span>
            <span>{formatBdt(receipt.paidAmountNow)}</span>
          </div>
          <div className="flex justify-between text-xs text-zinc-600">
            <span>{isBn ? "মোট পরিশোধিত" : "Total Paid on Invoice"}</span>
            <span>{formatBdt(receipt.invoicePaidTotal)}</span>
          </div>
          <div className="flex justify-between text-sm font-semibold text-zinc-900">
            <span>{isBn ? "অবশিষ্ট বকেয়া" : "Remaining Due"}</span>
            <span className={receipt.invoiceDueAfter > 0 ? "text-amber-700" : "text-emerald-700"}>
              {formatBdt(receipt.invoiceDueAfter)}
            </span>
          </div>
        </div>

        {receipt.referenceNote && (
          <p className="mt-3 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
            <strong>{isBn ? "রেফারেন্স:" : "Reference:"}</strong>{" "}
            {receipt.referenceNote}
          </p>
        )}

        {/* Signatures */}
        <div className="mt-8 flex items-end justify-between border-t border-dashed border-zinc-200 pt-4 text-xs text-zinc-500">
          <div>
            <p className="font-medium text-zinc-800">{receipt.collectedByName}</p>
            <p>{isBn ? "আদায়কারী (অফিস স্টাফ)" : "Collected By"}</p>
          </div>
          <div className="text-right">
            <div className="mb-1 ml-auto h-px w-32 bg-zinc-400" />
            <p>{isBn ? "স্বাক্ষর ও সিল" : "Authorized Signature"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
