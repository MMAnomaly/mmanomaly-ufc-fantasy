"use client";

import { useState } from "react";
import { TeamAvatar } from "@/components/team-avatar";
import { possessive, statText, type DraftReportBody, type ReportPickCard } from "@/lib/draft-report";
import { teamInitials } from "@/lib/team-profile";

function FighterMark({ name, imageUrl }: { name: string; imageUrl: string | null }) {
  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img alt="" className="h-14 w-14 rounded-full border border-line object-cover" referrerPolicy="no-referrer" src={imageUrl} />
    );
  }
  return (
    <span className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-line bg-raised font-display text-lg text-amber">
      {teamInitials(name)}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <div className="font-display text-2xl tracking-wide">{value}</div>
      <div className="text-[10px] uppercase tracking-[0.12em] text-mist">{label}</div>
    </div>
  );
}

function PickSpotlight({ title, card }: { title: string; card: ReportPickCard }) {
  const name = card.profileHref ? (
    <a className="text-amber hover:underline" href={card.profileHref} rel="noreferrer" target="_blank">
      {card.fighterName}
    </a>
  ) : (
    <span>{card.fighterName}</span>
  );
  const rankNote = card.divisionRankLabel !== "NR" ? ` · ${card.divisionRankLabel}` : "";
  return (
    <section className="rounded-md border border-line bg-panel p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber">{title}</p>
      <div className="mt-3 flex gap-3">
        <FighterMark imageUrl={card.imageUrl} name={card.fighterName} />
        <div>
          <div className="text-lg font-semibold">{name}</div>
          <p className="text-sm text-mist">
            {card.classLabel} - Round {card.round}, Pick {card.pickNumber}
            {rankNote}
          </p>
        </div>
      </div>
      <div className="my-3 flex items-center gap-3">
        <div className="h-px flex-1 bg-line" />
        <span className="bg-amber px-2 py-0.5 text-[10px] font-bold tracking-[0.14em] text-ink">RANK</span>
        <div className="h-px flex-1 bg-line" />
      </div>
      <div className="grid grid-cols-4 gap-2">
        <Stat label="Division Rank" value={card.divisionRankLabel} />
        <Stat label="Last Fight Pts" value={statText(card.lastFightPts)} />
        <Stat label="Value Rank" value={card.valueRank ? String(card.valueRank) : "—"} />
        <Stat label="Season Pts" value={statText(card.seasonPts)} />
      </div>
      <p className="mt-3 text-sm text-mist">{card.line}</p>
    </section>
  );
}

export function DraftReportCard({ body, leagueId }: { body: DraftReportBody; leagueId: string }) {
  const [tab, setTab] = useState<"recap" | "results">("recap");
  const path = `/leagues/${leagueId}/grades`;
  const shareUrl = typeof window === "undefined" ? path : `${window.location.origin}${path}`;
  const blurb = `${body.teamName}'s draft grade: ${body.grade}. ${body.headline}`;
  const share = [
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}` },
    { label: "X", href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(blurb)}&url=${encodeURIComponent(shareUrl)}` },
    { label: "Email", href: `mailto:?subject=${encodeURIComponent(body.teamName + " draft grade " + body.grade)}&body=${encodeURIComponent(`${blurb}\n\n${shareUrl}`)}` },
  ];

  return (
    <article className="space-y-4">
      <header className="rounded-md border border-line bg-panel p-4">
        <div className="flex items-start gap-4">
          <TeamAvatar avatarUrl={body.avatarUrl} name={body.teamName} size="lg" />
          <h2 className="min-w-0 flex-1 font-display text-xl leading-tight tracking-wide sm:text-2xl">
            {possessive(body.teamName)} Draft Report Card
          </h2>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 pl-[4.5rem]">
          <p className="text-sm text-mist">
            {body.ownerName} | Drafted {body.draftSlotLabel}
          </p>
          <div className="-skew-x-12 shrink-0 border border-amber bg-ink px-3 py-2 text-center">
            <div className="skew-x-12">
              <div className="font-display text-3xl leading-none text-amber">{body.grade}</div>
              <div className="mt-1 text-[10px] uppercase tracking-[0.16em] text-mist">Draft Grade</div>
            </div>
          </div>
        </div>
      </header>

      <h3 className="font-display text-2xl tracking-wide">{body.headline}</h3>

      <div className="flex gap-2 text-sm">
        {(["recap", "results"] as const).map((entry) => (
          <button
            aria-selected={tab === entry}
            className={`rounded-sm px-3 py-1.5 ${tab === entry ? "bg-amber text-ink" : "border border-line text-mist"}`}
            key={entry}
            onClick={() => setTab(entry)}
            role="tab"
            type="button"
          >
            {entry === "recap" ? "Recap" : "Draft Results"}
          </button>
        ))}
      </div>

      {tab === "recap" ? (
        <div className="space-y-4 text-sm leading-6">
          <p>{body.recap[0]}</p>
          <p>{body.recap[1]}</p>
        </div>
      ) : (
        <div className="overflow-x-auto text-sm">
          <table className="w-full table-fixed text-left">
            <thead className="text-[11px] uppercase tracking-[0.12em] text-mist">
              <tr>
                <th className="w-14 py-2">Pick</th>
                <th>Fighter</th>
                {body.rounds.some((pick) => pick.showClass) ? <th className="w-36">Class</th> : null}
                <th className="w-40">Slot</th>
              </tr>
            </thead>
            <tbody>
              {body.rounds.map((pick) => (
                <tr className="border-t border-line/70" key={pick.pickNumber}>
                  <td className="py-2 text-amber">#{pick.pickNumber}</td>
                  <td className="break-words py-2 pr-2 text-[13px]">{pick.fighterName}</td>
                  {body.rounds.some((row) => row.showClass) ? (
                    <td className="py-2 text-mist">{pick.showClass ? pick.classLabel : ""}</td>
                  ) : null}
                  <td className="py-2 text-mist">{pick.slot}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center gap-3 text-sm">
        <span className="text-[11px] uppercase tracking-[0.16em] text-mist">Share</span>
        {share.map((item) => (
          <a
            className="rounded-sm border border-line px-2 py-1 text-amber hover:border-amber"
            href={item.href}
            key={item.label}
            rel="noreferrer"
            target={item.label === "Email" ? undefined : "_blank"}
          >
            {item.label}
          </a>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <PickSpotlight card={body.bestPick} title="Best Draft Pick" />
        <PickSpotlight card={body.worstPick} title="Worst Draft Pick" />
      </div>
    </article>
  );
}
