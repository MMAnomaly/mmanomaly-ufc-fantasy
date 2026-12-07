-- Player requests to add a fighter. Does not change Fighter, roster, pick, or score rows.
CREATE TABLE "FighterSuggestion" (
    "id" TEXT NOT NULL,
    "leagueId" TEXT NOT NULL,
    "submittedById" TEXT NOT NULL,
    "rawName" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "rawClass" TEXT,
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "resolvedName" TEXT,
    "resolvedClassKey" TEXT,
    "resolvedFighterId" TEXT,
    "reviewerNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FighterSuggestion_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "FighterSuggestion_leagueId_status_idx" ON "FighterSuggestion"("leagueId", "status");
CREATE INDEX "FighterSuggestion_submittedById_idx" ON "FighterSuggestion"("submittedById");
CREATE INDEX "FighterSuggestion_status_idx" ON "FighterSuggestion"("status");
CREATE INDEX "FighterSuggestion_leagueId_nameKey_idx" ON "FighterSuggestion"("leagueId", "nameKey");

-- One pending suggestion per normalized name inside a league.
CREATE UNIQUE INDEX "FighterSuggestion_pending_name_key" ON "FighterSuggestion"("leagueId", "nameKey") WHERE "status" = 'PENDING';

ALTER TABLE "FighterSuggestion" ADD CONSTRAINT "FighterSuggestion_leagueId_fkey" FOREIGN KEY ("leagueId") REFERENCES "League"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FighterSuggestion" ADD CONSTRAINT "FighterSuggestion_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FighterSuggestion" ADD CONSTRAINT "FighterSuggestion_resolvedFighterId_fkey" FOREIGN KEY ("resolvedFighterId") REFERENCES "Fighter"("id") ON DELETE SET NULL ON UPDATE CASCADE;
