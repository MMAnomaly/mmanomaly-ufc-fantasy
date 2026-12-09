import { createHash, randomBytes } from "node:crypto";

/** Same sentence for a known address, an unknown address, and a rate-limited request. */
export const FORGOT_PASSWORD_MESSAGE =
  "If an account exists for that email, a reset link is on its way. It expires in one hour.";

export const RESET_TTL_MS = 60 * 60 * 1000;
export const RESET_WINDOW_MS = 60 * 60 * 1000;
export const RESET_EMAIL_LIMIT = 3;
export const RESET_IP_LIMIT = 10;

export function normalizeResetEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function createResetToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashResetToken(token) };
}

export function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function resetLink(origin: string, token: string): string {
  const url = new URL("/reset-password", origin);
  url.searchParams.set("token", token);
  return url.toString();
}

export function appOrigin(): string | null {
  const raw = process.env.APP_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function clientIpFromForwarded(header: string | null): string | null {
  const first = header?.split(",")[0]?.trim() ?? "";
  if (!first || first.length > 64) return null;
  return first;
}

export function countInWindow(timestamps: Date[], now: Date, windowMs: number): number {
  const cutoff = now.getTime() - windowMs;
  return timestamps.filter((stamp) => stamp.getTime() > cutoff).length;
}

export function resetRequestLimited(args: {
  emailRequests: Date[];
  ipRequests: Date[];
  now: Date;
}): boolean {
  if (countInWindow(args.emailRequests, args.now, RESET_WINDOW_MS) >= RESET_EMAIL_LIMIT) return true;
  if (countInWindow(args.ipRequests, args.now, RESET_WINDOW_MS) >= RESET_IP_LIMIT) return true;
  return false;
}

export function resetTokenExpired(expiresAt: Date | null, now: Date): boolean {
  if (!expiresAt) return true;
  return expiresAt.getTime() <= now.getTime();
}

/** Stored row never includes the raw token. */
export function passwordResetRecord(args: {
  emailKey: string;
  userId: string | null;
  token: string | null;
  now: Date;
  requestIp: string | null;
}): {
  emailKey: string;
  userId: string | null;
  tokenHash: string | null;
  expiresAt: Date | null;
  requestIp: string | null;
} {
  if (!args.token) {
    return {
      emailKey: args.emailKey,
      userId: args.userId,
      tokenHash: null,
      expiresAt: null,
      requestIp: args.requestIp,
    };
  }
  return {
    emailKey: args.emailKey,
    userId: args.userId,
    tokenHash: hashResetToken(args.token),
    expiresAt: new Date(args.now.getTime() + RESET_TTL_MS),
    requestIp: args.requestIp,
  };
}
