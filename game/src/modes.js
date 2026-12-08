// The five ways to play the festival. The cup and the league are
// season structures over the sixteen clubs; the shootout, the
// golden-goal sprint and the training yard are single-session
// modes built on the same shooting, keeper and style rules, so
// the one rule prices every mode the same way.

export const MODES = [
  { id: 'cup', name: 'Lantern Cup', brief: '16 clubs, 4 groups, 6 rounds to the final', key: 'C' },
  { id: 'league', name: 'Street League', brief: '16 clubs, 15 rounds, style breaks level points', key: 'L' },
  { id: 'shootout', name: 'Lantern Shootout', brief: 'Best of 5 penalties, top-bin pens pay x3', key: 'S' },
  { id: 'golden', name: 'Golden Goal', brief: 'First goal wins, style decides a stalemate', key: 'G' },
  { id: 'training', name: 'Training Yard', brief: '6 scored challenges against the clock', key: 'T' },
];

export function modeById(id) {
  return MODES.find((mode) => mode.id === id) || MODES[0];
}

// Golden-goal sprint rules: the first goal ends it; if ninety
// seconds pass goalless, the higher style total wins, then shots
// on target, then the home club.
export const GOLDEN_MODE_SECONDS = 90;

export function goldenModeWinner(score, style, onTarget) {
  if (score[0] !== score[1]) return score[0] > score[1] ? 0 : 1;
  if (style[0] !== style[1]) return style[0] > style[1] ? 0 : 1;
  if (onTarget[0] !== onTarget[1]) return onTarget[0] > onTarget[1] ? 0 : 1;
  return 0;
}
