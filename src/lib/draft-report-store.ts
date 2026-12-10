import "server-only";

import { prisma } from "./prisma";
import {
  autoPickContext,
  autoPickScore,
  knownScheduleUnit,
  rankValue,
  resultFromStatLine,
  upcomingUnit,
  type PickFighter,
} from "./autodraft";
import {
  buildLeagueReports,
  gradeForRegeneration,
  parseReportBody,
  type DraftGrade,
  type DraftReportBody,
  type ReportPickInput,
  type ReportTeamInput,
} from "./draft-report";
import { cardMessage, deliverReportCards, type DeliveryResult } from "./draft-report-send";
import { resendConfig, sendMail } from "./mail";
import { latestFightPoints, seasonFightPoints } from "./season";
import { ROSTER_SIZE } from "./slots";
import { tapologyProfileHref } from "./tapology";
import { losAngelesDateKey, parseNextBout } from "./upcoming-card";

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

type ScoreRow = {
  fighterId: string;
  points: number;
  event: {
    date: Date;
    name: string;
    source: string | null;
    externalId: string | null;
    _count: { fights: number };
  };
};

function divisionRankLabel(rankingJson: string | null): string {
  const rank = rankValue(rankingJson);
  if (!Number.isFinite(rank)) return "NR";
  if (rank <= 0) return "C";
  return `#${rank}`;
}

function latestPoints(rows: ScoreRow[]): number | null {
  return latestFightPoints(rows.map((row) => ({ points: row.points, event: { ...row.event, fightCount: row.event._count.fights } })));
}

function seasonPoints(rows: ScoreRow[], start: Date | null, end: Date | null): number | null {
  return seasonFightPoints(
    rows.map((row) => ({ points: row.points, event: { ...row.event, fightCount: row.event._count.fights } })),
    start,
    end,
  );
}

async function fighterFacts(
  now: Date,
  seasonStart: Date | null,
  seasonEnd: Date | null,
): Promise<Map<string, Omit<ReportPickInput, "membershipId" | "teamName" | "pickNumber" | "slot" | "autoPick">>> {
  const fighters = await prisma.fighter.findMany({
    select: {
      id: true,
      name: true,
      slotKey: true,
      classKey: true,
      active: true,
      rankingJson: true,
      lastFightDate: true,
      lastFightNote: true,
      nextBoutJson: true,
      record: true,
      tapologyUrl: true,
    },
  });
  const rankById = new Map(fighters.map((fighter) => [fighter.id, fighter.rankingJson]));
  const [scores, lines] = await Promise.all([
    prisma.fantasyScore.findMany({
      select: {
        fighterId: true,
        points: true,
        event: { select: { date: true, name: true, source: true, externalId: true, _count: { select: { fights: true } } } },
      },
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
  const scoresByFighter = new Map<string, ScoreRow[]>();
  for (const score of scores) {
    const list = scoresByFighter.get(score.fighterId) ?? [];
    list.push(score);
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
      fantasyScores: (scoresByFighter.get(fighter.id) ?? []).map((row) => ({ points: row.points, date: row.event.date })),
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
  const ranked = [...pool].sort((a, b) => autoPickScore(b, now, context) - autoPickScore(a, now, context) || a.name.localeCompare(b.name));
  const valueRank = new Map(ranked.map((fighter, index) => [fighter.id, index + 1]));
  const today = losAngelesDateKey(now);
  const facts = new Map<string, Omit<ReportPickInput, "membershipId" | "teamName" | "pickNumber" | "slot" | "autoPick">>();
  for (const fighter of pool) {
    const row = fighters.find((item) => item.id === fighter.id);
    const bout = parseNextBout(fighter.nextBoutJson);
    const booked = upcomingUnit(fighter.nextBoutJson, now) === 1;
    const future = booked && bout?.date && bout.date >= today;
    const scoreRows = scoresByFighter.get(fighter.id) ?? [];
    facts.set(fighter.id, {
      fighterId: fighter.id,
      fighterName: fighter.name,
      classKey: row?.classKey ?? "",
      score: autoPickScore(fighter, now, context),
      schedule: knownScheduleUnit(fighter.opponentRanks) ?? context.scheduleMedian,
      valueRank: valueRank.get(fighter.id) ?? ranked.length,
      divisionRankLabel: divisionRankLabel(fighter.rankingJson ?? null),
      lastFightPts: latestPoints(scoreRows),
      seasonPts: seasonPoints(scoreRows, seasonStart, seasonEnd),
      booked,
      bookedEvent: future && bout?.event ? bout.event : null,
      bookedOpponent: booked && bout?.opponent ? bout.opponent : null,
      profileHref: tapologyProfileHref({ name: fighter.name, tapologyUrl: row?.tapologyUrl }),
      imageUrl: null,
    });
  }
  return facts;
}

async function loadLeagueReports(leagueId: string, gradeOverrides?: Record<string, DraftGrade>) {
  const league = await prisma.league.findUnique({
    where: { id: leagueId },
    include: {
      memberships: {
        select: {
          id: true,
          teamName: true,
          avatarUrl: true,
          draftPosition: true,
          user: { select: { displayName: true } },
        },
      },
      picks: {
        select: {
          membershipId: true,
          pickNumber: true,
          slot: true,
          autoPick: true,
          fighterId: true,
        },
        orderBy: { pickNumber: "asc" },
      },
    },
  });
  if (!league) return { ok: false as const, error: "League not found." };
  const complete = league.status === "IN_SEASON" && league.picks.length === league.memberships.length * ROSTER_SIZE;
  if (!complete || league.memberships.length === 0) return { ok: false as const, error: "Draft is not complete." };
  const now = new Date();
  const facts = await fighterFacts(now, league.seasonStart, league.seasonEnd);
  const teams: ReportTeamInput[] = league.memberships.map((team) => ({
    membershipId: team.id,
    teamName: team.teamName,
    ownerName: team.user.displayName,
    avatarUrl: team.avatarUrl,
    draftSlot: team.draftPosition > 0 ? team.draftPosition : 1,
  }));
  const picks: ReportPickInput[] = league.picks.flatMap((pick) => {
    const fact = facts.get(pick.fighterId);
    const team = teams.find((row) => row.membershipId === pick.membershipId);
    if (!fact || !team) return [];
    return [{ ...fact, membershipId: pick.membershipId, teamName: team.teamName, pickNumber: pick.pickNumber, slot: pick.slot, autoPick: pick.autoPick }];
  });
  return {
    ok: true as const,
    reports: buildLeagueReports({
      leagueId,
      leagueName: league.name,
      teamCount: league.memberships.length,
      teams,
      picks,
      scoredAt: now.toISOString(),
      gradeOverrides,
    }),
  };
}

export async function ensureDraftReportCards(leagueId: string): Promise<{ ok: true; created: number } | ReportCardFailure> {
  const existing = await prisma.draftReportCard.findMany({ where: { leagueId }, select: { membershipId: true } });
  const have = new Set(existing.map((row) => row.membershipId));
  const loaded = await loadLeagueReports(leagueId);
  if (!loaded.ok) return loaded;
  const missing = loaded.reports.filter((report) => !have.has(report.membershipId));
  if (missing.length === 0) return { ok: true, created: 0 };
  const created = await prisma.draftReportCard.createMany({
    data: missing.map((report) => ({
      leagueId,
      membershipId: report.membershipId,
      grade: report.grade,
      bodyJson: JSON.stringify(report),
    })),
    skipDuplicates: true,
  });
  return { ok: true, created: created.count };
}

/** Rebuild the prose. Keep each grade when the composites that produced it are unchanged. */
export async function regenerateDraftReportCards(leagueId: string): Promise<{ ok: true; updated: number } | ReportCardFailure> {
  const existing = await prisma.draftReportCard.findMany({
    where: { leagueId },
    select: { id: true, membershipId: true, grade: true, bodyJson: true },
  });
  const preview = await loadLeagueReports(leagueId);
  if (!preview.ok) return preview;
  const overrides: Record<string, DraftGrade> = {};
  for (const report of preview.reports) {
    const prior = existing.find((row) => row.membershipId === report.membershipId);
    const stored = prior ? parseReportBody(prior.bodyJson) : null;
    overrides[report.membershipId] = gradeForRegeneration({
      storedGrade: stored?.grade ?? prior?.grade ?? null,
      storedGradingKey: stored?.gradingKey ?? null,
      freshGrade: report.grade,
      freshGradingKey: report.gradingKey,
    });
  }
  const rebuilt = await loadLeagueReports(leagueId, overrides);
  if (!rebuilt.ok) return rebuilt;
  for (const report of rebuilt.reports) {
    await prisma.draftReportCard.upsert({
      where: { leagueId_membershipId: { leagueId, membershipId: report.membershipId } },
      create: { leagueId, membershipId: report.membershipId, grade: report.grade, bodyJson: JSON.stringify(report) },
      update: { grade: report.grade, bodyJson: JSON.stringify(report) },
    });
  }
  return { ok: true, updated: rebuilt.reports.length };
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
  const prepared = options.resend ? await regenerateDraftReportCards(leagueId) : await ensureDraftReportCards(leagueId);
  if (!prepared.ok) return prepared;
  const created = "created" in prepared ? prepared.created : 0;
  const mailed = await emailDraftReportCards(leagueId, options);
  const rows = await prisma.draftReportCard.findMany({
    where: { leagueId },
    select: { grade: true, emailedAt: true, membership: { select: { teamName: true } } },
    orderBy: { membership: { teamName: "asc" } },
  });
  return {
    ok: true,
    created,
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
