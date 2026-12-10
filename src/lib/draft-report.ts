import {
  HEADLINES,
  PARAGRAPH_1,
  PARAGRAPH_2_REACH,
  PARAGRAPH_2_VALUE,
  storiesFor,
  type StoryParagraph,
} from "./draft-report-copy";
import { CLASS_LABELS, ROSTER_SIZE, rosterSlotLabel, type ClassKey } from "./slots";

export const DRAFT_GRADES = [
  "F-",
  "F",
  "F+",
  "D-",
  "D",
  "D+",
  "C-",
  "C",
  "C+",
  "B-",
  "B",
  "B+",
  "A-",
  "A",
  "A+",
] as const;

export type DraftGrade = (typeof DRAFT_GRADES)[number];
export type GradeBand = "A" | "B" | "C" | "D" | "F";

const ABSOLUTE_LOW = 0.32;
const ABSOLUTE_HIGH = 0.64;

export type ReportPickInput = {
  membershipId: string;
  teamName: string;
  pickNumber: number;
  slot: string;
  fighterId: string;
  fighterName: string;
  classKey: string;
  score: number;
  schedule: number;
  autoPick: boolean;
  /** 1 = best value in the pool. This is the ADP-style expected pick. */
  valueRank: number;
  divisionRankLabel: string;
  lastFightPts: number | null;
  seasonPts: number | null;
  booked: boolean;
  bookedEvent: string | null;
  bookedOpponent: string | null;
  profileHref: string | null;
  imageUrl: string | null;
};

export type ReportTeamInput = {
  membershipId: string;
  teamName: string;
  ownerName: string;
  avatarUrl: string | null;
  draftSlot: number;
};

export type ReportPickCard = {
  pickNumber: number;
  round: number;
  slot: string;
  fighterName: string;
  classLabel: string;
  profileHref: string | null;
  imageUrl: string | null;
  divisionRankLabel: string;
  lastFightPts: number | null;
  valueRank: number;
  seasonPts: number | null;
  line: string;
};

export type DraftReportBody = {
  version: 2;
  leagueId: string;
  leagueName: string;
  membershipId: string;
  teamName: string;
  ownerName: string;
  avatarUrl: string | null;
  draftSlot: number;
  draftSlotLabel: string;
  grade: DraftGrade;
  total: number;
  average: number;
  composite: number;
  leagueAverage: number;
  gradingKey: string;
  headline: string;
  recap: [string, string];
  projectedPlace: number;
  projectedPlaceLabel: string;
  projectedRecord: string;
  scheduleRank: number;
  scheduleLabel: string;
  bestPick: ReportPickCard;
  worstPick: ReportPickCard;
  scoredAt: string;
};

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function teamComposite(total: number, count: number): number {
  const average = count > 0 ? total / count : 0;
  const perSlot = total / ROSTER_SIZE;
  return 0.65 * average + 0.35 * perSlot;
}

export function gradeRank(grade: string): number {
  const index = DRAFT_GRADES.indexOf(grade as DraftGrade);
  return index === -1 ? 0 : index;
}

/** 1 = best. Tied composites share a place so the grade and the projection stay together. */
export function competitionPlace(composite: number, composites: number[]): number {
  const sorted = [...composites].sort((a, b) => b - a);
  let place = 1;
  for (let index = 0; index < sorted.length; index += 1) {
    if (index > 0 && sorted[index] < sorted[index - 1] - 1e-9) place = index + 1;
    if (Math.abs(sorted[index] - composite) < 1e-9) return place;
  }
  return Math.max(1, sorted.length);
}

export function gradeFor(composite: number, leagueComposites: number[]): DraftGrade {
  const count = leagueComposites.length;
  const absolute = clamp((composite - ABSOLUTE_LOW) / (ABSOLUTE_HIGH - ABSOLUTE_LOW), 0, 1);
  const absoluteIndex = absolute * (DRAFT_GRADES.length - 1);
  const mean = count ? leagueComposites.reduce((sum, value) => sum + value, 0) / count : composite;
  const variance = count ? leagueComposites.reduce((sum, value) => sum + (value - mean) ** 2, 0) / count : 0;
  const spread = count >= 2 && Math.sqrt(variance) >= 0.015;
  const place = competitionPlace(composite, leagueComposites);
  let index: number;
  if (!spread) {
    index = Math.round(absoluteIndex);
  } else {
    const progress = (place - 1) / Math.max(1, count - 1);
    const placeIndex = (1 - progress) * (DRAFT_GRADES.length - 1);
    index = Math.round(0.35 * absoluteIndex + 0.65 * placeIndex);
  }
  index = clamp(index, 0, DRAFT_GRADES.length - 1);
  const topCutoff = Math.max(1, Math.ceil(count / 3));
  const bottomStart = count - topCutoff + 1;
  if (index >= 12 && place > topCutoff) index = 11;
  if (index <= 2 && place < bottomStart && count >= 3) index = 3;
  return DRAFT_GRADES[index];
}

export function gradeArticle(grade: string): "a" | "an" {
  return /^[AFaf]/.test(grade.trim()) ? "an" : "a";
}

/** "Walkout Wonders'" rather than "Walkout Wonders's". */
export function possessive(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "Team's";
  return /s$/i.test(trimmed) ? `${trimmed}'` : `${trimmed}'s`;
}

export function gradingKey(entries: { membershipId: string; composite: number }[]): string {
  return [...entries]
    .map((entry) => `${entry.membershipId}:${round3(entry.composite).toFixed(3)}`)
    .sort()
    .join("|");
}

/** Keep the stored grade when the composites that feed it have not moved. */
export function gradeForRegeneration(args: {
  storedGrade: string | null;
  storedGradingKey: string | null;
  freshGrade: DraftGrade;
  freshGradingKey: string;
}): DraftGrade {
  if (
    args.storedGrade &&
    args.storedGradingKey &&
    args.storedGradingKey === args.freshGradingKey &&
    DRAFT_GRADES.includes(args.storedGrade as DraftGrade)
  ) {
    return args.storedGrade as DraftGrade;
  }
  return args.freshGrade;
}

export function ordinal(value: number): string {
  const number = Math.max(0, Math.round(value));
  const mod100 = number % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${number}th`;
  const mod10 = number % 10;
  if (mod10 === 1) return `${number}st`;
  if (mod10 === 2) return `${number}nd`;
  if (mod10 === 3) return `${number}rd`;
  return `${number}th`;
}

/** Playful 14-fight projection. First place is 12-2. Last place is 3-11. Draws stay off the line while they are zero. */
export function projectedRecord(place: number, leagueSize: number, draws = 0): string {
  const span = Math.max(1, leagueSize - 1);
  const progress = (Math.max(1, place) - 1) / span;
  const wins = Math.round(12 - progress * 9);
  const losses = 14 - wins;
  if (draws > 0) return `${wins}-${losses}-${draws}`;
  return `${wins}-${losses}`;
}

/** Capitalize the first letter of the text and of every sentence after . ! or ? */
export function capitalizeSentences(text: string): string {
  return text.replace(/(^|(?:[.!?]|\.\.\.)\s+)([a-z])/g, (_prefix, lead: string, letter: string) => `${lead}${letter.toUpperCase()}`);
}

export function stableIndex(seed: string, count: number): number {
  if (count <= 1) return 0;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % count;
}

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? "");
}

export function gradeBand(grade: DraftGrade): GradeBand {
  const letter = grade[0];
  if (letter === "A" || letter === "B" || letter === "C" || letter === "D" || letter === "F") return letter;
  return "C";
}

function slotLabel(slot: string): string {
  return rosterSlotLabel(slot);
}

function classLabel(classKey: string): string {
  if (classKey in CLASS_LABELS) return CLASS_LABELS[classKey as ClassKey];
  return classKey || "Open";
}

function countWord(count: number): string {
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  return words[count] ?? String(count);
}

function nameKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function byePhrase(picks: ReportPickInput[]): string {
  const unbooked = picks.filter((pick) => !pick.booked).length;
  const events = new Map<string, number>();
  for (const pick of picks) {
    const event = pick.bookedEvent?.trim();
    if (!event) continue;
    events.set(event, (events.get(event) ?? 0) + 1);
  }
  const stacked = [...events.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  const parts: string[] = [];
  if (unbooked >= 2) {
    parts.push(`${countWord(unbooked)} fighters are still waiting on a contract and sitting on the sidelines`);
  } else if (unbooked === 1) {
    parts.push("one fighter is still waiting on a contract");
  }
  if (stacked && stacked[1] >= 2) {
    parts.push(`${countWord(stacked[1])} fighters are all booked on ${stacked[0]}`);
  }
  if (parts.length === 0) return "every fighter on this roster has a bout booked";
  return parts.join(", and ");
}

export function stackPhrase(picks: ReportPickInput[]): string | null {
  const classes = new Map<string, number>();
  for (const pick of picks) {
    if (!pick.classKey) continue;
    classes.set(pick.classKey, (classes.get(pick.classKey) ?? 0) + 1);
  }
  const doubled = [...classes.entries()].filter(([, count]) => count >= 2).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  if (doubled) {
    return `This squad stacked ${countWord(doubled[1])} fighters into ${classLabel(doubled[0])}, past the one slot that division gets`;
  }
  const names = new Set(picks.map((pick) => nameKey(pick.fighterName)));
  const mirror = picks.find((pick) => pick.bookedOpponent && names.has(nameKey(pick.bookedOpponent)));
  if (mirror?.bookedOpponent) {
    return `${mirror.fighterName} is booked against ${mirror.bookedOpponent}, so one roster win is another roster loss`;
  }
  return null;
}

function countNoun(count: number, singular: string): string {
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen"];
  const word = words[count] ?? String(count);
  return count === 1 ? `${word} ${singular}` : `${word} ${singular}s`;
}

function takeStory(seed: string, templates: readonly StoryParagraph[], used: Set<string>): StoryParagraph {
  const pool = templates.length > 0 ? templates : [{ id: "fallback", text: "{team} drafted a card and got {article} {grade}." }];
  const start = stableIndex(seed, pool.length);
  for (let offset = 0; offset < pool.length; offset += 1) {
    const candidate = pool[(start + offset) % pool.length];
    if (!used.has(candidate.id)) {
      used.add(candidate.id);
      return candidate;
    }
  }
  return pool[start];
}

function toCard(pick: ReportPickInput, round: number, line: string): ReportPickCard {
  return {
    pickNumber: pick.pickNumber,
    round,
    slot: slotLabel(pick.slot),
    fighterName: pick.fighterName,
    classLabel: classLabel(pick.classKey),
    profileHref: pick.profileHref,
    imageUrl: pick.imageUrl,
    divisionRankLabel: pick.divisionRankLabel,
    lastFightPts: pick.lastFightPts,
    valueRank: pick.valueRank,
    seasonPts: pick.seasonPts,
    line,
  };
}

export function buildLeagueReports(args: {
  leagueId: string;
  leagueName?: string;
  teamCount: number;
  teams: ReportTeamInput[];
  picks: ReportPickInput[];
  scoredAt: string;
  gradeOverrides?: Record<string, DraftGrade>;
}): DraftReportBody[] {
  const byTeam = new Map<string, ReportPickInput[]>();
  for (const pick of args.picks) {
    const list = byTeam.get(pick.membershipId) ?? [];
    list.push(pick);
    byTeam.set(pick.membershipId, list);
  }
  const composites = args.teams.map((team) => {
    const picks = byTeam.get(team.membershipId) ?? [];
    return teamComposite(
      picks.reduce((sum, pick) => sum + pick.score, 0),
      picks.length,
    );
  });
  const leagueAverage = composites.length ? composites.reduce((sum, value) => sum + value, 0) / composites.length : 0;
  const key = gradingKey(args.teams.map((team, index) => ({ membershipId: team.membershipId, composite: composites[index] ?? 0 })));
    const places = new Map<string, number>();
  composites.forEach((composite, index) => {
    places.set(args.teams[index].membershipId, competitionPlace(composite, composites));
  });
  const schedules = new Map<string, number>();
  [...args.teams]
    .map((team) => {
      const picks = byTeam.get(team.membershipId) ?? [];
      const schedule = picks.length ? picks.reduce((sum, pick) => sum + pick.schedule, 0) / picks.length : 0;
      return { id: team.membershipId, schedule };
    })
    .sort((a, b) => b.schedule - a.schedule || a.id.localeCompare(b.id))
    .forEach((team, index) => schedules.set(team.id, index + 1));

  const usedHeadlines = new Set<string>();
  const usedFirst = new Set<string>();
  const usedSecond = new Set<string>();
  const copyByTeam = new Map<string, { headline: string; recap: [string, string] }>();
  for (const team of [...args.teams].sort((a, b) => a.membershipId.localeCompare(b.membershipId))) {
    const index = args.teams.findIndex((row) => row.membershipId === team.membershipId);
    const picks = [...(byTeam.get(team.membershipId) ?? [])].sort((a, b) => a.pickNumber - b.pickNumber);
    const composite = composites[index] ?? 0;
    const grade = args.gradeOverrides?.[team.membershipId] ?? gradeFor(composite, composites);
    const band = gradeBand(grade);
    const place = places.get(team.membershipId) ?? args.teams.length;
    const ranked = [...picks].sort(
      (a, b) => b.pickNumber - b.valueRank - (a.pickNumber - a.valueRank) || b.score - a.score || a.pickNumber - b.pickNumber,
    );
    const best = ranked[0];
    const worst = ranked[ranked.length - 1] ?? best;
    const unbooked = picks.filter((pick) => !pick.booked).length;
    const classes = new Map<string, number>();
    for (const pick of picks) {
      if (!pick.classKey) continue;
      classes.set(pick.classKey, (classes.get(pick.classKey) ?? 0) + 1);
    }
    const doubled = [...classes.entries()].filter(([, count]) => count >= 2).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    const bestIsValue = Boolean(best && best.pickNumber > best.valueRank);
    const seed = `${args.leagueId}:${team.membershipId}`;
    const vars: Record<string, string> = {
      team: team.teamName,
      owner: team.ownerName,
      grade,
      article: gradeArticle(grade),
      slot: ordinal(Math.max(1, team.draftSlot)),
      projectedFinish: place === 1 ? "1st" : ordinal(place),
      record: projectedRecord(place, args.teamCount),
      bestPick: best?.fighterName ?? "Nobody",
      bestPickNo: String(best?.pickNumber ?? 0),
      bestValueRank: String(best?.valueRank ?? 0),
      worstPick: worst?.fighterName ?? "Nobody",
      worstPickNo: String(worst?.pickNumber ?? 0),
      worstValueRank: String(worst?.valueRank ?? 0),
      unbookedCount: countNoun(unbooked, "fighter"),
      stackedDivision: doubled ? classLabel(doubled[0]) : "",
    };
    const headline = takeStory(`${seed}:headline`, HEADLINES[band].map((text, offset) => ({ id: `${band}-h-${offset}`, text })), usedHeadlines);
    const first = takeStory(`${seed}:p1`, storiesFor(PARAGRAPH_1[band], { unbooked: unbooked > 0, stacked: Boolean(doubled) }), usedFirst);
    const secondPool = bestIsValue ? PARAGRAPH_2_VALUE[band] : PARAGRAPH_2_REACH[band];
    const second = takeStory(`${seed}:p2`, storiesFor(secondPool, { unbooked: false, stacked: false }), usedSecond);
    copyByTeam.set(team.membershipId, {
      headline: capitalizeSentences(fill(headline.text, vars)),
      recap: [capitalizeSentences(fill(first.text, vars)), capitalizeSentences(fill(second.text, vars))],
    });
  }

  return args.teams.map((team, index) => {
    const picks = [...(byTeam.get(team.membershipId) ?? [])].sort((a, b) => a.pickNumber - b.pickNumber);
    const total = picks.reduce((sum, pick) => sum + pick.score, 0);
    const average = picks.length ? total / picks.length : 0;
    const composite = composites[index] ?? 0;
    const grade = args.gradeOverrides?.[team.membershipId] ?? gradeFor(composite, composites);
    const place = places.get(team.membershipId) ?? args.teams.length;
    const scheduleRank = schedules.get(team.membershipId) ?? args.teams.length;
    const ranked = [...picks].sort(
      (a, b) => b.pickNumber - b.valueRank - (a.pickNumber - a.valueRank) || b.score - a.score || a.pickNumber - b.pickNumber,
    );
    const best = ranked[0];
    const worst = ranked[ranked.length - 1] ?? best;
    const bestIsValue = Boolean(best && best.pickNumber > best.valueRank);
    const copy = copyByTeam.get(team.membershipId);
    const headline = copy?.headline ?? "";
    const paragraphOne = copy?.recap[0] ?? "";
    const paragraphTwo = copy?.recap[1] ?? "";
    const bestBlurb = capitalizeSentences(
      bestIsValue
        ? `${best?.fighterName} was still available at pick ${best?.pickNumber}, later than value rank ${best?.valueRank}.`
        : `${best?.fighterName} at pick ${best?.pickNumber} was the smallest reach. Value had ${best?.valueRank}.`,
    );
    const worstBlurb = capitalizeSentences(
      worst
        ? `${worst.fighterName} at pick ${worst.pickNumber} came off early. Value had this name at ${worst.valueRank}.`
        : "The roster never answered the bell.",
    );
    const bestCard = best
      ? toCard(best, Math.floor((best.pickNumber - 1) / Math.max(1, args.teamCount)) + 1, bestBlurb)
      : emptyCard();
    const worstCard = worst
      ? toCard(worst, Math.floor((worst.pickNumber - 1) / Math.max(1, args.teamCount)) + 1, worstBlurb)
      : emptyCard();
    return {
      version: 2,
      leagueId: args.leagueId,
      leagueName: args.leagueName?.trim() || "this league",
      membershipId: team.membershipId,
      teamName: team.teamName,
      ownerName: team.ownerName,
      avatarUrl: team.avatarUrl,
      draftSlot: team.draftSlot,
      draftSlotLabel: ordinal(Math.max(1, team.draftSlot)),
      grade,
      total: round3(total),
      average: round3(average),
      composite: round3(composite),
      leagueAverage: round3(leagueAverage),
      gradingKey: key,
      headline,
      recap: [paragraphOne, paragraphTwo],
      projectedPlace: place,
      projectedPlaceLabel: place === 1 ? "1st" : ordinal(place),
      projectedRecord: projectedRecord(place, args.teamCount),
      scheduleRank,
      scheduleLabel: ordinal(scheduleRank),
      bestPick: bestCard,
      worstPick: worstCard,
      scoredAt: args.scoredAt,
    };
  });
}

function emptyCard(): ReportPickCard {
  return {
    pickNumber: 0,
    round: 0,
    slot: "—",
    fighterName: "Nobody",
    classLabel: "—",
    profileHref: null,
    imageUrl: null,
    divisionRankLabel: "NR",
    lastFightPts: null,
    valueRank: 0,
    seasonPts: null,
    line: "The roster never answered the bell.",
  };
}

export function recapWordCount(body: DraftReportBody): number {
  return `${body.recap[0]} ${body.recap[1]}`.trim().split(/\s+/).filter(Boolean).length;
}

export function parseReportBody(json: string): DraftReportBody | null {
  try {
    const parsed = JSON.parse(json) as DraftReportBody;
    if (!parsed || parsed.version !== 2 || typeof parsed.grade !== "string" || typeof parsed.teamName !== "string") return null;
    if (!parsed.recap || parsed.recap.length !== 2) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function statText(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return String(Math.round(value * 100) / 100);
}

export function renderReportText(body: DraftReportBody, gradesUrl?: string | null): string {
  const league = body.leagueName?.trim() || "this league";
  return [
    `${possessive(body.teamName)} Draft Report Card`,
    `${body.ownerName} | Drafted ${body.draftSlotLabel}`,
    `Draft Grade: ${body.grade}`,
    "",
    body.headline,
    "",
    body.recap[0],
    "",
    body.recap[1],
    "",
    `Best Draft Pick: ${body.bestPick.fighterName}, ${body.bestPick.classLabel} - Round ${body.bestPick.round}, Pick ${body.bestPick.pickNumber}`,
    `Division Rank ${body.bestPick.divisionRankLabel}, Last Fight Pts ${statText(body.bestPick.lastFightPts)}, Value Rank ${body.bestPick.valueRank}, Season Pts ${statText(body.bestPick.seasonPts)}`,
    body.bestPick.line,
    "",
    `Worst Draft Pick: ${body.worstPick.fighterName}, ${body.worstPick.classLabel} - Round ${body.worstPick.round}, Pick ${body.worstPick.pickNumber}`,
    `Division Rank ${body.worstPick.divisionRankLabel}, Last Fight Pts ${statText(body.worstPick.lastFightPts)}, Value Rank ${body.worstPick.valueRank}, Season Pts ${statText(body.worstPick.seasonPts)}`,
    body.worstPick.line,
    gradesUrl ? `\nView full draft grades: ${gradesUrl}` : "",
    "",
    league,
    `You're receiving this because you're in ${league}.`,
  ]
    .filter((line) => line !== "")
    .join("\n");
}
