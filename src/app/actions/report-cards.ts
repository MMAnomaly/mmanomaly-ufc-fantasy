"use server";

import { revalidatePath } from "next/cache";
import { requireCommissioner } from "@/lib/auth";
import { publishDraftReportCards } from "@/lib/draft-report-store";

export async function emailReportCardsAction(leagueId: string, resend = false) {
  await requireCommissioner(leagueId);
  const result = await publishDraftReportCards(leagueId, { resend });
  revalidatePath(`/leagues/${leagueId}/roster`);
  revalidatePath(`/leagues/${leagueId}/grades`);
  revalidatePath(`/leagues/${leagueId}/admin`);
  if (!result.ok) return { error: result.error };
  return {
    created: result.created,
    sent: result.sent,
    skipped: result.skipped,
    failed: result.failed,
    alreadySent: result.alreadySent,
    mail: result.mail,
  };
}
