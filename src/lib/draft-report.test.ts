import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BEST_LINES,
  CLOSERS,
  COLOR_LINES,
  HEADLINES,
  LEAST_BAD_LINES,
  OPENERS,
  OUTLOOK,
  OUTLOOK_TOP,
  SCHEDULE_SOFT,
  SCHEDULE_TOUGH,
  SLOT_LINES,
  TURNS,
  WORST_LINES,
  WORST_VAGUE,
} from "./draft-report-copy";
import {
  buildLeagueReports,
  gradeArticle,
  gradeFor,
  gradeForRegeneration,
  possessive,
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
    assert.match(high, /^A/);
    assert.match(low, /^[DF]/);
    assert.notEqual(high, low);
  });

  it("spreads an eight-team league instead of handing out seven A-pluses", () => {
    const scores = [0.72, 0.7, 0.66, 0.6, 0.52, 0.44, 0.36, 0.28];
    const grades = scores.map((score) => gradeFor(score, scores));
    const aPlus = grades.filter((grade) => grade === "A+").length;
    assert.ok(aPlus <= 2, grades.join(","));
    assert.ok(grades.some((grade) => grade.startsWith("A")));
    assert.ok(grades.some((grade) => grade.startsWith("D") || grade.startsWith("F")));
    grades.forEach((grade, index) => {
      const place = index + 1;
      if (grade.startsWith("A")) assert.ok(place <= 3, `${grade} at place ${place}`);
      if (grade.startsWith("F")) assert.ok(place >= 6, `${grade} at place ${place}`);
    });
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
      score: 0.82,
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
    assert.match(card.recap[0], /waiting on a contract|booked on/i);
    assert.doesNotMatch(card.recap.join(" "), /vacation from victory/i);
    assert.match(card.recap[0], /Bantamweight/);
    assert.match(card.recap[1], /but who needs/i);
    assert.equal(card.recap[1].includes(card.bestPick.line), false);
    assert.equal(card.recap[1].includes(card.worstPick.line), false);
    const mentions = card.recap.join(" ").split("Main Event Inc").length - 1;
    assert.ok(mentions <= 3, `team name appeared ${mentions} times`);
    const words = recapWordCount(card);
    assert.ok(words >= 140 && words <= 240, `recap was ${words} words`);
    assert.equal(card.headline.includes("{"), false);
    assert.equal(renderReportText(card).includes("{"), false);
    assert.match(renderReportText(card), /Andrew \| Drafted 1st/);
    assert.match(card.bestPick.line, /^Taken at pick /);
    const firstSentences = new Set(card.recap[0].split(/(?<=[.!?])\s+/));
    for (const sentence of card.recap[1].split(/(?<=[.!?])\s+/)) {
      assert.equal(firstSentences.has(sentence), false, sentence);
    }
    assert.match(renderReportText(card), /Walkout Wonders'|Main Event Inc's/);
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
    assert.ok(LEAST_BAD_LINES.length >= 12);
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
    assert.match(bottom.recap.join(" "), /an F/);
    assert.match(top.recap.join(" "), /an A/);
    assert.doesNotMatch(bottom.recap[1], /but who needs/i);
    assert.doesNotMatch(bottom.bestPick.line, /steal|larceny/i);
    assert.match(bottom.bestPick.line, /Least costly miss/);
    assert.equal(possessive("Walkout Wonders"), "Walkout Wonders'");
    assert.equal(possessive("Cage Rage"), "Cage Rage's");
    assert.equal(gradeArticle("A+"), "an");
    assert.equal(gradeArticle("F-"), "an");
    assert.equal(gradeArticle("B+"), "a");
    assert.equal(top.projectedPlace, 1);
    assert.ok(bottom.projectedPlace > 1);
  });

  it("renders every template as a complete sentence", () => {
    const vars: Record<string, string> = {
      team: "Walkout Wonders",
      teamPossessive: "Walkout Wonders'",
      owner: "Andrew",
      grade: "A+",
      article: "an",
      slot: "7th",
      slotEase: "after the obvious names had already walked",
      place: "2nd",
      record: "10-4-0",
      schedule: "3rd",
      best: "Ace Crown",
      bestPick: "26",
      bestValue: "4",
      worst: "Early Reach",
      worstPick: "2",
      worstValue: "40",
      fighter: "Ace Crown",
      pick: "7",
      round: "3",
      how: "with time still on the clock",
    };
    const verb =
      /\b(is|isn't|are|was|were|has|have|had|takes|take|took|strutted|walked|entered|brought|drafts|drafted|checks|picked|found|grabbed|waited|spent|called|left|leaves|sits|can|should|gets|get|owns|owned|started|came|comes|treated|looked|looks|went|played|opened|carried|flexed|arrived|moved|holds|hold|held|faces|faced|projected|projects|looking|stacked|booked|waiting|sitting|does|do|did|will|makes|made|needs|need|enjoy|enjoys|polished|remember|hang|hung|handed|mailed|scored|saw|sees|see|knows|notices|notice|lands|fills|penciled|belongs|used|said|says|suggests|earned|received|tripped|measured|blinked|molted|checking|finding|coming|set|put|throw|threw|work|build|drafting|picking|call|going|parking|wanted|leaving|shows|wears|arrives|keep|read|got|want|wants|feel|feels|let|lets|swung|hit|might|awarding|clinched|donated|asked|coast|be|skip|finishes|includes)\b/i;
    const pools: { name: string; lines: readonly string[] }[] = [
      ...(["A", "B", "C", "D", "F"] as const).flatMap((band) => [
        { name: `headline ${band}`, lines: HEADLINES[band] },
        { name: `opener ${band}`, lines: OPENERS[band] },
        { name: `closer ${band}`, lines: CLOSERS[band] },
      ]),
      { name: "slot", lines: SLOT_LINES },
      { name: "schedule tough", lines: SCHEDULE_TOUGH },
      { name: "schedule soft", lines: SCHEDULE_SOFT },
      { name: "outlook top", lines: OUTLOOK_TOP },
      { name: "outlook", lines: OUTLOOK },
      { name: "color", lines: COLOR_LINES },
      { name: "best", lines: BEST_LINES },
      { name: "least bad", lines: LEAST_BAD_LINES },
      { name: "turns", lines: TURNS },
      { name: "worst", lines: WORST_LINES },
      { name: "vague", lines: WORST_VAGUE },
    ];
    const problems: string[] = [];
    for (const pool of pools) {
      if (pool.lines.length < 12) problems.push(`${pool.name} has ${pool.lines.length}`);
      for (const template of pool.lines) {
        const rendered = template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? `{${key}}`);
        if (rendered.includes("{")) problems.push(`blank ${pool.name}: ${rendered}`);
        if (!/^[A-Z0-9]/.test(rendered)) problems.push(`start ${pool.name}: ${rendered}`);
        if (!/[.!?]$/.test(rendered)) problems.push(`end ${pool.name}: ${rendered}`);
        if (!verb.test(rendered)) problems.push(`verb ${pool.name}: ${rendered}`);
        if (/\b(bye|vacation)\b/i.test(rendered)) problems.push(`bye ${pool.name}: ${rendered}`);
      }
    }
    assert.deepEqual(problems, []);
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
