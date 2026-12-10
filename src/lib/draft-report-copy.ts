/**
 * Whole-paragraph draft recaps. Each paragraph is one authored story.
 * Placeholders are data only: {team} {owner} {article} {grade} {slot}
 * {projectedFinish} {record} {bestPick} {bestPickNo} {bestValueRank}
 * {worstPick} {worstPickNo} {worstValueRank} {unbookedCount} {stackedDivision}.
 * {unbookedCount} is "one fighter" or "two fighters", so it fits after "with".
 */

export type GradeBand = "A" | "B" | "C" | "D" | "F";

export type StoryNeed = "unbooked" | "stacked";

export type StoryParagraph = {
  id: string;
  text: string;
  needs?: readonly StoryNeed[];
};

export const HEADLINES: Record<GradeBand, readonly string[]> = {
  A: [
    "Draft Night Royalty: {team} Takes the Crown",
    "{team} Takes the Crown on Draft Night",
    "Royalty Check: {team} Had the Best Card",
    "A Crown for {team} on Draft Night",
    "{team} Drafted Like Royalty",
    "The Crown Fits {team} Tonight",
    "{team} Leaves Draft Night with the Crown",
    "Royal Treatment: {team} Ran the Board",
  ],
  B: [
    "{team} Drafted a Winning Round",
    "Solid Card, Not a Belt: {team}",
    "{team} Is Live, Not Crowned",
    "A Respectable Night for {team}",
    "{team} Lands a Good Round",
    "Puncher's Chance: {team} Is in the Mix",
    "{team} Did the Homework",
    "Good Enough to Be Dangerous: {team}",
  ],
  C: [
    "{team} Lands in the Middle",
    "Split Decision on Draft Night: {team}",
    "{team} Drafted an Average Card",
    "Middle of the Pack for {team}",
    "{team} Gets a Passing Grade",
    "Neither a Crown nor a Dive: {team}",
    "{team} Drafted a Coin-Flip Roster",
    "An Honest Middle for {team}",
  ],
  D: [
    "{team} Drafted a Warning",
    "A Long Night for {team}",
    "{team} Is Pointed the Wrong Way",
    "{team} Left Value on the Table",
    "Rough Card for {team}",
    "{team} Needs a Better Second Look",
    "The Board Was Not Kind to {team}",
    "{team} Drafted Downhill",
  ],
  F: [
    "Well, well, well... {team} Takes a Dive",
    "Draft Day Disaster: {team}",
    "{team} Takes a Dive on Draft Night",
    "A Disaster of a Draft for {team}",
    "Well, well, well... {team} Drafted a Disaster",
    "{team} Took a Dive and the Card Shows It",
    "Disaster Class: {team} Missed the Board",
    "{team} Turns Draft Night into a Dive",
  ],
};

const A1: StoryParagraph[] = [
  {
    id: "A-p1-1",
    text: "{team} walked in like a champion at a staredown, and the card answered with {article} {grade}. {owner} held the {slot} pick, early enough to take the names the rest of the league wanted. The projection has this roster finishing {projectedFinish} at {record}, and that record is a projection, not a finished season. A grade like this is a good walkout. The fights still decide the year.",
  },
  {
    id: "A-p1-2",
    text: "{team} drafted the way a title fight is supposed to look, and the judges wrote down {article} {grade}. Coming from the {slot} slot gave {owner} first crack at the ranked names. This roster is projected {projectedFinish} with a {record} mark, which is a projection until someone actually fights. Hold the crown lightly. The season is the real main event.",
  },
  {
    id: "A-p1-3",
    text: "There is some royalty in the way {team} ran this draft, and {article} {grade} is the scorecard. {owner} picked from the {slot} spot, with the board still full. The playful math says {projectedFinish} and {record}. Treat that line as a projection. Nobody on this roster has fought the season yet.",
  },
  {
    id: "A-p1-4",
    text: "{team} looked like the main event on draft night, and the grade is {article} {grade}. {owner} used the {slot} pick while the obvious names were still available. A {record} season projected at {projectedFinish} is the optimistic reading, and it is labeled a projection for a reason. Nice walkout. Now go make weight.",
  },
  {
    id: "A-p1-5",
    text: "If draft night had a belt, {team} would be wearing it after {article} {grade}. {owner} came in at the {slot} slot and did not waste the head start. The projection board has this group {projectedFinish} at {record}. That is a forecast, not a result. Enjoy it, then go to camp.",
  },
  {
    id: "A-p1-6",
    text: "{team} took the kind of card a contender is supposed to take, and the grade is {article} {grade}. The {slot} draft slot let {owner} choose before the board got thin. A projection of {projectedFinish} at {record} is the optimistic line, and it stays a projection. The cage is where that gets checked.",
  },
  {
    id: "A-p1-7",
    text: "{team} drafted like a team that had already watched the tape, and {article} {grade} fits. {owner} owned the {slot} pick and spent it on real rankings, not guesses. The season math points to {projectedFinish} and a {record} record. Call it a projection and leave it there. A crown on draft night is not a win in the cage.",
  },
  {
    id: "A-p1-8",
    text: "On draft night {team} looked ready for a five-round main event, and the card says {article} {grade}. {owner} started from the {slot} slot, which is where good rosters usually start. The projection is {projectedFinish} with a {record} mark. That mark has not been fought. It is just the shape of the roster.",
  },
  {
    id: "A-p1-unbooked-1",
    needs: ["unbooked"],
    text: "{team} walked in like a champion at a staredown, and the card answered with {article} {grade}. {owner} held the {slot} pick, and the projection is {projectedFinish} at {record}, which is a projection only. The catch is real: with {unbookedCount} still waiting on a contract and sitting on the sidelines. The booked names have to carry the walkouts until those dates show up.",
  },
  {
    id: "A-p1-unbooked-2",
    needs: ["unbooked"],
    text: "{article} {grade} is a strong card for {team}, built from the {slot} slot by {owner}. The projection says {projectedFinish} and {record}, and that is a projection. Part of the roster is already on the sidelines, with {unbookedCount} still waiting on a contract. The names who have a date have to make the grade real.",
  },
  {
    id: "A-p1-stacked-1",
    needs: ["stacked"],
    text: "{team} drafted like royalty and landed {article} {grade}. {owner} had the {slot} pick, and the projection is {projectedFinish} at {record}. That record is a projection. The roster also stacked an extra fighter in {stackedDivision}, past the one slot that division gets. One division doing double duty is a fine problem to have.",
  },
  {
    id: "A-p1-stacked-2",
    needs: ["stacked"],
    text: "{article} {grade} for {team} starts with the {slot} pick {owner} used on ranked names. The projection has this group {projectedFinish} with a {record} mark, and that mark is a projection. An extra fighter in {stackedDivision} means that division is doing more than its one slot. The rest of the roster can live with that.",
  },
  {
    id: "A-p1-both-1",
    needs: ["unbooked", "stacked"],
    text: "{team} ran draft night like a title eliminator and got {article} {grade}. From the {slot} slot, {owner} is projected {projectedFinish} at {record}, which remains a projection. with {unbookedCount} still waiting on a contract, so not everyone has a date. An extra fighter in {stackedDivision} is the other wrinkle, past the one slot that division gets.",
  },
];

const B1: StoryParagraph[] = [
  {
    id: "B-p1-1",
    text: "{team} had the confidence of a fighter who thinks this is a main event, and the judges settled on {article} {grade}. {owner} drafted from the {slot} slot, which is a head start without being a free belt. The projection says {projectedFinish} at {record}, and that line is a projection. A winning round is not a title. This roster still has to fight like it wants one.",
  },
  {
    id: "B-p1-2",
    text: "{team} drafted a respectable card and got {article} {grade} for it. {owner} used the {slot} pick on names that belong on a roster, not on a wish list. Projected finish is {projectedFinish}, projected record {record}, and both are projections. Compliment accepted. Camp still starts on time.",
  },
  {
    id: "B-p1-3",
    text: "There is a backhanded compliment in {article} {grade}, and {team} earned it. From the {slot} slot, {owner} built something that can win weeks and can also lose them. The projection has this group {projectedFinish} at {record}. Treat the record as a forecast. The cage does not grade on a curve.",
  },
  {
    id: "B-p1-4",
    text: "{team} looked like a contender for a minute, and the card came back {article} {grade}. {owner} had the {slot} pick, so the misses cannot all be blamed on picking last. A {record} projection at {projectedFinish} is the friendly reading. It is still a projection. Nobody has fought yet.",
  },
  {
    id: "B-p1-5",
    text: "{article} {grade} is what a solid draft looks like when it is not quite a coronation, and that is where {team} landed. {owner} started at the {slot} slot with the board still useful. The season math says {projectedFinish} and {record}. File that under projection. Then go make weight.",
  },
  {
    id: "B-p1-6",
    text: "{team} did the work of a team that watches tape, and the grade is {article} {grade}. The {slot} draft slot gave {owner} a real choice before the ranked names were gone. This roster projects to {projectedFinish} with a {record} mark. That mark is a projection, printed early on purpose. Dangerous is not the same as finished.",
  },
  {
    id: "B-p1-7",
    text: "Call {team} live at {article} {grade}, which is a good round and not a finish. {owner} picked {slot} and did not panic. The projection is {projectedFinish} at {record}, and the word projection is doing the work in that sentence. Smile at the card, then watch the first fight.",
  },
  {
    id: "B-p1-8",
    text: "{team} brought a puncher's chance and a plan, and the judges wrote {article} {grade}. Coming from the {slot} slot, {owner} had room to be patient. Projected place {projectedFinish}, projected record {record}. Neither number has been fought. That is the whole disclaimer.",
  },
  {
    id: "B-p1-unbooked-1",
    needs: ["unbooked"],
    text: "{team} drafted a respectable card, and the grade is {article} {grade}. {owner} had the {slot} pick, with a projection of {projectedFinish} at {record}. That record is a projection. The quiet problem is {unbookedCount} still waiting on a contract and sitting on the sidelines. A good grade does not book the fight.",
  },
  {
    id: "B-p1-unbooked-2",
    needs: ["unbooked"],
    text: "{article} {grade} fits a team that is live but not crowned, and {team} is that team. {owner} drafted from the {slot} slot and projects to {projectedFinish} at {record}, projection only. Part of the roster has no date, with {unbookedCount} still waiting on a contract. The booked fighters have to hold the card up.",
  },
  {
    id: "B-p1-stacked-1",
    needs: ["stacked"],
    text: "{team} put together a solid draft and earned {article} {grade}. {owner} used the {slot} pick, and the projection is {projectedFinish} at {record}, which stays a projection. There is also an extra fighter in {stackedDivision}, past the one slot that division gets. Doubling up can work. It can also tie the week to one division.",
  },
  {
    id: "B-p1-stacked-2",
    needs: ["stacked"],
    text: "{article} {grade} is a winning round for {team}, not a belt. {owner} started at the {slot} slot and the forecast is {projectedFinish} with a {record} mark. An extra name in {stackedDivision} means that division is carrying more than its dedicated slot. The rest of the roster still has to show up.",
  },
  {
    id: "B-p1-both-1",
    needs: ["unbooked", "stacked"],
    text: "{team} drafted well enough for {article} {grade}, from the {slot} slot {owner} held. The projection is {projectedFinish} at {record}, and it is only a projection. with {unbookedCount} still waiting on a contract. An extra fighter in {stackedDivision} sits past the one slot that division gets, so the booked half of the roster is doing extra work.",
  },
];

const C1: StoryParagraph[] = [
  {
    id: "C-p1-1",
    text: "{team} drafted a split-decision roster, and the card says {article} {grade}. {owner} had the {slot} pick, which was enough to stay in the mix and not enough to run away with it. The projection is {projectedFinish} at {record}, and that record is a projection. Middle of the pack is an honest place. It is not a place to celebrate.",
  },
  {
    id: "C-p1-2",
    text: "There is nothing royal about {article} {grade}, and {team} should not pretend otherwise. {owner} drafted from the {slot} slot and came out about where the board said a middling roster would. Projected finish {projectedFinish}, projected record {record}. Both numbers are forecasts. The season will sort out which rounds were real.",
  },
  {
    id: "C-p1-3",
    text: "{team} lands in the middle, which is what {article} {grade} means on this card. The {slot} draft slot gave {owner} a fair look at the board, and the roster looks like that fair look. A {record} mark at {projectedFinish} is the projection, not a result. Shrug, then prepare. Average does not improve by ignoring it.",
  },
  {
    id: "C-p1-4",
    text: "{team} played the draft straight and got {article} {grade}, which is a passing grade with no ribbon. {owner} picked {slot} and built a roster that can win a week or lose one without surprising anyone. The projection says {projectedFinish} and {record}. Label it a projection. Then watch the tape anyway.",
  },
  {
    id: "C-p1-5",
    text: "Call {team} a coin flip until the fights say otherwise, graded {article} {grade}. {owner} came from the {slot} slot and did not find a shortcut. Projected place is {projectedFinish}, projected record {record}, and neither has been fought. The middle of the tale of the tape is still a place on the card, just not the main event.",
  },
  {
    id: "C-p1-6",
    text: "{team} drafted like a team that will be in every conversation and win about half of them, graded {article} {grade}. The {slot} pick let {owner} take real fighters without clearing the board. The forecast is {projectedFinish} at {record}. That forecast is a projection. Half the league is going to look like this in October.",
  },
  {
    id: "C-p1-7",
    text: "{article} {grade} is the grade for a roster that is fine, and {team} is fine. {owner} used the {slot} slot and did not embarrass the room. The projection has this group {projectedFinish} with a {record} record. Enjoy the modest view. The judges have not scored a round.",
  },
  {
    id: "C-p1-8",
    text: "{team} will tell the group chat the draft went fine, and {article} {grade} is the fine in question. From the {slot} slot, {owner} built a card that projects to {projectedFinish} at {record}. The record is a projection of a long, ordinary season. Ordinary is allowed. It is not a strategy.",
  },
  {
    id: "C-p1-unbooked-1",
    needs: ["unbooked"],
    text: "{team} sits in the middle with {article} {grade}, which matches a {slot} draft slot that {owner} used without a headline swing. The projection is {projectedFinish} at {record}, and it is a projection. with {unbookedCount} still waiting on a contract and sitting on the sidelines. A middling roster with open dates has even less margin.",
  },
  {
    id: "C-p1-unbooked-2",
    needs: ["unbooked"],
    text: "{article} {grade} puts {team} in the pack, not above it. {owner} drafted {slot} and the forecast is {projectedFinish} at {record}. That is a projection. The sideline is already busy, with {unbookedCount} still waiting on a contract. The fighters who have a bout booked are the whole plan.",
  },
  {
    id: "C-p1-stacked-1",
    needs: ["stacked"],
    text: "{team} drafted an average card and got {article} {grade} for the trouble. {owner} had the {slot} pick, and the projection reads {projectedFinish} at {record}. It is a projection. An extra fighter in {stackedDivision} means that division is doing more than the one slot it was given. The rest of the roster is the tiebreaker.",
  },
  {
    id: "C-p1-stacked-2",
    needs: ["stacked"],
    text: "Middle of the pack is the right shelf for {article} {grade}, and {team} can live there. {owner} picked from the {slot} slot and projects to {projectedFinish} with a {record} mark, projection only. The roster stacked an extra name in {stackedDivision}, past the one dedicated slot. One division cannot be the whole season.",
  },
  {
    id: "C-p1-both-1",
    needs: ["unbooked", "stacked"],
    text: "{team} drafted a split decision and the grade is {article} {grade}. {owner} used the {slot} pick, with a projection of {projectedFinish} at {record}. with {unbookedCount} still waiting on a contract. There is also an extra fighter in {stackedDivision}, past the one slot that division gets, so the margin was thin before the season started.",
  },
];

const D1: StoryParagraph[] = [
  {
    id: "D-p1-1",
    text: "{team} drafted a warning, and the card wrote it down as {article} {grade}. {owner} had the {slot} pick and still came off the board early too often. The projection is {projectedFinish} at {record}, and that record is a projection of a hard season. This is not the bottom yet. It is close enough to see it.",
  },
  {
    id: "D-p1-2",
    text: "The value board was not kind to {team}, and {article} {grade} is the receipt. {owner} drafted from the {slot} slot, so there was a chance to do better than this. Projected finish {projectedFinish}, projected record {record}. Both are forecasts, and neither is friendly. Camp is for fixing reaches, not for pretending they were bargains.",
  },
  {
    id: "D-p1-3",
    text: "{team} is pointed downhill, which is what {article} {grade} usually means. The {slot} draft slot gave {owner} a window, and the roster did not climb through it. A projection of {projectedFinish} at {record} is the early math. It is a projection. The walk back starts before the first bell.",
  },
  {
    id: "D-p1-4",
    text: "{team} left ranked names on the board and paid for it with {article} {grade}. {owner} picked {slot} and the misses are on the card in ink. The season math says {projectedFinish} and {record}, which is a projection of a long year. Not buried. Not fine either.",
  },
  {
    id: "D-p1-5",
    text: "Call {article} {grade} a yellow card for {team}. {owner} came in at the {slot} slot and drafted like the prices were suggestions. The projection has this group {projectedFinish} at {record}. That line is a forecast, not a sentence already served. One more reach and the forecast gets worse.",
  },
  {
    id: "D-p1-6",
    text: "{team} can hear the room getting quieter, and {article} {grade} is why. The {slot} pick was the chance {owner} had to grab a cornerstone, and the roster does not have enough of them. Projected place {projectedFinish}, projected record {record}. Neither number has been fought. Both of them are leaning the wrong way.",
  },
  {
    id: "D-p1-7",
    text: "{team} drafted the kind of card that needs a finish from somebody just to break even, graded {article} {grade}. {owner} held the {slot} slot and the board still got the better of the night. The projection is {projectedFinish} with a {record} mark. Treat it as a projection of trouble. Then change the plan.",
  },
  {
    id: "D-p1-8",
    text: "A long night for {team}, scored {article} {grade}. {owner} drafted {slot} and too many of the picks were ahead of where the value board lived. The forecast is {projectedFinish} at {record}, and the forecast is not a result yet. There is time to be annoyed. There is not time to be surprised.",
  },
  {
    id: "D-p1-unbooked-1",
    needs: ["unbooked"],
    text: "{team} is already looking uphill with {article} {grade}. {owner} had the {slot} pick, and the projection of {projectedFinish} at {record} is a forecast of a hard season. with {unbookedCount} still waiting on a contract and sitting on the sidelines. A thin card with open dates gets thinner.",
  },
  {
    id: "D-p1-unbooked-2",
    needs: ["unbooked"],
    text: "{article} {grade} is a warning for {team}, drafted from the {slot} slot by {owner}. The projection says {projectedFinish} and {record}, and it is only a projection. Part of the roster cannot help yet, with {unbookedCount} still waiting on a contract. The names who are booked have to cover a lot of ground.",
  },
  {
    id: "D-p1-stacked-1",
    needs: ["stacked"],
    text: "{team} drafted downhill and the grade is {article} {grade}. {owner} used the {slot} pick, and the projection is {projectedFinish} at {record}. That is a projection. Stacking an extra fighter in {stackedDivision}, past the one slot that division gets, ties a shaky roster to one weight class. That is a lot of weight on one division.",
  },
  {
    id: "D-p1-stacked-2",
    needs: ["stacked"],
    text: "{article} {grade} fits a roster that reached too often, and {team} reached. {owner} picked {slot} and still projects to {projectedFinish} at {record}, forecast only. An extra fighter in {stackedDivision} means that division is doing more than its dedicated slot. If that division has a bad night, the card goes with it.",
  },
  {
    id: "D-p1-both-1",
    needs: ["unbooked", "stacked"],
    text: "{team} drafted a warning, scored {article} {grade}, from the {slot} slot {owner} held. The projection of {projectedFinish} at {record} is a forecast, not a result. with {unbookedCount} still waiting on a contract. An extra fighter in {stackedDivision} sits past the one slot that division gets, which is a lot of risk for a card that already leaned the wrong way.",
  },
];

const F1: StoryParagraph[] = [
  {
    id: "F-p1-1",
    text: "Well, well, well, if it isn't {team}, walking in like a main event and leaving with {article} {grade}. {owner} drafted from the {slot} slot and still came out on the wrong side of the value board. The projection is {projectedFinish} at {record}, and that record is a projection of a long season. This is a draft-day disaster. The rematch is the actual fights.",
  },
  {
    id: "F-p1-2",
    text: "Well, well, well, if it isn't {team}, flexing at the scale while the card already says {article} {grade}. The {slot} pick gave {owner} a chance, and the roster did not cash it. Projected finish {projectedFinish}, projected record {record}. Those are forecasts, and they are ugly ones. A disaster on draft night does not get a do-over until next year.",
  },
  {
    id: "F-p1-3",
    text: "Well, well, well, if it isn't {team}, all walkout and not enough roster, officially {article} {grade}. {owner} held the {slot} slot and the board kept the good news. The projection has this group {projectedFinish} at {record}. Call the record a projection. Call the draft a dive.",
  },
  {
    id: "F-p1-4",
    text: "Well, well, well, if it isn't {team}, who came for a coronation and left with {article} {grade}. {owner} drafted {slot} and the prices did not care about the entrance. A {record} projection at {projectedFinish} is the math on a bad card. It is a projection. It is also a warning with the volume up.",
  },
  {
    id: "F-p1-5",
    text: "Well, well, well, if it isn't {team}, checking the gas tank and finding {article} {grade} where the fuel should be. From the {slot} slot, {owner} still built a roster the value board does not recognize. The forecast is {projectedFinish} and {record}. That forecast is a projection of the bottom. Standing up is the next job.",
  },
  {
    id: "F-p1-6",
    text: "Well, well, well, if it isn't {team}, who stared down the draft board and blinked into {article} {grade}. {owner} had the {slot} pick and the swings were early anyway. Projected place {projectedFinish}, projected record {record}, and both are forecasts of a rough year. The dive is already on the card. The season is just the replay.",
  },
  {
    id: "F-p1-7",
    text: "Well, well, well, if it isn't {team}, drafting like the judges were optional and learning they are not, at {article} {grade}. The {slot} draft slot was the window {owner} had, and the roster missed it. The projection says {projectedFinish} at {record}, and that is a projection of last place energy. Enjoy the graphic once, then change the subject.",
  },
  {
    id: "F-p1-8",
    text: "Well, well, well, if it isn't {team}, a disaster in fight shorts with {article} {grade} to prove it. {owner} picked {slot} and the value board spent the night shaking its head. {projectedFinish} and {record} is the projection, not a result, and it is still grim. Draft night is over. The cage is the only appeal.",
  },
  {
    id: "F-p1-unbooked-1",
    needs: ["unbooked"],
    text: "Well, well, well, if it isn't {team}, leaving with {article} {grade} after the {slot} pick {owner} held. The projection of {projectedFinish} at {record} is a forecast of the bottom. with {unbookedCount} still waiting on a contract and sitting on the sidelines. A disaster draft with open dates has fewer ways to climb.",
  },
  {
    id: "F-p1-unbooked-2",
    needs: ["unbooked"],
    text: "Well, well, well, if it isn't {team}, scored {article} {grade} from the {slot} slot. {owner} can read the projection, {projectedFinish} at {record}, and remember it is a projection. The sideline is crowded, with {unbookedCount} still waiting on a contract. The fighters who actually have a bout are carrying a heavy card.",
  },
  {
    id: "F-p1-stacked-1",
    needs: ["stacked"],
    text: "Well, well, well, if it isn't {team}, taking a dive at {article} {grade}. {owner} drafted {slot}, and the projection is {projectedFinish} at {record}. That record is a projection. Stacking an extra fighter in {stackedDivision}, past the one slot that division gets, puts a bad night on one weight class. That is a narrow way to climb out.",
  },
  {
    id: "F-p1-stacked-2",
    needs: ["stacked"],
    text: "Well, well, well, if it isn't {team}, with {article} {grade} and a roster the board did not order. {owner} had the {slot} pick and still projects to {projectedFinish} at {record}, forecast only. An extra fighter in {stackedDivision} means that division is past its one dedicated slot. If those fights go wrong, the grade will not be the only problem.",
  },
  {
    id: "F-p1-both-1",
    needs: ["unbooked", "stacked"],
    text: "Well, well, well, if it isn't {team}, officially {article} {grade} after {owner} drafted from the {slot} slot. The projection is {projectedFinish} at {record}, and it is a projection of a long year. with {unbookedCount} still waiting on a contract. An extra fighter in {stackedDivision} sits past the one slot that division gets, which is a lot of hope on a card that already missed.",
  },
];

function valueStories(band: GradeBand): StoryParagraph[] {
  const open: Record<GradeBand, string> = {
    A: "{bestPick} at pick {bestPickNo} was the steal of the night, because the value board had that name at {bestValueRank}.",
    B: "{bestPick} at pick {bestPickNo} was the smart swing, since the value board already had that name at {bestValueRank}.",
    C: "The best thing {team} did was wait: {bestPick} was still there at pick {bestPickNo}, and the value board had the name at {bestValueRank}.",
    D: "There is one real bright spot: {bestPick} lasted until pick {bestPickNo} after the value board put that name at {bestValueRank}.",
    F: "Even a disaster can hide one good swing: {bestPick} at pick {bestPickNo} was that swing, because the value board had the name at {bestValueRank}.",
  };
  const middles: Record<GradeBand, string[]> = {
    A: [
      "{team} waited and got paid. {worstPick} at pick {worstPickNo} was the reach, with the value board at {worstValueRank}. One of those swings can carry a season. The other has to be earned back in the cage.",
      "That is how a round gets stolen cleanly. {worstPick} at pick {worstPickNo} went the other way, early for a value rank of {worstValueRank}. The good news is the first name. The bill is the second.",
      "Keep that pick in the group chat. {worstPick} leaving at pick {worstPickNo}, against a value rank of {worstValueRank}, is the swing that needs a finish. A roster can survive one reach. It should not pretend the reach was a bargain.",
      "{team} did not get that lucky twice. {worstPick} at pick {worstPickNo} was the opposite, a name the value board had back at {worstValueRank}. Draft grades remember both. The cage will too.",
      "Call the first one underpriced. {worstPick} at pick {worstPickNo} was not, not with the value board at {worstValueRank}. {team} gets credit for the steal and a question for the reach. That is a fair split.",
      "People will bring that name up all season. They will bring up {worstPick} at pick {worstPickNo} if it goes wrong, against a value rank of {worstValueRank}. The highlight can carry a week. The lowlight has to fight.",
      "That edge is real. {worstPick} at pick {worstPickNo} does not have the same excuse, with the value board parked at {worstValueRank}. Camp is for the reach. The steal can introduce itself.",
      "If the draft has a highlight, that is it. The lowlight is {worstPick} at pick {worstPickNo}, early by the value board's {worstValueRank}. {team} can live off the highlight for a week. Then both of them have to win.",
    ],
    B: [
      "{team} should enjoy that one. {worstPick} at pick {worstPickNo} was the reach, and the value board had that name at {worstValueRank}. A good round can include one miss. It cannot include a story where the miss was clever.",
      "That is a respectable piece of business. {worstPick} at pick {worstPickNo} is the part that was not, against a value rank of {worstValueRank}. {team} is live because of the first pick. The second one has to earn its spot.",
      "Hold onto that. {worstPick} leaving at pick {worstPickNo} was early, with the value board at {worstValueRank}. One bargain and one reach is a normal night. Pretending they were the same pick is how good teams get sloppy.",
      "{team} found a real edge there. {worstPick} at pick {worstPickNo} gave it some back, since value had that fighter at {worstValueRank}. The grade can survive the reach. The group chat should not forget which one was which.",
      "That is the pick worth retelling. {worstPick} at pick {worstPickNo} is the one to explain, with the value board at {worstValueRank}. {team} drafted a winning round, not a perfect one. The difference is the second name.",
      "Credit where it is due. {worstPick} at pick {worstPickNo} is where the credit stops, against a value rank of {worstValueRank}. A solid card tells the truth about both. This one can.",
      "That swing keeps the roster dangerous. {worstPick} at pick {worstPickNo} is the swing that makes it human, with value at {worstValueRank}. {team} does not need to hide the reach. It needs the bargain to be as good as it looks.",
      "File {bestPick} under things that went right. File {worstPick} at pick {worstPickNo} under things the value board would not have done, at {worstValueRank}. {team} can be proud of one and honest about the other.",
    ],
    C: [
      "Waiting was the right instinct. {worstPick} at pick {worstPickNo} was the impatient one, with the value board at {worstValueRank}. {team} is in the middle because those two picks cancel a lot of each other. The season will decide which one was the real tell.",
      "That patience is the best argument for this roster. {worstPick} at pick {worstPickNo} is the argument against it, against a value rank of {worstValueRank}. A split-decision draft usually looks exactly like this. One name was cheap, and one was not.",
      "That is how a middling team steals a round. {worstPick} at pick {worstPickNo} is how the same team gives a round back, with value at {worstValueRank}. {team} should mention both when the draft comes up. Mentioning only the bargain is how averages lie.",
      "Good process on the first name. {worstPick} at pick {worstPickNo} was the shortcut, and the value board had {worstValueRank}. The projection sits in the middle because the card does too. Neither pick gets to be the whole story.",
      "That find keeps this from being a dull draft. {worstPick} at pick {worstPickNo} keeps it from being a sharp one, with the value board at {worstValueRank}. {team} drafted a coin flip. Those two names are the two sides.",
      "Remember the number on {bestPick}. Then remember {worstPick} at pick {worstPickNo}, early for a value rank of {worstValueRank}. {team} will win weeks when the first one hits and lose them when the second one does not. That is a C, said plainly.",
      "The bargain is real. So is the reach on {worstPick} at pick {worstPickNo}, where the value board said {worstValueRank}. {team} does not get to average them into a heist. The card is one of each.",
      "Put {bestPick} on the good side of the ledger. Put {worstPick} at pick {worstPickNo} on the other, value rank {worstValueRank}. {team} drafted a roster that can go either way. These two picks are why.",
    ],
    D: [
      "It does not rescue the night. {worstPick} at pick {worstPickNo} was a reach, and the value board had that name at {worstValueRank}. {team} can point at the bargain and still owe an explanation for the rest. One good price does not refund a warning.",
      "Hold that pick up if you want. {worstPick} at pick {worstPickNo} is why the grade is not higher, against a value rank of {worstValueRank}. {team} found value once and paid retail the other time. The retail one is louder.",
      "That is the pick that keeps this from being a disaster. {worstPick} at pick {worstPickNo} is the pick that keeps it close, with the value board at {worstValueRank}. {team} should camp around the bargain and be honest about the reach. The grade already was.",
      "Credit the patience, then look at {worstPick} at pick {worstPickNo}, which the value board had at {worstValueRank}. {team} drafted downhill with one nice save in the middle. The save counts, and it does not rewrite the hill.",
      "That name is the counterargument. {worstPick} at pick {worstPickNo} is the argument, early by a value rank of {worstValueRank}. {team} can prefer the first without pretending the second was a plan. A warning grade is allowed to contain one good idea.",
      "Circle {bestPick} and leave it circled. {worstPick} at pick {worstPickNo} is the one that needs a finish just to get back to even, with value at {worstValueRank}. {team} is not buried because of the first pick. The second pick is why people are nervous.",
      "A real edge, finally. {worstPick} at pick {worstPickNo} gave a chunk of it back, since the value board said {worstValueRank}. {team} should talk about both in the same breath. Separating them is how a rough draft gets a fake memory.",
      "The bright spot is actually bright. {worstPick} at pick {worstPickNo} is the spot that is not, against a value rank of {worstValueRank}. {team} can build a week around the bargain. The reach is why the projection is unfriendly.",
    ],
    F: [
      "It does not rescue {worstPick}. That name came off at pick {worstPickNo}, a reach on a fighter the value board had at {worstValueRank}. {team} can keep the first pick. The grade is about everything around it.",
      "One good price in a dive is still one good price. {worstPick} at pick {worstPickNo} is the price that was not good, with the value board at {worstValueRank}. {team} should not let the bargain narrate the whole night. The rest of the card already filed a complaint.",
      "That swing is the only one that looks like a plan. {worstPick} at pick {worstPickNo} looks like a guess, against a value rank of {worstValueRank}. {team} can frame the first name and be quiet about the second. The grade will not be quiet.",
      "Enjoy that pick for a minute. {worstPick} at pick {worstPickNo} is why the minute ends, since value had {worstValueRank}. {team} found a discount inside a disaster. The disaster is still the bigger fact.",
      "The value board agreed with that one. It did not agree with {worstPick} at pick {worstPickNo}, not at a value rank of {worstValueRank}. {team} gets to be right once. The grade is the record of the other times.",
      "Put {bestPick} on the short list of things that worked. {worstPick} at pick {worstPickNo} does not make that list, with the value board at {worstValueRank}. {team} drafted a dive that happened to include a bargain. The bargain is not the dive.",
      "That is the sentence people will quote. They will also quote {worstPick} at pick {worstPickNo}, early for {worstValueRank} on the value board. {team} cannot lead with the quote and hide the invoice. Both numbers are on the card.",
      "A steal in the middle of a mess is still a steal. {worstPick} at pick {worstPickNo} is the mess, value rank {worstValueRank}. {team} can be glad about the first name and clear-eyed about the second. The grade already chose a side.",
    ],
  };
  return middles[band].map((tail, index) => ({
    id: `${band}-p2-value-${index + 1}`,
    text: `${open[band]} ${tail}`,
  }));
}

function reachStories(band: GradeBand): StoryParagraph[] {
  const tails: Record<GradeBand, string[]> = {
    A: [
      "Nothing on this roster was a bargain, which is a strange thing to say about a good grade. The closest was {bestPick} at pick {bestPickNo}, and the value board still had that name at {bestValueRank}. {worstPick} at pick {worstPickNo} was the expensive one, with value at {worstValueRank}. {team} won the night on names, not on price. Least costly is not the same as cheap.",
      "{bestPick} at pick {bestPickNo} is the least-bad reach, which is not the same as a good price. The value board had that fighter at {bestValueRank}. {worstPick} at pick {worstPickNo} was a clearer overpay, against a value rank of {worstValueRank}. {team} did not find a discount. The card is still good because the fighters are.",
      "Even the highlight was early. {bestPick} left at pick {bestPickNo} while the value board said {bestValueRank}. {worstPick} at pick {worstPickNo} was a harder reach, against a value rank of {worstValueRank}. {team} paid retail for a roster that can still be the best one. Price and talent are not the same argument.",
      "{team} can point at {bestPick}, taken at pick {bestPickNo}, and call it the best of a pricey night. The value board had already set that name at {bestValueRank}. {worstPick} at pick {worstPickNo} is tougher to defend, with value at {worstValueRank}. The grade likes the fighters. The receipt is a separate document.",
      "The kindest thing to say about {bestPick} is that pick {bestPickNo} was the smallest miss, and the value board still said {bestValueRank}. {worstPick} at pick {worstPickNo} does not get that kindness, not with a value rank of {worstValueRank}. {team} built a strong roster the expensive way. That can work, and it can also sting.",
      "{bestPick} at pick {bestPickNo} will be described as the good news, even though the value board had {bestValueRank}. {worstPick} at pick {worstPickNo} is the news that costs, against value {worstValueRank}. {team} should not dress either pick up as a coup. One was early, and the other was earlier.",
      "Look at the two ends together. {bestPick} at pick {bestPickNo} was still ahead of a value rank of {bestValueRank}, which makes it a reach. {worstPick} at pick {worstPickNo} reached further, toward a value rank of {worstValueRank}. {team} can prefer the first one. Neither number was a discount.",
      "If there is a bright spot, it is still a reach: {bestPick}, pick {bestPickNo}, value {bestValueRank} on the board. {worstPick} at pick {worstPickNo} is the spot that costs more, with the value board at {worstValueRank}. {team} got the fighters a champion would want. The prices were another matter.",
    ],
    B: [
      "The best pick was still a reach. {bestPick} at pick {bestPickNo} beat the rest of the card on price, and the value board had that name at {bestValueRank}. {worstPick} at pick {worstPickNo} was the real overpay, with value at {worstValueRank}. {team} is respectable because the names can fight. The draft itself did not find a sale.",
      "{bestPick} at pick {bestPickNo} is the least costly miss, and the value board still said {bestValueRank}. {worstPick} at pick {worstPickNo} does not get even that defense, against a value rank of {worstValueRank}. {team} drafted a live roster without drafting a cheap one. Those are different skills.",
      "Call {bestPick} the small reach and stop there. Pick {bestPickNo} was still ahead of value rank {bestValueRank}. {worstPick} at pick {worstPickNo} was the large one, with the value board at {worstValueRank}. {team} can be dangerous this season. The prices were not the reason.",
      "{team} will want to talk about {bestPick}. Pick {bestPickNo} was the closest thing to a fair number, and the value board had {bestValueRank}. {worstPick} at pick {worstPickNo} is the talk that should come next, value {worstValueRank}. A solid grade can include an honest receipt.",
      "No bargain, just a ranking of misses. {bestPick} at pick {bestPickNo} was the least painful, against a value rank of {bestValueRank}. {worstPick} at pick {worstPickNo} was the one that stings, with the value board at {worstValueRank}. {team} drafted fighters people know. Knowing them was not the same as paying the right number.",
      "{bestPick} went at pick {bestPickNo}, earlier than the value board's {bestValueRank}, and that was the good end of the night. {worstPick} at pick {worstPickNo} was the bad end, value {worstValueRank}. {team} should describe them as a pair. The grade is respectable, and the prices were not.",
      "Least-bad is the compliment available here. {bestPick} at pick {bestPickNo} earns it, with the value board back at {bestValueRank}. {worstPick} at pick {worstPickNo} does not, not at value {worstValueRank}. {team} can still win weeks. It will not be because the draft found a discount.",
      "Put the two reaches on the same line. {bestPick} at pick {bestPickNo} was the smaller one, value rank {bestValueRank}. {worstPick} at pick {worstPickNo} was the larger one, value rank {worstValueRank}. {team} drafted a puncher's chance at full price. Sometimes that is still a chance.",
    ],
    C: [
      "The middle of the pack did not come with a bargain. {bestPick} at pick {bestPickNo} was the smallest reach, and the value board had that name at {bestValueRank}. {worstPick} at pick {worstPickNo} reached further, with value at {worstValueRank}. {team} paid early for a roster that projects as average. That is a very C way to do it.",
      "{bestPick} at pick {bestPickNo} is the least-bad number on a card full of early ones. The value board said {bestValueRank}. {worstPick} at pick {worstPickNo} was less polite about it, against value {worstValueRank}. {team} drafted a coin flip and paid a cover charge. The fights still have to land.",
      "Neither end was cheap. {bestPick} at pick {bestPickNo} was merely less early, with the value board at {bestValueRank}. {worstPick} at pick {worstPickNo} was the reach people will remember, value rank {worstValueRank}. {team} can call the first one the highlight. It should not call it a discount.",
      "{team} drafted down the middle and still reached to get there. {bestPick} at pick {bestPickNo} was the gentle version, value {bestValueRank} on the board. {worstPick} at pick {worstPickNo} was the blunt version, value {worstValueRank}. Average plus early is still average. The receipt is just longer.",
      "Look at the kindest miss first. {bestPick} at pick {bestPickNo} qualifies, and the value board had {bestValueRank}. Then look at {worstPick} at pick {worstPickNo}, which does not qualify, at value {worstValueRank}. {team} is projected into the mushy middle for a reason. These two picks are part of it.",
      "A passing grade can still be an expensive one. {bestPick} at pick {bestPickNo} cost more than value rank {bestValueRank}. {worstPick} at pick {worstPickNo} cost more than that, against {worstValueRank}. {team} did not find a sale in either direction. The roster is fine, and the prices were not.",
      "{bestPick} survived as the best story only because {worstPick} is a harder one. Pick {bestPickNo} was still ahead of the value board's {bestValueRank}. Pick {worstPickNo} was further ahead of {worstValueRank}. {team} drafted a split decision the pricey way. Somebody still has to win the rounds.",
      "Say the quiet part. {bestPick} at pick {bestPickNo} was a reach, value rank {bestValueRank}. {worstPick} at pick {worstPickNo} was a bigger reach, value rank {worstValueRank}. {team} lands in the middle because the talent is ordinary and the prices were not. That is a clear card, if not a fun one.",
    ],
    D: [
      "The warning was about price. {bestPick} at pick {bestPickNo} was the least costly miss, and the value board still had that name at {bestValueRank}. {worstPick} at pick {worstPickNo} was the invoice, with value at {worstValueRank}. {team} did not find a bargain to point at. The best pick was just the smallest reach.",
      "{bestPick} at pick {bestPickNo} will be defended, and the defense is thin. The value board had {bestValueRank}. {worstPick} at pick {worstPickNo} is harder to defend, against value {worstValueRank}. {team} drafted downhill without a discount anywhere on the page. That is why the grade looks like a warning.",
      "Least-bad is as kind as this gets. {bestPick} went at pick {bestPickNo}, still early for a value rank of {bestValueRank}. {worstPick} at pick {worstPickNo} was earlier in spirit, with the value board at {worstValueRank}. {team} can prefer one reach to the other. Neither one was a plan the board would have signed.",
      "{team} paid up for {bestPick} at pick {bestPickNo}, and that was the good news, against value {bestValueRank}. {worstPick} at pick {worstPickNo} was the news, value rank {worstValueRank}. A rough draft is often just a list of early swings. This one is that list.",
      "There is no cheap win hiding in the highlights. {bestPick} at pick {bestPickNo} was still a reach, value board at {bestValueRank}. {worstPick} at pick {worstPickNo} reached past that, toward {worstValueRank}. {team} should camp with both numbers visible. Forgetting the prices is how a warning becomes a result.",
      "Rank the misses if you want a bright spot. {bestPick} at pick {bestPickNo} wins that sad contest, with the value board at {bestValueRank}. {worstPick} at pick {worstPickNo} loses it, value {worstValueRank}. {team} drafted a card that needs finishes just to get back to even. The prices are why.",
      "{bestPick} at pick {bestPickNo} was early, and {worstPick} at pick {worstPickNo} was the kind of early the value board notices, at {bestValueRank} and {worstValueRank}. {team} does not get to call the first one a coup. It gets to call it less painful.",
      "Put them side by side and the grade makes sense. {bestPick} at pick {bestPickNo} versus value {bestValueRank} is a reach. {worstPick} at pick {worstPickNo} versus value {worstValueRank} is a bigger one. {team} left the draft pointed the wrong way. The order of the reaches does not change the direction.",
    ],
    F: [
      "A dive usually looks like this up close. {bestPick} at pick {bestPickNo} was the least costly miss, and the value board still had that name at {bestValueRank}. {worstPick} at pick {worstPickNo} was the expensive one, with value at {worstValueRank}. {team} never found a bargain. The best pick was only the smallest reach.",
      "Do not hunt for a bargain that is not there. {bestPick} at pick {bestPickNo} was still early, value rank {bestValueRank} on the board. {worstPick} at pick {worstPickNo} was earlier in every way that matters, against {worstValueRank}. {team} drafted a disaster at full price. That is the whole story.",
      "{bestPick} at pick {bestPickNo} is the backhanded compliment, which means the value board had {bestValueRank} and the pick was still a reach. {worstPick} at pick {worstPickNo} does not even get the compliment, not at value {worstValueRank}. {team} can rank the misses. Ranking them does not make a good one appear.",
      "The highlight was a reach. {bestPick} left at pick {bestPickNo} while the value board said {bestValueRank}. The lowlight was {worstPick} at pick {worstPickNo}, value {worstValueRank}. {team} did not get a discount on the way to the bottom. The prices and the grade agree with each other.",
      "{team} will want one pick to defend. {bestPick} at pick {bestPickNo} is the candidate, and the value board had already parked that name at {bestValueRank}. {worstPick} at pick {worstPickNo} is not a candidate, value {worstValueRank}. Least costly is the best phrase available. Cheap is not.",
      "Look at the top of the card and the bottom together. {bestPick} at pick {bestPickNo} was a reach against value {bestValueRank}. {worstPick} at pick {worstPickNo} was a louder reach against value {worstValueRank}. {team} took a dive without finding a sale on the way down. The receipt matches the grade.",
      "If the room is looking for a bargain, it can stop. {bestPick} at pick {bestPickNo} was the closest, and the value board said {bestValueRank}. {worstPick} at pick {worstPickNo} was not close, at {worstValueRank}. {team} drafted early all night. The grade is what early all night looks like.",
      "Say it without decoration. {bestPick} at pick {bestPickNo} was still ahead of value rank {bestValueRank}. {worstPick} at pick {worstPickNo} was ahead of value rank {worstValueRank} by more. {team} has a least-bad reach and a worst reach. It does not have a bargain, and the grade knows it.",
    ],
  };
  return tails[band].map((text, index) => ({
    id: `${band}-p2-reach-${index + 1}`,
    text,
  }));
}

export const PARAGRAPH_1: Record<GradeBand, readonly StoryParagraph[]> = {
  A: A1,
  B: B1,
  C: C1,
  D: D1,
  F: F1,
};

export const PARAGRAPH_2_VALUE: Record<GradeBand, readonly StoryParagraph[]> = {
  A: valueStories("A"),
  B: valueStories("B"),
  C: valueStories("C"),
  D: valueStories("D"),
  F: valueStories("F"),
};

export const PARAGRAPH_2_REACH: Record<GradeBand, readonly StoryParagraph[]> = {
  A: reachStories("A"),
  B: reachStories("B"),
  C: reachStories("C"),
  D: reachStories("D"),
  F: reachStories("F"),
};

export function storiesFor(
  templates: readonly StoryParagraph[],
  facts: { unbooked: boolean; stacked: boolean },
): StoryParagraph[] {
  const ready = templates.filter((template) => {
    const needs = template.needs ?? [];
    if (needs.includes("unbooked") && !facts.unbooked) return false;
    if (needs.includes("stacked") && !facts.stacked) return false;
    return true;
  });
  if (ready.length > 0) return ready;
  return templates.filter((template) => (template.needs ?? []).length === 0);
}
