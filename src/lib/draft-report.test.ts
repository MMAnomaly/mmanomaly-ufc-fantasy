import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { HEADLINES, PARAGRAPH_1, PARAGRAPH_2_REACH, PARAGRAPH_2_VALUE, type StoryParagraph } from "./draft-report-copy";
import {
  buildLeagueReports,
  capitalizeSentences,
  gradeArticle,
  gradeFor,
  gradeForRegeneration,
  possessive,
  projectedRecord,
  renderReportText,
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
    assert.match(card.recap[0], /Main Event Inc/);
    assert.match(card.recap[0], /projection|forecast/i);
    assert.doesNotMatch(card.recap.join(" "), /vacation|bye|stool/i);
    assert.equal(card.recap[1].includes(card.bestPick.line), false);
    assert.equal(card.recap[1].includes(card.worstPick.line), false);
    assert.equal(card.bestPick.fighterName, "Late Steal");
    assert.notEqual(card.bestPick.fighterName, card.teamName);
    assert.equal(card.bestPick.slot, "Lightweight");
    assert.match(card.bestPick.line, /still available at pick 26/);
    assert.doesNotMatch(card.recap.join(" "), /\. [a-z]/);
    const sentences = [...card.recap[0].matchAll(/[^.!?]+[.!?]+/g), ...card.recap[1].matchAll(/[^.!?]+[.!?]+/g)];
    assert.ok(sentences.length >= 6, card.recap.join(" "));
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

  it("has a deep template pool and the Yahoo grade-band voice", () => {
    for (const band of ["A", "B", "C", "D", "F"] as const) {
      assert.ok(HEADLINES[band].length >= 8);
      assert.ok(PARAGRAPH_1[band].length >= 8);
      assert.ok(PARAGRAPH_2_VALUE[band].length >= 8);
      assert.ok(PARAGRAPH_2_REACH[band].length >= 8);
    }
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
    assert.match(top.recap[0], /1st/);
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

  it("renders every template as a complete sentence", () => {
    const fill = (template: string, vars: Record<string, string>) =>
      capitalizeSentences(template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? `{${key}}`));
    const base = {
      team: "Walkout Wonders",
      owner: "Andrew",
      slot: "7th",
      projectedFinish: "2nd",
      record: "10-4",
      bestPick: "Ace Crown",
      bestPickNo: "26",
      bestValueRank: "4",
      worstPick: "Early Reach",
      worstPickNo: "2",
      worstValueRank: "40",
      unbookedCount: "two fighters",
      stackedDivision: "Bantamweight",
    };
    const problems: string[] = [];
    const sentencesOf = (text: string) => text.split(/(?<=[.!?])\s+/).map((sentence) => sentence.trim()).filter(Boolean);
    for (const band of ["A", "B", "C", "D", "F"] as const) {
      for (const headline of HEADLINES[band]) {
        for (const sample of [
          { ...base, grade: "A+", article: "an" },
          { ...base, grade: "F-", article: "an" },
          { ...base, grade: "B+", article: "a" },
        ]) {
          const rendered = fill(headline, sample);
          if (rendered.includes("{")) problems.push(`blank headline ${band}: ${rendered}`);
          if (!/^[A-Z]/.test(rendered)) problems.push(`start headline ${band}: ${rendered}`);
          if (/\ba [AF]/i.test(rendered) || /\ban [BCD]/i.test(rendered)) problems.push(`article headline ${band}: ${rendered}`);
        }
      }
      const stories: StoryParagraph[] = [...PARAGRAPH_1[band], ...PARAGRAPH_2_VALUE[band], ...PARAGRAPH_2_REACH[band]];
      for (const story of stories) {
        const grade = band === "A" ? "A+" : band === "F" ? "F-" : band === "B" ? "B+" : band === "C" ? "C" : "D";
        const sample = { ...base, grade, article: band === "A" || band === "F" ? "an" : "a" };
        const rendered = fill(story.text, sample);
        if (rendered.includes("{")) problems.push(`blank ${story.id}: ${rendered}`);
        if (/\b(bye|vacation|stool)\b/i.test(rendered) || /canvas is honest|has not signed/i.test(rendered)) problems.push(`banned ${story.id}: ${rendered}`);
        if (story.id.includes("reach") && /steal|larceny/i.test(rendered)) problems.push(`steal ${story.id}: ${rendered}`);
        if ((band === "D" || band === "F") && /but who needs/i.test(rendered)) problems.push(`turn ${story.id}: ${rendered}`);
        const sentences = sentencesOf(rendered);
        if (sentences.length < 3 || sentences.length > 5) problems.push(`count ${sentences.length} ${story.id}: ${rendered}`);
        for (const sentence of sentences) {
          if (!/^[A-Z0-9]/.test(sentence)) problems.push(`start ${story.id}: ${sentence}`);
        }
        if (story.text.includes("{grade}") && band === "A" && !/an A\+/i.test(rendered)) problems.push(`an ${story.id}`);
        if (story.text.includes("{grade}") && band === "B" && !/a B\+/i.test(rendered)) problems.push(`a ${story.id}`);
        if (story.text.includes("{grade}") && band === "F" && !/an F-/i.test(rendered)) problems.push(`an F ${story.id}`);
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
