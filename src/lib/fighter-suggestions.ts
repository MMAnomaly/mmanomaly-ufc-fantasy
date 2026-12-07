import { matchFighterByName, normalizeFighterName } from "./afr-pool";
import { CLASS_LABELS, CLASS_TO_SLOT, type ClassKey } from "./slots";

export const SUGGESTION_STATUSES = ["PENDING", "ADDED", "REJECTED"] as const;
export type SuggestionStatus = (typeof SUGGESTION_STATUSES)[number];

export const MAX_PENDING_PER_MEMBER = 10;
const MAX_NAME = 80;
const MAX_NOTE = 500;

export type SuggestionDraft = {
  name: string;
  nameKey: string;
  classKey: string | null;
  note: string | null;
};

export function suggestionNameKey(name: string): string {
  return normalizeFighterName(name);
}

export function classKeyFromInput(value: string | null | undefined): ClassKey | null {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return null;
  if (trimmed in CLASS_TO_SLOT) return trimmed as ClassKey;
  const label = trimmed.toLowerCase();
  const match = (Object.entries(CLASS_LABELS) as [ClassKey, string][]).find(([, text]) => text.toLowerCase() === label);
  return match?.[0] ?? null;
}

export function validateSuggestionDraft(input: {
  name: string;
  classKey: string | null;
  note: string | null;
  pendingNameKeys: string[];
  pendingCountForUser: number;
}): { ok: true; draft: SuggestionDraft } | { ok: false; error: string } {
  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 2) return { ok: false, error: "Enter the fighter's name." };
  if (name.length > MAX_NAME) return { ok: false, error: `Name must be ${MAX_NAME} characters or fewer.` };
  const nameKey = suggestionNameKey(name);
  if (!nameKey) return { ok: false, error: "Enter the fighter's name." };

  let classKey: string | null = null;
  if (input.classKey && input.classKey.trim()) {
    const parsed = classKeyFromInput(input.classKey);
    if (!parsed) return { ok: false, error: "Pick a weight class from the list." };
    classKey = parsed;
  }

  const noteText = input.note?.trim() ?? "";
  if (noteText.length > MAX_NOTE) return { ok: false, error: `Note must be ${MAX_NOTE} characters or fewer.` };
  if (input.pendingCountForUser >= MAX_PENDING_PER_MEMBER) {
    return { ok: false, error: `You already have ${MAX_PENDING_PER_MEMBER} suggestions waiting in this league.` };
  }
  if (input.pendingNameKeys.some((key) => key === nameKey)) {
    return { ok: false, error: "That fighter already has a pending suggestion in this league." };
  }

  return { ok: true, draft: { name, nameKey, classKey, note: noteText.length > 0 ? noteText : null } };
}

export type AddedResolution = {
  id: string;
  status: "ADDED";
  resolvedName: string;
  resolvedClassKey: string | null;
  reviewerNote: string | null;
};

export type RejectedResolution = {
  id: string;
  status: "REJECTED";
  reviewerNote: string;
};

export type SuggestionResolution = AddedResolution | RejectedResolution;

function readString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function parseResolutionBatch(body: unknown): { ok: true; resolutions: SuggestionResolution[] } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, error: 'Body must be { resolutions: [...] }' };
  }
  const resolutions = (body as { resolutions?: unknown }).resolutions;
  if (!Array.isArray(resolutions) || resolutions.length === 0) {
    return { ok: false, error: "resolutions must be a non-empty array" };
  }
  const parsed: SuggestionResolution[] = [];
  for (const entry of resolutions) {
    if (typeof entry !== "object" || entry === null) return { ok: false, error: "Each resolution must be an object" };
    const record = entry as Record<string, unknown>;
    const id = readString(record.id);
    if (!id) return { ok: false, error: "Each resolution needs an id" };
    const status = readString(record.status)?.toUpperCase();
    if (status === "ADDED") {
      const resolvedName = readString(record.resolvedName);
      if (!resolvedName) return { ok: false, error: `Resolution ${id} needs resolvedName` };
      const classRaw = readString(record.resolvedClass) ?? readString(record.resolvedClassKey);
      let resolvedClassKey: string | null = null;
      if (classRaw) {
        const classKey = classKeyFromInput(classRaw);
        if (!classKey) return { ok: false, error: `Resolution ${id} has an unknown class` };
        resolvedClassKey = classKey;
      }
      parsed.push({
        id,
        status: "ADDED",
        resolvedName,
        resolvedClassKey,
        reviewerNote: readString(record.reviewerNote),
      });
    } else if (status === "REJECTED") {
      const reviewerNote = readString(record.reviewerNote) ?? readString(record.reason);
      if (!reviewerNote) return { ok: false, error: `Resolution ${id} needs a reviewerNote` };
      parsed.push({ id, status: "REJECTED", reviewerNote });
    } else {
      return { ok: false, error: `Resolution ${id} status must be ADDED or REJECTED` };
    }
  }
  return { ok: true, resolutions: parsed };
}

export type StoredSuggestionStatus = SuggestionStatus;

/** Decide what a resolution does to one stored row. Never creates a fighter. */
export function resolutionDecision(
  current: StoredSuggestionStatus,
  resolution: SuggestionResolution,
):
  | { action: "apply" }
  | { action: "relink" }
  | { action: "skip"; detail: string }
  | { action: "error"; detail: string } {
  if (current === "PENDING") return { action: "apply" };
  if (current === resolution.status && resolution.status === "ADDED") return { action: "relink" };
  if (current === resolution.status) return { action: "skip", detail: `Already ${current}` };
  return { action: "error", detail: `Already ${current}` };
}

export function fighterIdForResolvedName(
  fighters: { id: string; name: string; aliases?: string[]; active?: boolean; rostered?: boolean; tapologyUrl?: string | null }[],
  resolvedName: string,
): string | null {
  return matchFighterByName(fighters, resolvedName)?.id ?? null;
}
