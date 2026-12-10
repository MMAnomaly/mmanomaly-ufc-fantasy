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
  tieBoth: readonly string[];
  oneValue: readonly string[];
  oneReach: readonly string[];
};

const A: BandPhrases = {
  headline: {
    champions: [
    "{team} Takes the Crown behind {leadName}",
    "A Crown, and {leadName} Is Why",
    "Royalty Check: {leadName} Leads {team}",
  ],
    top5: [
    "{leadName} Puts {team} near the Crown",
    "{team} Takes the Crown with {leadName} Ranked",
    "Royalty in the Top Five, Starting with {leadName}",
  ],
    strongClass: [
    "{team} Takes the Crown in {class}",
    "{class} Is the Crown for This Draft",
    "Royalty at {class}",
  ],
    booked: [
    "{team} Takes the Crown, {fighter} Already Booked",
    "A Crown with a Date: {fighter}",
    "Royalty Has a Fight: {fighter}",
  ],
    unbooked: [
    "{team} Takes the Crown with Dates Still Open",
    "A Crown, and a Few Fighters Still Waiting",
    "Royalty Check, Contracts Still Out",
  ],
    biggest: [
    "{fighter} Puts a Crown on This Draft",
    "{team} Takes the Crown around {fighter}",
    "Royalty Check: {fighter} Was the Get",
  ],
    split: [
    "{team} Takes a {majorityLabel} Crown",
    "A Crown Built Mostly of {majority}",
    "Royalty, and a {majorityLabel} Roster",
  ],
  },
  thesis: {
    champions: [
    "{team} got {article} {grade} because {beltClause}.",
    "{team} got {article} {grade}. {beltClause}.",
    "{article} {grade}. {beltClause}, and the rest of the card keeps up.",
  ],
    top5: [
    "{team} got {article} {grade} because {topClause}.",
    "{article} {grade} for a ranked core. {topClause}.",
    "{topClause}. That's a real reason for {article} {grade}.",
  ],
    strongClass: [
    "{team} got {article} {grade} because {class} is where the value sits.",
    "{class} carries this roster. That's the {article} {grade}.",
    "{article} {grade}, and {class} is the division doing the heavy lifting.",
  ],
    booked: [
    "{team} got {article} {grade}, and {fighter} is already booked for {event}.",
    "{fighter} has a date at {event}. That's a big piece of the {article} {grade}.",
    "{article} {grade}. {fighter} walks out at {event}, so this isn't just a paper roster.",
  ],
    unbooked: [
    "{team} got {article} {grade} even with {unbookedClause}.",
    "{article} {grade}, though {unbookedClause}.",
    "{unbookedClause}. The grade is still {article} {grade}.",
  ],
    biggest: [
    "{team} got {article} {grade} with {fighter} as the biggest name they landed, value rank {valueRank}.",
    "{fighter} was the get, value rank {valueRank}. That's the spine of the {article} {grade}.",
    "{article} {grade}, built around {fighter} at value rank {valueRank}.",
  ],
    split: [
    "{team} got {article} {grade} on a lopsided roster: {majorityCount} of their {rosterCount} picks are {majority}.",
    "They used {majorityCount} of {rosterCount} picks on {majority}, so the {thinSide} side is thin. The grade is still {article} {grade}.",
    "{article} {grade}, with {majorityCount} {majority} out of {rosterCount} picks.",
  ],
  },
  support: {
    champions: [
    "Also, {beltClause}.",
    "{beltClause}, which is not a small detail.",
    "And {beltClause}.",
  ],
    top5: [
    "{topClause}.",
    "Also, {topClause}.",
    "{topClause}, which helps.",
  ],
    strongClass: [
    "{class} is the strongest group they drafted.",
    "The value clusters in {class}.",
    "Look at {class}, the division where this roster is deepest.",
  ],
    booked: [
    "{fighter} is already booked for {event}, so the points can start early.",
    "{fighter} is on {event}, which puts a date on the card.",
    "{fighter} walks out at {event}.",
  ],
    unbooked: [
    "Meanwhile, {unbookedClause}.",
    "{unbookedClause}.",
    "The quiet problem: {unbookedClause}.",
  ],
    biggest: [
    "{fighter} is the biggest name in the haul, value rank {valueRank}.",
    "The headline get is {fighter}, valued at {valueRank}.",
    "{fighter} is who the board will remember, at value rank {valueRank}.",
  ],
    split: [
    "They used {majorityCount} of {rosterCount} picks on {majority}, so the {thinSide} side is thin.",
    "It's a {majorityLabel} roster, {majorityCount} of {rosterCount}.",
    "Here's the split: {majorityCount} of their {rosterCount} picks are {majority}, so the {thinSide} side is thin.",
  ],
  },
  projection: [
    "They project {projectedFinish} at {record} (projected).",
    "Pencil them in {projectedFinish}, {record} (projected).",
    "Call it {projectedFinish}, {record} (projected).",
  ],
  bestValue: [
    "They waited until pick {bestPickNo} for {bestPick}. The board had that name at {bestValueRank}.",
    "{bestPick} was still there at pick {bestPickNo}, later than value rank {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was a good price, later than value rank {bestValueRank}.",
  ],
  bestReach: [
    "Even {bestPick} was early, at pick {bestPickNo}, with the board at {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was the smallest reach. Value rank was {bestValueRank}.",
    "No bargain on {bestPick}. Pick {bestPickNo} was still ahead of value rank {bestValueRank}.",
  ],
  worst: [
    "{worstPick} came off at pick {worstPickNo}, early for a name the board had at {worstValueRank}.",
    "{worstPick} came off at pick {worstPickNo}. The board had that name at {worstValueRank}.",
    "{worstPick} at {worstPickNo} was the reach. The board said {worstValueRank}.",
  ],
  tieValue: [
    "One early reach, {worstPick}, didn't hurt.",
    "Picking {worstPick} that early didn't cost them the grade.",
    "That reach on {worstPick} is a smudge, not the story.",
  ],
  tieReach: [
    "Even {bestPick} was early, and {worstPick} was worse.",
    "The best price was still a reach. {worstPick} was the expensive one.",
    "{bestPick} was the small miss. {worstPick} was the big one.",
  ],
  tieBoth: [
    "Both prices landed on the right side of the board.",
    "{bestPick} and {worstPick} both came later than the value board.",
    "They didn't reach on either one.",
  ],
  oneValue: [
    "{bestPick} at pick {bestPickNo} was the draft, later than value rank {bestValueRank}.",
    "One swing, and it was a good price: {bestPick} at {bestPickNo}, value rank {bestValueRank}.",
    "They got {bestPick} at {bestPickNo}. The board had {bestValueRank}.",
  ],
  oneReach: [
    "{bestPick} at pick {bestPickNo} was the whole draft, and it was still early. Value rank {bestValueRank}.",
    "One pick to defend, and it's a reach: {bestPick} at {bestPickNo}, value rank {bestValueRank}.",
    "{bestPick} came off at {bestPickNo}, ahead of value rank {bestValueRank}.",
  ],
};

const B: BandPhrases = {
  headline: {
    champions: [
    "{leadName} Keeps {team} Live",
    "{team} Is Live behind {leadName}",
    "{leadName} Makes This a Real Roster",
  ],
    top5: [
    "{leadName} Keeps {team} in the Mix",
    "{team} Drafted a Live Card around {leadName}",
    "Top-Five Help, Starting with {leadName}",
  ],
    strongClass: [
    "{class} Keeps {team} Live",
    "{team} Is Dangerous in {class}",
    "{class} Is the Engine",
  ],
    booked: [
    "{fighter} at {event} Keeps {team} Live",
    "{team} Has a Date: {fighter}",
    "{fighter} Gives Them a Real Walkout",
  ],
    unbooked: [
    "{team} Is Live, Dates Still Open",
    "A Live Card, and Some Fighters Waiting",
    "{team} Drafted Well and Still Has Waiters",
  ],
    biggest: [
    "{fighter} Keeps {team} Live",
    "{team} Is in the Mix around {fighter}",
    "{fighter} Is the Get",
  ],
    split: [
    "A {majorityLabel} Core Keeps {team} Live",
    "{team} Drafted {majority} and Stayed Live",
    "Mostly {majority}, and Still a Live Card",
  ],
  },
  thesis: {
    champions: [
    "{team} earned {article} {grade}, a winning round and not a title, because {beltClause}.",
    "{article} {grade}. Solid, not a coronation. {beltClause}.",
    "{beltClause}. That's enough for {article} {grade}, not a belt of their own.",
  ],
    top5: [
    "{team} got {article} {grade} because {topClause}.",
    "{article} {grade} for a ranked core. {topClause}.",
    "{topClause}. That's a real reason for {article} {grade}.",
  ],
    strongClass: [
    "{team} got {article} {grade} because {class} is where the value sits.",
    "{class} carries this roster. That's the {article} {grade}.",
    "{article} {grade}, and {class} is the division doing the heavy lifting.",
  ],
    booked: [
    "{team} got {article} {grade}, and {fighter} is already booked for {event}.",
    "{fighter} has a date at {event}. That's a big piece of the {article} {grade}.",
    "{article} {grade}. {fighter} walks out at {event}, so this isn't just a paper roster.",
  ],
    unbooked: [
    "{team} got {article} {grade} even with {unbookedClause}.",
    "{article} {grade}, though {unbookedClause}.",
    "{unbookedClause}. The grade is still {article} {grade}.",
  ],
    biggest: [
    "{team} got {article} {grade} with {fighter} as the biggest name they landed, value rank {valueRank}.",
    "{fighter} was the get, value rank {valueRank}. That's the spine of the {article} {grade}.",
    "{article} {grade}, built around {fighter} at value rank {valueRank}.",
  ],
    split: [
    "{team} got {article} {grade} on a lopsided roster: {majorityCount} of their {rosterCount} picks are {majority}.",
    "They used {majorityCount} of {rosterCount} picks on {majority}, so the {thinSide} side is thin. The grade is still {article} {grade}.",
    "{article} {grade}, with {majorityCount} {majority} out of {rosterCount} picks.",
  ],
  },
  support: {
    champions: [
    "Also, {beltClause}.",
    "{beltClause}, which is not a small detail.",
    "And {beltClause}.",
  ],
    top5: [
    "{topClause}.",
    "Also, {topClause}.",
    "{topClause}, which helps.",
  ],
    strongClass: [
    "{class} is the strongest group they drafted.",
    "The value clusters in {class}.",
    "Look at {class}, the division where this roster is deepest.",
  ],
    booked: [
    "{fighter} is already booked for {event}, so the points can start early.",
    "{fighter} is on {event}, which puts a date on the card.",
    "{fighter} walks out at {event}.",
  ],
    unbooked: [
    "Meanwhile, {unbookedClause}.",
    "{unbookedClause}.",
    "The quiet problem: {unbookedClause}.",
  ],
    biggest: [
    "{fighter} is the biggest name in the haul, value rank {valueRank}.",
    "The headline get is {fighter}, valued at {valueRank}.",
    "{fighter} is who the board will remember, at value rank {valueRank}.",
  ],
    split: [
    "They used {majorityCount} of {rosterCount} picks on {majority}, so the {thinSide} side is thin.",
    "It's a {majorityLabel} roster, {majorityCount} of {rosterCount}.",
    "Here's the split: {majorityCount} of their {rosterCount} picks are {majority}, so the {thinSide} side is thin.",
  ],
  },
  projection: [
    "They project {projectedFinish} at {record} (projected).",
    "Pencil them in {projectedFinish}, {record} (projected).",
    "Call it {projectedFinish}, {record} (projected).",
  ],
  bestValue: [
    "They waited until pick {bestPickNo} for {bestPick}. The board had that name at {bestValueRank}.",
    "{bestPick} was still there at pick {bestPickNo}, later than value rank {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was a good price, later than value rank {bestValueRank}.",
  ],
  bestReach: [
    "Even {bestPick} was early, at pick {bestPickNo}, with the board at {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was the smallest reach. Value rank was {bestValueRank}.",
    "No bargain on {bestPick}. Pick {bestPickNo} was still ahead of value rank {bestValueRank}.",
  ],
  worst: [
    "{worstPick} came off at pick {worstPickNo}, early for a name the board had at {worstValueRank}.",
    "{worstPick} came off at pick {worstPickNo}. The board had that name at {worstValueRank}.",
    "{worstPick} at {worstPickNo} was the reach. The board said {worstValueRank}.",
  ],
  tieValue: [
    "The reach on {worstPick} keeps this short of a title. It doesn't wreck the card.",
    "{worstPick} was early. The rest of the price was fine.",
    "One miss, {worstPick}. Still a good round.",
  ],
  tieReach: [
    "They paid retail. {bestPick} was the smaller bill, {worstPick} the larger.",
    "No discount here. {worstPick} was the one that stings.",
    "{bestPick} was early, and {worstPick} was earlier. The names can still fight.",
  ],
  tieBoth: [
    "Both prices were fair, which is why this is a good round and not a miracle.",
    "{bestPick} and {worstPick} both beat the board.",
    "They didn't have to reach for either.",
  ],
  oneValue: [
    "{bestPick} at pick {bestPickNo} was the draft, later than value rank {bestValueRank}.",
    "One swing, and it was a good price: {bestPick} at {bestPickNo}, value rank {bestValueRank}.",
    "They got {bestPick} at {bestPickNo}. The board had {bestValueRank}.",
  ],
  oneReach: [
    "{bestPick} at pick {bestPickNo} was the whole draft, and it was still early. Value rank {bestValueRank}.",
    "One pick to defend, and it's a reach: {bestPick} at {bestPickNo}, value rank {bestValueRank}.",
    "{bestPick} came off at {bestPickNo}, ahead of value rank {bestValueRank}.",
  ],
};

const C: BandPhrases = {
  headline: {
    champions: [
    "{leadName} Keeps {team} in the Middle",
    "{team} Stays Average, Even with {leadName}",
    "{leadName} Holds {team} at a Split Decision",
  ],
    top5: [
    "{leadName} Leaves {team} in the Pack",
    "{team} Drafted a Middle Card around {leadName}",
    "{leadName} Is Not Enough to Lift {team}",
  ],
    strongClass: [
    "{class} Holds {team} in the Middle",
    "{team} Is Average outside {class}",
    "{class} Is the Honest Strength",
  ],
    booked: [
    "{fighter} at {event} Is the Plan",
    "{team} Has One Date and a Middle Grade",
    "{fighter} Carries an Average Roster",
  ],
    unbooked: [
    "{team} Sits in the Middle with Open Dates",
    "An Average Card, and Open Contracts",
    "{team} Drafted a Coin Flip",
  ],
    biggest: [
    "{fighter} Keeps {team} Respectable",
    "{team} Is Middle of the Pack around {fighter}",
    "{fighter} Is the Name on an Average Card",
  ],
    split: [
    "A {majorityLabel} Card Leaves {team} Average",
    "{team} Drafted {majority} and Stayed in the Pack",
    "Mostly {majority}, Still the Middle",
  ],
  },
  thesis: {
    champions: [
    "{team} landed {article} {grade} even though {beltClause}. The rest is ordinary.",
    "{article} {grade}. {beltClause}, and the supporting cast is average.",
    "{beltClause}. It isn't enough to drag the whole roster out of the middle.",
  ],
    top5: [
    "{team} sits at {article} {grade}. {topClause}, but that's not enough to clear the field.",
    "{article} {grade}. {topClause}. Useful, not decisive.",
    "{topClause}. The rest of the card is a coin flip, so this is {article} {grade}.",
  ],
    strongClass: [
    "{team} got {article} {grade} because {class} is where the value sits.",
    "{class} carries this roster. That's the {article} {grade}.",
    "{article} {grade}, and {class} is the division doing the heavy lifting.",
  ],
    booked: [
    "{team} got {article} {grade}, and {fighter} is already booked for {event}.",
    "{fighter} has a date at {event}. That's a big piece of the {article} {grade}.",
    "{article} {grade}. {fighter} walks out at {event}, so this isn't just a paper roster.",
  ],
    unbooked: [
    "{team} got {article} {grade} even with {unbookedClause}.",
    "{article} {grade}, though {unbookedClause}.",
    "{unbookedClause}. The grade is still {article} {grade}.",
  ],
    biggest: [
    "{team} got {article} {grade} with {fighter} as the biggest name they landed, value rank {valueRank}.",
    "{fighter} was the get, value rank {valueRank}. That's the spine of the {article} {grade}.",
    "{article} {grade}, built around {fighter} at value rank {valueRank}.",
  ],
    split: [
    "{team} got {article} {grade} on a lopsided roster: {majorityCount} of their {rosterCount} picks are {majority}.",
    "They used {majorityCount} of {rosterCount} picks on {majority}, so the {thinSide} side is thin. The grade is still {article} {grade}.",
    "{article} {grade}, with {majorityCount} {majority} out of {rosterCount} picks.",
  ],
  },
  support: {
    champions: [
    "Also, {beltClause}.",
    "{beltClause}, which is not a small detail.",
    "And {beltClause}.",
  ],
    top5: [
    "{topClause}.",
    "Also, {topClause}.",
    "{topClause}, which helps.",
  ],
    strongClass: [
    "{class} is the strongest group they drafted.",
    "The value clusters in {class}.",
    "Look at {class}, the division where this roster is deepest.",
  ],
    booked: [
    "{fighter} is already booked for {event}, so the points can start early.",
    "{fighter} is on {event}, which puts a date on the card.",
    "{fighter} walks out at {event}.",
  ],
    unbooked: [
    "Meanwhile, {unbookedClause}.",
    "{unbookedClause}.",
    "The quiet problem: {unbookedClause}.",
  ],
    biggest: [
    "{fighter} is the biggest name in the haul, value rank {valueRank}.",
    "The headline get is {fighter}, valued at {valueRank}.",
    "{fighter} is who the board will remember, at value rank {valueRank}.",
  ],
    split: [
    "They used {majorityCount} of {rosterCount} picks on {majority}, so the {thinSide} side is thin.",
    "It's a {majorityLabel} roster, {majorityCount} of {rosterCount}.",
    "Here's the split: {majorityCount} of their {rosterCount} picks are {majority}, so the {thinSide} side is thin.",
  ],
  },
  projection: [
    "They project {projectedFinish} at {record} (projected).",
    "Pencil them in {projectedFinish}, {record} (projected).",
    "Call it {projectedFinish}, {record} (projected).",
  ],
  bestValue: [
    "They waited until pick {bestPickNo} for {bestPick}. The board had that name at {bestValueRank}.",
    "{bestPick} was still there at pick {bestPickNo}, later than value rank {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was a good price, later than value rank {bestValueRank}.",
  ],
  bestReach: [
    "Even {bestPick} was early, at pick {bestPickNo}, with the board at {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was the smallest reach. Value rank was {bestValueRank}.",
    "No bargain on {bestPick}. Pick {bestPickNo} was still ahead of value rank {bestValueRank}.",
  ],
  worst: [
    "{worstPick} came off at pick {worstPickNo}, early for a name the board had at {worstValueRank}.",
    "{worstPick} came off at pick {worstPickNo}. The board had that name at {worstValueRank}.",
    "{worstPick} at {worstPickNo} was the reach. The board said {worstValueRank}.",
  ],
  tieValue: [
    "One find, one reach. That's a C.",
    "{bestPick} was the good price. {worstPick} pulls it back to average.",
    "They cancel each other out: {bestPick} was late, and {worstPick} was early.",
  ],
  tieReach: [
    "Both prices were early. That's how you draft the middle the expensive way.",
    "{bestPick} was the smaller reach. {worstPick} was not.",
    "No bargain to brag about between {bestPick} and {worstPick}.",
  ],
  tieBoth: [
    "The prices were fine. The roster around them is ordinary.",
    "{bestPick} and {worstPick} both beat the board, and the grade is still the middle.",
    "Good prices, average roster.",
  ],
  oneValue: [
    "{bestPick} at pick {bestPickNo} was the draft, later than value rank {bestValueRank}.",
    "One swing, and it was a good price: {bestPick} at {bestPickNo}, value rank {bestValueRank}.",
    "They got {bestPick} at {bestPickNo}. The board had {bestValueRank}.",
  ],
  oneReach: [
    "{bestPick} at pick {bestPickNo} was the whole draft, and it was still early. Value rank {bestValueRank}.",
    "One pick to defend, and it's a reach: {bestPick} at {bestPickNo}, value rank {bestValueRank}.",
    "{bestPick} came off at {bestPickNo}, ahead of value rank {bestValueRank}.",
  ],
};

const D: BandPhrases = {
  headline: {
    champions: [
    "{leadName} Cannot Hide the Warning",
    "{team} Drafted a Warning around {leadName}",
    "{leadName} Is the Exception",
  ],
    top5: [
    "{leadName} Does Not Rescue {team}",
    "{leadName} Leaves {team} with a Warning",
    "{team} Left Value on the Table",
  ],
    strongClass: [
    "{class} Is Not Enough to Save {team}",
    "{team} Drafted Downhill outside {class}",
    "{class} Is the Only Lift",
  ],
    booked: [
    "{fighter} at {event} Is Ahead of the Grade",
    "{team} Has a Date and a Warning",
    "{fighter} Outruns the Rest of the Card",
  ],
    unbooked: [
    "{team} Drafted a Warning, Dates Still Open",
    "Too Many Fighters Still Waiting",
    "{team} Is Pointed the Wrong Way",
  ],
    biggest: [
    "{fighter} Is the Lone Bright Spot",
    "{team} Missed around {fighter}",
    "{fighter} Cannot Carry the Warning",
  ],
    split: [
    "A {majorityLabel} Lean, and a Warning",
    "{team} Drafted {majority} and Still Missed",
    "{team} Still Missed after Loading Up on {majority}",
  ],
  },
  thesis: {
    champions: [
    "{team} is {article} {grade} even though {beltClause}.",
    "{article} {grade} is a warning. {beltClause}, and the prices around that were wrong.",
    "{beltClause}. The rest of the draft did not cooperate.",
  ],
    top5: [
    "{team} is {article} {grade} although {topClause}.",
    "{article} {grade}. {topClause}, and the prices around that name were wrong.",
    "{topClause}. It doesn't cover the reaches.",
  ],
    strongClass: [
    "{team} got {article} {grade} because {class} is where the value sits.",
    "{class} carries this roster. That's the {article} {grade}.",
    "{article} {grade}, and {class} is the division doing the heavy lifting.",
  ],
    booked: [
    "{team} got {article} {grade}, and {fighter} is already booked for {event}.",
    "{fighter} has a date at {event}. That's a big piece of the {article} {grade}.",
    "{article} {grade}. {fighter} walks out at {event}, so this isn't just a paper roster.",
  ],
    unbooked: [
    "{team} got {article} {grade} even with {unbookedClause}.",
    "{article} {grade}, though {unbookedClause}.",
    "{unbookedClause}. The grade is still {article} {grade}.",
  ],
    biggest: [
    "{team} got {article} {grade} with {fighter} as the biggest name they landed, value rank {valueRank}.",
    "{fighter} was the get, value rank {valueRank}. That's the spine of the {article} {grade}.",
    "{article} {grade}, built around {fighter} at value rank {valueRank}.",
  ],
    split: [
    "{team} got {article} {grade} on a lopsided roster: {majorityCount} of their {rosterCount} picks are {majority}.",
    "They used {majorityCount} of {rosterCount} picks on {majority}, so the {thinSide} side is thin. The grade is still {article} {grade}.",
    "{article} {grade}, with {majorityCount} {majority} out of {rosterCount} picks.",
  ],
  },
  support: {
    champions: [
    "Also, {beltClause}.",
    "{beltClause}, which is not a small detail.",
    "And {beltClause}.",
  ],
    top5: [
    "{topClause}.",
    "Also, {topClause}.",
    "{topClause}, which helps.",
  ],
    strongClass: [
    "{class} is the strongest group they drafted.",
    "The value clusters in {class}.",
    "Look at {class}, the division where this roster is deepest.",
  ],
    booked: [
    "{fighter} is already booked for {event}, so the points can start early.",
    "{fighter} is on {event}, which puts a date on the card.",
    "{fighter} walks out at {event}.",
  ],
    unbooked: [
    "Meanwhile, {unbookedClause}.",
    "{unbookedClause}.",
    "The quiet problem: {unbookedClause}.",
  ],
    biggest: [
    "{fighter} is the biggest name in the haul, value rank {valueRank}.",
    "The headline get is {fighter}, valued at {valueRank}.",
    "{fighter} is who the board will remember, at value rank {valueRank}.",
  ],
    split: [
    "They used {majorityCount} of {rosterCount} picks on {majority}, so the {thinSide} side is thin.",
    "It's a {majorityLabel} roster, {majorityCount} of {rosterCount}.",
    "Here's the split: {majorityCount} of their {rosterCount} picks are {majority}, so the {thinSide} side is thin.",
  ],
  },
  projection: [
    "They project {projectedFinish} at {record} (projected).",
    "Pencil them in {projectedFinish}, {record} (projected).",
    "Call it {projectedFinish}, {record} (projected).",
  ],
  bestValue: [
    "They waited until pick {bestPickNo} for {bestPick}. The board had that name at {bestValueRank}.",
    "{bestPick} was still there at pick {bestPickNo}, later than value rank {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was a good price, later than value rank {bestValueRank}.",
  ],
  bestReach: [
    "Even {bestPick} was early, at pick {bestPickNo}, with the board at {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was the smallest reach. Value rank was {bestValueRank}.",
    "No bargain on {bestPick}. Pick {bestPickNo} was still ahead of value rank {bestValueRank}.",
  ],
  worst: [
    "{worstPick} came off at pick {worstPickNo}, early for a name the board had at {worstValueRank}.",
    "{worstPick} came off at pick {worstPickNo}. The board had that name at {worstValueRank}.",
    "{worstPick} at {worstPickNo} was the reach. The board said {worstValueRank}.",
  ],
  tieValue: [
    "One bargain doesn't refund {worstPick}.",
    "{bestPick} was the save. {worstPick} is the warning.",
    "{bestPick} was the bargain. {worstPick} is the pick that still needs an explanation.",
  ],
  tieReach: [
    "Both were reaches. That's the warning.",
    "{bestPick} was the small one. {worstPick} is the invoice.",
    "No discount anywhere in this pair.",
  ],
  tieBoth: [
    "The prices on these two were fine. The rest of the roster is why it's a warning.",
    "{bestPick} and {worstPick} beat the board. The grade is about everything else.",
    "Don't let two fair prices rewrite the night.",
  ],
  oneValue: [
    "{bestPick} at pick {bestPickNo} was the draft, later than value rank {bestValueRank}.",
    "One swing, and it was a good price: {bestPick} at {bestPickNo}, value rank {bestValueRank}.",
    "They got {bestPick} at {bestPickNo}. The board had {bestValueRank}.",
  ],
  oneReach: [
    "{bestPick} at pick {bestPickNo} was the whole draft, and it was still early. Value rank {bestValueRank}.",
    "One pick to defend, and it's a reach: {bestPick} at {bestPickNo}, value rank {bestValueRank}.",
    "{bestPick} came off at {bestPickNo}, ahead of value rank {bestValueRank}.",
  ],
};

const F: BandPhrases = {
  headline: {
    champions: [
    "{leadName} Could Not Stop the Dive",
    "{team} Takes a Dive around {leadName}",
    "A Disaster, and {leadName} Was Not Enough",
  ],
    top5: [
    "{leadName} Could Not Prevent a Dive",
    "{team} Takes a Dive despite {leadName}",
    "Disaster Class, Even with {leadName}",
  ],
    strongClass: [
    "{class} Could Not Stop the Dive",
    "{team} Takes a Dive outside {class}",
    "A Disaster, {class} Left Standing",
  ],
    booked: [
    "{fighter} at {event} Cannot Save the Dive",
    "{team} Has a Date and a Disaster",
    "A Dive before {fighter} Even Fights",
  ],
    unbooked: [
    "{team} Takes a Dive with Dates Still Open",
    "A Disaster, and a Waiting List",
    "{team} Drafted a Dive",
  ],
    biggest: [
    "{fighter} Could Not Stop the Dive",
    "{team} Takes a Dive around {fighter}",
    "A Disaster, {fighter} as the Alibi",
  ],
    split: [
    "{team} Takes a {majorityLabel} Dive",
    "{team} Takes a Dive on a {majorityLabel} Roster",
    "Disaster, Mostly {majority}",
  ],
  },
  thesis: {
    champions: [
    "Well, well, well, if it isn't {team}, at {article} {grade}. {beltClause}, and it wasn't enough.",
    "{team} landed {article} {grade}. {beltClause}. The rest of the draft missed.",
    "{article} {grade}. {beltClause}, which is the one part that looks intentional.",
  ],
    top5: [
    "{team} landed {article} {grade}. {topClause}, but that's where the good news stops.",
    "Well, well, well, if it isn't {team}, at {article} {grade}. {topClause}.",
    "{topClause}. Then the prices fell apart, and this is {article} {grade}.",
  ],
    strongClass: [
    "Well, well, well, if it isn't {team}, at {article} {grade}. {class} is the only group that looks like a plan.",
    "{team} landed {article} {grade}. Outside {class}, the value board won.",
    "{article} {grade}, and {class} is what's left of the plan.",
  ],
    booked: [
    "Well, well, well, if it isn't {team}, at {article} {grade}. {fighter} is already booked for {event}, and the grade doesn't care.",
    "{team} landed {article} {grade}. {fighter} has a date at {event}. That doesn't fix the draft.",
    "{article} {grade}. {fighter} walks out at {event} anyway.",
  ],
    unbooked: [
    "Well, well, well, if it isn't {team}, at {article} {grade}. {unbookedClause}.",
    "{team} landed {article} {grade}, and {unbookedClause}.",
    "{article} {grade}. {unbookedClause}.",
  ],
    biggest: [
    "Well, well, well, if it isn't {team}, at {article} {grade}. {fighter} is the biggest name, value rank {valueRank}, and still not a rescue.",
    "{team} landed {article} {grade}. {fighter} at value rank {valueRank} is the alibi.",
    "{article} {grade}, with {fighter} along for the ride at value rank {valueRank}.",
  ],
    split: [
    "Well, well, well, if it isn't {team}, at {article} {grade}. {majorityCount} of their {rosterCount} picks are {majority}.",
    "{team} landed {article} {grade} on a {majorityLabel} roster, {majorityCount} of {rosterCount}.",
    "{article} {grade}. {majorityCount} {majority} out of {rosterCount} picks, and the prices were still wrong.",
  ],
  },
  support: {
    champions: [
    "Also, {beltClause}.",
    "{beltClause}, which is not a small detail.",
    "And {beltClause}.",
  ],
    top5: [
    "{topClause}.",
    "Also, {topClause}.",
    "{topClause}, which helps.",
  ],
    strongClass: [
    "{class} is the strongest group they drafted.",
    "The value clusters in {class}.",
    "Look at {class}, the division where this roster is deepest.",
  ],
    booked: [
    "{fighter} is already booked for {event}. The points can start. The grade won't.",
    "{fighter} is on {event}. That's a date, not a pardon.",
    "One walkout is real: {fighter} at {event}.",
  ],
    unbooked: [
    "Meanwhile, {unbookedClause}.",
    "{unbookedClause}.",
    "The quiet problem: {unbookedClause}.",
  ],
    biggest: [
    "{fighter} is the biggest name in the haul, value rank {valueRank}.",
    "The headline get is {fighter}, valued at {valueRank}.",
    "{fighter} is who the board will remember, at value rank {valueRank}.",
  ],
    split: [
    "They used {majorityCount} of {rosterCount} picks on {majority}, so the {thinSide} side is thin.",
    "It's a {majorityLabel} roster, {majorityCount} of {rosterCount}.",
    "Here's the split: {majorityCount} of their {rosterCount} picks are {majority}, so the {thinSide} side is thin.",
  ],
  },
  projection: [
    "They project {projectedFinish} at {record} (projected).",
    "The bottom of the board: {projectedFinish}, {record} (projected).",
    "Call it {projectedFinish}, {record} (projected). It fits.",
  ],
  bestValue: [
    "They waited until pick {bestPickNo} for {bestPick}. The board had that name at {bestValueRank}.",
    "{bestPick} was still there at pick {bestPickNo}, later than value rank {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was a good price, later than value rank {bestValueRank}.",
  ],
  bestReach: [
    "Even {bestPick} was early, at pick {bestPickNo}, with the board at {bestValueRank}.",
    "{bestPick} at pick {bestPickNo} was the smallest reach. Value rank was {bestValueRank}.",
    "No bargain on {bestPick}. Pick {bestPickNo} was still ahead of value rank {bestValueRank}.",
  ],
  worst: [
    "{worstPick} came off at pick {worstPickNo}, early for a name the board had at {worstValueRank}.",
    "{worstPick} came off at pick {worstPickNo}. The board had that name at {worstValueRank}.",
    "{worstPick} at {worstPickNo} was the reach. The board said {worstValueRank}.",
  ],
  tieValue: [
    "One find, {bestPick}, buried under the reach for {worstPick}.",
    "{bestPick} was the good news. {worstPick} is why it doesn't matter.",
    "A late {bestPick} can't cover what they paid for {worstPick}.",
  ],
  tieReach: [
    "No bargain between {bestPick} and {worstPick}.",
    "{bestPick} was early. {worstPick} was earlier.",
    "They reached twice. The grade noticed.",
  ],
  tieBoth: [
    "Two fair prices in a bad draft. They don't change the grade.",
    "{bestPick} and {worstPick} beat the board. The night still didn't.",
    "Don't let two decent numbers narrate a dive.",
  ],
  oneValue: [
    "{bestPick} at pick {bestPickNo} was the draft, later than value rank {bestValueRank}.",
    "One swing, and it was a good price: {bestPick} at {bestPickNo}, value rank {bestValueRank}.",
    "They got {bestPick} at {bestPickNo}. The board had {bestValueRank}.",
  ],
  oneReach: [
    "{bestPick} at pick {bestPickNo} was the whole draft, and it was still early. Value rank {bestValueRank}.",
    "One pick to defend, and it's a reach: {bestPick} at {bestPickNo}, value rank {bestValueRank}.",
    "{bestPick} came off at {bestPickNo}, ahead of value rank {bestValueRank}.",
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
    for (const slot of ["projection", "bestValue", "bestReach", "worst", "tieValue", "tieReach", "tieBoth", "oneValue", "oneReach"] as const) {
      pack[slot].forEach((text, index) => rows.push({ id: `${band}:${slot}:${index}`, text }));
    }
  }
  return rows;
}
