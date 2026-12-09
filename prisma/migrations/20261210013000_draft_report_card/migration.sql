-- Post-draft grades. Does not change fighters, scores, rosters, or picks.
CREATE TABLE "DraftReportCard" (
    "id" TEXT NOT NULL,
    "leagueId" TEXT NOT NULL,
    "membershipId" TEXT NOT NULL,
    "grade" TEXT NOT NULL,
    "bodyJson" TEXT NOT NULL,
    "emailedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DraftReportCard_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DraftReportCard_membershipId_key" ON "DraftReportCard"("membershipId");
CREATE UNIQUE INDEX "DraftReportCard_leagueId_membershipId_key" ON "DraftReportCard"("leagueId", "membershipId");
CREATE INDEX "DraftReportCard_leagueId_emailedAt_idx" ON "DraftReportCard"("leagueId", "emailedAt");

ALTER TABLE "DraftReportCard" ADD CONSTRAINT "DraftReportCard_leagueId_fkey" FOREIGN KEY ("leagueId") REFERENCES "League"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DraftReportCard" ADD CONSTRAINT "DraftReportCard_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "Membership"("id") ON DELETE CASCADE ON UPDATE CASCADE;
