"use server";

import { getSchoolProfileInfo } from "@/features/students/queries";
import { sendEmail } from "@/lib/email";

export interface ContactInquiryInput {
  fullName: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
}

export type ContactInquiryResult =
  | { success: true; message: string }
  | {
      success: false;
      error: string;
      fieldErrors?: Partial<Record<keyof ContactInquiryInput, string>>;
    };

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function submitContactInquiryAction(
  input: ContactInquiryInput,
): Promise<ContactInquiryResult> {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone?.trim() ?? "";
  const topic = input.topic.trim() || "General Inquiry";
  const message = input.message.trim();

  const fieldErrors: Partial<Record<keyof ContactInquiryInput, string>> = {};

  if (fullName.length < 2) {
    fieldErrors.fullName = "Please enter your full name.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fieldErrors.email = "Please enter a valid email address.";
  }

  if (phone && !/^[0-9+\-\s()]{7,18}$/.test(phone)) {
    fieldErrors.phone = "Please enter a valid phone number.";
  }

  if (message.length < 10) {
    fieldErrors.message =
      "Please write at least 10 characters so our office can help you.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      error: "Please fix the highlighted fields before sending.",
      fieldErrors,
    };
  }

  try {
    const school = await getSchoolProfileInfo();
    const targetOfficeEmail =
      process.env.SMTP_USER?.trim() || school.email?.trim() || "";

    if (targetOfficeEmail) {
      const safeName = escapeHtml(fullName);
      const safeEmail = escapeHtml(email);
      const safePhone = escapeHtml(phone || "Not provided");
      const safeTopic = escapeHtml(topic);
      const safeMessage = escapeHtml(message).replaceAll("\n", "<br />");

      await sendEmail({
        to: targetOfficeEmail,
        subject: `[Website Inquiry: ${topic}] from ${fullName}`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #27272a; max-width: 580px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 16px; overflow: hidden;">
            <div style="background: linear-gradient(135deg, #f9733a, #e54d1a); padding: 18px 24px; color: #ffffff;">
              <p style="margin: 0; font-size: 16px; font-weight: 600;">${escapeHtml(school.name)}</p>
              <p style="margin: 3px 0 0; font-size: 12px; opacity: 0.9;">New Contact Page Inquiry</p>
            </div>
            <div style="padding: 22px 24px;">
              <p style="margin: 0 0 8px; font-size: 14px;"><strong>From:</strong> ${safeName} (${safeEmail})</p>
              <p style="margin: 0 0 8px; font-size: 14px;"><strong>Phone:</strong> ${safePhone}</p>
              <p style="margin: 0 0 16px; font-size: 14px;"><strong>Topic:</strong> ${safeTopic}</p>
              <div style="background-color: #f8f7f4; border-left: 3px solid #f15a24; padding: 14px 16px; border-radius: 8px; font-size: 14px;">
                ${safeMessage}
              </div>
            </div>
          </div>
        `.trim(),
        text: [
          `New Contact Inquiry — ${school.name}`,
          `From: ${fullName} (${email})`,
          `Phone: ${phone || "Not provided"}`,
          `Topic: ${topic}`,
          "",
          message,
        ].join("\n"),
      }).catch((err) => {
        console.error("[submitContactInquiryAction] email send warning:", err);
      });
    }

    return {
      success: true,
      message:
        "Thank you for reaching out. Our school office has received your message and will reply shortly.",
    };
  } catch (error) {
    console.error("[submitContactInquiryAction]", error);
    return {
      success: false,
      error: "Could not submit your inquiry right now. Please try again shortly.",
    };
  }
}
