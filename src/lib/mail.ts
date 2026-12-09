export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

/** Resend is ready only when both the API key and the verified sender are set. */
export function resendConfig(): { apiKey: string; from: string } | null {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const from = process.env.EMAIL_FROM?.trim() ?? "";
  if (!apiKey || !from) return null;
  return { apiKey, from };
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    if (character === "&") return "&amp;";
    if (character === "<") return "&lt;";
    if (character === ">") return "&gt;";
    if (character === '"') return "&quot;";
    return "&#39;";
  });
}

/** Sends one message through Resend. Returns "skipped" when mail is not configured or the provider rejects it. */
export async function sendMail(message: MailMessage): Promise<"sent" | "skipped"> {
  const config = resendConfig();
  if (!config) {
    console.warn("Email skipped: RESEND_API_KEY or EMAIL_FROM is not set.");
    return "skipped";
  }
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
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
      }),
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "request failed";
    console.error(`Email failed: ${detail}`);
    return "skipped";
  }
  if (!response.ok) {
    console.error(`Email failed: HTTP ${response.status}`);
    return "skipped";
  }
  return "sent";
}
