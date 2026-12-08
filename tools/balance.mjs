// Balance harness: the swap-gate evidence for the v4 tuning.
// AI against AI (mirror formations, Pro, clear festival night)
// measures whether the two seven-a-side teams share possession
// and passing honestly, whether worked moves, crosses, corners
// and the pressing trap fire without breaking the match, and
// whether matches reach full-time with believable scorelines; a
// weather sweep repeats the mirror under rain, snow, breeze and
// downpour to prove the festival weather stays fair; autopilot
// against AI measures the screenshot driver's matches the same
// way. The v3 baseline (5-a-side, 10 matches): possession
// 50.8/49.2, passes 105.0/103.4 (ratio 0.98), 4.50 goals/match,
// first-to-5 2/10, reached 180s 8/10.
// Run: node tools/balance.mjs [aiMatches] [autoMatches]

import { createRandom } from '../game/src/random.js';
import { createWorld } from '../game/src/world.js';
import { createAutopilot } from '../game/src/shots.js';
import { STEP } from '../game/src/config.js';

function playAiVsAi(seed, weatherId = 'clear') {
  const world = createWorld(createRandom(seed));
  world.reset({ difficultyIndex: 1, bothAI: true, clubHome: 0, clubAway: 1, homeFormation: 0, awayFormation: 0, weatherId });
  const limit = Math.floor(600 / STEP);
  let steps = 0;
  while (world.state.phase !== 'fulltime' && steps < limit) { world.step(STEP); steps += 1; }
  return summarise(world, seed);
}

function playAutopilotVsAi(seed) {
  const world = createWorld(createRandom(seed));
  world.reset({ difficultyIndex: 1 });
  const autopilot = createAutopilot();
  const limit = Math.floor(600 / STEP);
  let steps = 0;
  while (world.state.phase !== 'fulltime' && steps < limit) {
    world.step(STEP, autopilot.input(world.state, STEP));
    steps += 1;
  }
  return summarise(world, seed);
}

function summarise(world, seed) {
  const s = world.state;
  return {
    seed,
    score: [...s.score],
    clock: Math.round(s.clock * 10) / 10,
    reason: s.winReason,
    poss: [world.possessionPercent(0), world.possessionPercent(1)],
    passes: [s.stats[0].passes, s.stats[1].passes],
    shots: [s.stats[0].shots, s.stats[1].shots],
    style: [s.style[0].total, s.style[1].total],
    goals: s.score[0] + s.score[1],
    corners: s.stats[0].corners + s.stats[1].corners,
    crosses: s.stats[0].crosses + s.stats[1].crosses,
    headers: s.stats[0].headers + s.stats[1].headers,
    worked: s.stats[0].workedMoves + s.stats[1].workedMoves,
    press: s.stats[0].pressTurnovers + s.stats[1].pressTurnovers,
    cards: s.stats[0].yellows + s.stats[1].yellows + s.stats[0].reds + s.stats[1].reds,
    reds: s.stats[0].reds + s.stats[1].reds,
    passesPerGoal: (s.stats[0].passes + s.stats[1].passes) / Math.max(1, s.score[0] + s.score[1]),
  };
}

function report(label, rows) {
  const mean = (f) => rows.reduce((a, r) => a + f(r), 0) / rows.length;
  const firstTo5 = rows.filter((r) => r.reason === 'first-to-five').length;
  const fullTime = rows.filter((r) => r.clock >= 180).length;
  console.log(`--- ${label} (${rows.length} matches) ---`);
  for (const r of rows) console.log(JSON.stringify(r));
  console.log(`mean possession ${mean((r) => r.poss[0]).toFixed(1)}% / ${mean((r) => r.poss[1]).toFixed(1)}%`);
  console.log(`mean passes ${mean((r) => r.passes[0]).toFixed(1)} / ${mean((r) => r.passes[1]).toFixed(1)} ratio ${(mean((r) => r.passes[1]) / mean((r) => r.passes[0])).toFixed(2)}`);
  console.log(`passes per possession-point ${(mean((r) => r.passes[0]) / mean((r) => r.poss[0])).toFixed(2)} / ${(mean((r) => r.passes[1]) / mean((r) => r.poss[1])).toFixed(2)}`);
  console.log(`mean goals/match ${mean((r) => r.goals).toFixed(2)} dist ${rows.map((r) => r.goals).sort((a, b) => a - b).join(',')}`);
  console.log(`mean clock ${mean((r) => r.clock).toFixed(1)}s first-to-5 ${firstTo5}/${rows.length} reached 180s ${fullTime}/${rows.length}`);
  console.log(`mean style ${mean((r) => r.style[0]).toFixed(0)} / ${mean((r) => r.style[1]).toFixed(0)}`);
  console.log(`mean passes/goal ${mean((r) => r.passesPerGoal).toFixed(1)} corners ${mean((r) => r.corners).toFixed(1)} crosses ${mean((r) => r.crosses).toFixed(1)} headers ${mean((r) => r.headers).toFixed(1)} worked ${mean((r) => r.worked).toFixed(2)} press ${mean((r) => r.press).toFixed(1)} cards ${mean((r) => r.cards).toFixed(1)} reds ${mean((r) => r.reds).toFixed(2)}`);
  console.log(`scorelines ${rows.map((r) => r.score.join('-')).join(' ')}`);
  return { poss: mean((r) => r.poss[0]), goals: mean((r) => r.goals), firstTo5, fullTime };
}

const aiCount = Number(process.argv[2] || 40);
const autoCount = Number(process.argv[3] || 20);
const aiRows = [];
for (let seed = 1; seed <= aiCount; seed += 1) aiRows.push(playAiVsAi(seed));
report('V4 AI-vs-AI, Pro, mirror 2-3-1, clear', aiRows);
for (const weatherId of ['rain', 'snow', 'breeze', 'downpour']) {
  const rows = [];
  for (let seed = 1; seed <= 10; seed += 1) rows.push(playAiVsAi(seed, weatherId));
  report(`V4 AI-vs-AI weather sweep: ${weatherId}`, rows);
}
const autoRows = [];
for (let seed = 1; seed <= autoCount; seed += 1) autoRows.push(playAutopilotVsAi(seed));
report('V4 autopilot LRO vs AI PCR, Pro', autoRows);
