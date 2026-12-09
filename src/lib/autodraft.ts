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
 * Each signal is scaled to 0–1, then multiplied by a weight. The weights sum to 1,
 * so `autoPickScore` is also 0–1 and higher is drafted first.
 *
 *   points    0.40  65% average FantasyScore points + 35% most recent fight,
 *                   each divided by AUTO_POINTS_CAP (120) and capped at 1.
 *                   No scored fights → 0. This is the largest single weight.
 *   form      0.20  60% result (win 1, unknown 0.5, loss 0) + 40% recency
 *                   (1 within 90 days, 0.66 within 180, 0.33 within 365, else 0).
 *                   No date and no result → 0.
 *   schedule  0.15  Average of (15 − opponent rank) / 15. Champion opponents are 1.
 *                   No known opponent ranks → 0.
 *   rank      0.20  Prior when scoring history is thin. Champion 1, rank n = (16−n)/16,
 *                   no rank 0. Rank 15 is still above an unranked fighter.
 *   upcoming  0.05  1 when nextBoutJson names an opponent or event and is not unconfirmed.
 *
 * A fighter with no rank, no scores, no result, and no date scores 0, so they do not
 * pass a ranked fighter. Ties break by more recent lastFightDate, then name A→Z, then id.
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
/** DraftKings points that count as a full points signal. */
export const AUTO_POINTS_CAP = 120;
export const AUTO_POINTS_AVG_SHARE = 0.65;
export const AUTO_POINTS_RECENT_SHARE = 0.35;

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

function resultFromNote(note?: string | null): boolean | null {
  if (!note) return null;
  const text = note.toLowerCase();
  if (/\b(win|wins|won|defeat(?:ed)?)\b/.test(text)) return true;
  if (/\b(loss|losses|lost)\b/.test(text)) return false;
  return null;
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

/** 0–1. No date and no win/loss is 0, so a blank fighter gets no form credit. */
export function formUnit(fighter: PickFighter, now: Date): number {
  const won = fighter.lastFightWon ?? resultFromNote(fighter.lastFightNote);
  const hasDate = fightTime(fighter.lastFightDate) !== Number.NEGATIVE_INFINITY;
  if (won == null && !hasDate) return 0;
  const result = won === true ? 1 : won === false ? 0 : 0.5;
  return clamp01(0.6 * result + 0.4 * recencyUnit(fighter.lastFightDate, now));
}

/** 0–1. No scored fights is 0, not a low average. */
export function pointsUnit(scores: PickScore[] | undefined): number {
  if (!scores || scores.length === 0) return 0;
  const average = scores.reduce((sum, row) => sum + row.points, 0) / scores.length;
  const recent = [...scores].sort((a, b) => fightTime(b.date) - fightTime(a.date))[0]?.points ?? 0;
  const mixed = AUTO_POINTS_AVG_SHARE * clamp01(average / AUTO_POINTS_CAP) + AUTO_POINTS_RECENT_SHARE * clamp01(recent / AUTO_POINTS_CAP);
  return clamp01(mixed);
}

/** 0–1. Unknown opponents contribute nothing. */
export function scheduleUnit(ranks: number[] | undefined): number {
  const known = (ranks ?? []).filter((rank) => Number.isFinite(rank) && rank >= 0 && rank < UNRANKED);
  if (known.length === 0) return 0;
  const quality = known.reduce((sum, rank) => sum + clamp01((15 - rank) / 15), 0) / known.length;
  return clamp01(quality);
}

/** 0 or 1. */
export function upcomingUnit(nextBoutJson?: string | null): number {
  if (!nextBoutJson) return 0;
  try {
    const parsed = JSON.parse(nextBoutJson) as { opponent?: unknown; event?: unknown; confirmed?: unknown };
    if (parsed.confirmed === false) return 0;
    if (typeof parsed.opponent === "string" && parsed.opponent.trim()) return 1;
    if (typeof parsed.event === "string" && parsed.event.trim()) return 1;
  } catch {
    return 0;
  }
  return 0;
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
export function autoPickParts(fighter: PickFighter, now: Date): AutoPickParts {
  const points = pointsUnit(fighter.fantasyScores) * AUTO_WEIGHT_POINTS;
  const form = formUnit(fighter, now) * AUTO_WEIGHT_FORM;
  const schedule = scheduleUnit(fighter.opponentRanks) * AUTO_WEIGHT_SCHEDULE;
  const rank = rankUnit(fighter.rankingJson) * AUTO_WEIGHT_RANK;
  const upcoming = upcomingUnit(fighter.nextBoutJson) * AUTO_WEIGHT_UPCOMING;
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
export function autoPickScore(fighter: PickFighter, now: Date): number {
  return autoPickParts(fighter, now).total;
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
