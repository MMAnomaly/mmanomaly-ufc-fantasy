"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { validateSuggestionDraft } from "@/lib/fighter-suggestions";
import { prisma } from "@/lib/prisma";

export type SuggestionState = { error?: string; message?: string; id?: string } | null;

export async function suggestFighterAction(
  leagueId: string,
  _prev: SuggestionState,
  formData: FormData,
): Promise<SuggestionState> {
  const user = await requireUser();
  const league = await prisma.league.findUnique({
    where: { id: leagueId },
    select: {
      commissionerId: true,
      memberships: { where: { userId: user.id }, select: { id: true }, take: 1 },
    },
  });
  if (!league) return { error: "League not found." };
  if (league.memberships.length === 0 && league.commissionerId !== user.id) {
    return { error: "You are not a member of this league." };
  }

  const pending = await prisma.fighterSuggestion.findMany({
    where: { leagueId, status: "PENDING" },
    select: { nameKey: true, submittedById: true },
  });
  const draft = validateSuggestionDraft({
    name: String(formData.get("name") ?? ""),
    classKey: String(formData.get("classKey") ?? ""),
    note: String(formData.get("note") ?? ""),
    pendingNameKeys: pending.map((row) => row.nameKey),
    pendingCountForUser: pending.filter((row) => row.submittedById === user.id).length,
  });
  if (!draft.ok) return { error: draft.error };

  try {
    const created = await prisma.fighterSuggestion.create({
      data: {
        leagueId,
        submittedById: user.id,
        rawName: draft.draft.name,
        nameKey: draft.draft.nameKey,
        rawClass: draft.draft.classKey,
        note: draft.draft.note,
        status: "PENDING",
      },
      select: { id: true },
    });
    revalidatePath(`/leagues/${leagueId}/pool`);
    return {
      id: created.id,
      message: "Suggestion saved. It stays off the draft board until the fighter is in the pool.",
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "That fighter already has a pending suggestion in this league." };
    }
    throw error;
  }
}
