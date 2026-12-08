// The Training Yard: six scored challenges run inside real
// matches against the clock. Each challenge reads the same
// match facts the medal wall judges, so a drill score is the
// game measuring itself, not a separate minigame economy.
// Beat the target to bank the Training Star medal.

export const CHALLENGES = [
  {
    id: 'top-bin-target', name: 'Top-Bin Target', seconds: 90, target: 3,
    brief: 'Score 3 top-bin goals in 90 seconds',
    score: (facts) => facts.topBinGoals,
    progress: (facts) => `${facts.topBinGoals}/3 top bins`,
  },
  {
    id: 'first-time-clinic', name: 'First-Time Clinic', seconds: 90, target: 3,
    brief: 'Score 3 first-time finishes in 90 seconds',
    score: (facts) => facts.firstTimeGoals,
    progress: (facts) => `${facts.firstTimeGoals}/3 first-time`,
  },
  {
    id: 'counter-sprint', name: 'Counter Sprint', seconds: 90, target: 1,
    brief: 'Score during your counter window',
    score: (facts) => facts.counterGoals,
    progress: (facts) => `${facts.counterGoals}/1 counter goals`,
  },
  {
    id: 'post-precision', name: 'Post Precision', seconds: 90, target: 2,
    brief: 'Hit the post twice in 90 seconds',
    score: (facts) => facts.posts,
    progress: (facts) => `${facts.posts}/2 posts`,
  },
  {
    id: 'surge-builder', name: 'Surge Builder', seconds: 120, target: 1,
    brief: 'Light 3 lanterns and score a surge goal',
    score: (facts) => facts.surgeGoals,
    progress: (facts) => `${facts.lanternsLit} lanterns · ${facts.surgeGoals}/1 surge goals`,
  },
  {
    id: 'style-million', name: 'Style Million', seconds: 120, target: 1000000,
    brief: 'Bank 1,000,000 style in 120 seconds',
    score: (facts) => facts.stylePoints,
    progress: (facts) => `${facts.stylePoints.toLocaleString('en-GB')}/1,000,000 style`,
  },
];

export function challengeById(id) {
  return CHALLENGES.find((challenge) => challenge.id === id) || CHALLENGES[0];
}

export function judgeChallenge(challenge, facts) {
  const score = challenge.score(facts);
  return { score, target: challenge.target, passed: score >= challenge.target, progress: challenge.progress(facts) };
}
