// The medal wall: sixty honours across finishing, style,
// teamwork, defence, drama, the cup, the weather and the other
// modes. Every condition reads numbers the match, the season or
// the mode actually produced; the hub screen shows the wall
// filling in and the full-time screen names the new unlocks.

export const MEDALS = [
  { id: 'first-blood', name: 'First Blood', hint: 'Score the first goal of a match' },
  { id: 'top-bin', name: 'Top Bin', hint: 'Score into the top bins' },
  { id: 'top-bin-brace', name: 'Top Bin Brace', hint: 'Two top-bin goals in one match' },
  { id: 'top-bin-treble', name: 'Top Bin Treble', hint: 'Three top-bin goals in one match' },
  { id: 'first-time', name: 'First-Time Finisher', hint: 'Score a first-time finish' },
  { id: 'far-post', name: 'Far Post Artist', hint: 'Score at the far post' },
  { id: 'near-post', name: 'Near Post Sniper', hint: 'Score at the near post' },
  { id: 'placed-master', name: 'Placed Master', hint: 'Two placed finishes in one match' },
  { id: 'wrong-way', name: 'Wrong Way', hint: 'Send the keeper the wrong way' },
  { id: 'brace', name: 'Brace', hint: 'One player scores twice in a match' },
  { id: 'hat-trick', name: 'Hat-Trick Hero', hint: 'One player scores three in a match' },
  { id: 'five-star', name: 'Five-Star', hint: 'Reach five goals in a match' },
  { id: 'style-500k', name: 'Style 500K', hint: 'Bank 500,000 style in a match' },
  { id: 'style-1m', name: 'Style Million', hint: 'Bank 1,000,000 style in a match' },
  { id: 'style-2m', name: 'Style Two Million', hint: 'Bank 2,000,000 style in a match' },
  { id: 'style-5m-season', name: 'Style 5M Season', hint: 'Bank 5,000,000 style in one season' },
  { id: 'style-10m-season', name: 'Style 10M Season', hint: 'Bank 10,000,000 style in one season' },
  { id: 'surge-goal', name: 'Surge Goal', hint: 'Score under a Lantern Surge' },
  { id: 'surge-double', name: 'Surge Double', hint: 'Two surge goals in one season' },
  { id: 'lantern-lighter', name: 'Lantern Lighter', hint: 'Light three lanterns in a match' },
  { id: 'lantern-season', name: 'Festival of Light', hint: 'Light 15 lanterns in one season' },
  { id: 'woodwork-twice', name: 'Woodwork Twice', hint: 'Hit the post twice in a match' },
  { id: 'playmaker', name: 'Playmaker', hint: 'Complete 25 passes in a match' },
  { id: 'playmaker-40', name: 'Pass Master', hint: 'Complete 40 passes in a match' },
  { id: 'one-two-artist', name: 'One-Two Artist', hint: 'Play 3 one-twos in a match' },
  { id: 'one-two-season', name: 'One-Two Weaver', hint: 'Play 10 one-twos in one season' },
  { id: 'through-king', name: 'Through-Ball King', hint: 'Play 5 through balls in a match' },
  { id: 'through-season', name: 'Through-Ball Poet', hint: 'Play 15 through balls in one season' },
  { id: 'star-turn', name: 'Star Turn', hint: 'Your star scores a goal' },
  { id: 'star-season', name: 'Star Season', hint: 'Your star scores 5 in one season' },
  { id: 'clean-sheet', name: 'Clean Sheet', hint: 'Win a match without conceding' },
  { id: 'wall', name: 'The Wall', hint: 'Win 12 tackles in a match' },
  { id: 'wall-20', name: 'Iron Wall', hint: 'Win 20 tackles in a match' },
  { id: 'knockout-shutout', name: 'Knockout Shutout', hint: 'Clean sheet in a knockout round' },
  { id: 'counter-proof', name: 'Counter-Proof', hint: 'Win after facing 2 counters' },
  { id: 'comeback', name: 'Comeback Kings', hint: 'Win after trailing in a match' },
  { id: 'last-minute', name: 'Last-Minute Winner', hint: 'Winning goal after the 35th minute' },
  { id: 'golden-touch', name: 'Golden Touch', hint: 'Win a match on golden goal' },
  { id: 'counter-goal', name: 'Counter Strike', hint: 'Score during your counter window' },
  { id: 'counter-brace', name: 'Counter Brace', hint: 'Two counter goals in one season' },
  { id: 'equaliser-hero', name: 'Equaliser Hero', hint: 'Level the score and go on to win' },
  { id: 'fast-opener', name: 'Fast Opener', hint: 'Score inside the first 5 minutes' },
  { id: 'rout', name: 'The Rout', hint: 'Win a match by three goals' },
  { id: 'thriller', name: 'The Thriller', hint: 'Win a match with 7+ total goals' },
  { id: 'group-winner', name: 'Group Winners', hint: 'Top your cup group' },
  { id: 'quarter-finalist', name: 'Quarter-Finalist', hint: 'Reach the quarter-finals' },
  { id: 'semi-finalist', name: 'Semi-Finalist', hint: 'Reach the semi-finals' },
  { id: 'finalist', name: 'Cup Finalist', hint: 'Reach the Lantern Cup final' },
  { id: 'champions', name: 'Champions', hint: 'Lift the Lantern Cup' },
  { id: 'full-run', name: 'Full Run', hint: 'Play all six cup rounds' },
  { id: 'golden-boot', name: 'Golden Boot', hint: 'Finish the cup with the top scorer' },
  { id: 'style-kings', name: 'Style Kings', hint: 'Finish the cup with the top style total' },
  { id: 'rain-winner', name: 'Rain Winner', hint: 'Win in Lantern Rain or the Downpour' },
  { id: 'snow-winner', name: 'Snow Winner', hint: 'Win in Paper Snow' },
  { id: 'breeze-winner', name: 'Breeze Winner', hint: 'Win in the River Breeze or Mist' },
  { id: 'weather-season', name: 'All-Weather', hint: 'Score under 3 different skies in a season' },
  { id: 'shootout-winner', name: 'Shootout Winner', hint: 'Win a Lantern Shootout' },
  { id: 'shootout-perfect', name: 'Perfect Five', hint: 'Score all 5 shootout penalties' },
  { id: 'golden-sprinter', name: 'Golden Sprinter', hint: 'Win Golden Goal inside 30 seconds' },
  { id: 'training-star', name: 'Training Star', hint: 'Beat a Training Yard target score' },
];

// Check one finished player match against the wall. Facts come
// from world.matchFacts(); context carries the round and the
// season aggregates the cup or league has banked so far.
export function medalsForMatch(facts, context, alreadyEarned) {
  const earned = [];
  const award = (id, condition) => {
    if (condition && !alreadyEarned.has(id) && !earned.includes(id)) earned.push(id);
  };
  const knockout = ['quarter', 'semi', 'final'].includes(context.roundId);
  const season = context.season || {};

  award('first-blood', facts.scoredFirst);
  award('top-bin', facts.topBinGoals >= 1);
  award('top-bin-brace', facts.topBinGoals >= 2);
  award('top-bin-treble', facts.topBinGoals >= 3);
  award('first-time', facts.firstTimeGoals >= 1);
  award('far-post', facts.farPostGoals >= 1);
  award('near-post', facts.nearPostGoals >= 1);
  award('placed-master', facts.placedGoals >= 2);
  award('wrong-way', facts.wrongWayGoals >= 1);
  award('brace', facts.bestScorerGoals >= 2);
  award('hat-trick', facts.bestScorerGoals >= 3);
  award('five-star', facts.goalsFor >= 5);
  award('style-500k', facts.stylePoints >= 500000);
  award('style-1m', facts.stylePoints >= 1000000);
  award('style-2m', facts.stylePoints >= 2000000);
  award('style-5m-season', context.seasonStylePoints >= 5000000);
  award('style-10m-season', context.seasonStylePoints >= 10000000);
  award('surge-goal', facts.surgeGoals >= 1);
  award('surge-double', (season.surgeGoals || 0) >= 2);
  award('lantern-lighter', facts.lanternsLit >= 3);
  award('lantern-season', (season.lanterns || 0) >= 15);
  award('woodwork-twice', facts.posts >= 2);
  award('playmaker', facts.passes >= 25);
  award('playmaker-40', facts.passes >= 40);
  award('one-two-artist', facts.oneTwos >= 3);
  award('one-two-season', (season.oneTwos || 0) >= 10);
  award('through-king', facts.throughBalls >= 5);
  award('through-season', (season.throughBalls || 0) >= 15);
  award('star-turn', facts.starGoals >= 1);
  award('star-season', (season.starGoals || 0) >= 5);
  award('clean-sheet', facts.won && facts.conceded === 0);
  award('wall', facts.tackles >= 12);
  award('wall-20', facts.tackles >= 20);
  award('knockout-shutout', knockout && facts.conceded === 0 && facts.won);
  award('counter-proof', facts.won && facts.countersFaced >= 2);
  award('comeback', facts.won && facts.trailed);
  award('last-minute', facts.won && facts.winningGoalMinute >= 35);
  award('golden-touch', facts.won && facts.winReason === 'golden-goal');
  award('counter-goal', facts.counterGoals >= 1);
  award('counter-brace', (season.counterGoals || 0) >= 2);
  award('equaliser-hero', facts.won && facts.equaliserScored);
  award('fast-opener', facts.firstGoalMinute > 0 && facts.firstGoalMinute <= 5);
  award('rout', facts.won && facts.goalsFor - facts.conceded >= 3);
  award('thriller', facts.won && facts.goalsFor + facts.conceded >= 7);
  award('group-winner', context.isCup && context.wonGroup);
  award('quarter-finalist', context.isCup && context.reachedQuarter);
  award('semi-finalist', context.isCup && context.reachedSemi);
  award('finalist', context.isCup && context.reachedFinal);
  award('champions', context.isCup && context.wonCup);
  award('full-run', context.isCup && context.matchesPlayed >= 6);
  award('golden-boot', context.wonCup && context.playerClubTopScorer);
  award('style-kings', context.wonCup && context.topStyle);
  award('rain-winner', facts.won && (facts.weatherId === 'rain' || facts.weatherId === 'downpour'));
  award('snow-winner', facts.won && facts.weatherId === 'snow');
  award('breeze-winner', facts.won && (facts.weatherId === 'breeze' || facts.weatherId === 'mist'));
  award('weather-season', (season.weathersScored || 0) >= 3);
  return earned;
}

export function medalsForShootout(result, alreadyEarned) {
  const earned = [];
  if (result.winner === 0 && !alreadyEarned.has('shootout-winner')) earned.push('shootout-winner');
  if (result.scored[0] >= 5 && result.taken[0] === 5 && !alreadyEarned.has('shootout-perfect')) earned.push('shootout-perfect');
  return earned;
}

export function medalsForGolden(facts, alreadyEarned) {
  const earned = [];
  if (facts.won && facts.seconds <= 30 && !alreadyEarned.has('golden-sprinter')) earned.push('golden-sprinter');
  if (facts.won && facts.winReason === 'golden-goal' && !alreadyEarned.has('golden-touch')) earned.push('golden-touch');
  return earned;
}

export function medalsForTraining(score, target, alreadyEarned) {
  return score >= target && !alreadyEarned.has('training-star') ? ['training-star'] : [];
}

export function medalById(id) {
  return MEDALS.find((medal) => medal.id === id) || null;
}

export function medalCount(earned) {
  return MEDALS.filter((medal) => earned.has(medal.id)).length;
}
