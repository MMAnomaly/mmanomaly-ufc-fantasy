import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { publishDraftReportCards } from "@/lib/draft-report-store";
import { z } from "zod";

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

const bodySchema = z.object({
  leagueId: z.string().min(1),
  resend: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  const secret = process.env.ADMIN_IMPORT_SECRET;
  if (!secret) return NextResponse.json({ error: "ADMIN_IMPORT_SECRET is not set" }, { status: 503 });
  if (!bearerAuthorized(request.headers.get("authorization"), secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Body must be { leagueId, resend? }" }, { status: 400 });
  }

  const result = await publishDraftReportCards(parsed.data.leagueId, { resend: parsed.data.resend === true });
  if (!result.ok) {
    const status = result.error === "League not found." ? 404 : 409;
    return NextResponse.json({ error: result.error }, { status });
  }
  return NextResponse.json(result);
}
