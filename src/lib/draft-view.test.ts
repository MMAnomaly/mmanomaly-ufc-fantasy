import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { viewerTeamBoard } from "./draft-view";
import { ROSTER_SIZE } from "./slots";

const memberships = [
  {
    id: "olin-team",
    userId: "olin",
    teamName: "Olin",
    roster: [{ slot: "MEN_FLYWEIGHT", fighterName: "Ace Fly", classKey: "mens_flyweight" }],
  },
  {
    id: "pipp-team",
    userId: "pipp",
    teamName: "Pipp",
    roster: [],
  },
];

describe("viewer draft board", () => {
  it("uses the on-the-clock viewer's own empty roster", () => {
    const board = viewerTeamBoard({
      userId: "pipp",
      onTheClockUserId: "pipp",
      memberships,
    });
    assert.equal(board?.isOnTheClock, true);
    assert.equal(board?.openSlots.length, ROSTER_SIZE);
    assert.deepEqual(board?.filled, []);
    assert.equal(board?.openSlots[0], "MEN_FLYWEIGHT");
  });

  it("keeps the off-turn viewer's filled slot and remaining classes", () => {
    const board = viewerTeamBoard({
      userId: "olin",
      onTheClockUserId: "pipp",
      memberships,
    });
    assert.equal(board?.isOnTheClock, false);
    assert.equal(board?.openSlots.includes("MEN_FLYWEIGHT"), false);
    assert.equal(board?.openSlots.length, ROSTER_SIZE - 1);
    assert.deepEqual(board?.filled, [
      {
        slot: "MEN_FLYWEIGHT",
        label: "Men's Flyweight",
        fighterName: "Ace Fly",
        classKey: "mens_flyweight",
      },
    ]);
    const onClock = viewerTeamBoard({
      userId: "pipp",
      onTheClockUserId: "pipp",
      memberships,
    });
    assert.notDeepEqual(board?.openSlots, onClock?.openSlots);
  });
});
