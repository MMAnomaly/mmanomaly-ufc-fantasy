import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildLeagueReports, gradeFor, renderReportText, teamComposite, type ReportPickInput } from "./draft-report";
import { deliverReportCards, type OutboundCard } from "./draft-report-send";

function pick(partial: Partial<ReportPickInput> & Pick<ReportPickInput, "membershipId" | "pickNumber" | "score">): ReportPickInput {
  return {
    teamName: partial.membershipId === "team-b" ? "Late Replacements" : "Main Event Inc",
    slot: "MEN_LIGHTWEIGHT",
    fighterName: `Fighter ${partial.pickNumber}`,
    classKey: partial.pickNumber % 2 === 0 ? "mens_welterweight" : "mens_lightweight",
    autoPick: false,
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
    { membershipId: "team-a", teamName: "Main Event Inc" },
    { membershipId: "team-b", teamName: "Late Replacements" },
  ];
  const picks = [
    pick({ membershipId: "team-a", pickNumber: 1, score: 0.72, fighterName: "Early Ace", classKey: "mens_lightweight" }),
    pick({ membershipId: "team-b", pickNumber: 2, score: 0.7, fighterName: "Early Two" }),
    pick({ membershipId: "team-b", pickNumber: 25, score: 0.68, fighterName: "Late Steal", classKey: "mens_bantamweight" }),
    pick({ membershipId: "team-a", pickNumber: 26, score: 0.2, fighterName: "Late Reach", autoPick: true, classKey: "womens_strawweight" }),
  ];

  it("is stable for the same league and team", () => {
    const first = buildLeagueReports({
      leagueId: "league-1",
      teamCount: 2,
      teams,
      picks,
      scoredAt: "2026-12-09T12:00:00.000Z",
    });
    const second = buildLeagueReports({
      leagueId: "league-1",
      teamCount: 2,
      teams,
      picks,
      scoredAt: "2026-12-09T12:00:00.000Z",
    });
    assert.deepEqual(first, second);
    const card = first.find((row) => row.membershipId === "team-a");
    assert.ok(card);
    assert.match(card.bestPick.line, /Early Ace/);
    assert.match(card.worstPick.line, /Late Reach/);
    assert.equal(card.rounds.length, 2);
    const text = renderReportText(card);
    assert.equal(renderReportText(card), text);
    assert.equal(text.includes(`Grade: ${card.grade}`), true);
    assert.match(text, /Commissioner's note/);
    assert.equal(text.includes("{"), false);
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
