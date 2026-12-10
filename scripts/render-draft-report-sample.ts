import { readFileSync, writeFileSync } from "node:fs";
import { buildLeagueReports, type ReportPickInput, type ReportTeamInput } from "../src/lib/draft-report";
import { renderReportHtml } from "../src/lib/draft-report-send";
import { CLASS_TO_SLOT } from "../src/lib/slots";
import { tapologyProfileHref } from "../src/lib/tapology";

type RawFighter = {
  name: string;
  tapology_url?: string | null;
  class_key: string;
  ranking?: { rank?: string | number | null } | null;
  next_bout?: { opponent?: string | null; event?: string | null; date?: string | null } | null;
};

function rankNumber(ranking: RawFighter["ranking"]): number {
  const rank = ranking?.rank;
  if (rank == null || rank === "") return 50;
  if (String(rank).trim().toUpperCase() === "C") return 0;
  const value = Number(rank);
  return Number.isFinite(value) && value > 0 ? value : 50;
}

function rankLabel(ranking: RawFighter["ranking"]): string {
  const rank = ranking?.rank;
  if (rank == null || rank === "") return "NR";
  if (String(rank).trim().toUpperCase() === "C") return "C";
  const value = Number(rank);
  return Number.isFinite(value) && value > 0 ? `#${value}` : "NR";
}

const file = JSON.parse(readFileSync(new URL("../data/fighters_by_class.json", import.meta.url), "utf8")) as {
  classes: Record<string, { fighters: RawFighter[] }>;
};
const fighters = Object.values(file.classes)
  .flatMap((block) => block.fighters)
  .map((fighter, index) => ({ ...fighter, id: `${fighter.class_key}:${fighter.name}:${index}`, rank: rankNumber(fighter.ranking) }))
  .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
const valueRank = new Map(fighters.map((fighter, index) => [fighter.id, index + 1]));

const owners = [
  ["Walkout Wonders", "Andrew"],
  ["Cage Rage", "Olin"],
  ["Title Shot", "Sam"],
  ["Prelims", "Riley"],
  ["Octagon Rent", "Jordan"],
  ["Decision Machines", "Casey"],
  ["Stool Sitters", "Morgan"],
  ["Canvas Club", "Alex"],
] as const;
const teams: ReportTeamInput[] = owners.map(([teamName, ownerName], index) => ({
  membershipId: `team-${index + 1}`,
  teamName,
  ownerName,
  avatarUrl: null,
  draftSlot: index + 1,
}));
const used = new Set<string>();
const picks: ReportPickInput[] = [];
const rounds = [
  ...Object.entries(CLASS_TO_SLOT).map(([classKey, slot]) => ({ slot, classKey })),
  { slot: "FLEX_1", classKey: "" },
  { slot: "FLEX_2", classKey: "" },
];
let pickNumber = 0;
for (let round = 0; round < rounds.length; round += 1) {
  const seats = round % 2 === 0 ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const roundSlot = rounds[round];
  for (const seat of seats) {
    pickNumber += 1;
    const pool = fighters.filter((candidate) => !used.has(candidate.id) && (!roundSlot.classKey || candidate.class_key === roundSlot.classKey));
    const fighter = pool[Math.min(seat * 3, pool.length - 1)];
    if (!fighter) throw new Error(`No fighter left for team ${seat + 1} at pick ${pickNumber}`);
    const slot = roundSlot.slot;
    used.add(fighter.id);
    const board = valueRank.get(fighter.id) ?? fighters.length;
    picks.push({
      membershipId: teams[seat].membershipId,
      teamName: teams[seat].teamName,
      pickNumber,
      slot,
      fighterId: fighter.id,
      fighterName: fighter.name,
      classKey: fighter.class_key,
      score: fighter.rank <= 0 ? 0.95 : fighter.rank >= 50 ? 0.08 : Math.max(0.12, 0.9 - (fighter.rank - 1) * 0.05),
      schedule: 0.5,
      autoPick: false,
      valueRank: board,
      divisionRankLabel: rankLabel(fighter.ranking),
      lastFightPts: null,
      seasonPts: null,
      booked: Boolean(fighter.next_bout?.event),
      bookedEvent: fighter.next_bout?.event ?? null,
      bookedOpponent: fighter.next_bout?.opponent ?? null,
      profileHref: tapologyProfileHref({ name: fighter.name, tapologyUrl: fighter.tapology_url }),
      imageUrl: null,
    });
  }
}

const reports = buildLeagueReports({
  leagueId: "sample-league",
  leagueName: "Fight Week",
  teamCount: 8,
  teams,
  picks,
  scoredAt: "2026-12-09T12:00:00.000Z",
});
for (const report of [...reports].sort((a, b) => a.projectedPlace - b.projectedPlace)) {
  console.log(`${report.projectedPlace}\t${report.grade}\t${report.projectedRecord}\t${report.teamName}`);
}
const ranked = [...reports].sort((a, b) => a.projectedPlace - b.projectedPlace);
const high = ranked.find((report) => report.grade.startsWith("A")) ?? ranked[0];
const low = [...ranked].reverse().find((report) => report.grade.startsWith("F")) ?? ranked[ranked.length - 1];
writeFileSync("/tmp/card-a.html", renderReportHtml(high, "https://example.com/leagues/sample/grades"));
writeFileSync("/tmp/card-f.html", renderReportHtml(low, "https://example.com/leagues/sample/grades"));
const mid = ranked.filter((report) => report.grade.startsWith("C") || report.grade.startsWith("D"));
writeFileSync(
  "/tmp/card-copy.txt",
  [high, low, mid[0], mid[Math.min(2, mid.length - 1)]]
    .filter((report): report is NonNullable<typeof report> => Boolean(report))
    .map((report) => `${report.teamName} (${report.grade}, ${report.projectedPlace} of 8, ${report.projectedRecord})\n${report.headline}\n\n${report.recap[0]}\n\n${report.recap[1]}\n`)
    .join("\n"),
);
console.log("---");
console.log(readFileSync("/tmp/card-copy.txt", "utf8"));
