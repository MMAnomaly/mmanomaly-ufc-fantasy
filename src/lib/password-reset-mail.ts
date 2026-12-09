import { escapeHtml, resendConfig, sendMail } from "./mail";

export function passwordResetMailConfig(): { apiKey: string; from: string } | null {
  return resendConfig();
}

/** Sends through Resend. Returns "skipped" when the key or sender is unset, or the provider rejects the message. */
export async function sendPasswordResetEmail(to: string, url: string): Promise<"sent" | "skipped"> {
  const safeUrl = escapeHtml(url);
  return sendMail({
    to,
    subject: "Reset your MMAnomaly password",
    text: [
      "A password reset was requested for your MMAnomaly UFC Fantasy account.",
      "This link works once and expires in one hour:",
      "",
      url,
      "",
      "If you did not ask for this, you can ignore this email.",
    ].join("\n"),
    html: [
      "<p>A password reset was requested for your MMAnomaly UFC Fantasy account.</p>",
      `<p>This link works once and expires in one hour:<br><a href="${safeUrl}">${safeUrl}</a></p>`,
      "<p>If you did not ask for this, you can ignore this email.</p>",
    ].join(""),
  });
}
