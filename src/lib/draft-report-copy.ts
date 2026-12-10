/**
 * Fact phrases for draft recaps. A paragraph is assembled from the team's
 * real facts: a thesis, one supporting fact, a projection, then the best and
 * worst picks tied back to that thesis. Each list is a pool of full lines.
 */

export type GradeBand = "A" | "B" | "C" | "D" | "F";

export const FACT_KINDS = ["champions", "top5", "strongClass", "booked", "unbooked", "biggest", "split"] as const;
export type FactKind = (typeof FACT_KINDS)[number];

export type BandPhrases = {
  headline: Record<FactKind, readonly string[]>;
  thesis: Record<FactKind, readonly string[]>;
  support: Record<FactKind, readonly string[]>;
  projection: readonly string[];
  bestValue: readonly string[];
  bestReach: readonly string[];
  worst: readonly string[];
  tieValue: readonly string[];
  tieReach: readonly string[];
  oneValue: readonly string[];
  oneReach: readonly string[];
};

const A: BandPhrases = {
  headline: {
    champions: [
      "{names} Put a Crown on {team}",
      "{team} Takes the Crown with {names}",
      "Royalty Check: {names} Land with {team}",
    ],
    top5: [
      "{names} Put {team} in the Crown Conversation",
      "{team} Takes the Crown behind {names}",
      "Royalty in the Rankings: {names} Join {team}",
    ],
    strongClass: [
      "{class} Is the Crown on {team}",
      "{team} Takes the Crown through {class}",
      "Royalty at {class} Carries {team}",
    ],
    booked: [
      "{fighter} at {event} Puts a Crown on {team}",
      "{team} Takes the Crown with {fighter} Booked",
      "Royalty Has a Date: {fighter} Is on {event}",
    ],
    unbooked: [
      "{team} Takes the Crown with Dates Still Open",
      "A Crown for {team} While Fighters Wait",
      "Royalty Check: {team} Still Has Open Contracts",
    ],
    biggest: [
      "{fighter} Puts the Crown on {team}",
      "{team} Takes the Crown around {fighter}",
      "Royalty Check: {fighter} Is the Get for {team}",
    ],
    split: [
      "A {majorityLabel} Crown for {team}",
      "{team} Takes the Crown with a {majorityLabel} Roster",
      "Royalty, Mostly {majority}: {team} Drafted That Way",
    ],
  },
  thesis: {
    champions: [
      "{team} earned {article} {grade} because {beltClause}.",
      "{article} {grade} for {team} starts with a simple fact: {beltClause}.",
      "{team} looks like {article} {grade} once you notice that {beltClause}.",
    ],
    top5: [
      "{team} earned {article} {grade} because {topClause}.",
      "The case for {article} {grade} on {team} is that {topClause}.",
      "{team} reaches {article} {grade} on the rankings sheet, where {topClause}.",
    ],
    strongClass: [
      "{team} earned {article} {grade} because {class} is where the roster's value sits.",
      "{article} {grade} for {team} comes from {class}, the division that carries the card.",
      "{team} grades out at {article} {grade} with {class} as the strongest group.",
    ],
    booked: [
      "{team} earned {article} {grade} because {fighter} is already booked for {event}.",
      "{article} {grade} for {team} has a date attached: {fighter} is on {event}.",
      "{team} looks like {article} {grade} with {fighter} walking out at {event}.",
    ],
    unbooked: [
      "{team} earned {article} {grade} even with {unbookedCount} still waiting on a contract.",
      "{article} {grade} for {team} comes with a caveat, with {unbookedCount} still waiting on a contract.",
      "{team} grades {article} {grade}, with {unbookedCount} still waiting on a contract.",
    ],
    biggest: [
      "{team} earned {article} {grade} with {fighter} as the biggest name, value rank {valueRank}.",
      "{article} {grade} for {team} leans on {fighter}, the biggest name drafted here at value rank {valueRank}.",
      "{team} reaches {article} {grade} because {fighter} was the headline get, valued at {valueRank}.",
    ],
    split: [
      "{team} earned {article} {grade} with a lopsided roster, {majorityCount} of {rosterCount} fighters being {majority}.",
      "{article} {grade} for {team} sits on a {majorityLabel} card, {majorityCount} of {rosterCount}.",
      "{team} grades {article} {grade} after drafting {majorityCount} {majority} out of {rosterCount} picks.",
    ],
  },
  support: {
    champions: [
      "On top of that, {beltClause}.",
      "The same card also has a belt: {beltClause}.",
      "Alongside the rest, {beltClause}.",
    ],
    top5: [
      "On top of that, {topClause}.",
      "The rankings back the card up, because {topClause}.",
      "From there, {topClause}.",
    ],
    strongClass: [
      "The value then clusters in {class}, which is the strongest division {team} drafted.",
      "From there, {class} is where {team} is deepest.",
      "On top of that, {team} put the best of the roster into {class}.",
    ],
    booked: [
      "There is also a real date: {fighter} is booked for {event}.",
      "The calendar already has {fighter} on {event} for {team}.",
      "From there, {fighter} gives {team} a walkout at {event}.",
    ],
    unbooked: [
      "The hole beside that is {unbookedCount} still waiting on a contract for {team}.",
      "At the same time, {team} has {unbookedCount} sitting without a bout booked.",
      "The follow-up is less tidy, with {unbookedCount} on {team} still waiting on a contract.",
    ],
    biggest: [
      "The biggest name in the haul is {fighter}, with a value rank of {valueRank}.",
      "On top of that, {fighter} is the headline get for {team}, valued at {valueRank}.",
      "From there, the board's attention goes to {fighter} at value rank {valueRank}.",
    ],
    split: [
      "The roster also leans hard: {team} drafted {majorityCount} {majority} out of {rosterCount}.",
      "On top of that, {majorityCount} of {rosterCount} fighters for {team} are {majority}.",
      "From there, this is a {majorityLabel} roster for {team}, {majorityCount} of {rosterCount}.",
    ],
  },
  projection: [
    "That is why {team} projects {projectedFinish} at {record}, and the record is a projection.",
    "So the forecast has {team} {projectedFinish} with a {record} mark, which stays a projection.",
    "The projection that follows for {team} is {projectedFinish} at {record}, and nobody has fought it yet.",
  ],
  bestValue: [
    "{bestPick} at pick {bestPickNo} was the steal for {team}, because the value board had that name at {bestValueRank}.",
    "{team} waited until pick {bestPickNo} for {bestPick}, and the value board had already put the name at {bestValueRank}.",
    "The bargain on the card is {bestPick}, taken at pick {bestPickNo} after the value board said {bestValueRank}.",
  ],
  bestReach: [
    "The best price {team} found was still a reach: {bestPick} at pick {bestPickNo}, with the value board at {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was the least costly miss for {team}, and the value board still had {bestValueRank}.",
    "Nothing {team} drafted was cheap, and the closest was {bestPick} at pick {bestPickNo} against value rank {bestValueRank}.",
  ],
  worst: [
    "The other side of that argument is {worstPick} at pick {worstPickNo}, a reach against value rank {worstValueRank}.",
    "Set next to that, {worstPick} at pick {worstPickNo} came off early, with the value board at {worstValueRank}.",
    "The pick that pulls the other way is {worstPick}, taken at {worstPickNo} when the value board said {worstValueRank}.",
  ],
  tieValue: [
    "That split is why {team} is {article} {grade}: one real bargain, and one reach that still has to be earned.",
    "Together those two picks are the argument for {article} {grade} on {team}.",
    "{team} can point at the first name and explain the second, which is what {article} {grade} means here.",
  ],
  tieReach: [
    "Neither pick was a bargain, and that price tag is part of why {team} still reads as {article} {grade}.",
    "Those two reaches are the receipt, and {article} {grade} is still the grade on {team} because the names can fight.",
    "{team} paid full price and kept the talent, which is how {article} {grade} can include two early swings.",
  ],
  oneValue: [
    "{bestPick} at pick {bestPickNo} is the whole draft for {team}, a bargain against value rank {bestValueRank}, and that is the {article} {grade}.",
    "With one swing that mattered, {team} took {bestPick} at pick {bestPickNo} when the value board said {bestValueRank}, which is the case for {article} {grade}.",
    "{team} is {article} {grade} off {bestPick} at pick {bestPickNo}, later than value rank {bestValueRank}.",
  ],
  oneReach: [
    "{bestPick} at pick {bestPickNo} is the whole draft for {team}, and it was still early against value rank {bestValueRank}.",
    "The only swing {team} has to defend is {bestPick} at pick {bestPickNo}, a reach on value rank {bestValueRank}, which fits {article} {grade}.",
    "{team} is {article} {grade} off a single reach: {bestPick} at pick {bestPickNo}, value rank {bestValueRank}.",
  ],
};

const B: BandPhrases = {
  headline: {
    champions: ["{names} Keep {team} Live", "{team} Is Live because of {names}", "{names} Make {team} a Real Roster"],
    top5: ["{names} Keep {team} in the Mix", "{team} Drafted a Live Card around {names}", "Top Five Help: {names} Join {team}"],
    strongClass: ["{class} Keeps {team} Live", "{team} Is Dangerous through {class}", "{class} Is the Engine for {team}"],
    booked: ["{fighter} at {event} Keeps {team} Live", "{team} Has a Date: {fighter} on {event}", "{fighter} Gives {team} a Real Walkout"],
    unbooked: ["{team} Is Live, with Dates Still Open", "{team} Drafted Well and Still Has Waiters", "Open Contracts Sit next to a Live {team}"],
    biggest: ["{fighter} Keeps {team} Live", "{team} Is in the Mix around {fighter}", "{fighter} Is the Get That Makes {team} Dangerous"],
    split: ["A {majorityLabel} Core Keeps {team} Live", "{team} Drafted {majority} and Stayed Live", "{team} Built a Real Card from {majorityCount} {majority}"],
  },
  thesis: {
    champions: [
      "{team} earned {article} {grade} because {beltClause}, which is a winning round and not a title.",
      "{article} {grade} for {team} is a solid card built on one fact: {beltClause}.",
      "{team} is live at {article} {grade} because {beltClause}.",
    ],
    top5: [
      "{team} earned {article} {grade} because {topClause}.",
      "The case for {article} {grade} on {team} is respectable: {topClause}.",
      "{team} lands {article} {grade} with ranked help, since {topClause}.",
    ],
    strongClass: [
      "{team} earned {article} {grade} because {class} is the strongest division on a solid roster.",
      "{article} {grade} for {team} is a winning round carried by {class}.",
      "{team} is live at {article} {grade}, and {class} is the reason the card has a spine.",
    ],
    booked: [
      "{team} earned {article} {grade} because {fighter} is already booked for {event}.",
      "{article} {grade} for {team} comes with a date: {fighter} is on {event}.",
      "{team} looks live at {article} {grade} with {fighter} walking out at {event}.",
    ],
    unbooked: [
      "{team} earned {article} {grade} even with {unbookedCount} still waiting on a contract.",
      "{article} {grade} for {team} is solid, with {unbookedCount} still waiting on a contract.",
      "{team} is {article} {grade}, with {unbookedCount} still waiting on a contract.",
    ],
    biggest: [
      "{team} earned {article} {grade} with {fighter} as the biggest name, value rank {valueRank}.",
      "{article} {grade} for {team} is a good round leaning on {fighter} at value rank {valueRank}.",
      "{team} is live at {article} {grade} because {fighter} was the headline get, valued at {valueRank}.",
    ],
    split: [
      "{team} earned {article} {grade} with {majorityCount} of {rosterCount} fighters being {majority}.",
      "{article} {grade} for {team} sits on a {majorityLabel} roster, {majorityCount} of {rosterCount}.",
      "{team} is {article} {grade} after drafting {majorityCount} {majority} out of {rosterCount} picks.",
    ],
  },
  support: {
    champions: ["On top of that, {beltClause}.", "The card also has a belt, because {beltClause}.", "Alongside the rest, {beltClause}."],
    top5: ["On top of that, {topClause}.", "The rankings help the argument, because {topClause}.", "From there, {topClause}."],
    strongClass: [
      "The value then sits in {class}, the strongest division {team} drafted.",
      "From there, {class} is where {team} is deepest.",
      "On top of that, {team} stacked the good value into {class}.",
    ],
    booked: [
      "There is also a date: {fighter} is booked for {event}.",
      "The calendar already lists {fighter} on {event} for {team}.",
      "From there, {fighter} gives {team} a walkout at {event}.",
    ],
    unbooked: [
      "The caveat is {unbookedCount} still waiting on a contract for {team}.",
      "At the same time, {team} has {unbookedCount} sitting without a bout booked.",
      "The less tidy part is {unbookedCount} on {team} still waiting on a date.",
    ],
    biggest: [
      "The biggest name in the haul is {fighter}, value rank {valueRank}.",
      "On top of that, {fighter} is the headline get for {team}, valued at {valueRank}.",
      "From there, the board notices {fighter} at value rank {valueRank}.",
    ],
    split: [
      "The roster also leans: {team} drafted {majorityCount} {majority} out of {rosterCount}.",
      "On top of that, {majorityCount} of {rosterCount} fighters for {team} are {majority}.",
      "From there, {team} built a {majorityLabel} roster, {majorityCount} of {rosterCount}.",
    ],
  },
  projection: [
    "That is why {team} projects {projectedFinish} at {record}, and the record is a projection.",
    "So the forecast has {team} {projectedFinish} with a {record} mark, which stays a projection.",
    "The projection for {team} is {projectedFinish} at {record}, and it has not been fought.",
  ],
  bestValue: [
    "{bestPick} at pick {bestPickNo} was the smart swing for {team}, since the value board had that name at {bestValueRank}.",
    "{team} found {bestPick} at pick {bestPickNo}, later than the value board's {bestValueRank}.",
    "The good price was {bestPick} at pick {bestPickNo}, against a value rank of {bestValueRank}.",
  ],
  bestReach: [
    "The best number {team} managed was still a reach: {bestPick} at pick {bestPickNo}, value board at {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was the least costly miss, and the value board still said {bestValueRank}.",
    "{team} did not find a discount, and the closest was {bestPick} at pick {bestPickNo} against value rank {bestValueRank}.",
  ],
  worst: [
    "The other side is {worstPick} at pick {worstPickNo}, a reach against value rank {worstValueRank}.",
    "Set next to that, {worstPick} at pick {worstPickNo} was early, with the value board at {worstValueRank}.",
    "The swing that costs is {worstPick} at pick {worstPickNo}, where value said {worstValueRank}.",
  ],
  tieValue: [
    "That pair is why {team} is {article} {grade}: a real find, and a reach that keeps it from being a coronation.",
    "Together they explain {article} {grade} for {team}, a good round with one miss still attached.",
    "{team} gets credit for the bargain and a question for the reach, which is {article} {grade}.",
  ],
  tieReach: [
    "Neither number was a bargain, so {team} is {article} {grade} on names rather than on price.",
    "Those reaches are the receipt, and {article} {grade} still fits {team} because the roster can fight.",
    "{team} paid up for a live card, which is how {article} {grade} can come without a discount.",
  ],
  oneValue: [
    "{bestPick} at pick {bestPickNo} is the swing {team} has, a bargain against value rank {bestValueRank}, and that supports {article} {grade}.",
    "{team} is {article} {grade} off {bestPick} at pick {bestPickNo}, later than the value board's {bestValueRank}.",
    "One pick carries the argument: {team} took {bestPick} at {bestPickNo} when value said {bestValueRank}.",
  ],
  oneReach: [
    "{bestPick} at pick {bestPickNo} is the only swing {team} has to show, and it was still early against value rank {bestValueRank}.",
    "{team} is {article} {grade} off a reach, {bestPick} at pick {bestPickNo}, value rank {bestValueRank}.",
    "The single pick to defend is {bestPick} at {bestPickNo} for {team}, ahead of value rank {bestValueRank}.",
  ],
};

const C: BandPhrases = {
  headline: {
    champions: ["{names} Keep {team} in the Middle", "{team} Lands Average Even with {names}", "{names} Hold {team} at Split-Decision Level"],
    top5: ["{names} Leave {team} in the Pack", "{team} Drafted a Middle Card around {names}", "{names} Are Not Enough to Lift {team}"],
    strongClass: ["{class} Holds {team} in the Middle", "{team} Is Average through {class}", "{class} Is the Honest Strength of {team}"],
    booked: ["{fighter} at {event} Is the Plan for {team}", "{team} Has One Date and a Middle Grade", "{fighter} on {event} Carries an Average {team}"],
    unbooked: ["{team} Sits in the Middle with Open Dates", "Average Card, Open Contracts: {team}", "{team} Drafted a Coin Flip and Some Waiters"],
    biggest: ["{fighter} Keeps {team} Respectable", "{team} Is Middle of the Pack around {fighter}", "{fighter} Is the Name on an Average {team}"],
    split: ["A {majorityLabel} Card Leaves {team} Average", "{team} Drafted {majority} and Stayed in the Pack", "{team} Stayed in the Middle with {majorityCount} {majority}"],
  },
  thesis: {
    champions: [
      "{team} landed {article} {grade} even though {beltClause}, because the rest of the card is ordinary.",
      "{article} {grade} for {team} is a split decision: {beltClause}, and the supporting cast is average.",
      "{team} is {article} {grade} with a belt in the building, since {beltClause}, and little else separates the roster.",
    ],
    top5: [
      "{team} landed {article} {grade} because {topClause}, which is useful and not decisive.",
      "The honest case for {article} {grade} on {team} is that {topClause}.",
      "{team} sits at {article} {grade} with ranked help that does not clear the field, because {topClause}.",
    ],
    strongClass: [
      "{team} landed {article} {grade} because {class} is the strongest division and the rest is ordinary.",
      "{article} {grade} for {team} is the middle, carried by {class} and not much else.",
      "{team} is {article} {grade} with {class} as the one group that looks intentional.",
    ],
    booked: [
      "{team} landed {article} {grade} because {fighter} is booked for {event} and the rest of the card is a coin flip.",
      "{article} {grade} for {team} has one concrete date: {fighter} on {event}.",
      "{team} is {article} {grade} with {fighter} walking out at {event} and an otherwise average roster.",
    ],
    unbooked: [
      "{team} landed {article} {grade} with {unbookedCount} still waiting on a contract.",
      "{article} {grade} for {team} includes a hole, with {unbookedCount} still waiting on a contract.",
      "{team} is {article} {grade}, with {unbookedCount} still waiting on a contract.",
    ],
    biggest: [
      "{team} landed {article} {grade} with {fighter} as the biggest name, value rank {valueRank}.",
      "{article} {grade} for {team} leans on {fighter} at value rank {valueRank} and not a second star.",
      "{team} is {article} {grade} because {fighter} is the headline, valued at {valueRank}, on an otherwise even card.",
    ],
    split: [
      "{team} landed {article} {grade} with {majorityCount} of {rosterCount} fighters being {majority}.",
      "{article} {grade} for {team} comes with a {majorityLabel} lean, {majorityCount} of {rosterCount}.",
      "{team} is {article} {grade} after drafting {majorityCount} {majority} out of {rosterCount}.",
    ],
  },
  support: {
    champions: ["On top of that, {beltClause}.", "There is a belt here too, because {beltClause}.", "Also on the roster, {beltClause}."],
    top5: ["On top of that, {topClause}.", "The sheet helps a little, because {topClause}.", "From there, {topClause}."],
    strongClass: [
      "The modest strength is {class}, the best division {team} drafted.",
      "From there, {class} is where {team} actually has value.",
      "On top of that, {team} is deepest in {class} and ordinary everywhere else.",
    ],
    booked: [
      "There is one date worth naming: {fighter} is booked for {event}.",
      "The calendar gives {team} {fighter} on {event}.",
      "From there, {fighter} is the walkout {team} can already point to on {event}.",
    ],
    unbooked: [
      "The soft spot is {unbookedCount} still waiting on a contract for {team}.",
      "At the same time, {team} has {unbookedCount} without a bout booked.",
      "The margin gets thinner, with {unbookedCount} on {team} still waiting on a contract.",
    ],
    biggest: [
      "The biggest name {team} actually landed is {fighter}, value rank {valueRank}.",
      "On top of that, {fighter} is the get, valued at {valueRank}.",
      "From there, {fighter} is the name people will recognize on {team}.",
    ],
    split: [
      "The roster also tilts: {team} drafted {majorityCount} {majority} out of {rosterCount}.",
      "On top of that, {majorityCount} of {rosterCount} fighters for {team} are {majority}.",
      "From there, {team} built a {majorityLabel} group, {majorityCount} of {rosterCount}.",
    ],
  },
  projection: [
    "That is why {team} projects {projectedFinish} at {record}, and the record is a projection of an ordinary season.",
    "So the forecast leaves {team} {projectedFinish} at {record}, which is a projection.",
    "The projection for {team} is {projectedFinish} with a {record} mark, and it has not been fought.",
  ],
  bestValue: [
    "The pick that keeps this from being dull is {bestPick} at pick {bestPickNo}, later than value rank {bestValueRank}.",
    "{team} did wait once: {bestPick} at pick {bestPickNo}, with the value board at {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was a real find against value rank {bestValueRank}.",
  ],
  bestReach: [
    "The kindest number was still a reach: {bestPick} at pick {bestPickNo}, value board at {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was the least costly miss for {team}, against value rank {bestValueRank}.",
    "{team} did not find a sale, and {bestPick} at pick {bestPickNo} was as close as it got, value rank {bestValueRank}.",
  ],
  worst: [
    "The pick that keeps the grade ordinary is {worstPick} at pick {worstPickNo}, early against value rank {worstValueRank}.",
    "Set next to that, {worstPick} at pick {worstPickNo} was a reach, with the value board at {worstValueRank}.",
    "The miss in the same story is {worstPick} at pick {worstPickNo}, where value said {worstValueRank}.",
  ],
  tieValue: [
    "One find and one reach are why {team} is {article} {grade} instead of a favorite or a mess.",
    "Those two picks cancel toward the middle, which is the case for {article} {grade} on {team}.",
    "{team} can claim the bargain and has to own the reach, and {article} {grade} is the result.",
  ],
  tieReach: [
    "Both prices were early, so {team} lands at {article} {grade} without a bargain to brag about.",
    "The two reaches explain {article} {grade} for {team}: fine fighters, full price.",
    "{team} drafted the middle the expensive way, which is what {article} {grade} is recording.",
  ],
  oneValue: [
    "{bestPick} at pick {bestPickNo} is the interesting swing for {team}, later than value rank {bestValueRank}, and the grade is still {article} {grade}.",
    "{team} is {article} {grade} with {bestPick} at pick {bestPickNo} as the one bargain, value rank {bestValueRank}.",
    "The single find is {bestPick} at {bestPickNo} for {team}, against value rank {bestValueRank}.",
  ],
  oneReach: [
    "{bestPick} at pick {bestPickNo} is the only number {team} has, and it was early against value rank {bestValueRank}.",
    "{team} is {article} {grade} off {bestPick} at pick {bestPickNo}, a reach on value rank {bestValueRank}.",
    "One reach is the whole draft: {bestPick} at {bestPickNo} for {team}, value rank {bestValueRank}.",
  ],
};

const D: BandPhrases = {
  headline: {
    champions: ["{names} Cannot Hide the Warning on {team}", "{team} Drafted a Warning around {names}", "{names} Are the Exception on {team}"],
    top5: ["{names} Do Not Rescue {team}", "{team} Left Value Behind despite {names}", "A Warning for {team}, Even with {names}"],
    strongClass: ["{class} Is Not Enough for {team}", "{team} Drafted Downhill outside {class}", "{class} Is the Only Lift on {team}"],
    booked: ["{fighter} at {event} Is Ahead of the Grade for {team}", "{team} Has a Date and a Warning", "{fighter} on {event} Outruns the Rest of {team}"],
    unbooked: ["{team} Drafted a Warning and Open Dates", "Too Many Waiters on {team}", "{team} Is Pointed the Wrong Way, Still Unsigned"],
    biggest: ["{fighter} Is the Lone Bright Spot for {team}", "{team} Missed around {fighter}", "{fighter} Cannot Carry the Warning on {team}"],
    split: ["A {majorityLabel} Lean and a Warning for {team}", "{team} Drafted {majority} and Still Missed", "{team} Still Missed after Drafting {majorityCount} {majority}"],
  },
  thesis: {
    champions: [
      "{team} landed {article} {grade} even though {beltClause}, because the prices around that belt were wrong.",
      "{article} {grade} for {team} is a warning with one excuse: {beltClause}.",
      "{team} is {article} {grade} despite the fact that {beltClause}.",
    ],
    top5: [
      "{team} landed {article} {grade} even with ranked help, because {topClause} and the rest of the card reached.",
      "The warning at {article} {grade} for {team} stands beside this: {topClause}.",
      "{team} is {article} {grade} although {topClause}.",
    ],
    strongClass: [
      "{team} landed {article} {grade} because the value outside {class} did not show up.",
      "{article} {grade} for {team} means {class} is the only division pulling its weight.",
      "{team} is {article} {grade}, with {class} as the strongest group on a roster that reached too often.",
    ],
    booked: [
      "{team} landed {article} {grade} even with {fighter} booked for {event}.",
      "{article} {grade} for {team} is a warning that already has one date: {fighter} on {event}.",
      "{team} is {article} {grade}, and the upcoming spot is {fighter} at {event}, not a fix for the prices.",
    ],
    unbooked: [
      "{team} landed {article} {grade} with {unbookedCount} still waiting on a contract.",
      "{article} {grade} for {team} gets thinner with {unbookedCount} still waiting on a contract.",
      "{team} is {article} {grade}, with {unbookedCount} still waiting on a contract.",
    ],
    biggest: [
      "{team} landed {article} {grade} with {fighter} as the biggest name at value rank {valueRank}, and not enough around that name.",
      "{article} {grade} for {team} has one recognizable get, {fighter}, valued at {valueRank}.",
      "{team} is {article} {grade} because the haul after {fighter} at value rank {valueRank} did not keep up.",
    ],
    split: [
      "{team} landed {article} {grade} with {majorityCount} of {rosterCount} fighters being {majority}.",
      "{article} {grade} for {team} comes with a {majorityLabel} tilt, {majorityCount} of {rosterCount}, and early prices.",
      "{team} is {article} {grade} after drafting {majorityCount} {majority} out of {rosterCount}.",
    ],
  },
  support: {
    champions: ["The exception is real, because {beltClause}.", "On top of the misses, {beltClause}.", "There is still a belt, since {beltClause}."],
    top5: ["There is ranked help, because {topClause}.", "On top of the reaches, {topClause}.", "The sheet is not empty: {topClause}."],
    strongClass: [
      "What value exists sits in {class}, the strongest division {team} drafted.",
      "From there, {class} is the group {team} did not waste.",
      "On top of the warning, {team} is deepest in {class}.",
    ],
    booked: [
      "One date is already real: {fighter} is booked for {event}.",
      "The calendar still has {fighter} on {event} for {team}.",
      "From there, {fighter} gives {team} a walkout at {event} while the prices stay a problem.",
    ],
    unbooked: [
      "It gets thinner with {unbookedCount} on {team} still waiting on a contract.",
      "At the same time, {team} has {unbookedCount} without a bout booked.",
      "The open dates matter here, with {unbookedCount} on {team} still waiting on a contract.",
    ],
    biggest: [
      "The name {team} can actually cite is {fighter}, value rank {valueRank}.",
      "On top of that, {fighter} is the get, valued at {valueRank}.",
      "From there, {fighter} is the recognizable pick on {team}.",
    ],
    split: [
      "The roster also leans {majority}: {team} drafted {majorityCount} of {rosterCount} that way.",
      "On top of the prices, {majorityCount} of {rosterCount} fighters for {team} are {majority}.",
      "From there, {team} built a {majorityLabel} group, {majorityCount} of {rosterCount}.",
    ],
  },
  projection: [
    "That is why {team} projects {projectedFinish} at {record}, and the record is a projection of a hard season.",
    "So the forecast has {team} {projectedFinish} at {record}, which is a projection, not a sentence already served.",
    "The projection for {team} is {projectedFinish} with a {record} mark, and it is leaning the wrong way.",
  ],
  bestValue: [
    "The pick that keeps this from being a disaster is {bestPick} at pick {bestPickNo}, later than value rank {bestValueRank}.",
    "{team} did find one price: {bestPick} at pick {bestPickNo}, with the value board at {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was a real bargain against value rank {bestValueRank}.",
  ],
  bestReach: [
    "The least bad number was still a reach: {bestPick} at pick {bestPickNo}, value board at {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was the smallest miss for {team}, against value rank {bestValueRank}.",
    "{team} has no bargain to point at, and {bestPick} at pick {bestPickNo} was the closest, value rank {bestValueRank}.",
  ],
  worst: [
    "The pick that makes it a warning is {worstPick} at pick {worstPickNo}, early against value rank {worstValueRank}.",
    "Set next to that, {worstPick} at pick {worstPickNo} was the expensive reach, value board at {worstValueRank}.",
    "The invoice is {worstPick} at pick {worstPickNo}, where the value board said {worstValueRank}.",
  ],
  tieValue: [
    "One bargain does not refund the reach, which is why {team} is {article} {grade}.",
    "Those two picks are the warning for {team}: a find, then {article} {grade} worth of early spending.",
    "{team} can cite the first name and still owes an explanation for the second, and the grade is {article} {grade}.",
  ],
  tieReach: [
    "Both were reaches, so {team} is {article} {grade} without a discount anywhere in the story.",
    "The two early swings are why {article} {grade} fits {team}.",
    "{team} paid retail twice, and {article} {grade} is the grade that records it.",
  ],
  oneValue: [
    "{bestPick} at pick {bestPickNo} is the save for {team}, later than value rank {bestValueRank}, and the grade is still {article} {grade}.",
    "{team} is {article} {grade} even after finding {bestPick} at pick {bestPickNo}, value rank {bestValueRank}.",
    "The one good price is {bestPick} at {bestPickNo} for {team}, against value rank {bestValueRank}.",
  ],
  oneReach: [
    "{bestPick} at pick {bestPickNo} is the swing {team} has, and it was early against value rank {bestValueRank}.",
    "{team} is {article} {grade} off {bestPick} at pick {bestPickNo}, a reach on value rank {bestValueRank}.",
    "One early pick is the draft: {bestPick} at {bestPickNo} for {team}, value rank {bestValueRank}.",
  ],
};

const F: BandPhrases = {
  headline: {
    champions: ["{names} Could Not Stop the Dive for {team}", "{team} Takes a Dive around {names}", "A Disaster, and {names} Were Not Enough"],
    top5: ["{names} Could Not Prevent a Dive for {team}", "{team} Takes a Dive despite {names}", "Disaster Class for {team}, Rankings and All"],
    strongClass: ["{class} Could Not Stop the Dive for {team}", "{team} Takes a Dive outside {class}", "A Disaster with {class} Left Standing"],
    booked: ["{fighter} at {event} Cannot Save {team} from a Dive", "{team} Has a Date and a Disaster", "A Dive for {team} before {fighter} Fights"],
    unbooked: ["{team} Takes a Dive with Dates Still Open", "A Disaster and a Waiting List for {team}", "{team} Drafted a Dive and Unsigned Fighters"],
    biggest: ["{fighter} Could Not Stop the Dive for {team}", "{team} Takes a Dive around {fighter}", "A Disaster with {fighter} as the Alibi"],
    split: ["A {majorityLabel} Dive for {team}", "{team} Takes a Dive with a {majorityLabel} Roster", "Disaster, Mostly {majority}: {team} Missed"],
  },
  thesis: {
    champions: [
      "Well, well, well, if it isn't {team}, at {article} {grade} even though {beltClause}.",
      "{team} still landed {article} {grade}, and the belt does not rewrite it: {beltClause}.",
      "{article} {grade} for {team} is a dive that happens to include a champion, because {beltClause}.",
    ],
    top5: [
      "Well, well, well, if it isn't {team}, at {article} {grade} even though {topClause}.",
      "{team} landed {article} {grade} with ranked names who could not save the prices, since {topClause}.",
      "{article} {grade} for {team} stands even with this on the sheet: {topClause}.",
    ],
    strongClass: [
      "Well, well, well, if it isn't {team}, at {article} {grade}, with {class} the only division that looks like a plan.",
      "{team} landed {article} {grade} because the roster outside {class} missed the value board.",
      "{article} {grade} for {team} leaves {class} as the strongest group on a bad card.",
    ],
    booked: [
      "Well, well, well, if it isn't {team}, at {article} {grade}, with {fighter} already booked for {event}.",
      "{team} landed {article} {grade}, and the date does not fix the draft: {fighter} is on {event}.",
      "{article} {grade} for {team} is a dive that already has a walkout, {fighter} at {event}.",
    ],
    unbooked: [
      "Well, well, well, if it isn't {team}, at {article} {grade}, with {unbookedCount} still waiting on a contract.",
      "{team} landed {article} {grade}, with {unbookedCount} still waiting on a contract.",
      "{article} {grade} for {team} comes with {unbookedCount} sitting on the sidelines.",
    ],
    biggest: [
      "Well, well, well, if it isn't {team}, at {article} {grade}, with {fighter} the biggest name at value rank {valueRank}.",
      "{team} landed {article} {grade}, and {fighter} at value rank {valueRank} is the alibi rather than the rescue.",
      "{article} {grade} for {team} is a dive that includes {fighter}, valued at {valueRank}.",
    ],
    split: [
      "Well, well, well, if it isn't {team}, at {article} {grade}, with {majorityCount} of {rosterCount} fighters being {majority}.",
      "{team} landed {article} {grade} on a {majorityLabel} roster, {majorityCount} of {rosterCount}.",
      "{article} {grade} for {team} follows a lopsided draft, {majorityCount} {majority} out of {rosterCount}.",
    ],
  },
  support: {
    champions: ["The belt is real and insufficient, because {beltClause}.", "On top of the dive, {beltClause}.", "There is a champion here, since {beltClause}."],
    top5: ["The rankings are not the problem, because {topClause}.", "On top of the misses, {topClause}.", "The sheet has names: {topClause}."],
    strongClass: [
      "Whatever value survived sits in {class}, the strongest division {team} drafted.",
      "From there, {class} is the group {team} did not completely miss.",
      "On top of the dive, {team} is least thin in {class}.",
    ],
    booked: [
      "One walkout is already booked: {fighter} for {event}.",
      "The calendar has {fighter} on {event} for {team}, which does not repair the grade.",
      "From there, {fighter} gives {team} a date at {event} and nothing else to celebrate.",
    ],
    unbooked: [
      "It is worse with {unbookedCount} on {team} still waiting on a contract.",
      "At the same time, {team} has {unbookedCount} without a bout booked.",
      "The sideline is crowded, with {unbookedCount} on {team} still waiting on a contract.",
    ],
    biggest: [
      "The name {team} will mention first is {fighter}, value rank {valueRank}.",
      "On top of that, {fighter} is the get, valued at {valueRank}, and the get was not enough.",
      "From there, {fighter} is the recognizable pick on a bad {team} card.",
    ],
    split: [
      "The roster also leans {majority}: {team} drafted {majorityCount} of {rosterCount} that way.",
      "On top of the dive, {majorityCount} of {rosterCount} fighters for {team} are {majority}.",
      "From there, {team} built a {majorityLabel} group, {majorityCount} of {rosterCount}, and still missed.",
    ],
  },
  projection: [
    "That is why {team} projects {projectedFinish} at {record}, and the record is a projection of the bottom.",
    "So the forecast has {team} {projectedFinish} at {record}, which is a projection of a long year.",
    "The projection for {team} is {projectedFinish} with a {record} mark, and it matches the draft.",
  ],
  bestValue: [
    "The one good price in the dive is {bestPick} at pick {bestPickNo}, later than value rank {bestValueRank}.",
    "{team} did steal one round: {bestPick} at pick {bestPickNo}, with the value board at {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was a bargain against value rank {bestValueRank}, and it does not rescue the night.",
  ],
  bestReach: [
    "The least bad miss was still a reach: {bestPick} at pick {bestPickNo}, value board at {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was the smallest overpay for {team}, against value rank {bestValueRank}.",
    "{team} never found a bargain, and {bestPick} at pick {bestPickNo} was the closest, value rank {bestValueRank}.",
  ],
  worst: [
    "The pick that makes the dive obvious is {worstPick} at pick {worstPickNo}, early against value rank {worstValueRank}.",
    "Set next to that, {worstPick} at pick {worstPickNo} was the expensive reach, with the value board at {worstValueRank}.",
    "The invoice on the same card is {worstPick} at pick {worstPickNo}, where value said {worstValueRank}.",
  ],
  tieValue: [
    "A bargain inside a mess is still a mess, which is why {team} is {article} {grade}.",
    "Those two picks are the dive for {team}: one find, then {article} {grade} worth of everything else.",
    "{team} can keep the first name and still owns the second, and the grade is {article} {grade}.",
  ],
  tieReach: [
    "Neither pick was a bargain, so {team} is {article} {grade} with the prices and the grade in agreement.",
    "The two reaches are the whole story, and {article} {grade} is the grade on {team}.",
    "{team} paid early all night, which is what {article} {grade} is for.",
  ],
  oneValue: [
    "{bestPick} at pick {bestPickNo} is the only bargain for {team}, later than value rank {bestValueRank}, and the grade is still {article} {grade}.",
    "{team} is {article} {grade} even after {bestPick} at pick {bestPickNo}, value rank {bestValueRank}.",
    "One good price does not change the dive: {bestPick} at {bestPickNo} for {team}, against value rank {bestValueRank}.",
  ],
  oneReach: [
    "{bestPick} at pick {bestPickNo} is the draft {team} has, and it was early against value rank {bestValueRank}.",
    "{team} is {article} {grade} off {bestPick} at pick {bestPickNo}, a reach on value rank {bestValueRank}.",
    "The only swing was early: {bestPick} at {bestPickNo} for {team}, value rank {bestValueRank}.",
  ],
};

export const PHRASES: Record<GradeBand, BandPhrases> = { A, B, C, D, F };

export function allFactTemplates(): { id: string; text: string }[] {
  const rows: { id: string; text: string }[] = [];
  for (const band of Object.keys(PHRASES) as GradeBand[]) {
    const pack = PHRASES[band];
    for (const kind of FACT_KINDS) {
      pack.headline[kind].forEach((text, index) => rows.push({ id: `${band}:headline:${kind}:${index}`, text }));
      pack.thesis[kind].forEach((text, index) => rows.push({ id: `${band}:thesis:${kind}:${index}`, text }));
      pack.support[kind].forEach((text, index) => rows.push({ id: `${band}:support:${kind}:${index}`, text }));
    }
    for (const slot of ["projection", "bestValue", "bestReach", "worst", "tieValue", "tieReach", "oneValue", "oneReach"] as const) {
      pack[slot].forEach((text, index) => rows.push({ id: `${band}:${slot}:${index}`, text }));
    }
  }
  return rows;
}
