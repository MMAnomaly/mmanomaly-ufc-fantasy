import "server-only";

import { prisma } from "./prisma";
import {
  autoPickContext,
  autoPickScore,
  rankValue,
  resultFromStatLine,
  type PickFighter,
  type PickScore,
} from "./autodraft";
import { buildLeagueReports, parseReportBody, type DraftReportBody } from "./draft-report";
import { cardMessage, deliverReportCards, type DeliveryResult } from "./draft-report-send";
import { resendConfig, sendMail } from "./mail";
import { ROSTER_SIZE } from "./slots";

export type ReportCardResult = {
  ok: true;
  created: number;
  sent: number;
  skipped: number;
  failed: number;
  alreadySent: number;
  mail: "sent" | "unset";
  grades: { teamName: string; grade: string; emailed: boolean }[];
};

export type ReportCardFailure = { ok: false; error: string };

function gradesUrl(leagueId: string): string | null {
  const origin = process.env.APP_URL?.trim().replace(/\/$/, "") ?? "";
  if (!origin) return null;
  return `${origin}/leagues/${leagueId}/grades`;
}

async function valueScores(fighterIds: string[], now: Date): Promise<Map<string, number>> {
  const fighters = await prisma.fighter.findMany({
    select: {
      id: true,
      name: true,
      slotKey: true,
      active: true,
      rankingJson: true,
      lastFightDate: true,
      lastFightNote: true,
      nextBoutJson: true,
      record: true,
    },
  });
  const rankById = new Map(fighters.map((fighter) => [fighter.id, fighter.rankingJson]));
  const [scores, lines] = await Promise.all([
    prisma.fantasyScore.findMany({
      select: { fighterId: true, points: true, event: { select: { date: true } } },
    }),
    prisma.fightStatLine.findMany({
      select: {
        fighterId: true,
        isWinner: true,
        result: true,
        method: true,
        fight: {
          select: {
            fighter1Id: true,
            fighter2Id: true,
            method: true,
            winnerName: true,
            event: { select: { date: true } },
          },
        },
      },
    }),
  ]);
  const scoresByFighter = new Map<string, PickScore[]>();
  for (const score of scores) {
    const list = scoresByFighter.get(score.fighterId) ?? [];
    list.push({ points: score.points, date: score.event.date });
    scoresByFighter.set(score.fighterId, list);
  }
  const linesByFighter = new Map<string, typeof lines>();
  for (const line of lines) {
    if (!line.fighterId) continue;
    const list = linesByFighter.get(line.fighterId) ?? [];
    list.push(line);
    linesByFighter.set(line.fighterId, list);
  }
  const pool: PickFighter[] = fighters.map((fighter) => {
    const history = [...(linesByFighter.get(fighter.id) ?? [])].sort(
      (a, b) => b.fight.event.date.getTime() - a.fight.event.date.getTime(),
    );
    const latest = history[0];
    const opponentRanks = history.flatMap((line) => {
      const opponentId = line.fighterId === line.fight.fighter1Id ? line.fight.fighter2Id : line.fight.fighter1Id;
      if (!opponentId) return [];
      const rank = rankValue(rankById.get(opponentId));
      return Number.isFinite(rank) ? [rank] : [];
    });
    return {
      id: fighter.id,
      name: fighter.name,
      slotKey: fighter.slotKey,
      active: fighter.active,
      rankingJson: fighter.rankingJson,
      lastFightDate: fighter.lastFightDate,
      lastFightNote: fighter.lastFightNote,
      nextBoutJson: fighter.nextBoutJson,
      record: fighter.record,
      fantasyScores: scoresByFighter.get(fighter.id) ?? [],
      lastFightWon: latest ? latest.isWinner : null,
      lastFightResult: latest
        ? resultFromStatLine({
            isWinner: latest.isWinner,
            result: latest.result,
            method: latest.method,
            fightMethod: latest.fight.method,
            winnerName: latest.fight.winnerName,
          })
        : null,
      opponentRanks,
    };
  });
  const context = autoPickContext(pool);
  const wanted = new Set(fighterIds);
  const scored = new Map<string, number>();
  for (const fighter of pool) {
    if (!wanted.has(fighter.id)) continue;
    scored.set(fighter.id, autoPickScore(fighter, now, context));
  }
  return scored;
}

export async function ensureDraftReportCards(leagueId: string): Promise<{ ok: true; created: number } | ReportCardFailure> {
  const league = await prisma.league.findUnique({
    where: { id: leagueId },
    include: {
      memberships: { select: { id: true, teamName: true } },
      picks: {
        select: {
          membershipId: true,
          pickNumber: true,
          slot: true,
          autoPick: true,
          fighter: { select: { id: true, name: true, classKey: true } },
          membership: { select: { teamName: true } },
        },
        orderBy: { pickNumber: "asc" },
      },
    },
  });
  if (!league) return { ok: false, error: "League not found." };
  const complete = league.status === "IN_SEASON" && league.picks.length === league.memberships.length * ROSTER_SIZE;
  if (!complete || league.memberships.length === 0) return { ok: false, error: "Draft is not complete." };

  const existing = await prisma.draftReportCard.findMany({
    where: { leagueId },
    select: { membershipId: true },
  });
  const have = new Set(existing.map((row) => row.membershipId));
  const missingTeams = league.memberships.filter((team) => !have.has(team.id));
  if (missingTeams.length === 0) return { ok: true, created: 0 };

  const now = new Date();
  const scores = await valueScores(
    league.picks.map((pick) => pick.fighter.id),
    now,
  );
  const reports = buildLeagueReports({
    leagueId,
    teamCount: league.memberships.length,
    teams: league.memberships.map((team) => ({ membershipId: team.id, teamName: team.teamName })),
    picks: league.picks.map((pick) => ({
      membershipId: pick.membershipId,
      teamName: pick.membership.teamName,
      pickNumber: pick.pickNumber,
      slot: pick.slot,
      fighterName: pick.fighter.name,
      classKey: pick.fighter.classKey,
      score: scores.get(pick.fighter.id) ?? 0,
      autoPick: pick.autoPick,
    })),
    scoredAt: now.toISOString(),
  }).filter((report) => !have.has(report.membershipId));

  if (reports.length === 0) return { ok: true, created: 0 };
  const created = await prisma.draftReportCard.createMany({
    data: reports.map((report) => ({
      leagueId,
      membershipId: report.membershipId,
      grade: report.grade,
      bodyJson: JSON.stringify(report),
    })),
    skipDuplicates: true,
  });
  return { ok: true, created: created.count };
}

export async function emailDraftReportCards(
  leagueId: string,
  options: { resend?: boolean } = {},
): Promise<DeliveryResult & { mail: "sent" | "unset" }> {
  const cards = await prisma.draftReportCard.findMany({
    where: { leagueId },
    include: { membership: { include: { user: { select: { email: true } } } } },
  });
  const url = gradesUrl(leagueId);
  const outbound = cards.flatMap((card) => {
    const body = parseReportBody(card.bodyJson);
    if (!body) return [];
    const message = cardMessage(body, url);
    return [
      {
        id: card.id,
        emailedAt: card.emailedAt,
        to: card.membership.user.email,
        subject: message.subject,
        text: message.text,
        html: message.html,
      },
    ];
  });
  const ready = Boolean(resendConfig());
  const result = await deliverReportCards({
    cards: outbound,
    resend: options.resend === true,
    transportReady: ready,
    send: (card) => sendMail({ to: card.to, subject: card.subject, text: card.text, html: card.html }),
    claim: async (id) => {
      const updated = await prisma.draftReportCard.updateMany({
        where: { id, emailedAt: null },
        data: { emailedAt: new Date() },
      });
      return updated.count === 1;
    },
    release: async (id) => {
      await prisma.draftReportCard.updateMany({ where: { id }, data: { emailedAt: null } });
    },
    markSent: async (id) => {
      await prisma.draftReportCard.update({ where: { id }, data: { emailedAt: new Date() } });
    },
  });
  return { ...result, mail: ready ? "sent" : "unset" };
}

export async function publishDraftReportCards(
  leagueId: string,
  options: { resend?: boolean } = {},
): Promise<ReportCardResult | ReportCardFailure> {
  const ensured = await ensureDraftReportCards(leagueId);
  if (!ensured.ok) return ensured;
  const mailed = await emailDraftReportCards(leagueId, options);
  const rows = await prisma.draftReportCard.findMany({
    where: { leagueId },
    select: { grade: true, emailedAt: true, membership: { select: { teamName: true } } },
    orderBy: { membership: { teamName: "asc" } },
  });
  return {
    ok: true,
    created: ensured.created,
    sent: mailed.sent,
    skipped: mailed.skipped,
    failed: mailed.failed,
    alreadySent: mailed.alreadySent,
    mail: mailed.mail,
    grades: rows.map((row) => ({
      teamName: row.membership.teamName,
      grade: row.grade,
      emailed: row.emailedAt != null,
    })),
  };
}

/** After the draft transaction commits. Failures are logged and do not undo the pick. */
export async function publishDraftReportIfComplete(leagueId: string): Promise<void> {
  try {
    const league = await prisma.league.findUnique({ where: { id: leagueId }, select: { status: true } });
    if (league?.status !== "IN_SEASON") return;
    const published = await publishDraftReportCards(leagueId, { resend: false });
    if (!published.ok) console.error(`Draft report cards were not written for league ${leagueId}: ${published.error}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Report cards failed.";
    console.error(`Draft report cards failed for league ${leagueId}: ${message}`);
  }
}

export type { DraftReportBody };
