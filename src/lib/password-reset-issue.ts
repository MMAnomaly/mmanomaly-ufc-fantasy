import { hashPassword } from "./auth";
import { prisma } from "./prisma";
import {
  FORGOT_PASSWORD_MESSAGE,
  RESET_WINDOW_MS,
  appOrigin,
  createResetToken,
  hashResetToken,
  normalizeResetEmail,
  passwordResetRecord,
  resetLink,
  resetRequestLimited,
  resetTokenExpired,
} from "./password-reset";
import { passwordResetMailConfig, sendPasswordResetEmail } from "./password-reset-mail";

export { FORGOT_PASSWORD_MESSAGE };

async function recentRequests(emailKey: string, requestIp: string | null, now: Date) {
  const since = new Date(now.getTime() - RESET_WINDOW_MS);
  const [emailRows, ipRows] = await Promise.all([
    prisma.passwordReset.findMany({
      where: { emailKey, createdAt: { gt: since } },
      select: { createdAt: true },
    }),
    requestIp
      ? prisma.passwordReset.findMany({
          where: { requestIp, createdAt: { gt: since } },
          select: { createdAt: true },
        })
      : Promise.resolve([]),
  ]);
  return {
    emailRequests: emailRows.map((row) => row.createdAt),
    ipRequests: ipRows.map((row) => row.createdAt),
  };
}

/** Always returns the same message. Sends mail only when Resend is configured and the address has an account. */
export async function requestPasswordReset(email: string, requestIp: string | null): Promise<typeof FORGOT_PASSWORD_MESSAGE> {
  const emailKey = normalizeResetEmail(email);
  const now = new Date();
  const recent = await recentRequests(emailKey, requestIp, now);
  const limited = resetRequestLimited({ ...recent, now });
  const user = limited
    ? null
    : await prisma.user.findUnique({ where: { email: emailKey }, select: { id: true, email: true } });

  if (limited || !user) {
    if (!limited) {
      await prisma.passwordReset.create({
        data: passwordResetRecord({ emailKey, userId: null, token: null, now, requestIp }),
      });
    }
    return FORGOT_PASSWORD_MESSAGE;
  }

  const origin = appOrigin();
  const canEmail = Boolean(origin && passwordResetMailConfig());
  if (!canEmail || !origin) {
    await prisma.passwordReset.create({
      data: passwordResetRecord({ emailKey, userId: user.id, token: null, now, requestIp }),
    });
    return FORGOT_PASSWORD_MESSAGE;
  }

  const { token } = createResetToken();
  const record = passwordResetRecord({ emailKey, userId: user.id, token, now, requestIp });
  await prisma.$transaction(async (tx) => {
    await tx.passwordReset.updateMany({
      where: { userId: user.id, usedAt: null, tokenHash: { not: null } },
      data: { usedAt: now },
    });
    await tx.passwordReset.create({ data: record });
  });
  await sendPasswordResetEmail(user.email, resetLink(origin, token));
  return FORGOT_PASSWORD_MESSAGE;
}

export async function issueAdminResetLink(email: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const emailKey = normalizeResetEmail(email);
  const origin = appOrigin();
  if (!origin) return { ok: false, error: "APP_URL is not set" };
  const user = await prisma.user.findUnique({ where: { email: emailKey }, select: { id: true, email: true } });
  if (!user) return { ok: false, error: "No account for that email" };
  const now = new Date();
  const { token } = createResetToken();
  const record = passwordResetRecord({ emailKey, userId: user.id, token, now, requestIp: null });
  await prisma.$transaction(async (tx) => {
    await tx.passwordReset.updateMany({
      where: { userId: user.id, usedAt: null, tokenHash: { not: null } },
      data: { usedAt: now },
    });
    await tx.passwordReset.create({ data: record });
  });
  return { ok: true, url: resetLink(origin, token) };
}

export async function consumePasswordReset(
  token: string,
  newPassword: string,
): Promise<{ ok: true; user: { id: string; email: string; displayName: string } } | { ok: false; error: string }> {
  const tokenHash = hashResetToken(token.trim());
  const now = new Date();
  const row = await prisma.passwordReset.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      usedAt: true,
      user: { select: { id: true, email: true, displayName: true } },
    },
  });
  const account = row?.user;
  if (!account || row.usedAt || resetTokenExpired(row.expiresAt, now)) {
    return { ok: false, error: "This reset link is invalid or expired." };
  }
  const passwordHash = await hashPassword(newPassword);
  const claimed = await prisma.$transaction(async (tx) => {
    const updated = await tx.passwordReset.updateMany({
      where: { id: row.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (updated.count !== 1) return false;
    await tx.user.update({ where: { id: account.id }, data: { passwordHash } });
    await tx.passwordReset.updateMany({
      where: { userId: account.id, usedAt: null },
      data: { usedAt: now },
    });
    return true;
  });
  if (!claimed) return { ok: false, error: "This reset link is invalid or expired." };
  return { ok: true, user: account };
}
