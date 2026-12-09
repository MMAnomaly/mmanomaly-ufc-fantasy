-- Single-use password reset tokens. Does not change users, rosters, or scores.
CREATE TABLE "PasswordReset" (
    "id" TEXT NOT NULL,
    "emailKey" TEXT NOT NULL,
    "userId" TEXT,
    "tokenHash" TEXT,
    "expiresAt" TIMESTAMP(3),
    "usedAt" TIMESTAMP(3),
    "requestIp" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordReset_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PasswordReset_tokenHash_key" ON "PasswordReset"("tokenHash");
CREATE INDEX "PasswordReset_emailKey_createdAt_idx" ON "PasswordReset"("emailKey", "createdAt");
CREATE INDEX "PasswordReset_requestIp_createdAt_idx" ON "PasswordReset"("requestIp", "createdAt");

ALTER TABLE "PasswordReset" ADD CONSTRAINT "PasswordReset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
