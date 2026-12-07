import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { fighterIdForResolvedName, parseResolutionBatch, resolutionDecision, type SuggestionStatus } from "@/lib/fighter-suggestions";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function bearerAuthorized(header: string | null, secret: string): boolean {
  const prefix = "Bearer ";
  const token = header?.startsWith(prefix) ? header.slice(prefix.length) : "";
  const presented = createHash("sha256").update(token).digest();
  const expected = createHash("sha256").update(secret).digest();
  const match = timingSafeEqual(presented, expected);
  return Boolean(header?.startsWith(prefix)) && token.length > 0 && match;
}

function authorized(request: NextRequest): NextResponse | null {
  const secret = process.env.ADMIN_IMPORT_SECRET;
  if (!secret) return NextResponse.json({ error: "ADMIN_IMPORT_SECRET is not set" }, { status: 503 });
  if (!bearerAuthorized(request.headers.get("authorization"), secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

const STATUSES = new Set(["PENDING", "ADDED", "REJECTED"]);

export async function GET(request: NextRequest) {
  const denied = authorized(request);
  if (denied) return denied;

  const requested = request.nextUrl.searchParams.get("status")?.toUpperCase() ?? "PENDING";
  if (!STATUSES.has(requested)) {
    return NextResponse.json({ error: "status must be PENDING, ADDED, or REJECTED" }, { status: 400 });
  }

  const rows = await prisma.fighterSuggestion.findMany({
    where: { status: requested },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      leagueId: true,
      rawName: true,
      rawClass: true,
      note: true,
      status: true,
      resolvedName: true,
      resolvedClassKey: true,
      resolvedFighterId: true,
      reviewerNote: true,
      createdAt: true,
      updatedAt: true,
      league: { select: { name: true } },
      submittedBy: { select: { id: true, displayName: true, email: true } },
    },
  });

  return NextResponse.json({
    ok: true,
    status: requested,
    suggestions: rows.map((row) => ({
      id: row.id,
      leagueId: row.leagueId,
      leagueName: row.league.name,
      submittedBy: row.submittedBy,
      rawName: row.rawName,
      rawClass: row.rawClass,
      note: row.note,
      status: row.status,
      resolvedName: row.resolvedName,
      resolvedClassKey: row.resolvedClassKey,
      resolvedFighterId: row.resolvedFighterId,
      reviewerNote: row.reviewerNote,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })),
  });
}

export async function POST(request: NextRequest) {
  const denied = authorized(request);
  if (denied) return denied;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = parseResolutionBatch(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const fighters = await prisma.fighter.findMany({
    select: {
      id: true,
      name: true,
      active: true,
      tapologyUrl: true,
      aliases: { select: { alias: true } },
      rosterSlots: { select: { id: true }, take: 1 },
    },
  });
  const named = fighters.map((fighter) => ({
    id: fighter.id,
    name: fighter.name,
    active: fighter.active,
    tapologyUrl: fighter.tapologyUrl,
    rostered: fighter.rosterSlots.length > 0,
    aliases: fighter.aliases.map((alias) => alias.alias),
  }));

  const results: { id: string; action: string; status?: SuggestionStatus; resolvedFighterId?: string | null; detail?: string }[] = [];
  for (const resolution of parsed.resolutions) {
    const current = await prisma.fighterSuggestion.findUnique({
      where: { id: resolution.id },
      select: { id: true, status: true },
    });
    if (!current || !STATUSES.has(current.status)) {
      results.push({ id: resolution.id, action: "error", detail: "Suggestion not found" });
      continue;
    }
    const decision = resolutionDecision(current.status as SuggestionStatus, resolution);
    if (decision.action === "skip" || decision.action === "error") {
      results.push({ id: resolution.id, action: decision.action, detail: decision.detail });
      continue;
    }
    if (resolution.status === "REJECTED") {
      await prisma.fighterSuggestion.update({
        where: { id: resolution.id },
        data: { status: "REJECTED", reviewerNote: resolution.reviewerNote, resolvedFighterId: null },
      });
      results.push({ id: resolution.id, action: "resolved", status: "REJECTED" });
      continue;
    }
    const resolvedFighterId = fighterIdForResolvedName(named, resolution.resolvedName);
    await prisma.fighterSuggestion.update({
      where: { id: resolution.id },
      data: {
        status: "ADDED",
        resolvedName: resolution.resolvedName,
        resolvedClassKey: resolution.resolvedClassKey,
        reviewerNote: resolution.reviewerNote,
        resolvedFighterId,
      },
    });
    results.push({
      id: resolution.id,
      action: decision.action === "relink" ? "relinked" : "resolved",
      status: "ADDED",
      resolvedFighterId,
    });
  }

  return NextResponse.json({ ok: true, results });
}
