import nodemailer from "nodemailer";
import { Resend } from "resend";
import {
  buildPasswordResetEmailTemplate,
  buildSchoolMessageEmailTemplate,
  buildVerificationEmailTemplate,
} from "./templates";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  devActionUrl?: string;
}

export interface SendEmailResult {
  delivered: boolean;
  provider?: "smtp" | "resend";
  id?: string;
  reason?: string;
}

const PLACEHOLDER_KEYS = new Set([
  "",
  "re_your_resend_api_key",
  "your_resend_api_key",
  "your_gmail_app_password",
]);

let resendClient: Resend | null = null;
let smtpTransporter: ReturnType<typeof nodemailer.createTransport> | null = null;
let smtpConfigFingerprint = "";

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() ?? "";
  const user = process.env.SMTP_USER?.trim() ?? "";
  const pass = process.env.SMTP_PASS?.trim() ?? "";
  const port = Number(process.env.SMTP_PORT?.trim() || "465");

  if (!host || !user || !pass || PLACEHOLDER_KEYS.has(pass)) {
    return null;
  }

  const from =
    process.env.SMTP_FROM?.trim() || `School Management <${user}>`;

  return {
    host,
    port: Number.isFinite(port) && port > 0 ? port : 465,
    user,
    pass,
    from,
  };
}

function getSmtpTransporter() {
  const config = getSmtpConfig();
  if (!config) return null;

  const fingerprint = `${config.host}:${config.port}:${config.user}`;
  if (!smtpTransporter || smtpConfigFingerprint !== fingerprint) {
    smtpTransporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });
    smtpConfigFingerprint = fingerprint;
  }

  return { transporter: smtpTransporter, from: config.from };
}

function getResendApiKey(): string | null {
  const key = process.env.RESEND_API_KEY?.trim() ?? "";
  if (!key || PLACEHOLDER_KEYS.has(key)) {
    return null;
  }
  return key;
}

function getEmailFrom(): string | null {
  const from = process.env.EMAIL_FROM?.trim() ?? "";
  if (!from) {
    return null;
  }
  return from;
}

export function isEmailConfigured(): boolean {
  return Boolean(getSmtpConfig() || (getResendApiKey() && getEmailFrom()));
}

function getResendClient(): Resend | null {
  const apiKey = getResendApiKey();
  if (!apiKey) {
    return null;
  }

  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }

  return resendClient;
}

export async function sendEmail(
  input: SendEmailInput,
): Promise<SendEmailResult> {
  // 1. Prefer SMTP (e.g., Gmail App Password) when configured — delivers to ANY recipient email.
  const smtp = getSmtpTransporter();
  if (smtp) {
    try {
      const info = await smtp.transporter.sendMail({
        from: smtp.from,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });

      return {
        delivered: true,
        provider: "smtp",
        id: info.messageId,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown SMTP error";
      console.error("[School Management Email] SMTP send failed:", message);
      if (process.env.NODE_ENV !== "production" && input.devActionUrl) {
        console.warn(
          `[School Management Email] Dev fallback link for ${input.to}: ${input.devActionUrl}`,
        );
      }
      throw new Error(`SMTP email delivery failed: ${message}`);
    }
  }

  // 2. Fall back to Resend (note: onboarding@resend.dev only delivers to the Resend account owner's email).
  const client = getResendClient();
  const from = getEmailFrom();

  if (!client || !from) {
    console.warn(
      `[School Management Email] Skipped sending "${input.subject}" to ${input.to}: configure SMTP_* or RESEND_API_KEY + EMAIL_FROM in .env.`,
    );
    if (process.env.NODE_ENV !== "production" && input.devActionUrl) {
      console.info(
        `[School Management Email] Dev link for ${input.to}: ${input.devActionUrl}`,
      );
    }
    return {
      delivered: false,
      reason: "Email provider credentials are not configured.",
    };
  }

  const { data, error } = await client.emails.send({
    from,
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });

  if (error) {
    console.error("[School Management Email] Resend send failed:", error.message);
    if (process.env.NODE_ENV !== "production" && input.devActionUrl) {
      console.warn(
        `[School Management Email] Tip: Resend onboarding@resend.dev only sends to your own Resend email. Configure SMTP_* in .env (Gmail App Password) to send to any email.\nDev link for ${input.to}: ${input.devActionUrl}`,
      );
    }
    throw new Error(`Email delivery failed: ${error.message}`);
  }

  return {
    delivered: true,
    provider: "resend",
    id: data?.id,
  };
}

export async function sendVerificationEmailMessage(params: {
  to: string;
  name: string;
  url: string;
}): Promise<SendEmailResult> {
  const template = buildVerificationEmailTemplate({
    name: params.name,
    url: params.url,
  });

  return sendEmail({
    to: params.to,
    ...template,
    devActionUrl: params.url,
  });
}

export async function sendPasswordResetEmailMessage(params: {
  to: string;
  name: string;
  url: string;
}): Promise<SendEmailResult> {
  const template = buildPasswordResetEmailTemplate({
    name: params.name,
    url: params.url,
  });

  return sendEmail({
    to: params.to,
    ...template,
    devActionUrl: params.url,
  });
}

export async function sendSchoolMessageEmail(params: {
  to: string;
  recipientName: string;
  senderName: string;
  schoolName: string;
  subject: string;
  body: string;
  isUrgent: boolean;
  contextNote?: string | null;
  portalUrl: string;
}): Promise<SendEmailResult> {
  const template = buildSchoolMessageEmailTemplate({
    recipientName: params.recipientName,
    senderName: params.senderName,
    schoolName: params.schoolName,
    subject: params.subject,
    body: params.body,
    isUrgent: params.isUrgent,
    contextNote: params.contextNote,
    portalUrl: params.portalUrl,
  });

  return sendEmail({
    to: params.to,
    ...template,
    devActionUrl: params.portalUrl,
  });
}
