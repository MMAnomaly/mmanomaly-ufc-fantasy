import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FACT_KINDS, PHRASES, allFactTemplates } from "./draft-report-copy";
import {
  buildLeagueReports,
  capitalizeSentences,
  gradeArticle,
  gradeFor,
  gradeForRegeneration,
  possessive,
  projectedRecord,
  renderReportText,
  selectRosterFacts,
  teamComposite,
  type ReportPickInput,
  type ReportTeamInput,
} from "./draft-report";
import { deliverReportCards, renderReportHtml, type OutboundCard } from "./draft-report-send";
import { rosterSlotLabel } from "./slots";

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
    assert.match(card.recap[0], /Late Steal/);
    assert.match(card.recap[0], /listed as champion/);
    assert.ok(card.recap.join(" ").split("Main Event Inc").length - 1 <= 2);
    assert.doesNotMatch(card.recap.join(" "), /(?:for|on) Main Event Inc[.!]?/);
    assert.match(card.recap[0], /waiting/);
    assert.match(card.recap[0], /projected/i);
    assert.match(card.headline, /Late Steal/);
    assert.doesNotMatch(card.recap.join(" "), /vacation|bye|stool/i);
    assert.equal(card.recap[1].includes(card.bestPick.line), false);
    assert.equal(card.recap[1].includes(card.worstPick.line), false);
    assert.equal(card.bestPick.fighterName, "Late Steal");
    assert.notEqual(card.bestPick.fighterName, card.teamName);
    assert.equal(card.bestPick.slot, "Lightweight");
    assert.match(card.bestPick.line, /still available at pick 26/);
    assert.doesNotMatch(card.recap.join(" "), /\. [a-z]/);
    const sentences = [...card.recap[0].matchAll(/[^.!?]+[.!?]+/g), ...card.recap[1].matchAll(/[^.!?]+[.!?]+/g)];
    assert.ok(sentences.length >= 5, card.recap.join(" "));
    assert.equal(card.headline.includes("{"), false);
    assert.equal(renderReportText(card).includes("{"), false);
    assert.equal(renderReportText(card).includes("Draft Results"), false);
    assert.match(renderReportText(card), /Andrew \| Drafted 1st/);
    assert.match(renderReportText(card), /Main Event Inc's/);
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

  it("projects a 12-2 top spot and a 3-11 last place", () => {
    assert.equal(projectedRecord(1, 12), "12-2");
    assert.equal(projectedRecord(12, 12), "3-11");
    assert.equal(projectedRecord(1, 12, 1), "12-2-1");
    assert.equal(rosterSlotLabel("MEN_BANTAMWEIGHT"), "Bantamweight");
    assert.equal(rosterSlotLabel("WOMEN_FLYWEIGHT"), "Women's Flyweight");
    assert.equal(rosterSlotLabel("FLEX_1"), "Flex 1");
    assert.equal(rosterSlotLabel("MEN_BW"), "Open");
    assert.equal(capitalizeSentences("Value said 2. this squad said 7."), "Value said 2. This squad said 7.");
    assert.equal(capitalizeSentences("this squad waited."), "This squad waited.");
  });

  it("has a fact template for every grade band", () => {
    for (const band of ["A", "B", "C", "D", "F"] as const) {
      for (const kind of FACT_KINDS) {
        assert.ok(PHRASES[band].headline[kind].length >= 3);
        assert.ok(PHRASES[band].thesis[kind].length >= 3);
        assert.ok(PHRASES[band].support[kind].length >= 3);
      }
      assert.ok(PHRASES[band].headline.champions.every((line) => /crown|royalty/i.test(line)) || band !== "A");
      if (band === "A") assert.ok(Object.values(PHRASES.A.headline).every((lines) => lines.every((line) => /crown|royalty/i.test(line))));
      if (band === "F") assert.ok(Object.values(PHRASES.F.headline).every((lines) => lines.every((line) => /dive|disaster/i.test(line))));
    }
    const ranked = selectRosterFacts([
      pick({ membershipId: "team-a", pickNumber: 26, score: 0.82, valueRank: 4, fighterName: "Late Steal", divisionRankLabel: "C", classKey: "mens_bantamweight" }),
      pick({ membershipId: "team-a", pickNumber: 2, score: 0.2, valueRank: 40, fighterName: "Early Reach", classKey: "mens_bantamweight" }),
    ]);
    assert.equal(ranked[0]?.kind, "champions");
    assert.ok(ranked.some((fact) => fact.kind === "unbooked"));
    assert.equal(ranked.some((fact) => fact.vars.fighter === "Early Reach" && fact.kind === "biggest"), false);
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
    assert.match(bottom.recap[0], /Canvas Club/);
    assert.match(top.recap[0], /1st/);
    assert.match(top.recap.join(" "), /Fighter 1/);
    assert.equal(top.projectedRecord, "12-2");
    assert.match(bottom.recap.join(" "), /an F/);
    assert.match(top.recap.join(" "), /an A/);
    assert.doesNotMatch(bottom.recap.join(" "), /steal|larceny|but who needs/i);
    assert.doesNotMatch(bottom.bestPick.line, /steal|larceny/i);
    assert.match(bottom.bestPick.line, /smallest reach/);
    assert.equal(possessive("Walkout Wonders"), "Walkout Wonders'");
    assert.equal(possessive("Cage Rage"), "Cage Rage's");
    assert.equal(gradeArticle("A+"), "an");
    assert.equal(gradeArticle("F-"), "an");
    assert.equal(gradeArticle("B+"), "a");
    assert.equal(top.projectedPlace, 1);
    assert.ok(bottom.projectedPlace > 1);
  });

  it("gives two teams in one league different paragraph variants", () => {
    const twins = buildLeagueReports({
      leagueId: "twins",
      leagueName: "Fight Week",
      teamCount: 2,
      teams: [
        team({ membershipId: "a", teamName: "Walkout Wonders", draftSlot: 1, ownerName: "Andrew" }),
        team({ membershipId: "b", teamName: "Cage Rage", draftSlot: 1, ownerName: "Olin" }),
      ],
      picks: [
        pick({ membershipId: "a", pickNumber: 1, score: 0.8, valueRank: 1, fighterName: "Ace Crown", booked: true }),
        pick({ membershipId: "b", pickNumber: 2, score: 0.8, valueRank: 1, fighterName: "Ace Crown", booked: true }),
      ],
      scoredAt: "2026-12-09T12:00:00.000Z",
    });
    const left = twins.find((row) => row.membershipId === "a");
    const right = twins.find((row) => row.membershipId === "b");
    assert.ok(left && right);
    const strip = (text: string, name: string, owner: string) => text.replaceAll(name, "TEAM").replaceAll(owner, "OWNER");
    assert.notEqual(strip(left.recap[0], left.teamName, left.ownerName), strip(right.recap[0], right.teamName, right.ownerName));
    const html = renderReportHtml(left, "https://example.com/grades");
    assert.equal(html.includes("Draft Results"), false);
    assert.equal(/min-height/i.test(html), false);
    assert.match(html, /View full draft grades/);
    assert.match(html, /You're receiving this because you're in Fight Week/);
    assert.match(html, /Walkout Wonders&#39;|Walkout Wonders'/);
  });

  it("renders every fact template with no blank slots", () => {
    const sample: Record<string, string> = {
      team: "Walkout Wonders",
      owner: "Andrew",
      grade: "A+",
      article: "an",
      slot: "1st",
      projectedFinish: "1st",
      record: "12-2",
      bestPick: "Ace Crown",
      bestPickNo: "26",
      bestValueRank: "4",
      worstPick: "Early Reach",
      worstPickNo: "2",
      worstValueRank: "40",
      names: "Tom Aspinall",
      beltClause: "Tom Aspinall holds a belt",
      topClause: "Ilia Topuria is ranked in the top five",
      class: "Heavyweight",
      fighter: "Alex Pereira",
      event: "UFC 324",
      valueRank: "3",
      unbookedCount: "one fighter",
      unbookedClause: "Early Reach is still waiting on a contract",
      leadName: "Tom Aspinall",
      thinSide: "women's",
      majority: "men",
      majorityLabel: "men's",
      majorityCount: "11",
      rosterCount: "13",
    };
    const problems: string[] = [];
    for (const row of allFactTemplates()) {
      const grade = row.id.startsWith("F") ? "F-" : row.id.startsWith("B") ? "B+" : row.id.startsWith("C") ? "C" : row.id.startsWith("D") ? "D" : "A+";
      const article = grade.startsWith("A") || grade.startsWith("F") ? "an" : "a";
      const filled = capitalizeSentences(
        row.text.replace(/\{(\w+)\}/g, (_, key: string) => (key === "grade" ? grade : key === "article" ? article : sample[key] ?? `{${key}}`)),
      );
      if (filled.includes("{")) problems.push(`blank ${row.id}: ${filled}`);
      if (!/^[A-Z]/.test(filled)) problems.push(`start ${row.id}: ${filled}`);
      if (!row.id.includes("headline") && !/[.!?]$/.test(filled)) problems.push(`end ${row.id}: ${filled}`);
      if (/\b(bye|vacation|stool)\b/i.test(filled)) problems.push(`banned ${row.id}: ${filled}`);
      if (/reach/i.test(row.id) && /steal|larceny/i.test(filled)) problems.push(`steal ${row.id}: ${filled}`);
      if (row.text.includes("{grade}") && grade.startsWith("A") && !/an A/i.test(filled)) problems.push(`an ${row.id}: ${filled}`);
      if (row.text.includes("{grade}") && grade.startsWith("F") && !/an F/i.test(filled)) problems.push(`an F ${row.id}: ${filled}`);
      if (row.text.includes("{article}") && grade.startsWith("B") && /\ban B/i.test(filled)) problems.push(`article ${row.id}: ${filled}`);
    }
    assert.deepEqual(problems, []);
  });

  it("keeps full sentences unique across an eight-team league", () => {
    const classes = ["mens_heavyweight", "mens_lightweight", "mens_welterweight", "mens_bantamweight", "womens_flyweight", "womens_strawweight", "mens_featherweight", "mens_middleweight"];
    const names = ["Walkout Wonders", "Cage Rage", "Title Shot", "Prelims", "Octagon Rent", "Decision Machines", "Stool Sitters", "Canvas Club"];
    const leagueTeams = names.map((teamName, index) => team({ membershipId: `m${index}`, teamName, draftSlot: index + 1, ownerName: `Owner ${index}` }));
    const leaguePicks = names.flatMap((_, index) => {
      const champ = index === 0;
      const booked = index === 2 || index === 5;
      return [
        pick({
          membershipId: `m${index}`,
          pickNumber: index + 1,
          score: 0.95 - index * 0.1,
          valueRank: champ ? 2 : 20 + index,
          fighterName: `Star ${index}`,
          classKey: classes[index],
          divisionRankLabel: champ ? "C" : index === 1 ? "#3" : "NR",
          booked,
          bookedEvent: booked ? `UFC ${300 + index}` : null,
        }),
        pick({
          membershipId: `m${index}`,
          pickNumber: index + 20,
          score: 0.4 - index * 0.04,
          valueRank: 40 + index,
          fighterName: `Filler ${index}`,
          classKey: classes[index],
          booked: false,
        }),
      ];
    });
    const cards = buildLeagueReports({
      leagueId: "eight",
      leagueName: "Fight Week",
      teamCount: 8,
      teams: leagueTeams,
      picks: leaguePicks,
      scoredAt: "2026-12-09T12:00:00.000Z",
    });
    const seen = new Map<string, string>();
    for (const card of cards) {
      const sentences = `${card.recap[0]} ${card.recap[1]}`.split(/(?<=[.!?])\s+/).map((sentence) => sentence.trim()).filter(Boolean);
      for (const sentence of sentences) {
        const prior = seen.get(sentence);
        assert.equal(prior, undefined, `${card.teamName} repeated ${prior}: ${sentence}`);
        seen.set(sentence, card.teamName);
      }
      assert.equal(sentenceIncludesBlank(card.recap.join(" ")), false);
    }
    assert.ok(cards.some((card) => card.grade.startsWith("F")));
    assert.ok(new Set(cards.map((card) => card.grade[0])).size >= 3);
  });
});

function sentenceIncludesBlank(text: string): boolean {
  return text.includes("{");
}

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
