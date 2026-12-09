import { openSlotsForTeam } from "./draft";
import { SLOT_LABELS, type RosterSlotKey } from "./slots";

export type ViewerFilledSlot = {
  slot: string;
  label: string;
  fighterName: string;
  classKey: string;
};

export type ViewerTeam = {
  membershipId: string;
  teamName: string;
  openSlots: string[];
  filled: ViewerFilledSlot[];
  isOnTheClock: boolean;
};

type RosterRow = {
  slot: string;
  fighterName: string;
  classKey: string;
};

/** The viewing user's roster board. Open slots are theirs, not the team on the clock. */
export function viewerTeamBoard(args: {
  userId: string;
  onTheClockUserId: string | null;
  memberships: { id: string; userId: string; teamName: string; roster: RosterRow[] }[];
}): ViewerTeam | null {
  const mine = args.memberships.find((team) => team.userId === args.userId);
  if (!mine) return null;
  const filled: ViewerFilledSlot[] = mine.roster.map((row) => ({
    slot: row.slot,
    label: SLOT_LABELS[row.slot as RosterSlotKey] ?? row.slot,
    fighterName: row.fighterName,
    classKey: row.classKey,
  }));
  return {
    membershipId: mine.id,
    teamName: mine.teamName,
    openSlots: openSlotsForTeam(mine.roster.map((row) => row.slot)),
    filled,
    isOnTheClock: args.onTheClockUserId === args.userId,
  };
}
