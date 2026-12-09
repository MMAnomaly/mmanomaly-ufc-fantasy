import type { DraftReportBody } from "@/lib/draft-report";

function gradeColor(grade: string): string {
  if (grade.startsWith("A")) return "text-amber";
  if (grade.startsWith("B")) return "text-paper";
  if (grade.startsWith("C")) return "text-mist";
  return "text-blood";
}

export function DraftReportCard({ body }: { body: DraftReportBody }) {
  return (
    <article className="rounded-md border border-line bg-panel p-5">
      <p className="text-[11px] uppercase tracking-[0.22em] text-mist">Draft grade</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={`font-display text-6xl leading-none tracking-wide ${gradeColor(body.grade)}`}>{body.grade}</p>
          <h2 className="mt-2 font-display text-3xl tracking-wide">{body.teamName}</h2>
        </div>
        <p className="max-w-xl text-sm text-mist">
          Value {body.composite.toFixed(3)} · league average {body.leagueAverage.toFixed(3)}
        </p>
      </div>
      <p className="mt-4 text-lg">{body.headline}</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-amber">Best pick</p>
          <p className="mt-1 font-semibold">
            {body.bestPick.fighterName}{" "}
            <span className="font-normal text-mist">
              · pick {body.bestPick.pickNumber} · {body.bestPick.slot}
            </span>
          </p>
          <p className="mt-1 text-sm text-mist">{body.bestPick.line}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-blood">Worst pick</p>
          <p className="mt-1 font-semibold">
            {body.worstPick.fighterName}{" "}
            <span className="font-normal text-mist">
              · pick {body.worstPick.pickNumber} · {body.worstPick.slot}
            </span>
          </p>
          <p className="mt-1 text-sm text-mist">{body.worstPick.line}</p>
        </div>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-mist">Strength · {body.strength.label}</p>
          <p className="mt-1 text-sm">{body.strength.line}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-mist">Weakness · {body.weakness.label}</p>
          <p className="mt-1 text-sm">{body.weakness.line}</p>
        </div>
      </div>
      {body.rounds.length > 0 ? (
        <ol className="mt-5 space-y-2 text-sm">
          {body.rounds.map((pick) => (
            <li className="border-t border-line/70 pt-2" key={pick.pickNumber}>
              <span className="text-amber">R{pick.round}</span>{" "}
              <span className="text-mist">#{pick.pickNumber}</span> {pick.fighterName}{" "}
              <span className="text-mist">· {pick.slot}</span>
              <span className="mt-0.5 block text-mist">{pick.line}</span>
            </li>
          ))}
        </ol>
      ) : null}
      <p className="mt-5 border-t border-line pt-4 text-sm">{body.commissionerNote}</p>
    </article>
  );
}
