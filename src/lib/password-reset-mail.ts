export function passwordResetMailConfig(): { apiKey: string; from: string } | null {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const from = process.env.EMAIL_FROM?.trim() ?? "";
  if (!apiKey || !from) return null;
  return { apiKey, from };
}

/** Sends through Resend. Returns "skipped" when the key or sender is unset, or the provider rejects the message. */
export async function sendPasswordResetEmail(to: string, url: string): Promise<"sent" | "skipped"> {
  const config = passwordResetMailConfig();
  if (!config) return "skipped";
  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: [to],
        subject: "Reset your MMAnomaly password",
        text: [
          "A password reset was requested for your MMAnomaly UFC Fantasy account.",
          "This link works once and expires in one hour:",
          "",
          url,
          "",
          "If you did not ask for this, you can ignore this email.",
        ].join("\n"),
      }),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "request failed";
    console.error(`Password reset email failed: ${message}`);
    return "skipped";
  }
  if (!response.ok) {
    console.error(`Password reset email failed: HTTP ${response.status}`);
    return "skipped";
  }
  return "sent";
}
