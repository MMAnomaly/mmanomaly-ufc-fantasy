import {
  deadlineFrom,
  isPickExpired,
  openSlotsForTeam,
  snakeDraftPosition,
  totalPicks,
} from "./draft";
import { fighterFitsSlot, isFlexSlot, isRosterSlot } from "./slots";

/**
 * Best-available autodraft. Nothing is written except the pick itself.
 *
 * Higher `autoPickScore` is drafted first. The score is a sum of signals already
 * stored on Fighter, FantasyScore, and FightStatLine:
 *
 *   rank     AUTO_RANK_CHAMPION - rank * AUTO_RANK_STEP
 *            champion rank 0 → 200, rank 1 → 192, rank 15 → 80, missing → 0
 *   points   average fantasy points * AUTO_AVG_POINTS_WEIGHT
 *            + most recent fight's points * AUTO_RECENT_POINTS_WEIGHT
 *   result   AUTO_WIN_BONUS or -AUTO_LOSS_PENALTY from the latest stat line,
 *            else a win/loss word in lastFightNote
 *   recency  AUTO_RECENCY_RECENT within 90 days, AUTO_RECENCY_MID within 180,
 *            0 within 365, else -AUTO_LAYOFF_PENALTY (including no date)
 *   schedule average of max(0, 15 - opponent rank) * AUTO_SOS_WEIGHT
 *   bout     AUTO_UPCOMING_BONUS when nextBoutJson names an opponent or event
 *            and is not explicitly unconfirmed
 *
 * A fighter with no history stays near 0, so they do not pass a ranked fighter
 * who also has no scored fights. Ties break by more recent lastFightDate, then
 * name A→Z, then fighter id.
 *
 * Slot:
 * The best active, undrafted fighter who fits an open slot is chosen. If their
 * weight-class slot is still open, they fill that slot. Flex is used only when
 * that fighter does not match a remaining dedicated slot (or only Flex is open).
 */
export const AUTO_RANK_CHAMPION = 200;
export const AUTO_RANK_STEP = 8;
export const AUTO_AVG_POINTS_WEIGHT = 0.35;
export const AUTO_RECENT_POINTS_WEIGHT = 0.15;
export const AUTO_WIN_BONUS = 10;
export const AUTO_LOSS_PENALTY = 6;
export const AUTO_RECENCY_RECENT = 8;
export const AUTO_RECENCY_MID = 4;
export const AUTO_LAYOFF_PENALTY = 10;
export const AUTO_SOS_WEIGHT = 2;
export const AUTO_UPCOMING_BONUS = 5;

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
  /** Fantasy points already scored. Empty means no history, not a zero-point fighter. */
  fantasyScores?: PickScore[];
  /** Latest fight result when a stat line or note says so. */
  lastFightWon?: boolean | null;
  /** Division ranks of recent opponents. 0 is champion. Unranked opponents are omitted. */
  opponentRanks?: number[];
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

export function divisionRankScore(rankingJson?: string | null): number {
  const rank = rankValue(rankingJson);
  if (!Number.isFinite(rank)) return 0;
  return Math.max(0, AUTO_RANK_CHAMPION - rank * AUTO_RANK_STEP);
}

function resultScore(fighter: PickFighter): number {
  const won = fighter.lastFightWon ?? resultFromNote(fighter.lastFightNote);
  if (won === true) return AUTO_WIN_BONUS;
  if (won === false) return -AUTO_LOSS_PENALTY;
  return 0;
}

function resultFromNote(note?: string | null): boolean | null {
  if (!note) return null;
  const text = note.toLowerCase();
  if (/\b(win|wins|won|defeat(?:ed)?)\b/.test(text)) return true;
  if (/\b(loss|losses|lost)\b/.test(text)) return false;
  return null;
}

export function recencyScore(date: Date | null | undefined, now: Date): number {
  const time = fightTime(date);
  if (!Number.isFinite(time) || time === Number.NEGATIVE_INFINITY) return -AUTO_LAYOFF_PENALTY;
  const days = (now.getTime() - time) / 86_400_000;
  if (days <= 90) return AUTO_RECENCY_RECENT;
  if (days <= 180) return AUTO_RECENCY_MID;
  if (days <= 365) return 0;
  return -AUTO_LAYOFF_PENALTY;
}

function scheduleScore(ranks: number[] | undefined): number {
  const known = (ranks ?? []).filter((rank) => Number.isFinite(rank) && rank >= 0 && rank < UNRANKED);
  if (known.length === 0) return 0;
  const quality = known.reduce((sum, rank) => sum + Math.max(0, 15 - rank), 0) / known.length;
  return quality * AUTO_SOS_WEIGHT;
}

function upcomingScore(nextBoutJson?: string | null): number {
  if (!nextBoutJson) return 0;
  try {
    const parsed = JSON.parse(nextBoutJson) as { opponent?: unknown; event?: unknown; confirmed?: unknown };
    if (parsed.confirmed === false) return 0;
    if (typeof parsed.opponent === "string" && parsed.opponent.trim()) return AUTO_UPCOMING_BONUS;
    if (typeof parsed.event === "string" && parsed.event.trim()) return AUTO_UPCOMING_BONUS;
  } catch {
    return 0;
  }
  return 0;
}

function pointsScore(scores: PickScore[] | undefined): number {
  if (!scores || scores.length === 0) return 0;
  const average = scores.reduce((sum, row) => sum + row.points, 0) / scores.length;
  const recent = [...scores].sort((a, b) => fightTime(b.date) - fightTime(a.date))[0]?.points ?? 0;
  return average * AUTO_AVG_POINTS_WEIGHT + recent * AUTO_RECENT_POINTS_WEIGHT;
}

/** Higher is a better auto-pick. Missing history contributes 0, except a layoff penalty when there is no fight date. */
export function autoPickScore(fighter: PickFighter, now: Date): number {
  const raw =
    divisionRankScore(fighter.rankingJson) +
    pointsScore(fighter.fantasyScores) +
    resultScore(fighter) +
    recencyScore(fighter.lastFightDate, now) +
    scheduleScore(fighter.opponentRanks) +
    upcomingScore(fighter.nextBoutJson);
  return Math.round(raw * 1000) / 1000;
}

/** Negative when `a` should be drafted before `b`. */
export function compareBestAvailable(a: PickFighter, b: PickFighter, now = new Date()): number {
  const score = autoPickScore(b, now) - autoPickScore(a, now);
  if (score !== 0) return score;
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
  const best = [...eligible].sort((a, b) => compareBestAvailable(a, b, now))[0];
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
