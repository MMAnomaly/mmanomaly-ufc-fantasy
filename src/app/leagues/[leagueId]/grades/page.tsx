import Link from "next/link";
import { DraftReportCard } from "@/components/draft-report-card";
import { gradeRank, parseReportBody } from "@/lib/draft-report";
import { prisma } from "@/lib/prisma";

export default async function DraftGradesPage({
  params,
}: {
  params: Promise<{ leagueId: string }>;
}) {
  const { leagueId } = await params;
  const [league, cards] = await Promise.all([
    prisma.league.findUnique({ where: { id: leagueId }, select: { status: true, name: true } }),
    prisma.draftReportCard.findMany({ where: { leagueId } }),
  ]);
  const reports = cards
    .map((card) => parseReportBody(card.bodyJson))
    .filter((body) => body != null)
    .sort((a, b) => gradeRank(b.grade) - gradeRank(a.grade) || a.teamName.localeCompare(b.teamName));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-mist">Draft grades</p>
        <h2 className="font-display text-3xl tracking-wide">{league?.name ?? "League"}</h2>
        <p className="mt-2 max-w-2xl text-sm text-mist">
          Every team gets a grade when the draft ends. The joke is about the roster. The curve is inside this league,
          so two even teams are not automatically an A+ and an F-.
        </p>
      </div>
      {reports.length === 0 ? (
        <div className="rounded-md border border-line bg-panel p-5 text-sm text-mist">
          {league?.status === "IN_SEASON" ? (
            <p>
              Grades have not been written yet. The commissioner can build and email them from{" "}
              <Link className="text-amber" href={`/leagues/${leagueId}/admin`}>
                Admin
              </Link>
              , including a draft that finished before this update.
            </p>
          ) : (
            <p>Grades show up when the last pick is in and the league moves in season.</p>
          )}
        </div>
      ) : (
        reports.map((body) => <DraftReportCard body={body} key={body.membershipId} leagueId={leagueId} />)
      )}
    </div>
  );
}
