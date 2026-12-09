import {
  deadlineFrom,
  isPickExpired,
  openSlotsForTeam,
  snakeDraftPosition,
  totalPicks,
} from "./draft";
import { fighterFitsSlot, isFlexSlot, isRosterSlot } from "./slots";
import { isIsoDate, losAngelesDateKey, parseNextBout } from "./upcoming-card";

/**
 * Best-available autodraft. Nothing is written except the pick itself.
 *
 * Each signal is scaled to 0–1, then multiplied by a weight. The weights sum to 1,
 * so `autoPickScore` is also 0–1 and higher is drafted first.
 *
 *   points    0.40  Percentile of (65% average FantasyScore + 35% most recent fight)
 *                   among fighters who have real scores. A 137-point night sits near
 *                   the top of the pool, and a 285-point night is only one rank higher.
 *                   No scored fights are imputed at 0.8 × the median real percentile
 *                   of the same tier. Empty tiers use champion 0.55, ranks 1–5 0.45,
 *                   ranks 6–15 0.30, unranked 0.10, then × 0.8. This is the largest weight.
 *   form      0.20  60% result (win 1, draw 0.5, loss 0, unknown 0.5) + 40% recency
 *                   from lastFightDate only (1 within 90 days, 0.66 within 180,
 *                   0.33 within 365, else 0). No date and no result is a flat 0.5.
 *                   A future or unconfirmed booking does not count as recent form.
 *   schedule  0.15  Average of (15 − opponent rank) / 15. Champion opponents are 1.
 *                   No known opponent ranks use the pool median (0.5 when nobody
 *                   in the pool has a schedule).
 *   rank      0.20  Prior when scoring history is thin. Champion 1, rank n = (16−n)/16,
 *                   no rank 0. Rank 15 is still above an unranked fighter.
 *   upcoming  0.05  1 only when nextBoutJson names an opponent or event, is not
 *                   unconfirmed, and its date is today or later in America/Los_Angeles.
 *
 * A ranked fighter with no scored fights still gets a higher points prior than a blank.
 * Real scores in a tier sit above that tier's imputation. Ties break by division rank
 * (champion, then 1–15, unranked last), then more recent lastFightDate, then name A→Z, then id.
 *
 * Slot:
 * The best active, undrafted fighter who fits an open slot is chosen. If their
 * weight-class slot is still open, they fill that slot. Flex is used only when
 * that fighter does not match a remaining dedicated slot (or only Flex is open).
 */
export const AUTO_WEIGHT_POINTS = 0.4;
export const AUTO_WEIGHT_FORM = 0.2;
export const AUTO_WEIGHT_SCHEDULE = 0.15;
export const AUTO_WEIGHT_RANK = 0.2;
export const AUTO_WEIGHT_UPCOMING = 0.05;
export const AUTO_POINTS_AVG_SHARE = 0.65;
export const AUTO_POINTS_RECENT_SHARE = 0.35;
/** Imputed points are this fraction of the tier's median real percentile. */
export const AUTO_IMPUTE_SCALE = 0.8;
/** Used when a tier has no fighter with real FantasyScores. Already on the 0–1 percentile scale. */
export const AUTO_IMPUTE_PRIOR = {
  champion: 0.55,
  top5: 0.45,
  ranked: 0.3,
  unranked: 0.1,
} as const;
/** Used when the pool has no fighter with a known opponent rank. */
export const AUTO_SCHEDULE_FALLBACK = 0.5;

export type PickScore = { points: number; date?: Date | null };

export type PickFighter = {
  id: string;
  name: string;
  slotKey: string;
  active: boolean;
  rankingJson?: string | null;
  lastFightDate?: Date | null;
  lastFightNote?: string | null;
  nextBoutJson?: string | null;
  /** Win-loss record such as "18-3-0". Used only to estimate recency when no date is stored. */
  record?: string | null;
  /** Fantasy points already scored. Empty means no history, not a zero-point fighter. */
  fantasyScores?: PickScore[];
  /** Latest fight result when a stat line or note says so. */
  lastFightWon?: boolean | null;
  /** Wins over lastFightWon when a stat line can tell a draw from a loss. */
  lastFightResult?: "win" | "loss" | "draw" | null;
  /** Division ranks of recent opponents. 0 is champion. Unranked opponents are omitted. */
  opponentRanks?: number[];
};

export type RankTier = keyof typeof AUTO_IMPUTE_PRIOR;

export type AutoPickContext = {
  /** 0–1 schedule unit used when this fighter has no opponent ranks. */
  scheduleMedian: number;
  /** Ascending mixed raw points for fighters who have real FantasyScores. */
  pointsSamples: number[];
  /** Median real percentile in each tier. Null when that tier has no scored fights. */
  tierMedianPercentile: Record<RankTier, number | null>;
  /** Opponent|event keys copied onto more than one fighter. Those notes are ignored. */
  copiedBoutKeys: Set<string>;
};

export type DraftSnapshot = {
  status: string;
  currentPickIndex: number;
  pickDeadline: Date | null;
  pickClockSeconds: number;
  teamCount: number;
  onTheClockMembershipId: string | null;
  onTheClockDraftPosition: number | null;
  /** Slots already filled by the team on the clock, not the whole league. */
  filledSlots: string[];
  takenFighterIds: string[];
};

const UNRANKED = Number.POSITIVE_INFINITY;

export function rankValue(rankingJson?: string | null): number {
  if (!rankingJson) return UNRANKED;
  try {
    const parsed = JSON.parse(rankingJson) as { rank?: unknown };
    const rank = parsed.rank;
    if (typeof rank === "number" && Number.isFinite(rank) && rank > 0) return rank;
    if (typeof rank === "string") {
      const trimmed = rank.trim();
      if (trimmed.toUpperCase() === "C") return 0;
      if (/^[0-9]+$/.test(trimmed)) {
        const value = Number(trimmed);
        return value > 0 ? value : UNRANKED;
      }
    }
  } catch {
    return UNRANKED;
  }
  return UNRANKED;
}

function fightTime(value: Date | null | undefined): number {
  if (!value) return Number.NEGATIVE_INFINITY;
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isFinite(time) ? time : Number.NEGATIVE_INFINITY;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** 0–1. Champion is 1. Rank 15 is still above an unranked fighter. */
export function rankUnit(rankingJson?: string | null): number {
  const rank = rankValue(rankingJson);
  if (!Number.isFinite(rank)) return 0;
  if (rank <= 0) return 1;
  return clamp01((16 - rank) / 16);
}

export type FightResult = "win" | "loss" | "draw";

/** Leading "W —", "L —", or "D —" (em dash, en dash, or hyphen), then the older win/loss words. */
export function noteFightResult(note?: string | null): FightResult | null {
  if (!note) return null;
  const lead = note.trim().match(/^([WLD])\s*[—–-]/i);
  if (lead) {
    const letter = lead[1].toUpperCase();
    if (letter === "W") return "win";
    if (letter === "L") return "loss";
    return "draw";
  }
  const text = note.toLowerCase();
  if (/\b(draw|drawn)\b/.test(text)) return "draw";
  if (/\b(win|wins|won|defeat(?:ed)?)\b/.test(text)) return "win";
  if (/\b(loss|losses|lost)\b/.test(text)) return "loss";
  return null;
}

/** A decision with no winner is a draw. A no-contest is unknown, not a loss. */
export function resultFromStatLine(line: {
  isWinner: boolean;
  result?: string | null;
  method?: string | null;
  fightMethod?: string | null;
  winnerName?: string | null;
}): FightResult | null {
  const method = `${line.method ?? ""} ${line.fightMethod ?? ""}`.toLowerCase();
  const result = (line.result ?? "").toUpperCase();
  if (result === "DRAW" || result === "D" || method.includes("draw")) return "draw";
  if (line.isWinner || result === "WIN" || result === "W") return "win";
  const decision = method.includes("dec") || method.includes("decision");
  const noContest = result === "NC" || method.includes("no contest") || method.includes("overturned");
  if (!line.winnerName && decision && !method.includes("no contest") && !method.includes("overturned")) return "draw";
  if (noContest) return null;
  if (line.isWinner === false) return "loss";
  return null;
}

/** Opponent and event from a last-fight note, so a copied bout can be detected. */
export function noteBoutKey(note?: string | null): string | null {
  if (!note) return null;
  const text = note.trim().replace(/\s+/g, " ");
  let opponent = "";
  let event = "";
  const fought = text.match(/fought at (.+?) vs\.?\s+(.+)$/i);
  const vsAt = text.match(/\bvs\.?\s+(.+?)\s+at\s+(.+)$/i);
  const atVs = text.match(/\bat\s+(.+?)\s+vs\.?\s+(.+)$/i);
  if (fought) {
    event = fought[1];
    opponent = fought[2];
  } else if (vsAt) {
    opponent = vsAt[1];
    event = vsAt[2];
  } else if (atVs) {
    event = atVs[1];
    opponent = atVs[2];
  } else {
    const lead = text.match(/^[WLD]\s*[—–-]\s*(?:def(?:eated)?\.?\s+)?(?:vs\.?\s+)?(.+?)\s*(?:,| at )\s*(.+)$/i);
    if (!lead) return null;
    opponent = lead[1];
    event = lead[2];
  }
  const clean = (value: string) => value.trim().toLowerCase().replace(/\s+/g, " ");
  const left = clean(opponent);
  const right = clean(event);
  if (!left || !right) return null;
  return `${left}|${right}`;
}

export function copiedBoutKeys(fighters: PickFighter[]): Set<string> {
  const counts = new Map<string, number>();
  for (const fighter of fighters) {
    const key = noteBoutKey(fighter.lastFightNote);
    if (!key) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return new Set([...counts.entries()].filter(([, count]) => count > 1).map(([key]) => key));
}

export function resolveFightResult(fighter: PickFighter, context?: AutoPickContext): FightResult | null {
  if (fighter.lastFightResult === "win" || fighter.lastFightResult === "loss" || fighter.lastFightResult === "draw") {
    return fighter.lastFightResult;
  }
  const key = noteBoutKey(fighter.lastFightNote);
  const copied = key != null && context?.copiedBoutKeys.has(key) === true;
  if (!copied) {
    const noted = noteFightResult(fighter.lastFightNote);
    if (noted) return noted;
  }
  if (fighter.lastFightWon === true) return "win";
  if (fighter.lastFightWon === false) return "loss";
  return null;
}

function resultUnit(result: FightResult | null): number {
  if (result === "win") return 1;
  if (result === "loss") return 0;
  return 0.5;
}

function recencyUnit(date: Date | null | undefined, now: Date): number {
  const time = fightTime(date);
  if (!Number.isFinite(time) || time === Number.NEGATIVE_INFINITY) return 0;
  const days = (now.getTime() - time) / 86_400_000;
  if (days <= 90) return 1;
  if (days <= 180) return 0.66;
  if (days <= 365) return 0.33;
  return 0;
}

/** 0–1. No date and no result is a flat 0.5. Recency comes only from lastFightDate. */
export function formUnit(fighter: PickFighter, now: Date, context?: AutoPickContext): number {
  const result = resolveFightResult(fighter, context);
  const hasDate = fightTime(fighter.lastFightDate) !== Number.NEGATIVE_INFINITY;
  if (result == null && !hasDate) return 0.5;
  const recency = hasDate ? recencyUnit(fighter.lastFightDate, now) : 0;
  return clamp01(0.6 * resultUnit(result) + 0.4 * recency);
}

export function rankTier(rankingJson?: string | null): RankTier {
  const rank = rankValue(rankingJson);
  if (!Number.isFinite(rank)) return "unranked";
  if (rank <= 0) return "champion";
  if (rank <= 5) return "top5";
  if (rank <= 15) return "ranked";
  return "unranked";
}

/** 65% average + 35% most recent fight, or null when there are no scored fights. */
export function mixedRawPoints(scores: PickScore[] | undefined): number | null {
  if (!scores || scores.length === 0) return null;
  const average = scores.reduce((sum, row) => sum + row.points, 0) / scores.length;
  const recent = [...scores].sort((a, b) => fightTime(b.date) - fightTime(a.date))[0]?.points ?? 0;
  return AUTO_POINTS_AVG_SHARE * average + AUTO_POINTS_RECENT_SHARE * recent;
}

/** 0–1. The highest sample is 1. Ties share the middle of their rank group. */
export function percentileRank(raw: number, samplesAscending: number[]): number {
  const count = samplesAscending.length;
  if (count === 0) return 0;
  if (count === 1) return 1;
  let below = 0;
  let equal = 0;
  for (const sample of samplesAscending) {
    if (sample < raw) below += 1;
    else if (sample === raw) equal += 1;
    else break;
  }
  const mid = equal === 0 ? below : below + (equal - 1) / 2;
  return clamp01(mid / (count - 1));
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

/** 0–1. Null median uses the tier prior, then both are scaled by 0.8 so imputation sits under real data. */
export function imputedPointsUnit(tier: RankTier, tierMedianPercentile: number | null): number {
  const base = tierMedianPercentile ?? AUTO_IMPUTE_PRIOR[tier];
  return clamp01(base * AUTO_IMPUTE_SCALE);
}

/** 0–1. Real scores use the pool percentile. Missing scores use the tier imputation. */
export function pointsUnit(fighter: PickFighter, context?: AutoPickContext): number {
  const raw = mixedRawPoints(fighter.fantasyScores);
  if (raw == null) {
    const tier = rankTier(fighter.rankingJson);
    return imputedPointsUnit(tier, context?.tierMedianPercentile?.[tier] ?? null);
  }
  if (!context || context.pointsSamples.length === 0) return percentileRank(raw, [raw]);
  return percentileRank(raw, context.pointsSamples);
}

/** 0–1, or null when no opponent rank is known. */
export function knownScheduleUnit(ranks: number[] | undefined): number | null {
  const known = (ranks ?? []).filter((rank) => Number.isFinite(rank) && rank >= 0 && rank < UNRANKED);
  if (known.length === 0) return null;
  const quality = known.reduce((sum, rank) => sum + clamp01((15 - rank) / 15), 0) / known.length;
  return clamp01(quality);
}

/** Median known schedule in the pool. Empty pools use the neutral fallback. */
export function scheduleMedian(fighters: PickFighter[]): number {
  const known = fighters
    .map((fighter) => knownScheduleUnit(fighter.opponentRanks))
    .filter((unit): unit is number => unit != null)
    .sort((a, b) => a - b);
  if (known.length === 0) return AUTO_SCHEDULE_FALLBACK;
  const mid = Math.floor(known.length / 2);
  if (known.length % 2 === 1) return known[mid];
  return (known[mid - 1] + known[mid]) / 2;
}

export function autoPickContext(fighters: PickFighter[]): AutoPickContext {
  const pointsSamples: number[] = [];
  for (const fighter of fighters) {
    const raw = mixedRawPoints(fighter.fantasyScores);
    if (raw != null) pointsSamples.push(raw);
  }
  pointsSamples.sort((a, b) => a - b);
  const byTier: Record<RankTier, number[]> = { champion: [], top5: [], ranked: [], unranked: [] };
  for (const fighter of fighters) {
    const raw = mixedRawPoints(fighter.fantasyScores);
    if (raw == null) continue;
    byTier[rankTier(fighter.rankingJson)].push(percentileRank(raw, pointsSamples));
  }
  return {
    scheduleMedian: scheduleMedian(fighters),
    pointsSamples,
    tierMedianPercentile: {
      champion: median(byTier.champion),
      top5: median(byTier.top5),
      ranked: median(byTier.ranked),
      unranked: median(byTier.unranked),
    },
    copiedBoutKeys: copiedBoutKeys(fighters),
  };
}

/** 0 or 1. A past date, a missing date, or an unconfirmed bout is 0. */
export function upcomingUnit(nextBoutJson: string | null | undefined, now: Date): number {
  const bout = parseNextBout(nextBoutJson);
  if (!bout || bout.confirmed === false) return 0;
  if (!bout.opponent && !bout.event) return 0;
  if (!bout.date || !isIsoDate(bout.date)) return 0;
  if (bout.date < losAngelesDateKey(now)) return 0;
  return 1;
}

export type AutoPickParts = {
  points: number;
  form: number;
  schedule: number;
  rank: number;
  upcoming: number;
  total: number;
};

/** Weighted contributions. Each part is at most its weight. */
export function autoPickParts(fighter: PickFighter, now: Date, context?: AutoPickContext): AutoPickParts {
  const median = context?.scheduleMedian ?? AUTO_SCHEDULE_FALLBACK;
  const points = pointsUnit(fighter, context) * AUTO_WEIGHT_POINTS;
  const form = formUnit(fighter, now, context) * AUTO_WEIGHT_FORM;
  const schedule = (knownScheduleUnit(fighter.opponentRanks) ?? median) * AUTO_WEIGHT_SCHEDULE;
  const rank = rankUnit(fighter.rankingJson) * AUTO_WEIGHT_RANK;
  const upcoming = upcomingUnit(fighter.nextBoutJson, now) * AUTO_WEIGHT_UPCOMING;
  const total = Math.round((points + form + schedule + rank + upcoming) * 1000) / 1000;
  return {
    points: Math.round(points * 1000) / 1000,
    form: Math.round(form * 1000) / 1000,
    schedule: Math.round(schedule * 1000) / 1000,
    rank: Math.round(rank * 1000) / 1000,
    upcoming: Math.round(upcoming * 1000) / 1000,
    total,
  };
}

/** Higher is a better auto-pick. */
export function autoPickScore(fighter: PickFighter, now: Date, context?: AutoPickContext): number {
  return autoPickParts(fighter, now, context).total;
}

/** Negative when `a` should be drafted before `b`. */
export function compareBestAvailable(
  a: PickFighter,
  b: PickFighter,
  now = new Date(),
  context?: AutoPickContext,
): number {
  const score = autoPickScore(b, now, context) - autoPickScore(a, now, context);
  if (score !== 0) return score;
  return compareAutoPickTie(a, b);
}

/** Score is already equal. Champion, then 1–15, then a newer fight, then name, then id. */
export function compareAutoPickTie(a: PickFighter, b: PickFighter): number {
  const aRank = rankValue(a.rankingJson);
  const bRank = rankValue(b.rankingJson);
  if (aRank !== bRank) {
    if (!Number.isFinite(aRank)) return 1;
    if (!Number.isFinite(bRank)) return -1;
    return aRank < bRank ? -1 : 1;
  }
  const aTime = fightTime(a.lastFightDate);
  const bTime = fightTime(b.lastFightDate);
  if (aTime !== bTime) return aTime > bTime ? -1 : 1;
  const name = a.name.localeCompare(b.name, "en");
  if (name !== 0) return name;
  return a.id.localeCompare(b.id, "en");
}

export function chooseAutoPick(args: {
  fighters: PickFighter[];
  takenIds: Iterable<string>;
  openSlots: string[];
  now?: Date;
}): { fighterId: string; slot: string } | null {
  const taken = new Set(args.takenIds);
  const positional = new Set(args.openSlots.filter((slot) => !isFlexSlot(slot)));
  const flexSlot = args.openSlots.find((slot) => isFlexSlot(slot)) ?? null;
  const eligible = args.fighters.filter((fighter) => {
    if (!fighter.active || taken.has(fighter.id)) return false;
    if (positional.has(fighter.slotKey)) return true;
    return flexSlot != null;
  });
  if (eligible.length === 0) return null;
  const now = args.now ?? new Date();
  const context = autoPickContext(args.fighters);
  const best = [...eligible].sort((a, b) => compareBestAvailable(a, b, now, context))[0];
  if (!best) return null;
  if (positional.has(best.slotKey)) return { fighterId: best.id, slot: best.slotKey };
  if (!flexSlot) return null;
  return { fighterId: best.id, slot: flexSlot };
}

/** A manual draft belongs to the user on the clock. Commissioner skip is a separate auto-pick. */
export function manualPickTurn(args: {
  userId: string;
  onTheClockUserId: string | null;
}): { ok: true } | { ok: false; reason: string } {
  if (!args.onTheClockUserId || args.userId !== args.onTheClockUserId) {
    return { ok: false, reason: "It is not your turn." };
  }
  return { ok: true };
}

export function evaluateCommittedPick(
  draft: DraftSnapshot,
  args: {
    now: Date;
    expectedIndex: number;
    membershipId: string;
    membershipDraftPosition: number;
    fighter: PickFighter | null;
    slot: string;
    autoPick: boolean;
    requireExpired: boolean;
  },
):
  | {
      ok: true;
      pickNumber: number;
      nextIndex: number;
      nextStatus: "DRAFTING" | "IN_SEASON";
      nextDeadline: Date | null;
    }
  | { ok: false; reason: string } {
  if (!isRosterSlot(args.slot)) return { ok: false, reason: "Invalid roster slot." };
  if (draft.status !== "DRAFTING") return { ok: false, reason: "Draft is not live." };
  if (draft.teamCount < 1 || args.expectedIndex >= totalPicks(draft.teamCount)) {
    return { ok: false, reason: "Draft is complete." };
  }
  if (args.expectedIndex !== draft.currentPickIndex) {
    return { ok: false, reason: "Pick already processed." };
  }
  if (args.requireExpired && !isPickExpired(draft.pickDeadline, args.now)) {
    return { ok: false, reason: "Pick clock has not expired." };
  }

  let expectedPosition: number;
  try {
    expectedPosition = snakeDraftPosition(args.expectedIndex, draft.teamCount);
  } catch {
    return { ok: false, reason: "It is not this team's turn." };
  }
  if (
    args.membershipDraftPosition !== expectedPosition ||
    args.membershipId !== draft.onTheClockMembershipId
  ) {
    return { ok: false, reason: "It is not this team's turn." };
  }
  if (draft.filledSlots.includes(args.slot)) {
    return { ok: false, reason: "That roster slot is already filled." };
  }
  if (!args.fighter || !args.fighter.active) return { ok: false, reason: "Fighter not available." };
  if (!fighterFitsSlot(args.fighter.slotKey, args.slot)) {
    return { ok: false, reason: "Fighter does not fit that roster slot." };
  }
  if (draft.takenFighterIds.includes(args.fighter.id)) {
    return { ok: false, reason: "That fighter is already drafted." };
  }

  const nextIndex = args.expectedIndex + 1;
  const done = nextIndex >= totalPicks(draft.teamCount);
  return {
    ok: true,
    pickNumber: args.expectedIndex + 1,
    nextIndex,
    nextStatus: done ? "IN_SEASON" : "DRAFTING",
    nextDeadline: done ? null : deadlineFrom(args.now, draft.pickClockSeconds),
  };
}

export type PreparedAutoPick =
  | { action: "idle" }
  | { action: "error"; reason: string }
  | {
      action: "pick";
      fighterId: string;
      slot: string;
      membershipId: string;
      pickNumber: number;
      nextIndex: number;
      nextStatus: "DRAFTING" | "IN_SEASON";
      nextDeadline: Date | null;
    };

/** What the server should write when the stored deadline has passed. */
export function prepareAutoPick(draft: DraftSnapshot, fighters: PickFighter[], now: Date): PreparedAutoPick {
  if (draft.status !== "DRAFTING") return { action: "idle" };
  if (!isPickExpired(draft.pickDeadline, now)) return { action: "idle" };
  if (!draft.onTheClockMembershipId || draft.onTheClockDraftPosition == null) return { action: "idle" };

  const choice = chooseAutoPick({
    fighters,
    takenIds: draft.takenFighterIds,
    openSlots: openSlotsForTeam(draft.filledSlots),
  });
  if (!choice) return { action: "error", reason: "No eligible fighters remain for auto-pick." };

  const fighter = fighters.find((candidate) => candidate.id === choice.fighterId) ?? null;
  const decision = evaluateCommittedPick(draft, {
    now,
    expectedIndex: draft.currentPickIndex,
    membershipId: draft.onTheClockMembershipId,
    membershipDraftPosition: draft.onTheClockDraftPosition,
    fighter,
    slot: choice.slot,
    autoPick: true,
    requireExpired: true,
  });
  if (!decision.ok) return { action: "error", reason: decision.reason };
  return {
    action: "pick",
    fighterId: choice.fighterId,
    slot: choice.slot,
    membershipId: draft.onTheClockMembershipId,
    pickNumber: decision.pickNumber,
    nextIndex: decision.nextIndex,
    nextStatus: decision.nextStatus,
    nextDeadline: decision.nextDeadline,
  };
}

/** Applies evaluateCommittedPick to a snapshot. Tests use this under a lock to model the DB transaction. */
export function commitEvaluatedPick(
  draft: DraftSnapshot,
  args: {
    now: Date;
    expectedIndex: number;
    membershipId: string;
    membershipDraftPosition: number;
    fighter: PickFighter | null;
    slot: string;
    autoPick: boolean;
    requireExpired: boolean;
  },
): { ok: true; draft: DraftSnapshot; pickNumber: number } | { ok: false; reason: string } {
  const decision = evaluateCommittedPick(draft, args);
  if (!decision.ok) return decision;
  if (!args.fighter) return { ok: false, reason: "Fighter not available." };
  return {
    ok: true,
    pickNumber: decision.pickNumber,
    draft: {
      ...draft,
      currentPickIndex: decision.nextIndex,
      status: decision.nextStatus,
      pickDeadline: decision.nextDeadline,
      filledSlots: [...draft.filledSlots, args.slot],
      takenFighterIds: [...draft.takenFighterIds, args.fighter.id],
    },
  };
}
