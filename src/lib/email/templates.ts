function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export interface AuthEmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export function buildVerificationEmailTemplate(params: {
  name: string;
  url: string;
}): AuthEmailTemplate {
  const safeName = escapeHtml(params.name || "User");
  const safeUrl = escapeHtml(params.url);

  return {
    subject: "Verify your School Management email address",
    html: `
      <div style="font-family: sans-serif; line-height: 1.6; color: #171717; max-width: 560px; margin: 0 auto;">
        <h2 style="margin-bottom: 12px;">Verify your email address</h2>
        <p>Hello ${safeName},</p>
        <p>Please verify your email address to activate your School Management account:</p>
        <p style="margin: 24px 0;">
          <a href="${safeUrl}" style="display: inline-block; background-color: #171717; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-weight: 500;">
            Verify Email
          </a>
        </p>
        <p style="font-size: 13px; color: #525252;">
          If the button does not work, copy and paste this link into your browser:<br />
          <a href="${safeUrl}">${safeUrl}</a>
        </p>
        <p style="font-size: 13px; color: #525252;">If you did not create an account, you can safely ignore this email.</p>
      </div>
    `.trim(),
    text: [
      `Hello ${params.name || "User"},`,
      "",
      "Please verify your email address to activate your School Management account:",
      params.url,
      "",
      "If you did not create an account, you can safely ignore this email.",
    ].join("\n"),
  };
}

export function buildPasswordResetEmailTemplate(params: {
  name: string;
  url: string;
}): AuthEmailTemplate {
  const safeName = escapeHtml(params.name || "User");
  const safeUrl = escapeHtml(params.url);

  return {
    subject: "Reset your School Management password",
    html: `
      <div style="font-family: sans-serif; line-height: 1.6; color: #171717; max-width: 560px; margin: 0 auto;">
        <h2 style="margin-bottom: 12px;">Reset your password</h2>
        <p>Hello ${safeName},</p>
        <p>We received a request to reset the password for your School Management account.</p>
        <p style="margin: 24px 0;">
          <a href="${safeUrl}" style="display: inline-block; background-color: #171717; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; font-weight: 500;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 13px; color: #525252;">
          If the button does not work, copy and paste this link into your browser:<br />
          <a href="${safeUrl}">${safeUrl}</a>
        </p>
        <p style="font-size: 13px; color: #525252;">This link expires in 1 hour. If you did not request a password reset, you can safely ignore this email.</p>
      </div>
    `.trim(),
    text: [
      `Hello ${params.name || "User"},`,
      "",
      "We received a request to reset the password for your School Management account.",
      params.url,
      "",
      "This link expires in 1 hour. If you did not request a password reset, you can safely ignore this email.",
    ].join("\n"),
  };
}

export function buildSchoolMessageEmailTemplate(params: {
  recipientName: string;
  senderName: string;
  schoolName: string;
  subject: string;
  body: string;
  isUrgent: boolean;
  contextNote?: string | null;
  portalUrl: string;
}): AuthEmailTemplate {
  const safeRecipient = escapeHtml(params.recipientName || "Guardian");
  const safeSender = escapeHtml(params.senderName || "School Office");
  const safeSchool = escapeHtml(params.schoolName || "School Management");
  const safeSubject = escapeHtml(params.subject);
  const safeBodyHtml = escapeHtml(params.body).replaceAll("\n", "<br />");
  const safeContext = params.contextNote
    ? escapeHtml(params.contextNote)
    : null;
  const safeUrl = escapeHtml(params.portalUrl);

  const urgentBadge = params.isUrgent
    ? `<span style="display:inline-block;background-color:#fee2e2;color:#b91c1c;font-size:11px;font-weight:700;padding:3px 10px;border-radius:999px;margin-bottom:10px;letter-spacing:0.04em;">URGENT NOTICE</span><br />`
    : "";

  const emailSubject = params.isUrgent
    ? `[URGENT] ${params.subject} — ${params.schoolName}`
    : `${params.subject} — ${params.schoolName}`;

  return {
    subject: emailSubject,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #27272a; max-width: 580px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 16px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #f9733a, #e54d1a); padding: 20px 24px; color: #ffffff;">
          <p style="margin: 0; font-size: 18px; font-weight: 600;">${safeSchool}</p>
          <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">Official School Message & Notification</p>
        </div>
        <div style="padding: 24px;">
          ${urgentBadge}
          <h2 style="margin: 0 0 12px; font-size: 18px; color: #18181b;">${safeSubject}</h2>
          <p style="margin: 0 0 12px; font-size: 14px;">Dear ${safeRecipient},</p>
          ${
            safeContext
              ? `<p style="margin: 0 0 14px; font-size: 12px; color: #52525b; background-color: #f8f7f4; border: 1px solid #e4e4e7; padding: 8px 12px; border-radius: 8px;"><strong>Regarding:</strong> ${safeContext}</p>`
              : ""
          }
          <div style="background-color: #fafafa; border-left: 3px solid #f15a24; padding: 14px 16px; border-radius: 8px; font-size: 14px; color: #27272a; margin-bottom: 20px;">
            ${safeBodyHtml}
          </div>
          <p style="margin: 0 0 20px;">
            <a href="${safeUrl}" style="display: inline-block; background-color: #f15a24; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 999px; font-size: 13px; font-weight: 600;">
              Open Messages Portal
            </a>
          </p>
          <p style="margin: 0; font-size: 12px; color: #71717a;">
            Sent by ${safeSender} • ${safeSchool}
          </p>
        </div>
      </div>
    `.trim(),
    text: [
      params.isUrgent ? "[URGENT NOTICE]" : "",
      `${params.schoolName} — ${params.subject}`,
      "",
      `Dear ${params.recipientName || "Guardian"},`,
      params.contextNote ? `Regarding: ${params.contextNote}` : "",
      "",
      params.body,
      "",
      `View & reply in portal: ${params.portalUrl}`,
      `Sent by: ${params.senderName}`,
    ]
      .filter(Boolean)
      .join("\n"),
  };
}
