import { escapeHtml } from "./mail";
import { possessive, renderReportText, statText, type DraftReportBody, type ReportPickCard } from "./draft-report";
import { teamInitials } from "./team-profile";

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

function portrait(name: string, imageUrl: string | null): string {
  if (imageUrl) {
    return `<img src="${escapeHtml(imageUrl)}" width="56" height="56" alt="" style="display:block;border-radius:28px;border:1px solid #2c2c36;">`;
  }
  return `<div style="width:56px;height:56px;line-height:56px;border-radius:28px;background:#1b1b22;color:#f5b942;font-weight:bold;text-align:center;border:1px solid #2c2c36;">${escapeHtml(teamInitials(name))}</div>`;
}

function fighterName(card: ReportPickCard): string {
  const safe = escapeHtml(card.fighterName);
  if (!card.profileHref) return `<strong style="color:#f4f1ea;">${safe}</strong>`;
  return `<a href="${escapeHtml(card.profileHref)}" style="color:#f5b942;font-weight:bold;text-decoration:none;">${safe}</a>`;
}

function pickCard(title: string, card: ReportPickCard): string {
  const cells = [
    ["Division Rank", card.divisionRankLabel],
    ["Last Fight Pts", statText(card.lastFightPts)],
    ["Value Rank", String(card.valueRank || "—")],
    ["Season Pts", statText(card.seasonPts)],
  ]
    .map(
      ([label, value]) =>
        `<td width="25%" align="center" style="padding:8px 4px;"><div style="font-size:22px;font-weight:bold;color:#f4f1ea;">${escapeHtml(value)}</div><div style="font-size:10px;letter-spacing:0.08em;text-transform:uppercase;color:#9b9ba8;">${escapeHtml(label)}</div></td>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#121217;border:1px solid #2c2c36;margin:0 0 16px;">
    <tr><td style="padding:16px;">
      <div style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#f5b942;font-weight:bold;">${escapeHtml(title)}</div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;"><tr>
        <td width="64" valign="top">${portrait(card.fighterName, card.imageUrl)}</td>
        <td valign="top" style="padding-left:12px;">
          <div style="font-size:18px;">${fighterName(card)}</div>
          <div style="color:#9b9ba8;font-size:13px;margin-top:4px;">${escapeHtml(card.classLabel)} - Round ${card.round}, Pick ${card.pickNumber}${card.divisionRankLabel !== "NR" ? ` · ${escapeHtml(card.divisionRankLabel)}` : ""}</div>
        </td>
      </tr></table>
      <div style="border-top:1px solid #2c2c36;margin:12px 0;position:relative;">
        <span style="display:inline-block;background:#f5b942;color:#070709;font-size:10px;font-weight:bold;letter-spacing:0.12em;padding:2px 8px;">RANK</span>
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${cells}</tr></table>
      <p style="color:#f4f1ea;font-size:14px;line-height:1.45;margin:12px 0 0;">${escapeHtml(card.line)}</p>
    </td></tr>
  </table>`;
}

export function renderReportHtml(body: DraftReportBody, gradesUrl?: string | null): string {
  const avatar = portrait(body.teamName, body.avatarUrl);
  const showClass = body.rounds.some((pick) => pick.showClass);
  const rounds = body.rounds
    .map(
      (pick) =>
        `<tr>
          <td width="48" style="padding:8px;border-top:1px solid #2c2c36;color:#f5b942;font-weight:bold;font-size:13px;">${pick.pickNumber}</td>
          <td style="padding:8px;border-top:1px solid #2c2c36;color:#f4f1ea;font-size:13px;word-break:break-word;">${escapeHtml(pick.fighterName)}</td>
          ${showClass ? `<td width="110" style="padding:8px;border-top:1px solid #2c2c36;color:#9b9ba8;font-size:12px;">${pick.showClass ? escapeHtml(pick.classLabel) : ""}</td>` : ""}
          <td width="130" style="padding:8px;border-top:1px solid #2c2c36;color:#9b9ba8;font-size:12px;">${escapeHtml(pick.slot)}</td>
        </tr>`,
    )
    .join("");
  const button = gradesUrl
    ? `<tr><td align="center" style="padding:8px 24px 28px;"><a href="${escapeHtml(gradesUrl)}" style="display:inline-block;background:#f5b942;color:#070709;font-weight:bold;text-decoration:none;padding:12px 22px;">View full draft grades</a></td></tr>`
    : "";
  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#070709;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#070709;">
  <tr><td align="center">
    <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="width:640px;max-width:640px;background:#070709;color:#f4f1ea;font-family:Arial,Helvetica,sans-serif;">
      <tr><td style="padding:24px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#121217;border:1px solid #2c2c36;">
          <tr>
            <td width="72" valign="top" style="padding:16px 8px 4px 16px;">${avatar}</td>
            <td valign="top" style="padding:16px 16px 4px 8px;">
              <div style="font-size:18px;font-weight:bold;line-height:1.25;color:#f4f1ea;">${escapeHtml(possessive(body.teamName))} Draft Report Card</div>
            </td>
          </tr>
          <tr>
            <td width="72" style="padding:0 8px 16px 16px;"></td>
            <td style="padding:0 16px 16px 8px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
                <td valign="middle" style="color:#9b9ba8;font-size:14px;">${escapeHtml(body.ownerName)} | Drafted ${escapeHtml(body.draftSlotLabel)}</td>
                <td width="92" align="right" valign="middle">
                  <table role="presentation" cellpadding="0" cellspacing="0" align="right" style="background:#070709;border:1px solid #f5b942;">
                    <tr><td align="center" style="padding:8px 12px;">
                      <div style="font-size:28px;font-weight:bold;color:#f5b942;line-height:1;">${escapeHtml(body.grade)}</div>
                      <div style="font-size:9px;letter-spacing:0.12em;text-transform:uppercase;color:#9b9ba8;margin-top:3px;">Draft Grade</div>
                    </td></tr>
                  </table>
                </td>
              </tr></table>
            </td>
          </tr>
        </table>
      </td></tr>
      <tr><td style="padding:0 24px 8px;">
        <div style="font-size:20px;font-weight:bold;line-height:1.35;color:#f4f1ea;">${escapeHtml(body.headline)}</div>
      </td></tr>
      <tr><td style="padding:8px 24px;color:#f4f1ea;font-size:15px;line-height:1.55;">${escapeHtml(body.recap[0])}</td></tr>
      <tr><td style="padding:0 24px 16px;color:#f4f1ea;font-size:15px;line-height:1.55;">${escapeHtml(body.recap[1])}</td></tr>
      <tr><td style="padding:0 24px;">
        ${pickCard("Best Draft Pick", body.bestPick)}
        ${pickCard("Worst Draft Pick", body.worstPick)}
      </td></tr>
      <tr><td style="padding:0 24px 8px;">
        <div style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#f5b942;font-weight:bold;">Draft Results</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;">
          <tr>
            <th align="left" width="48" style="font-size:11px;color:#9b9ba8;padding:4px 8px;">Pick</th>
            <th align="left" style="font-size:11px;color:#9b9ba8;padding:4px 8px;">Fighter</th>
            ${showClass ? `<th align="left" width="110" style="font-size:11px;color:#9b9ba8;padding:4px 8px;">Class</th>` : ""}
            <th align="left" width="130" style="font-size:11px;color:#9b9ba8;padding:4px 8px;">Slot</th>
          </tr>
          ${rounds}
        </table>
      </td></tr>
      ${button}
    </table>
  </td></tr>
</table>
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
