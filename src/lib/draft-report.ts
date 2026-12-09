import { HEADLINES, NOTES, REACHES, ROUND_BAD, ROUND_GOOD, ROUND_MID, STEALS, STRENGTHS, WEAKNESSES } from "./draft-report-copy";
import { CLASS_LABELS, ROSTER_SIZE, SLOT_LABELS, type ClassKey, type RosterSlotKey } from "./slots";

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

const ABSOLUTE_LOW = 0.32;
const ABSOLUTE_HIGH = 0.64;

export type ReportPickInput = {
  membershipId: string;
  teamName: string;
  pickNumber: number;
  slot: string;
  fighterName: string;
  classKey: string;
  score: number;
  autoPick: boolean;
};

export type ReportPickLine = {
  pickNumber: number;
  round: number;
  slot: string;
  fighterName: string;
  classLabel: string;
  score: number;
  surplus: number;
  autoPick: boolean;
  line: string;
};

export type DraftReportBody = {
  version: 1;
  leagueId: string;
  membershipId: string;
  teamName: string;
  grade: DraftGrade;
  total: number;
  average: number;
  composite: number;
  leagueAverage: number;
  headline: string;
  bestPick: ReportPickLine;
  worstPick: ReportPickLine;
  rounds: ReportPickLine[];
  strength: { label: string; line: string };
  weakness: { label: string; line: string };
  commissionerNote: string;
  scoredAt: string;
};

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** Full rosters score on the average. A short roster is pulled down by the empty slots. */
export function teamComposite(total: number, count: number): number {
  const average = count > 0 ? total / count : 0;
  const perSlot = total / ROSTER_SIZE;
  return 0.65 * average + 0.35 * perSlot;
}

export function gradeRank(grade: string): number {
  const index = DRAFT_GRADES.indexOf(grade as DraftGrade);
  return index === -1 ? 0 : index;
}

/** Curved inside the league, then pulled toward an absolute baseline so two similar teams are not A+ and F-. */
export function gradeFor(composite: number, leagueComposites: number[]): DraftGrade {
  const span = ABSOLUTE_HIGH - ABSOLUTE_LOW;
  const absolute = clamp((composite - ABSOLUTE_LOW) / span, 0, 1) * (DRAFT_GRADES.length - 1);
  let shift = 0;
  if (leagueComposites.length >= 2) {
    const mean = leagueComposites.reduce((sum, value) => sum + value, 0) / leagueComposites.length;
    const variance =
      leagueComposites.reduce((sum, value) => sum + (value - mean) ** 2, 0) / leagueComposites.length;
    const deviation = Math.sqrt(variance);
    if (deviation >= 0.02) {
      shift = clamp((composite - mean) / deviation, -1, 1);
    }
  }
  const index = clamp(Math.round(absolute + shift), 0, DRAFT_GRADES.length - 1);
  return DRAFT_GRADES[index];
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

function pickLine(template: string, seed: string, templates: string[], vars: Record<string, string>): string {
  return fill(templates[stableIndex(seed, templates.length)] ?? template, vars);
}

function slotLabel(slot: string): string {
  if (slot in SLOT_LABELS) return SLOT_LABELS[slot as RosterSlotKey];
  return slot;
}

function classLabel(classKey: string): string {
  if (classKey in CLASS_LABELS) return CLASS_LABELS[classKey as ClassKey];
  return classKey || "Flex";
}

function expectedPickScore(pickNumber: number, totalPicks: number): number {
  if (totalPicks <= 1) return 0.55;
  const progress = (pickNumber - 1) / (totalPicks - 1);
  return 0.72 - 0.42 * progress;
}

function gradeBand(grade: DraftGrade): "A" | "B" | "C" | "D" | "F" {
  const letter = grade[0];
  if (letter === "A" || letter === "B" || letter === "C" || letter === "D" || letter === "F") return letter;
  return "C";
}

type BuiltPick = ReportPickLine & { classKey: string };

function buildPickLine(args: {
  pick: ReportPickInput;
  round: number;
  totalPicks: number;
  leagueId: string;
  kind: "round" | "steal" | "reach";
}): BuiltPick {
  const surplus = round3(args.pick.score - expectedPickScore(args.pick.pickNumber, args.totalPicks));
  const vars = {
    team: args.pick.teamName,
    fighter: args.pick.fighterName,
    pick: String(args.pick.pickNumber),
    round: String(args.round),
    slot: slotLabel(args.pick.slot),
    class: classLabel(args.pick.classKey),
    how: args.pick.autoPick ? "after the clock expired" : "with time still on the clock",
    score: args.pick.score.toFixed(3),
  };
  const templates = args.kind === "steal" ? STEALS : args.kind === "reach" ? REACHES : surplus > 0.08 ? ROUND_GOOD : surplus < -0.08 ? ROUND_BAD : ROUND_MID;
  const line = pickLine(templates[0], `${args.leagueId}:${args.pick.membershipId}:${args.kind}:${args.pick.pickNumber}`, templates, vars);
  return {
    pickNumber: args.pick.pickNumber,
    round: args.round,
    slot: vars.slot,
    fighterName: args.pick.fighterName,
    classLabel: vars.class,
    classKey: args.pick.classKey,
    score: round3(args.pick.score),
    surplus,
    autoPick: args.pick.autoPick,
    line,
  };
}

export function buildLeagueReports(args: {
  leagueId: string;
  teamCount: number;
  teams: { membershipId: string; teamName: string }[];
  picks: ReportPickInput[];
  scoredAt: string;
}): DraftReportBody[] {
  const totalPicks = Math.max(1, args.teamCount * ROSTER_SIZE);
  const byTeam = new Map<string, ReportPickInput[]>();
  for (const pick of args.picks) {
    const list = byTeam.get(pick.membershipId) ?? [];
    list.push(pick);
    byTeam.set(pick.membershipId, list);
  }
  const composites = args.teams.map((team) => {
    const picks = byTeam.get(team.membershipId) ?? [];
    const total = picks.reduce((sum, pick) => sum + pick.score, 0);
    return teamComposite(total, picks.length);
  });
  const leagueAverage = composites.length
    ? composites.reduce((sum, value) => sum + value, 0) / composites.length
    : 0;

  return args.teams.map((team, index) => {
    const picks = [...(byTeam.get(team.membershipId) ?? [])].sort((a, b) => a.pickNumber - b.pickNumber);
    const total = picks.reduce((sum, pick) => sum + pick.score, 0);
    const average = picks.length ? total / picks.length : 0;
    const composite = composites[index] ?? 0;
    const grade = gradeFor(composite, composites);
    const lines = picks.map((pick) =>
      buildPickLine({
        pick,
        round: Math.floor((pick.pickNumber - 1) / Math.max(1, args.teamCount)) + 1,
        totalPicks,
        leagueId: args.leagueId,
        kind: "round",
      }),
    );
    const ranked = [...lines].sort((a, b) => b.surplus - a.surplus || a.pickNumber - b.pickNumber);
    const best = ranked[0];
    const worst = ranked[ranked.length - 1];
    const bestLine = best
      ? buildPickLine({
          pick: picks.find((pick) => pick.pickNumber === best.pickNumber) ?? picks[0],
          round: best.round,
          totalPicks,
          leagueId: args.leagueId,
          kind: "steal",
        })
      : emptyLine();
    const worstLine = worst
      ? buildPickLine({
          pick: picks.find((pick) => pick.pickNumber === worst.pickNumber) ?? picks[0],
          round: worst.round,
          totalPicks,
          leagueId: args.leagueId,
          kind: "reach",
        })
      : emptyLine();
    const classes = new Map<string, { label: string; total: number; count: number }>();
    for (const line of lines) {
      const key = line.classKey || line.slot;
      const current = classes.get(key) ?? { label: line.classLabel, total: 0, count: 0 };
      current.total += line.score;
      current.count += 1;
      classes.set(key, current);
    }
    const classRows = [...classes.values()]
      .map((row) => ({ label: row.label, average: row.total / row.count }))
      .sort((a, b) => b.average - a.average || a.label.localeCompare(b.label));
    const strength = classRows[0] ?? { label: "the roster", average: 0 };
    const weakness = classRows[classRows.length - 1] ?? strength;
    const vars = {
      team: team.teamName,
      grade,
      class: strength.label,
    };
    const weakVars = { ...vars, class: weakness.label };
    const headlines = HEADLINES[grade] ?? HEADLINES.C;
    return {
      version: 1,
      leagueId: args.leagueId,
      membershipId: team.membershipId,
      teamName: team.teamName,
      grade,
      total: round3(total),
      average: round3(average),
      composite: round3(composite),
      leagueAverage: round3(leagueAverage),
      headline: pickLine(headlines[0], `${args.leagueId}:${team.membershipId}:headline`, headlines, vars),
      bestPick: strip(bestLine),
      worstPick: strip(worstLine),
      rounds: lines.map(strip),
      strength: {
        label: strength.label,
        line: pickLine(STRENGTHS[0], `${args.leagueId}:${team.membershipId}:strength`, STRENGTHS, vars),
      },
      weakness: {
        label: weakness.label,
        line: pickLine(WEAKNESSES[0], `${args.leagueId}:${team.membershipId}:weakness`, WEAKNESSES, weakVars),
      },
      commissionerNote: pickLine(
        NOTES[gradeBand(grade)][0],
        `${args.leagueId}:${team.membershipId}:note`,
        NOTES[gradeBand(grade)],
        vars,
      ),
      scoredAt: args.scoredAt,
    };
  });
}

function emptyLine(): BuiltPick {
  return {
    pickNumber: 0,
    round: 0,
    slot: "—",
    fighterName: "Nobody",
    classLabel: "—",
    classKey: "",
    score: 0,
    surplus: 0,
    autoPick: false,
    line: "The roster never answered the bell.",
  };
}

function strip(line: BuiltPick): ReportPickLine {
  return {
    pickNumber: line.pickNumber,
    round: line.round,
    slot: line.slot,
    fighterName: line.fighterName,
    classLabel: line.classLabel,
    score: line.score,
    surplus: line.surplus,
    autoPick: line.autoPick,
    line: line.line,
  };
}

export function parseReportBody(json: string): DraftReportBody | null {
  try {
    const parsed = JSON.parse(json) as DraftReportBody;
    if (!parsed || parsed.version !== 1 || typeof parsed.grade !== "string" || typeof parsed.teamName !== "string") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function renderReportText(body: DraftReportBody, gradesUrl?: string | null): string {
  const rounds = body.rounds
    .map((pick) => `Round ${pick.round}, pick ${pick.pickNumber}, ${pick.slot}: ${pick.fighterName} — ${pick.line}`)
    .join("\n");
  return [
    `MMAnomaly draft grade`,
    body.teamName,
    `Grade: ${body.grade}`,
    "",
    body.headline,
    "",
    `Best pick: round ${body.bestPick.round}, pick ${body.bestPick.pickNumber}, ${body.bestPick.fighterName}`,
    body.bestPick.line,
    "",
    `Worst pick: round ${body.worstPick.round}, pick ${body.worstPick.pickNumber}, ${body.worstPick.fighterName}`,
    body.worstPick.line,
    "",
    "Round by round",
    rounds,
    "",
    `Strength: ${body.strength.label}`,
    body.strength.line,
    "",
    `Weakness: ${body.weakness.label}`,
    body.weakness.line,
    "",
    body.commissionerNote,
    gradesUrl ? `\nDraft grades: ${gradesUrl}` : "",
  ]
    .filter((line) => line !== "")
    .join("\n");
}
