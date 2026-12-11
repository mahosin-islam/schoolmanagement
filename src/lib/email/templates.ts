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
