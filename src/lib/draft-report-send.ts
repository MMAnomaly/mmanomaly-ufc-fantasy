import { escapeHtml } from "./mail";
import { renderReportText, type DraftReportBody } from "./draft-report";

export type OutboundCard = {
  id: string;
  emailedAt: Date | null;
  to: string;
  subject: string;
  text: string;
  html: string;
};

export type DeliveryResult = {
  sent: number;
  skipped: number;
  failed: number;
  alreadySent: number;
};

export function reportSubject(body: DraftReportBody): string {
  return `Draft grade ${body.grade}: ${body.teamName}`;
}

export function renderReportHtml(body: DraftReportBody, gradesUrl?: string | null): string {
  const rounds = body.rounds
    .map(
      (pick) =>
        `<tr><td style="padding:8px 0;border-top:1px solid #2c2c36;color:#f5b942;">${pick.round}</td><td style="padding:8px 0;border-top:1px solid #2c2c36;">${escapeHtml(pick.fighterName)}</td><td style="padding:8px 0;border-top:1px solid #2c2c36;color:#9b9ba8;">${escapeHtml(pick.slot)}</td><td style="padding:8px 0;border-top:1px solid #2c2c36;color:#f4f1ea;">${escapeHtml(pick.line)}</td></tr>`,
    )
    .join("");
  const link = gradesUrl
    ? `<p style="margin:24px 0 0;"><a href="${escapeHtml(gradesUrl)}" style="color:#f5b942;">Open draft grades</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#070709;color:#f4f1ea;font-family:Georgia,serif;">
  <div style="max-width:640px;margin:0 auto;padding:28px 20px;">
    <p style="letter-spacing:0.18em;text-transform:uppercase;color:#9b9ba8;font-size:12px;">MMAnomaly draft grade</p>
    <p style="font-size:42px;line-height:1;margin:8px 0;color:#f5b942;">${escapeHtml(body.grade)}</p>
    <h1 style="font-size:28px;margin:0 0 8px;">${escapeHtml(body.teamName)}</h1>
    <p style="font-size:18px;line-height:1.4;">${escapeHtml(body.headline)}</p>
    <h2 style="font-size:16px;letter-spacing:0.12em;text-transform:uppercase;color:#9b9ba8;">Best pick</h2>
    <p><strong>${escapeHtml(body.bestPick.fighterName)}</strong> · pick ${body.bestPick.pickNumber}<br>${escapeHtml(body.bestPick.line)}</p>
    <h2 style="font-size:16px;letter-spacing:0.12em;text-transform:uppercase;color:#9b9ba8;">Worst pick</h2>
    <p><strong>${escapeHtml(body.worstPick.fighterName)}</strong> · pick ${body.worstPick.pickNumber}<br>${escapeHtml(body.worstPick.line)}</p>
    <h2 style="font-size:16px;letter-spacing:0.12em;text-transform:uppercase;color:#9b9ba8;">Round by round</h2>
    <table style="width:100%;border-collapse:collapse;font-size:14px;">${rounds}</table>
    <h2 style="font-size:16px;letter-spacing:0.12em;text-transform:uppercase;color:#9b9ba8;">Strength</h2>
    <p>${escapeHtml(body.strength.line)}</p>
    <h2 style="font-size:16px;letter-spacing:0.12em;text-transform:uppercase;color:#9b9ba8;">Weakness</h2>
    <p>${escapeHtml(body.weakness.line)}</p>
    <h2 style="font-size:16px;letter-spacing:0.12em;text-transform:uppercase;color:#9b9ba8;">Commissioner's note</h2>
    <p>${escapeHtml(body.commissionerNote)}</p>
    ${link}
  </div>
</body></html>`;
}

export function cardMessage(body: DraftReportBody, gradesUrl?: string | null): { subject: string; text: string; html: string } {
  return {
    subject: reportSubject(body),
    text: renderReportText(body, gradesUrl),
    html: renderReportHtml(body, gradesUrl),
  };
}

/** Sends cards one at a time. A second pass does not send a card that was already claimed. */
export async function deliverReportCards(args: {
  cards: OutboundCard[];
  resend?: boolean;
  transportReady: boolean;
  send: (card: OutboundCard) => Promise<"sent" | "skipped">;
  claim: (id: string) => Promise<boolean>;
  release: (id: string) => Promise<void>;
  markSent: (id: string) => Promise<void>;
}): Promise<DeliveryResult> {
  const pending = args.cards.filter((card) => args.resend || !card.emailedAt);
  const already = args.cards.length - pending.length;
  if (!args.transportReady) {
    console.warn("Draft report cards were stored but not emailed. Set RESEND_API_KEY and EMAIL_FROM.");
    return { sent: 0, skipped: pending.length, failed: 0, alreadySent: already };
  }
  const result: DeliveryResult = { sent: 0, skipped: 0, failed: 0, alreadySent: already };
  for (const card of args.cards) {
    if (!args.resend && card.emailedAt) continue;
    if (!args.resend) {
      const claimed = await args.claim(card.id);
      if (!claimed) {
        result.alreadySent += 1;
        continue;
      }
    }
    const outcome = await args.send(card);
    if (outcome === "sent") {
      if (args.resend) await args.markSent(card.id);
      result.sent += 1;
      continue;
    }
    if (!args.resend) await args.release(card.id);
    result.failed += 1;
  }
  return result;
}
