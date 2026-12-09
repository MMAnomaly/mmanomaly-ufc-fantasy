/** Templated draft-grade lines. The roster is the joke. The person is not. */
export const HEADLINES: Record<string, string[]> = {
  "A+": [
    "{team} just drafted a main event and called it a Wednesday.",
    "The judges already have {team} ahead on the cards.",
    "{team} walked in with a title shot and left with the belt.",
  ],
  A: [
    "{team} built a contender, then had the nerve to look calm about it.",
    "This roster came to fight. The rest of the league can hold the pads.",
    "{team} drafted like the octagon was rented in their name.",
  ],
  "A-": [
    "{team} is one good camp away from being the problem.",
    "A sharp card with one round left on the table. Annoying, in a good way.",
    "{team} drafted a contender and left the celebration for later.",
  ],
  "B+": [
    "{team} is a live underdog with good takedown defense.",
    "Solid work. Not a highlight reel, but the scorecards are friendly.",
    "{team} will not be the meme of this draft. That is a compliment.",
  ],
  B: [
    "{team} drafted a respectable five-rounder. No robbery required.",
    "A competent roster. The kind that wins a decision and goes home.",
    "{team} did the homework. The highlight is just still in the second round.",
  ],
  "B-": [
    "{team} is fine, which in a draft room is a daring thing to admit.",
    "Not bad. Not a finish. A clear round that nobody will gif.",
    "{team} left with a roster that can win, if the other side blinks.",
  ],
  "C+": [
    "{team} drafted a split decision and is arguing with the replay.",
    "There is a roster here. It just needs a better corner between rounds.",
    "{team} swung for volume. The significant strikes are still being counted.",
  ],
  C: [
    "{team} went the distance and neither fighter looked thrilled.",
    "A perfectly average draft. The crowd did the wave out of pity.",
    "{team} built a roster that will be someone's tough out. Eventually.",
  ],
  "C-": [
    "{team} is one bad weight cut away from a very long season.",
    "The plan was there. The execution left with the stool.",
    "{team} drafted a fight that goes to the cards and loses the crowd.",
  ],
  "D+": [
    "{team} spent the draft measuring the fence.",
    "This roster needs a camp, a new game plan, and maybe a new entrance song.",
    "{team} left some very winnable rounds in the draft room.",
  ],
  D: [
    "{team} drafted like the instructions were in a language they do not speak.",
    "The tale of the tape is doing a lot of work for {team}.",
    "A roster with heart. The scorecards have not been informed.",
  ],
  "D-": [
    "{team} just donated several rounds to the judges.",
    "This draft was a clinch that never turned into offense.",
    "{team} will be someone's stepping stone, and the step is quite low.",
  ],
  "F+": [
    "{team} heard the bell and started checking their phone.",
    "There is effort. There is not a lot of offense.",
    "{team} drafted a fight that gets stopped for lack of action.",
  ],
  F: [
    "{team} built a roster the commentary team will call 'game.'",
    "The draft happened to {team}. That is the kindest version.",
    "{team} left the cage without throwing the obvious combinations.",
  ],
  "F-": [
    "{team} drafted a highlight for somebody else.",
    "This roster needs a rematch with the draft board.",
    "{team} went five rounds and lost all five. Respect the commitment.",
  ],
};

export const STEALS = [
  "Pick {pick}, {fighter} at {slot}, is a steal. Everybody else was still reading the tale of the tape.",
  "{fighter} at pick {pick} is the late-card finish {team} had no business finding.",
  "Taking {fighter} at {pick} {how} is how you rob a round without the judges noticing.",
  "{fighter} in round {round} is value. The rest of the room donated that pick.",
  "Pick {pick} on {fighter} is a takedown the defense never saw.",
  "{team} grabbed {fighter} at {pick}. That is a stolen round, scored 10-8.",
  "{fighter} this late is the definition of still having a gas tank.",
  "Round {round}: {fighter} at {slot} is the bargain of the card.",
];

export const REACHES = [
  "Pick {pick} on {fighter} is a reach. The cage door was still open and {team} swung anyway.",
  "{fighter} at {pick} {how} is how a round gets donated.",
  "Spending pick {pick} on {fighter} is a calf kick to your own lead leg.",
  "{team} reached for {fighter} in round {round}. The counter was sitting right there.",
  "Pick {pick}, {slot}: {fighter} is a lot of draft capital for that spot on the card.",
  "{fighter} this early is a flying knee that misses and lands {team} on the canvas.",
  "Round {round} belonged to someone else until {team} called {fighter}'s name.",
  "{fighter} at pick {pick} is the kind of overpay that shows up on the scorecard.",
];

export const ROUND_GOOD = [
  "Round {round}: {fighter} at {slot} is a clean round, taken {how}.",
  "{team} won round {round} with {fighter}. No replay needed.",
  "Pick {pick}, {fighter}. That is competent violence, which is the goal.",
  "Round {round} goes to {team}. {fighter} fits {slot} and the timing was right.",
  "{fighter} in round {round} is a body shot that actually lands.",
];

export const ROUND_MID = [
  "Round {round}: {fighter} at {slot} is a close frame. {team} took it {how}.",
  "Pick {pick} on {fighter} is neither a robbery nor a masterpiece.",
  "Round {round} is a clinch. {fighter} does the job and nobody starts a chant.",
  "{team} spent round {round} on {fighter}. Reasonable. Forgettable. Fine.",
  "{fighter} at pick {pick} keeps the roster honest and the group chat quiet.",
];

export const ROUND_BAD = [
  "Round {round}: {fighter} at {slot} is a lost frame, taken {how}.",
  "Pick {pick} on {fighter} is the round {team} will pretend was a setup.",
  "{fighter} in round {round} is a missed combination and a long walk back to the stool.",
  "Round {round} got away. {fighter} was the swing, and the counter was available.",
  "{team} used pick {pick} on {fighter}. The judges saw it. Unfortunately.",
];

export const STRENGTHS = [
  "{class} is the division this roster actually came to fight.",
  "The {class} spot is the main event of {team}'s draft.",
  "{class} is carrying the card. Everyone else can hold the buckets.",
  "{team} did their best work at {class}. The rest is undercard.",
  "If this roster has a belt, it is hanging in the {class} locker.",
];

export const WEAKNESSES = [
  "{class} looks like a short-notice replacement who missed the weight.",
  "The {class} pick is the round {team} gave away.",
  "{class} is the hole in the card. Tape it up and hope the judges blink.",
  "{team} drafted {class} like the walkout music ran long.",
  "The {class} slot is doing the least and charging full price.",
];

export const NOTES: Record<"A" | "B" | "C" | "D" | "F", string[]> = {
  A: [
    "Commissioner's note: {team} drafted a contender. Try not to celebrate like the belt is already engraved.",
    "Commissioner's note: this is a main-event roster. The season still has to be fought.",
    "Commissioner's note: {grade} is a loud grade. The octagon does not care about your group chat.",
  ],
  B: [
    "Commissioner's note: {team} is live. That is not the same thing as already winning.",
    "Commissioner's note: a good card. Do not turn a decision win into a press conference.",
    "Commissioner's note: {grade} means the roster can win rounds. Go win them.",
  ],
  C: [
    "Commissioner's note: {team} drafted a split decision. The season is the replay.",
    "Commissioner's note: {grade} is a fair card. Nobody was robbed. Nobody was finished.",
    "Commissioner's note: there is a roster here. It needs a better game plan than hope.",
  ],
  D: [
    "Commissioner's note: {team} left rounds on the table. The season is a long rematch.",
    "Commissioner's note: {grade} is a warning, not an obituary. Camps exist for a reason.",
    "Commissioner's note: the draft was a clinch. The season is when you have to throw.",
  ],
  F: [
    "Commissioner's note: {team} drafted a highlight for someone else. The season can still be ugly in a useful way.",
    "Commissioner's note: {grade} is the scorecard. It is not a personality. Fix the roster by winning fights.",
    "Commissioner's note: that was a rough draft, literally. The bell for the season has not rung.",
  ],
};
