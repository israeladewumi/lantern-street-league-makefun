// The sixteen star players: one named talisman per club, each with
// a trait that pays real style points when its condition is met.
// The HUD names the star on the ball, the goal banner itemises the
// trait bonus beside the zone arithmetic, and the cup simulator
// draws its scorers toward the stars the way a season does.

export const STARS = [
  { id: 'binsmith', title: 'The Binsmith', trait: 'Top-bin goals pay +25%', test: (s) => s.zoneLabel === 'top bins', bonusPct: 0.25 },
  { id: 'first-touch', title: 'First Touch', trait: 'First-time goals pay +25%', test: (s) => s.firstTime, bonusPct: 0.25 },
  { id: 'counter-king', title: 'Counter King', trait: 'Counter-attack goals pay +30%', test: (s) => s.counterGoal, bonusPct: 0.30 },
  { id: 'post-poet', title: 'Post Poet', trait: 'Post finishes pay +25%', test: (s) => s.zoneLabel.includes('post'), bonusPct: 0.25 },
  { id: 'surge-lighter', title: 'Surge Lighter', trait: 'Surge goals pay +25%', test: (s) => s.surgeGoal, bonusPct: 0.25 },
  { id: 'wrong-way', title: 'Wrong-Way Artist', trait: 'Wrong-way goals pay +25%', test: (s) => s.keeperWrongWay, bonusPct: 0.25 },
  { id: 'rain-dancer', title: 'Rain Dancer', trait: 'Wet-weather goals pay +30%', test: (s) => s.weatherHard, bonusPct: 0.30 },
  { id: 'golden-hour', title: 'Golden Hour', trait: 'Goals after 30 minutes pay +20%', test: (s) => s.minute >= 30, bonusPct: 0.20 },
  { id: 'one-two', title: 'One-Two Weaver', trait: 'One-two goals pay +25%', test: (s) => s.assist === 'one-two', bonusPct: 0.25 },
  { id: 'through-ball', title: 'Through-Ball Poet', trait: 'Through-ball goals pay +25%', test: (s) => s.assist === 'through', bonusPct: 0.25 },
  { id: 'placed', title: 'The Placeman', trait: 'Placed finishes pay +40%', test: (s) => s.zoneLabel.startsWith('placed'), bonusPct: 0.40 },
  { id: 'closer', title: 'The Closer', trait: 'Winning goals pay +30%', test: (s) => s.winningGoal, bonusPct: 0.30 },
  { id: 'opener', title: 'The Opener', trait: 'First goals pay +25%', test: (s) => s.firstGoal, bonusPct: 0.25 },
  { id: 'equaliser', title: 'The Equaliser', trait: 'Levelling goals pay +30%', test: (s) => s.equaliser, bonusPct: 0.30 },
  { id: 'hat-trick', title: 'Hat-Trick Hunter', trait: 'Third goals pay +50%', test: (s) => s.scorerGoals >= 3, bonusPct: 0.50 },
  { id: 'festival', title: 'Festival Favourite', trait: 'Every goal pays +15%', test: () => true, bonusPct: 0.15 },
];

export function starById(id) {
  return STARS.find((star) => star.id === id) || null;
}

// The star part of a goal's style price: the trait percentage of
// the zone base, itemised so the banner can show it. Returns null
// when the scorer is not a star or the trait does not fire.
export function starStylePart(starId, shotFacts, zoneBaseValue) {
  const star = starById(starId);
  if (!star || !star.test(shotFacts)) return null;
  return {
    label: `STAR ${star.title.toUpperCase()} +${Math.round(star.bonusPct * 100)}%`,
    value: Math.round(zoneBaseValue * star.bonusPct),
    star,
  };
}
