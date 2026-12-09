import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  autoPickContext,
  autoPickParts,
  autoPickScore,
  AUTO_IMPUTE_PRIOR,
  AUTO_IMPUTE_SCALE,
  AUTO_WEIGHT_UPCOMING,
  chooseAutoPick,
  commitEvaluatedPick,
  compareAutoPickTie,
  compareBestAvailable,
  imputedPointsUnit,
  percentileRank,
  manualPickTurn,
  prepareAutoPick,
  resultFromStatLine,
  type DraftSnapshot,
  type PickFighter,
} from "./autodraft";
import { DEFAULT_PICK_CLOCK, snakeDraftPosition } from "./draft";

function rank(value: number | "C" | null) {
  return JSON.stringify({ division: "Test", rank: value });
}

function fighter(partial: Partial<PickFighter> & Pick<PickFighter, "id" | "name" | "slotKey">): PickFighter {
  return {
    active: true,
    rankingJson: null,
    lastFightDate: null,
    ...partial,
  };
}

function snapshot(partial: Partial<DraftSnapshot> = {}): DraftSnapshot {
  return {
    status: "DRAFTING",
    currentPickIndex: 0,
    pickDeadline: new Date("2026-09-21T20:02:00.000Z"),
    pickClockSeconds: DEFAULT_PICK_CLOCK,
    teamCount: 2,
    onTheClockMembershipId: "team-a",
    onTheClockDraftPosition: 1,
    filledSlots: [],
    takenFighterIds: [],
    ...partial,
  };
}

const pool = [
  fighter({
    id: "hw-champ",
    name: "Heavy Champ",
    slotKey: "MEN_HEAVYWEIGHT",
    rankingJson: rank("C"),
    lastFightDate: new Date("2026-01-01T00:00:00.000Z"),
  }),
  fighter({
    id: "fly-champ",
    name: "Fly Champ",
    slotKey: "MEN_FLYWEIGHT",
    rankingJson: rank("C"),
    lastFightDate: new Date("2026-08-01T00:00:00.000Z"),
  }),
  fighter({
    id: "fly-two",
    name: "Fly Two",
    slotKey: "MEN_FLYWEIGHT",
    rankingJson: rank(2),
    lastFightDate: new Date("2026-09-01T00:00:00.000Z"),
  }),
  fighter({
    id: "fly-unranked",
    name: "Ada Unranked",
    slotKey: "MEN_FLYWEIGHT",
    rankingJson: rank(null),
    lastFightDate: new Date("2026-09-19T00:00:00.000Z"),
  }),
  fighter({
    id: "fly-inactive",
    name: "Inactive Champ",
    slotKey: "MEN_FLYWEIGHT",
    active: false,
    rankingJson: rank("C"),
    lastFightDate: new Date("2026-09-20T00:00:00.000Z"),
  }),
];

describe("best available ranking", () => {
  it("picks the champion over a higher number, then an unranked fighter", () => {
    const choice = chooseAutoPick({
      fighters: pool,
      takenIds: [],
      openSlots: ["FLEX_1"],
    });
    assert.deepEqual(choice, { fighterId: "fly-champ", slot: "FLEX_1" });
  });

  it("breaks a rank tie alphabetically when neither fighter has a fight date", () => {
    const choice = chooseAutoPick({
      fighters: [
        fighter({ id: "z", name: "Zed Champ", slotKey: "MEN_HEAVYWEIGHT", rankingJson: rank("C") }),
        fighter({ id: "a", name: "Amy Champ", slotKey: "MEN_FLYWEIGHT", rankingJson: rank("C") }),
      ],
      takenIds: [],
      openSlots: ["FLEX_1"],
    });
    assert.equal(choice?.fighterId, "a");
  });

  it("uses a more recent fight, then name, when ranks tie", () => {
    const tied = [
      fighter({
        id: "b",
        name: "Bravo",
        slotKey: "MEN_FLYWEIGHT",
        rankingJson: rank(4),
        lastFightDate: new Date("2026-05-01T00:00:00.000Z"),
      }),
      fighter({
        id: "a",
        name: "Alpha",
        slotKey: "MEN_BANTAMWEIGHT",
        rankingJson: rank(4),
        lastFightDate: new Date("2026-05-01T00:00:00.000Z"),
      }),
      fighter({
        id: "c",
        name: "Charlie",
        slotKey: "MEN_FEATHERWEIGHT",
        rankingJson: rank(4),
        lastFightDate: new Date("2026-06-01T00:00:00.000Z"),
      }),
    ];
    const byDate = chooseAutoPick({ fighters: tied, takenIds: [], openSlots: ["FLEX_1"] });
    assert.equal(byDate?.fighterId, "c");
    const byName = chooseAutoPick({
      fighters: tied.filter((f) => f.id !== "c"),
      takenIds: [],
      openSlots: ["FLEX_1"],
    });
    assert.equal(byName?.fighterId, "a");
  });
});

describe("composite auto-pick score", () => {
  const now = new Date("2026-12-09T12:00:00.000Z");
  const recent = new Date("2026-11-01T12:00:00.000Z");

  function scored(partial: Partial<PickFighter> & Pick<PickFighter, "id" | "name">): PickFighter {
    return fighter({
      slotKey: "MEN_LIGHTWEIGHT",
      lastFightDate: recent,
      ...partial,
    });
  }

  it("keeps a ranked fighter with no scored fights ahead of a fighter with no history", () => {
    const ranked = scored({ id: "ranked", name: "Ranked", rankingJson: rank(8), lastFightDate: null });
    const blank = scored({ id: "blank", name: "Blank", rankingJson: null, lastFightDate: null });
    assert.ok(autoPickScore(blank, now) > 0);
    assert.ok(autoPickParts(ranked, now).points > autoPickParts(blank, now).points);
    assert.ok(autoPickScore(ranked, now) > autoPickScore(blank, now));
    assert.ok(compareBestAvailable(ranked, blank, now) < 0);
  });

  it("ranks a real 130-point champion above a no-data champion and a no-data rank 2", () => {
    const spread = [40, 80, 100, 137, 285].map((points) =>
      scored({
        id: `night-${points}`,
        name: `Night ${points}`,
        rankingJson: null,
        lastFightWon: true,
        fantasyScores: [{ points, date: recent }],
      }),
    );
    const real = scored({
      id: "real",
      name: "Real Champ",
      rankingJson: rank("C"),
      lastFightWon: true,
      fantasyScores: [{ points: 130, date: recent }],
    });
    const silent = scored({
      id: "silent",
      name: "Silent Champ",
      active: false,
      rankingJson: rank("C"),
      lastFightDate: null,
      fantasyScores: [],
    });
    const numberTwo = scored({
      id: "two",
      name: "Number Two",
      rankingJson: rank(2),
      lastFightDate: null,
      fantasyScores: [],
    });
    const context = autoPickContext([...spread, real, silent, numberTwo]);
    assert.ok(autoPickScore(real, now, context) > autoPickScore(silent, now, context));
    assert.ok(autoPickParts(real, now, context).points > autoPickParts(silent, now, context).points);
    assert.ok(autoPickScore(real, now, context) > autoPickScore(numberTwo, now, context));
    const samples = [40, 80, 100, 130, 137, 285];
    const high = percentileRank(137, samples);
    const monster = percentileRank(285, samples);
    assert.ok(high >= 0.6);
    assert.ok(monster > high);
    assert.ok(monster - high < (285 - 137) / 250);
  });

  it("does not bonus a next bout whose date is already past", () => {
    const past = scored({
      id: "past",
      name: "Past Card",
      rankingJson: rank(10),
      nextBoutJson: JSON.stringify({ opponent: "Someone", event: "UFC Vegas 121", date: "2026-09-26", confirmed: true }),
    });
    const future = scored({
      id: "future",
      name: "Future Card",
      rankingJson: rank(10),
      nextBoutJson: JSON.stringify({ opponent: "Someone", event: "UFC 330", date: "2027-02-01", confirmed: true }),
    });
    const undated = scored({
      id: "undated",
      name: "Undated Card",
      rankingJson: rank(10),
      nextBoutJson: JSON.stringify({ opponent: "Someone", event: "UFC Fight Night", confirmed: true }),
    });
    assert.equal(autoPickParts(past, now).upcoming, 0);
    assert.equal(autoPickParts(undated, now).upcoming, 0);
    assert.equal(autoPickParts(future, now).upcoming, AUTO_WEIGHT_UPCOMING);
    assert.ok(autoPickScore(future, now) > autoPickScore(past, now));
    const booked = scored({
      id: "booked",
      name: "Booked",
      rankingJson: rank(8),
      lastFightDate: null,
      nextBoutJson: JSON.stringify({ opponent: "Anyone", event: "UFC 330", date: "2027-02-01", confirmed: true }),
    });
    const unconfirmed = scored({
      id: "soft",
      name: "Soft Booking",
      rankingJson: rank(8),
      lastFightDate: null,
      nextBoutJson: JSON.stringify({ opponent: "Anyone", event: "UFC 330", date: "2027-02-01", confirmed: false }),
    });
    const quiet = scored({ id: "quiet", name: "Quiet", rankingJson: rank(8), lastFightDate: null });
    assert.equal(autoPickParts(booked, now).form, autoPickParts(quiet, now).form);
    assert.equal(autoPickParts(unconfirmed, now).form, autoPickParts(quiet, now).form);
    assert.equal(autoPickParts(booked, now).upcoming, AUTO_WEIGHT_UPCOMING);
    assert.equal(autoPickParts(unconfirmed, now).upcoming, 0);
  });

  it("parses a leading W, L, or D and scores a draw between a win and a loss", () => {
    const win = scored({ id: "w", name: "Note Win", rankingJson: rank(6), lastFightNote: "W — KO/TKO, Round 1" });
    const draw = scored({ id: "d", name: "Note Draw", rankingJson: rank(6), lastFightNote: "D — Majority" });
    const loss = scored({ id: "l", name: "Note Loss", rankingJson: rank(6), lastFightNote: "L — Unanimous" });
    assert.ok(autoPickScore(win, now) > autoPickScore(draw, now));
    assert.ok(autoPickScore(draw, now) > autoPickScore(loss, now));
    const fromFlag = scored({
      id: "flag",
      name: "Flag Draw",
      rankingJson: rank(6),
      lastFightWon: false,
      lastFightResult: "draw",
    });
    const fromLoss = scored({
      id: "flag-loss",
      name: "Flag Loss",
      rankingJson: rank(6),
      lastFightWon: false,
      lastFightResult: "loss",
    });
    assert.ok(autoPickScore(fromFlag, now) > autoPickScore(fromLoss, now));
    assert.equal(
      resultFromStatLine({ isWinner: false, result: "NC", method: "M-DEC", fightMethod: "M-DEC", winnerName: null }),
      "draw",
    );
    assert.equal(resultFromStatLine({ isWinner: false, result: "NC", method: "No Contest", winnerName: null }), null);
    assert.equal(resultFromStatLine({ isWinner: true, result: "WIN", method: "KO/TKO", winnerName: "Note Win" }), "win");
  });

  it("imputes missing points below the real percentile of the same tier", () => {
    assert.equal(imputedPointsUnit("champion", null), AUTO_IMPUTE_PRIOR.champion * AUTO_IMPUTE_SCALE);
    assert.equal(imputedPointsUnit("top5", null), AUTO_IMPUTE_PRIOR.top5 * AUTO_IMPUTE_SCALE);
    assert.equal(imputedPointsUnit("ranked", null), AUTO_IMPUTE_PRIOR.ranked * AUTO_IMPUTE_SCALE);
    assert.equal(imputedPointsUnit("unranked", null), AUTO_IMPUTE_PRIOR.unranked * AUTO_IMPUTE_SCALE);
    assert.ok(Math.abs(imputedPointsUnit("champion", 0.9) - 0.72) < 1e-9);
    const champion = autoPickParts(scored({ id: "c", name: "C", rankingJson: rank("C"), lastFightDate: null }), now);
    const fifteen = autoPickParts(scored({ id: "r", name: "R", rankingJson: rank(15), lastFightDate: null }), now);
    const blank = autoPickParts(scored({ id: "b", name: "B", rankingJson: null, lastFightDate: null }), now);
    assert.ok(Math.abs(champion.points - 0.44 * 0.4) < 0.001);
    assert.ok(Math.abs(fifteen.points - 0.24 * 0.4) < 0.001);
    assert.ok(blank.points > 0);
    assert.ok(blank.points < fifteen.points);
    const low = scored({ id: "low", name: "Low", fantasyScores: [{ points: 40, date: recent }], lastFightWon: true });
    const bigger = scored({ id: "big", name: "Big", fantasyScores: [{ points: 285, date: recent }], lastFightWon: true });
    const smaller = scored({ id: "mid", name: "Mid", fantasyScores: [{ points: 137, date: recent }], lastFightWon: true });
    const context = autoPickContext([low, smaller, bigger]);
    const bigPoints = autoPickParts(bigger, now, context).points;
    const midPoints = autoPickParts(smaller, now, context).points;
    assert.ok(bigPoints > midPoints);
    assert.ok(midPoints > autoPickParts(low, now, context).points);
    assert.ok(bigPoints - midPoints < ((285 - 137) / 250) * 0.4);
  });

  it("ignores a win note copied onto more than one fighter", () => {
    const copied = "W — Tainara Lisboa at UFC Vegas 123";
    const copies = [1, 2, 3, 4, 5].map((index) =>
      scored({
        id: `copy-${index}`,
        name: `Copy ${index}`,
        rankingJson: rank(12),
        lastFightDate: null,
        lastFightNote: copied,
      }),
    );
    const real = scored({
      id: "real-note",
      name: "Real Note",
      rankingJson: rank(12),
      lastFightDate: null,
      lastFightNote: "W — Opponent Name at UFC 300",
    });
    const context = autoPickContext([...copies, real]);
    assert.equal(autoPickParts(copies[0], now, context).form, 0.1);
    assert.ok(autoPickParts(real, now, context).form > autoPickParts(copies[0], now, context).form);
  });

  it("breaks a score tie by division rank, then a newer fight, then name", () => {
    const olderChamp = fighter({
      id: "champ",
      name: "Zed",
      slotKey: "MEN_HEAVYWEIGHT",
      rankingJson: rank("C"),
      lastFightDate: new Date("2020-01-01T00:00:00.000Z"),
    });
    const newerRanked = fighter({
      id: "one",
      name: "Amy",
      slotKey: "MEN_FLYWEIGHT",
      rankingJson: rank(1),
      lastFightDate: recent,
    });
    assert.ok(compareAutoPickTie(olderChamp, newerRanked) < 0);
    const older = fighter({
      id: "old",
      name: "Amy",
      slotKey: "MEN_FLYWEIGHT",
      rankingJson: rank(4),
      lastFightDate: new Date("2020-01-01T00:00:00.000Z"),
    });
    const newer = fighter({
      id: "new",
      name: "Zed",
      slotKey: "MEN_FLYWEIGHT",
      rankingJson: rank(4),
      lastFightDate: recent,
    });
    assert.ok(compareAutoPickTie(newer, older) < 0);
    const alpha = fighter({ id: "a", name: "Amy", slotKey: "MEN_FLYWEIGHT", rankingJson: rank(4), lastFightDate: null });
    const zed = fighter({ id: "z", name: "Zed", slotKey: "MEN_FLYWEIGHT", rankingJson: rank(4), lastFightDate: null });
    assert.ok(compareAutoPickTie(alpha, zed) < 0);
  });

  it("fills an unknown schedule with the pool median", () => {
    const tough = scored({ id: "tough", name: "Tough", opponentRanks: [0] });
    const soft = scored({ id: "soft", name: "Soft", opponentRanks: [15] });
    const unknown = scored({ id: "unknown", name: "Unknown", rankingJson: rank(9) });
    const context = autoPickContext([tough, soft, unknown]);
    const parts = autoPickParts(unknown, now, context);
    assert.equal(context.scheduleMedian, 0.5);
    assert.ok(Math.abs(parts.schedule - 0.075) < 0.001);
    assert.ok(autoPickParts(tough, now, context).schedule > parts.schedule);
  });

  it("prefers a recent win over a recent loss at the same rank", () => {
    const winner = scored({ id: "w", name: "Winner", rankingJson: rank(5), lastFightWon: true });
    const loser = scored({ id: "l", name: "Loser", rankingJson: rank(5), lastFightWon: false });
    assert.ok(compareBestAvailable(winner, loser, now) < 0);
  });

  it("orders a mixed fixture with the champion first and a blank fighter last", () => {
    const fixture = [
      scored({ id: "blank", name: "No History", rankingJson: null, lastFightDate: null }),
      scored({ id: "rank15", name: "Rank Fifteen", rankingJson: rank(15) }),
      scored({
        id: "winner",
        name: "Recent Winner",
        rankingJson: rank(4),
        lastFightWon: true,
        fantasyScores: [{ points: 90, date: recent }],
        nextBoutJson: JSON.stringify({ opponent: "Contender", event: "UFC Fight Night" }),
      }),
      scored({ id: "champ", name: "Division Champ", rankingJson: rank("C"), lastFightWon: true, fantasyScores: [{ points: 110, date: recent }] }),
      scored({
        id: "loss",
        name: "Recent Loss",
        rankingJson: rank(4),
        lastFightWon: false,
        fantasyScores: [{ points: 40, date: recent }],
      }),
    ];
    const context = autoPickContext(fixture);
    const ordered = [...fixture].sort((a, b) => compareBestAvailable(a, b, now, context)).map((row) => row.id);
    assert.equal(ordered[0], "champ");
    assert.equal(ordered.at(-1), "blank");
    assert.ok(ordered.indexOf("winner") < ordered.indexOf("loss"));
    assert.ok(ordered.indexOf("rank15") < ordered.indexOf("blank"));
  });
});

describe("autopick eligibility", () => {
  it("fills the dedicated slot instead of flex when the best fighter matches it", () => {
    const choice = chooseAutoPick({
      fighters: pool,
      takenIds: [],
      openSlots: ["MEN_FLYWEIGHT", "FLEX_1", "FLEX_2"],
    });
    assert.deepEqual(choice, { fighterId: "fly-champ", slot: "MEN_FLYWEIGHT" });
  });

  it("uses flex when the best remaining fighter does not match an open weight class", () => {
    const heavy = pool.find((row) => row.id === "hw-champ");
    assert.ok(heavy);
    const choice = chooseAutoPick({
      fighters: pool.map((row) =>
        row.id === "hw-champ"
          ? {
              ...heavy,
              lastFightWon: true,
              lastFightDate: new Date("2026-11-20T00:00:00.000Z"),
              fantasyScores: [{ points: 200, date: new Date("2026-11-20T00:00:00.000Z") }],
            }
          : row,
      ),
      takenIds: ["fly-champ"],
      openSlots: ["MEN_FLYWEIGHT", "FLEX_1"],
      now: new Date("2026-12-09T12:00:00.000Z"),
    });
    assert.deepEqual(choice, { fighterId: "hw-champ", slot: "FLEX_1" });
  });

  it("skips fighters who fit no open slot, taken ids, and inactive rows", () => {
    const onlyFly = chooseAutoPick({
      fighters: pool,
      takenIds: ["fly-champ", "fly-two", "fly-unranked"],
      openSlots: ["MEN_FLYWEIGHT"],
    });
    assert.equal(onlyFly, null);

    const withoutInactive = chooseAutoPick({
      fighters: [pool.find((f) => f.id === "fly-inactive")!],
      takenIds: [],
      openSlots: ["MEN_FLYWEIGHT", "FLEX_1"],
    });
    assert.equal(withoutInactive, null);
  });

  it("rejects an inactive fighter, a missing fighter, and a slot the fighter does not fill", () => {
    const now = new Date("2026-09-21T20:03:00.000Z");
    const base = {
      now,
      expectedIndex: 0,
      membershipId: "team-a",
      membershipDraftPosition: 1,
      autoPick: false as const,
      requireExpired: false,
    };
    const inactiveFighter = pool.find((f) => f.id === "fly-inactive");
    assert.ok(inactiveFighter);
    const inactive = commitEvaluatedPick(snapshot(), {
      ...base,
      fighter: inactiveFighter,
      slot: "MEN_FLYWEIGHT",
    });
    assert.equal(inactive.ok, false);
    if (!inactive.ok) assert.equal(inactive.reason, "Fighter not available.");

    const missing = commitEvaluatedPick(snapshot(), {
      ...base,
      fighter: null,
      slot: "MEN_FLYWEIGHT",
    });
    assert.equal(missing.ok, false);
    if (!missing.ok) assert.equal(missing.reason, "Fighter not available.");

    const wrongSlot = commitEvaluatedPick(snapshot(), {
      ...base,
      fighter: pool[1],
      slot: "MEN_HEAVYWEIGHT",
    });
    assert.equal(wrongSlot.ok, false);
    if (!wrongSlot.ok) assert.equal(wrongSlot.reason, "Fighter does not fit that roster slot.");

    const flex = commitEvaluatedPick(snapshot(), {
      ...base,
      fighter: pool[1],
      slot: "FLEX_1",
    });
    assert.equal(flex.ok, true);
    if (flex.ok) {
      assert.deepEqual(flex.draft.takenFighterIds, ["fly-champ"]);
      assert.deepEqual(flex.draft.filledSlots, ["FLEX_1"]);
    }
  });

  it("does not autodraft when every fitting fighter is inactive or already picked", () => {
    const deadline = new Date("2026-09-21T20:00:00.000Z");
    const inactiveOnly = prepareAutoPick(
      snapshot({ pickDeadline: deadline }),
      [pool.find((f) => f.id === "fly-inactive")!],
      deadline,
    );
    assert.equal(inactiveOnly.action, "error");
    if (inactiveOnly.action === "error") {
      assert.equal(inactiveOnly.reason, "No eligible fighters remain for auto-pick.");
    }

    const taken = chooseAutoPick({
      fighters: pool,
      takenIds: ["fly-champ", "hw-champ", "fly-two", "fly-unranked", "fly-inactive"],
      openSlots: ["MEN_FLYWEIGHT", "MEN_HEAVYWEIGHT", "FLEX_1"],
    });
    assert.equal(taken, null);
  });

  it("rejects a second commit of a fighter already on a roster", () => {
    const draft = snapshot({ takenFighterIds: ["fly-champ"], currentPickIndex: 1, onTheClockMembershipId: "team-b", onTheClockDraftPosition: 2 });
    const result = commitEvaluatedPick(draft, {
      now: new Date("2026-09-21T20:03:00.000Z"),
      expectedIndex: 1,
      membershipId: "team-b",
      membershipDraftPosition: 2,
      fighter: pool[1],
      slot: "MEN_FLYWEIGHT",
      autoPick: false,
      requireExpired: false,
    });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.reason, "That fighter is already drafted.");
  });
});

describe("whose turn it is", () => {
  it("rejects a commissioner pick on another team's turn", () => {
    const commissioner = manualPickTurn({ userId: "olin", onTheClockUserId: "pipp" });
    assert.equal(commissioner.ok, false);
    if (!commissioner.ok) assert.equal(commissioner.reason, "It is not your turn.");
  });

  it("accepts the on-the-clock pick and still auto-picks that team", () => {
    const turn = manualPickTurn({ userId: "pipp", onTheClockUserId: "pipp" });
    assert.equal(turn.ok, true);

    const now = new Date("2026-09-21T20:03:00.000Z");
    const draft = snapshot({
      currentPickIndex: 1,
      teamCount: 2,
      onTheClockMembershipId: "pipp-team",
      onTheClockDraftPosition: 2,
      pickDeadline: new Date("2026-09-21T20:00:00.000Z"),
    });
    const manual = commitEvaluatedPick(draft, {
      now,
      expectedIndex: 1,
      membershipId: "pipp-team",
      membershipDraftPosition: 2,
      fighter: pool[1]!,
      slot: "MEN_FLYWEIGHT",
      autoPick: false,
      requireExpired: false,
    });
    assert.equal(manual.ok, true);
    if (manual.ok) assert.equal(manual.draft.currentPickIndex, 2);

    const forced = prepareAutoPick(draft, pool, now);
    assert.equal(forced.action, "pick");
    if (forced.action === "pick") {
      assert.equal(forced.membershipId, "pipp-team");
      assert.equal(forced.pickNumber, 2);
    }
  });
});

describe("timer expiry", () => {
  it("waits until the deadline, then autopicks and starts a fresh 120s clock", () => {
    assert.equal(DEFAULT_PICK_CLOCK, 120);
    const start = new Date("2026-09-21T20:00:00.000Z");
    const draft = snapshot({
      pickDeadline: new Date(start.getTime() + 120_000),
      pickClockSeconds: 120,
    });
    const early = prepareAutoPick(draft, pool, new Date(start.getTime() + 119_000));
    assert.deepEqual(early, { action: "idle" });

    const due = prepareAutoPick(draft, pool, new Date(start.getTime() + 120_000));
    assert.equal(due.action, "pick");
    if (due.action !== "pick") return;
    assert.equal(due.fighterId, "fly-champ");
    assert.equal(due.slot, "MEN_FLYWEIGHT");
    assert.equal(due.membershipId, "team-a");
    assert.equal(due.pickNumber, 1);
    assert.equal(due.nextIndex, 1);
    assert.equal(due.nextStatus, "DRAFTING");
    assert.equal(due.nextDeadline?.toISOString(), new Date(start.getTime() + 240_000).toISOString());
    assert.equal(snakeDraftPosition(due.nextIndex, draft.teamCount), 2);
  });

  it("does not autodraft a paused league", () => {
    const paused = prepareAutoPick(
      snapshot({ status: "PAUSED", pickDeadline: null }),
      pool,
      new Date("2026-09-21T21:00:00.000Z"),
    );
    assert.deepEqual(paused, { action: "idle" });
  });

  it("clears the clock when the last roster slot is filled", () => {
    const filled = [
      "MEN_BANTAMWEIGHT",
      "MEN_FEATHERWEIGHT",
      "MEN_LIGHTWEIGHT",
      "MEN_WELTERWEIGHT",
      "MEN_MIDDLEWEIGHT",
      "MEN_LIGHT_HEAVYWEIGHT",
      "MEN_HEAVYWEIGHT",
      "WOMEN_STRAWWEIGHT",
      "WOMEN_FLYWEIGHT",
      "WOMEN_BANTAMWEIGHT",
      "FLEX_1",
      "FLEX_2",
    ];
    const last = prepareAutoPick(
      snapshot({
        teamCount: 1,
        currentPickIndex: 12,
        pickDeadline: new Date("2026-09-21T20:00:00.000Z"),
        filledSlots: filled,
      }),
      pool,
      new Date("2026-09-21T20:00:00.000Z"),
    );
    assert.equal(last.action, "pick");
    if (last.action !== "pick") return;
    assert.equal(last.slot, "MEN_FLYWEIGHT");
    assert.equal(last.nextStatus, "IN_SEASON");
    assert.equal(last.nextDeadline, null);
    assert.equal(last.nextIndex, 13);
  });
});

describe("manual pick vs autopick race", () => {
  const now = new Date("2026-09-21T20:02:00.000Z");
  const manualArgs = {
    now,
    expectedIndex: 0,
    membershipId: "team-a",
    membershipDraftPosition: 1,
    fighter: pool[2],
    slot: "MEN_FLYWEIGHT",
    autoPick: false,
    requireExpired: false,
  };
  const autoFighter = pool[1];

  it("accepts both commits against a stale snapshot, so the loser must re-read", () => {
    const seen = snapshot();
    const manual = commitEvaluatedPick(seen, manualArgs);
    const auto = commitEvaluatedPick(seen, {
      ...manualArgs,
      fighter: autoFighter,
      autoPick: true,
      requireExpired: true,
    });
    assert.equal(manual.ok, true);
    assert.equal(auto.ok, true);
    assert.equal(manual.ok && auto.ok && manual.draft.currentPickIndex === auto.draft.currentPickIndex, true);
  });

  it("lets only one commit win when the second reads the row after the first", async () => {
    let draft = snapshot();
    let chain: Promise<void> = Promise.resolve();
    function commit(args: Parameters<typeof commitEvaluatedPick>[1]) {
      const run = chain.then(() => {
        const result = commitEvaluatedPick(draft, args);
        if (result.ok) draft = result.draft;
        return result;
      });
      chain = run.then(
        () => undefined,
        () => undefined,
      );
      return run;
    }

    const [manual, auto] = await Promise.all([
      commit(manualArgs),
      commit({
        ...manualArgs,
        fighter: autoFighter,
        autoPick: true,
        requireExpired: true,
      }),
    ]);
    const winners = [manual, auto].filter((result) => result.ok);
    assert.equal(winners.length, 1);
    assert.equal(draft.currentPickIndex, 1);
    assert.equal(draft.takenFighterIds.length, 1);
    const loser = [manual, auto].find((result) => !result.ok);
    assert.ok(loser && !loser.ok);
    if (loser && !loser.ok) assert.equal(loser.reason, "Pick already processed.");
  });
});
