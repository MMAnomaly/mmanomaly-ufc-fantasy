import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FORGOT_PASSWORD_MESSAGE,
  RESET_EMAIL_LIMIT,
  RESET_IP_LIMIT,
  RESET_TTL_MS,
  countInWindow,
  createResetToken,
  hashResetToken,
  passwordResetRecord,
  resetLink,
  resetRequestLimited,
  resetTokenExpired,
} from "./password-reset";

describe("password reset tokens", () => {
  it("stores a hash and not the raw token", () => {
    const { token, tokenHash } = createResetToken();
    assert.equal(tokenHash, hashResetToken(token));
    assert.notEqual(tokenHash, token);
    const now = new Date("2026-12-09T06:00:00.000Z");
    const record = passwordResetRecord({
      emailKey: "mdodisho@gmail.com",
      userId: "user-1",
      token,
      now,
      requestIp: "203.0.113.8",
    });
    assert.equal(record.tokenHash, tokenHash);
    assert.equal(JSON.stringify(record).includes(token), false);
    assert.equal(record.expiresAt?.getTime(), now.getTime() + RESET_TTL_MS);
  });

  it("treats a used or expired token as finished", () => {
    const now = new Date("2026-12-09T07:00:00.000Z");
    assert.equal(resetTokenExpired(new Date(now.getTime() - 1), now), true);
    assert.equal(resetTokenExpired(new Date(now.getTime() + RESET_TTL_MS), now), false);
    assert.equal(resetTokenExpired(null, now), true);
  });

  it("builds a one-hour link without putting the hash in the URL", () => {
    const { token, tokenHash } = createResetToken();
    const link = resetLink("https://mmanomaly-ufc-fantasy.vercel.app", token);
    assert.equal(link.startsWith("https://mmanomaly-ufc-fantasy.vercel.app/reset-password?token="), true);
    assert.equal(link.includes(tokenHash), false);
  });

  it("limits requests per email and per IP inside the hour", () => {
    const now = new Date("2026-12-09T08:00:00.000Z");
    const recent = Array.from({ length: RESET_EMAIL_LIMIT }, () => new Date(now.getTime() - 60_000));
    const old = [new Date(now.getTime() - RESET_TTL_MS - 1000)];
    assert.equal(countInWindow(old, now, RESET_TTL_MS), 0);
    assert.equal(resetRequestLimited({ emailRequests: recent, ipRequests: [], now }), true);
    assert.equal(resetRequestLimited({ emailRequests: recent.slice(0, RESET_EMAIL_LIMIT - 1), ipRequests: [], now }), false);
    const ips = Array.from({ length: RESET_IP_LIMIT }, () => new Date(now.getTime() - 1000));
    assert.equal(resetRequestLimited({ emailRequests: [], ipRequests: ips, now }), true);
  });

  it("uses one public response for every forgot-password outcome", () => {
    assert.match(FORGOT_PASSWORD_MESSAGE, /If an account exists/);
  });
});
