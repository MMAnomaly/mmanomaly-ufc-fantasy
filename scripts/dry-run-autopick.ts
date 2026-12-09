/**
 * Read-only auto-pick order. Prints scores. Does not write.
 *
 *   DATABASE_URL=... npx tsx scripts/dry-run-autopick.ts
 */
import { PrismaClient } from "@prisma/client";
import {
  autoPickContext,
  autoPickParts,
  compareBestAvailable,
  rankValue,
  resultFromStatLine,
  type PickFighter,
  type PickScore,
} from "../src/lib/autodraft";
import { CLASS_LABELS, CLASS_TO_SLOT, type ClassKey } from "../src/lib/slots";

const prisma = new PrismaClient();
const now = new Date();

function line(label: string, row: PickFighter & { classKey: string }, context: ReturnType<typeof autoPickContext>) {
  const parts = autoPickParts(row, now, context);
  return `${label}  ${row.name}  total ${parts.total.toFixed(3)}  points ${parts.points.toFixed(3)}  form ${parts.form.toFixed(3)}  schedule ${parts.schedule.toFixed(3)}  rank ${parts.rank.toFixed(3)}  upcoming ${parts.upcoming.toFixed(3)}  ${CLASS_LABELS[row.classKey as ClassKey] ?? row.classKey}`;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set. Refusing to guess a database.");
    process.exit(2);
  }
  const fighters = await prisma.fighter.findMany({
    select: {
      id: true,
      name: true,
      classKey: true,
      slotKey: true,
      active: true,
      rankingJson: true,
      lastFightDate: true,
      lastFightNote: true,
      nextBoutJson: true,
      record: true,
    },
  });
  const active = fighters.filter((fighter) => fighter.active);
  const ids = active.map((fighter) => fighter.id);
  const rankById = new Map(fighters.map((fighter) => [fighter.id, fighter.rankingJson]));
  const [scores, lines] = await Promise.all([
    prisma.fantasyScore.findMany({
      where: { fighterId: { in: ids } },
      select: { fighterId: true, points: true, event: { select: { date: true } } },
    }),
    prisma.fightStatLine.findMany({
      where: { fighterId: { in: ids } },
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
  for (const stat of lines) {
    if (!stat.fighterId) continue;
    const list = linesByFighter.get(stat.fighterId) ?? [];
    list.push(stat);
    linesByFighter.set(stat.fighterId, list);
  }
  const pool: (PickFighter & { classKey: string })[] = active.map((fighter) => {
    const history = [...(linesByFighter.get(fighter.id) ?? [])].sort(
      (a, b) => b.fight.event.date.getTime() - a.fight.event.date.getTime(),
    );
    const latest = history[0];
    const opponentRanks = history.flatMap((stat) => {
      const opponentId = stat.fighterId === stat.fight.fighter1Id ? stat.fight.fighter2Id : stat.fight.fighter1Id;
      if (!opponentId) return [];
      const rank = rankValue(rankById.get(opponentId));
      return Number.isFinite(rank) ? [rank] : [];
    });
    return {
      id: fighter.id,
      name: fighter.name,
      classKey: fighter.classKey,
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
  pool.sort((a, b) => compareBestAvailable(a, b, now, context));
  console.log(`Active fighters ${pool.length}. Scored fights ${scores.length}. Read only.`);
  console.log("\nTop 20");
  pool.slice(0, 20).forEach((row, index) => console.log(line(String(index + 1).padStart(2, " "), row, context)));
  console.log("\nTop 3 by class");
  for (const classKey of Object.keys(CLASS_TO_SLOT) as ClassKey[]) {
    const rows = pool.filter((row) => row.classKey === classKey).slice(0, 3);
    console.log(`\n${CLASS_LABELS[classKey]}`);
    if (rows.length === 0) console.log("  (none)");
    rows.forEach((row, index) => console.log(line(`  ${index + 1}`, row, context)));
  }
}

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Dry run failed.";
    console.error(message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
