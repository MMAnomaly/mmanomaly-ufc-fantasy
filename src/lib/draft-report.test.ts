import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BEST_LINES, CLOSERS, HEADLINES, OPENERS, WORST_LINES, WORST_VAGUE } from "./draft-report-copy";
import {
  buildLeagueReports,
  gradeFor,
  gradeForRegeneration,
  projectedRecord,
  recapWordCount,
  renderReportText,
  teamComposite,
  type ReportPickInput,
  type ReportTeamInput,
} from "./draft-report";
import { deliverReportCards, type OutboundCard } from "./draft-report-send";

function team(partial: Partial<ReportTeamInput> & Pick<ReportTeamInput, "membershipId" | "teamName" | "draftSlot">): ReportTeamInput {
  return {
    ownerName: partial.membershipId === "team-b" ? "Olin" : "Andrew",
    avatarUrl: null,
    ...partial,
  };
}

function pick(partial: Partial<ReportPickInput> & Pick<ReportPickInput, "membershipId" | "pickNumber" | "score" | "valueRank">): ReportPickInput {
  return {
    teamName: partial.membershipId === "team-b" ? "Late Replacements" : "Main Event Inc",
    slot: "MEN_LIGHTWEIGHT",
    fighterId: `fighter-${partial.pickNumber}`,
    fighterName: `Fighter ${partial.pickNumber}`,
    classKey: partial.pickNumber % 2 === 0 ? "mens_welterweight" : "mens_lightweight",
    schedule: 0.4,
    autoPick: false,
    divisionRankLabel: "NR",
    lastFightPts: null,
    seasonPts: null,
    booked: false,
    bookedEvent: null,
    bookedOpponent: null,
    profileHref: null,
    imageUrl: null,
    ...partial,
  };
}

describe("draft grade curve", () => {
  it("keeps two even teams on the same grade", () => {
    assert.equal(gradeFor(0.32, [0.32, 0.32]), "F-");
    assert.equal(gradeFor(0.48, [0.48, 0.48]), "C");
    assert.equal(gradeFor(0.64, [0.64, 0.64]), "A+");
    assert.equal(gradeFor(0.2, [0.2]), "F-");
    assert.equal(gradeFor(0.9, [0.9]), "A+");
    assert.equal(gradeFor(0.475, [0.475, 0.485]), gradeFor(0.485, [0.475, 0.485]));
  });

  it("separates a real gap without forcing A+ and F-", () => {
    const high = gradeFor(0.56, [0.56, 0.4]);
    const low = gradeFor(0.4, [0.56, 0.4]);
    assert.equal(high, "A-");
    assert.equal(low, "D-");
    assert.notEqual(high, "A+");
    assert.notEqual(low, "F-");
  });

  it("pulls a short roster down even when the filled slots score well", () => {
    assert.ok(teamComposite(0.6, 1) < teamComposite(0.6 * 13, 13));
  });
});

describe("draft grade copy", () => {
  const teams = [
    team({ membershipId: "team-a", teamName: "Main Event Inc", draftSlot: 1, ownerName: "Andrew" }),
    team({ membershipId: "team-b", teamName: "Late Replacements", draftSlot: 12, ownerName: "Olin" }),
  ];
  const picks = [
    pick({
      membershipId: "team-a",
      pickNumber: 26,
      score: 0.7,
      valueRank: 4,
      fighterName: "Late Steal",
      classKey: "mens_bantamweight",
      divisionRankLabel: "C",
      lastFightPts: 118,
      seasonPts: 240,
      schedule: 0.9,
    }),
    pick({
      membershipId: "team-a",
      pickNumber: 2,
      score: 0.2,
      valueRank: 40,
      fighterName: "Early Reach",
      classKey: "mens_bantamweight",
      schedule: 0.9,
    }),
    pick({ membershipId: "team-b", pickNumber: 1, score: 0.45, valueRank: 10, fighterName: "Other Ace", schedule: 0.2, booked: true, bookedEvent: "UFC 330" }),
    pick({ membershipId: "team-b", pickNumber: 25, score: 0.44, valueRank: 11, fighterName: "Other Two", schedule: 0.2, booked: true, bookedEvent: "UFC 330" }),
  ];

  it("is stable, names the value board, and stays in the recap length", () => {
    const first = buildLeagueReports({ leagueId: "league-1", teamCount: 12, teams, picks, scoredAt: "2026-12-09T12:00:00.000Z" });
    const second = buildLeagueReports({ leagueId: "league-1", teamCount: 12, teams, picks, scoredAt: "2026-12-09T12:00:00.000Z" });
    assert.deepEqual(first, second);
    const card = first.find((row) => row.membershipId === "team-a");
    assert.ok(card);
    assert.equal(card.ownerName, "Andrew");
    assert.equal(card.draftSlotLabel, "1st");
    assert.equal(card.bestPick.fighterName, "Late Steal");
    assert.match(card.recap[1], /26/);
    assert.match(card.recap[1], /4/);
    assert.match(card.recap[1], /Early Reach/);
    assert.match(card.recap[1], /40/);
    assert.match(card.recap[1], /rock in your shoe|rock in the shoe/i);
    assert.match(card.recap[0], /Main Event Inc/);
    assert.match(card.recap[0], /projection/i);
    assert.match(card.recap[0], /toughest schedule/);
    assert.match(card.recap[0], /no fight booked|stacked on/i);
    assert.match(card.recap[0], /Bantamweight/);
    assert.match(card.recap[1], /but who needs/i);
    const words = recapWordCount(card);
    assert.ok(words >= 140 && words <= 230, `recap was ${words} words`);
    assert.equal(card.headline.includes("{"), false);
    assert.equal(renderReportText(card).includes("{"), false);
    assert.match(renderReportText(card), /Andrew \| Drafted 1st/);
  });

  it("keeps a stored grade when the composites have not moved", () => {
    assert.equal(
      gradeForRegeneration({ storedGrade: "C-", storedGradingKey: "a:0.500", freshGrade: "A", freshGradingKey: "a:0.500" }),
      "C-",
    );
    assert.equal(
      gradeForRegeneration({ storedGrade: "C-", storedGradingKey: "a:0.500", freshGrade: "A", freshGradingKey: "a:0.620" }),
      "A",
    );
  });

  it("projects a 12-2-0 top spot and a 3-11-0 last place", () => {
    assert.equal(projectedRecord(1, 12), "12-2-0");
    assert.equal(projectedRecord(12, 12), "3-11-0");
  });

  it("has a deep template pool and the Yahoo grade-band voice", () => {
    for (const band of ["A", "B", "C", "D", "F"] as const) {
      assert.ok(HEADLINES[band].length >= 12);
      assert.ok(OPENERS[band].length >= 12);
      assert.ok(CLOSERS[band].length >= 12);
    }
    assert.ok(BEST_LINES.length >= 12);
    assert.ok(WORST_LINES.length >= 12);
    assert.ok(WORST_VAGUE.length >= 12);
    const rich = buildLeagueReports({
      leagueId: "tone",
      teamCount: 2,
      teams: [
        team({ membershipId: "high", teamName: "Crown Club", draftSlot: 1, ownerName: "Andrew" }),
        team({ membershipId: "low", teamName: "Canvas Club", draftSlot: 2, ownerName: "Olin" }),
      ],
      picks: [
        pick({ membershipId: "high", pickNumber: 1, score: 0.9, valueRank: 1, schedule: 0.2, divisionRankLabel: "#1", lastFightPts: 130, seasonPts: 130 }),
        pick({ membershipId: "low", pickNumber: 2, score: 0.1, valueRank: 50, schedule: 0.95 }),
      ],
      scoredAt: "2026-12-09T12:00:00.000Z",
    });
    const top = rich.find((row) => row.membershipId === "high");
    const bottom = rich.find((row) => row.membershipId === "low");
    assert.ok(top && bottom);
    assert.match(top.headline, /crown|royalty/i);
    assert.match(bottom.headline, /dive|disaster/i);
    assert.match(bottom.recap[0], /Well, well, well, if it isn't Canvas Club/);
    assert.match(top.recap[0], /top spot/);
    assert.match(top.projectedRecord, /12-2-0/);
  });
});

describe("draft grade email", () => {
  function card(id: string, emailedAt: Date | null): OutboundCard {
    return {
      id,
      emailedAt,
      to: `${id}@example.com`,
      subject: "Draft grade B: Main Event Inc",
      text: "Grade: B",
      html: "<p>Grade: B</p>",
    };
  }

  it("does not send a card twice", async () => {
    const sent: string[] = [];
    const claimed = new Set<string>();
    const cards = [card("a", null), card("b", null)];
    const delivery = {
      transportReady: true,
      send: async (row: OutboundCard) => {
        sent.push(row.id);
        return "sent" as const;
      },
      claim: async (id: string) => {
        if (claimed.has(id)) return false;
        claimed.add(id);
        return true;
      },
      release: async (id: string) => {
        claimed.delete(id);
      },
      markSent: async (id: string) => {
        claimed.add(id);
      },
    };
    const first = await deliverReportCards({ ...delivery, cards });
    assert.deepEqual(first, { sent: 2, skipped: 0, failed: 0, alreadySent: 0 });
    const second = await deliverReportCards({
      ...delivery,
      cards: cards.map((row) => ({ ...row, emailedAt: new Date("2026-12-09T12:00:00.000Z") })),
    });
    assert.equal(second.sent, 0);
    assert.equal(second.alreadySent, 2);
    assert.deepEqual(sent, ["a", "b"]);
  });

  it("stores the card and skips mail when Resend is not configured", async () => {
    let calls = 0;
    const result = await deliverReportCards({
      cards: [card("a", null), card("b", new Date())],
      transportReady: false,
      send: async () => {
        calls += 1;
        return "sent";
      },
      claim: async () => true,
      release: async () => undefined,
      markSent: async () => undefined,
    });
    assert.equal(calls, 0);
    assert.deepEqual(result, { sent: 0, skipped: 1, failed: 0, alreadySent: 1 });
  });

  it("releases the claim when the provider rejects the message", async () => {
    const claimed = new Set<string>();
    const result = await deliverReportCards({
      cards: [card("a", null)],
      transportReady: true,
      send: async () => "skipped",
      claim: async (id) => {
        claimed.add(id);
        return true;
      },
      release: async (id) => {
        claimed.delete(id);
      },
      markSent: async () => undefined,
    });
    assert.equal(result.failed, 1);
    assert.equal(claimed.size, 0);
  });
});
