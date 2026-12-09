import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { leagueSizeMessage, MAX_TEAMS, MIN_START_TEAMS, MIN_TEAMS, snakeDraftPosition, totalPicks } from "./draft";
import { ROSTER_SIZE } from "./slots";

describe("snake draft order", () => {
  it("walks 1..N then N..1", () => {
    const n = 4;
    const sequence = Array.from({ length: n * 2 }, (_, i) => snakeDraftPosition(i, n));
    assert.deepEqual(sequence, [1, 2, 3, 4, 4, 3, 2, 1]);
  });

  it("starts round 3 back at pick 1", () => {
    assert.equal(snakeDraftPosition(8, 4), 1);
  });

  it("fills 13 slots per team", () => {
    assert.equal(ROSTER_SIZE, 13);
    assert.equal(totalPicks(8), 104);
  });

  it("drafts 13 rounds and 26 picks with two teams", () => {
    assert.equal(MIN_TEAMS, 2);
    assert.equal(MAX_TEAMS, 12);
    assert.equal(MIN_START_TEAMS, 2);
    assert.equal(leagueSizeMessage(), "League size must be 2–12.");
    assert.equal(totalPicks(2), 26);
    const picks = Array.from({ length: totalPicks(2) }, (_, index) => snakeDraftPosition(index, 2));
    const rounds = Array.from({ length: ROSTER_SIZE }, (_, round) => picks.slice(round * 2, round * 2 + 2));
    assert.equal(rounds.length, 13);
    assert.deepEqual(rounds[0], [1, 2]);
    assert.deepEqual(rounds[1], [2, 1]);
    assert.deepEqual(rounds[12], [1, 2]);
    const onClock = [0, 0];
    for (const position of picks) onClock[position - 1] += 1;
    assert.deepEqual(onClock, [13, 13]);
  });
});
