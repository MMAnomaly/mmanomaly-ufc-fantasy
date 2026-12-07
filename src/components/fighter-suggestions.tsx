"use client";

import { useActionState } from "react";
import { suggestFighterAction, type SuggestionState } from "@/app/actions/suggestions";
import { CLASS_LABELS, type ClassKey } from "@/lib/slots";
import { Card, PrimaryButton } from "./ui";

export type SuggestionView = {
  id: string;
  rawName: string;
  rawClass: string | null;
  note: string | null;
  status: string;
  resolvedName: string | null;
  reviewerNote: string | null;
  createdAt: string;
  submittedBy: string | null;
};

function classLabel(classKey: string | null): string | null {
  if (!classKey) return null;
  if (classKey in CLASS_LABELS) return CLASS_LABELS[classKey as ClassKey];
  return classKey;
}

function statusClass(status: string): string {
  if (status === "ADDED") return "text-emerald-400";
  if (status === "REJECTED") return "text-blood";
  return "text-amber";
}

function SuggestionList({ rows, showSubmitter }: { rows: SuggestionView[]; showSubmitter: boolean }) {
  if (rows.length === 0) return <p className="text-sm text-mist">None yet.</p>;
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li className="rounded-sm border border-line px-3 py-2 text-sm" key={row.id}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-medium text-paper">
              {row.rawName}
              {classLabel(row.rawClass) ? <span className="text-mist"> · {classLabel(row.rawClass)}</span> : null}
            </p>
            <p className={`text-[11px] uppercase tracking-[0.16em] ${statusClass(row.status)}`}>{row.status}</p>
          </div>
          {showSubmitter && row.submittedBy ? <p className="text-mist">{row.submittedBy}</p> : null}
          {row.note ? <p className="mt-1 break-all text-mist">{row.note}</p> : null}
          {row.status === "ADDED" && row.resolvedName ? (
            <p className="mt-1 text-paper">Added as {row.resolvedName}</p>
          ) : null}
          {row.status === "REJECTED" && row.reviewerNote ? <p className="mt-1 text-paper">{row.reviewerNote}</p> : null}
          <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-mist">{row.createdAt}</p>
        </li>
      ))}
    </ul>
  );
}

export function FighterSuggestions({
  leagueId,
  classes,
  mine,
  leagueSuggestions,
}: {
  leagueId: string;
  classes: { key: ClassKey; label: string }[];
  mine: SuggestionView[];
  leagueSuggestions: SuggestionView[] | null;
}) {
  const [state, action, pending] = useActionState(
    suggestFighterAction.bind(null, leagueId),
    null as SuggestionState,
  );

  return (
    <div className="mb-8 grid gap-4 lg:grid-cols-2">
      <Card>
        <h2 className="font-display text-2xl tracking-wide">Suggest a fighter</h2>
        <p className="mt-1 text-sm text-mist">
          Ask for someone who is missing from the pool. A suggestion does not make them draftable.
        </p>
        <form action={action} className="mt-4 space-y-3" key={state?.id ?? "new"}>
          <label className="block space-y-1.5">
            <span className="text-xs uppercase tracking-[0.18em] text-mist">Fighter name</span>
            <input
              className="w-full rounded-sm border border-line bg-ink px-3 py-2 text-paper outline-none ring-blood focus:ring-2"
              name="name"
              required
              minLength={2}
              maxLength={80}
              placeholder="Fighter name"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs uppercase tracking-[0.18em] text-mist">Weight class</span>
            <select
              className="w-full rounded-sm border border-line bg-ink px-3 py-2 text-paper outline-none ring-blood focus:ring-2"
              name="classKey"
              defaultValue=""
            >
              <option value="">Not sure</option>
              {classes.map((entry) => (
                <option key={entry.key} value={entry.key}>
                  {entry.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs uppercase tracking-[0.18em] text-mist">Note or link</span>
            <textarea
              className="min-h-20 w-full rounded-sm border border-line bg-ink px-3 py-2 text-paper outline-none ring-blood focus:ring-2"
              name="note"
              maxLength={500}
              placeholder="Tapology or UFC.com link"
            />
          </label>
          {state?.error ? <p className="text-sm text-blood">{state.error}</p> : null}
          {state?.message ? <p className="text-sm text-emerald-400">{state.message}</p> : null}
          <PrimaryButton disabled={pending}>{pending ? "Sending…" : "Submit suggestion"}</PrimaryButton>
        </form>
      </Card>
      <Card>
        <h2 className="font-display text-2xl tracking-wide">Your suggestions</h2>
        <div className="mt-3">
          <SuggestionList rows={mine} showSubmitter={false} />
        </div>
        {leagueSuggestions ? (
          <div className="mt-6 border-t border-line pt-4">
            <h3 className="text-xs uppercase tracking-[0.18em] text-amber">League suggestions</h3>
            <div className="mt-3">
              <SuggestionList rows={leagueSuggestions} showSubmitter />
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
