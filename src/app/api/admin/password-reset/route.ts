import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { issueAdminResetLink } from "@/lib/password-reset-issue";
import { normalizeResetEmail } from "@/lib/password-reset";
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

export async function POST(request: NextRequest) {
  const secret = process.env.ADMIN_IMPORT_SECRET;
  if (!secret) return NextResponse.json({ error: "ADMIN_IMPORT_SECRET is not set" }, { status: 503 });
  if (!bearerAuthorized(request.headers.get("authorization"), secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const email = z
    .string()
    .email()
    .safeParse(typeof body === "object" && body && "email" in body ? (body as { email: unknown }).email : "");
  if (!email.success) return NextResponse.json({ error: "Body must be { email }" }, { status: 400 });

  const issued = await issueAdminResetLink(normalizeResetEmail(email.data));
  if (!issued.ok) {
    const status = issued.error === "APP_URL is not set" ? 503 : 404;
    return NextResponse.json({ error: issued.error }, { status });
  }
  return NextResponse.json({ ok: true, url: issued.url, expiresInSeconds: 3600 });
}
