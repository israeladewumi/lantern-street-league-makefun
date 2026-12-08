// Headless playtest: proves a full match reaches full-time with
// lanterns lit and style banked in millions, a whole 16-club cup
// and a 15-round league complete with champions and medals, the
// shootout, golden-goal and training modes resolve, weather
// stays fair, and every number in the entry title is true in
// code. Runs the exact world the browser runs. Run:
// node tools/playtest.mjs

import { createRandom } from '../game/src/random.js';
import { createWorld } from '../game/src/world.js';
import { createAutopilot, resultForFixture, startFixture } from '../game/src/shots.js';
import { createCup } from '../game/src/cup.js';
import { createLeague } from '../game/src/league.js';
import { createShootout, shootoutAutopilotInput } from '../game/src/shootout.js';
import { CHALLENGES, judgeChallenge } from '../game/src/training.js';
import { priceGoal } from '../game/src/style.js';
import { CUP_ROUNDS, DIFFICULTIES, FORMATIONS, HALF_SECONDS, HALVES, SHOT_ZONES, SQUAD_SIZE, STEP, WIN_GOALS } from '../game/src/config.js';
import { CLUBS, totalNamedPlayers } from '../game/src/clubs.js';
import { MEDALS } from '../game/src/medals.js';
import { MODES } from '../game/src/modes.js';
import { STADIUMS } from '../game/src/stadiums.js';
import { STARS } from '../game/src/stars.js';
import { WEATHERS } from '../game/src/weather.js';
import { CELEBRATIONS } from '../game/src/celebrations.js';

function playMatch(seed, options = {}, maxSeconds = 600) {
  const world = createWorld(createRandom(seed));
  world.reset({ difficultyIndex: 1, ...options });
  const autopilot = createAutopilot();
  const limit = Math.floor(maxSeconds / STEP);
  let steps = 0;
  while (world.state.phase !== 'fulltime' && steps < limit) {
    world.step(STEP, autopilot.input(world.state, STEP));
    steps += 1;
  }
  return world;
}

let failures = 0;
function check(label, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label} ${detail}`);
  if (!ok) failures += 1;
}

// Test 1: a Pro match runs to full-time with goals, lanterns and
// style in the hundreds of thousands.
const pro = playMatch(1);
check('full-time reached', pro.state.phase === 'fulltime', `phase=${pro.state.phase} clock=${pro.state.clock.toFixed(1)}`);
check('goals registered', pro.state.scorers.length >= 1, `scorers=${pro.state.scorers.length} score=${pro.state.score[0]}-${pro.state.score[1]}`);
check('score matches scorers', pro.state.score[0] + pro.state.score[1] === pro.state.scorers.length, `score=${pro.state.score[0]}-${pro.state.score[1]}`);
check('style banked in millions scale', pro.state.style[0].total + pro.state.style[1].total >= 100000, `style=${pro.state.style[0].total}-${pro.state.style[1].total}`);
check('every goal priced >= 100k', pro.state.scorers.every((g) => g.styleTotal >= 100000), `priced=${pro.state.scorers.map((g) => g.styleTotal).join(',')}`);
check('lanterns lit', pro.state.lanternsLitTotal[0] + pro.state.lanternsLitTotal[1] >= 1, `lanterns=${pro.state.lanternsLitTotal.join('-')} surges=${pro.state.surgesTotal.join('-')}`);
const facts = pro.matchFacts(0);
check('facts carry lanterns/weather', facts.lanternsLit >= 0 && facts.weatherId === 'clear' && facts.posts >= 0, `facts lanterns=${facts.lanternsLit} weather=${facts.weatherId} posts=${facts.posts} countersFaced=${facts.countersFaced}`);
for (const line of pro.state.eventLog) console.log(`  event ${line}`);

// Test 2: determinism.
const again = playMatch(1);
check('deterministic rerun', JSON.stringify(again.state.score) === JSON.stringify(pro.state.score)
  && again.state.style[0].total === pro.state.style[0].total, `score=${again.state.score[0]}-${again.state.score[1]} style=${again.state.style[0].total}`);

// Test 3: style arithmetic in millions.
const topBinFirstTime = priceGoal({ zoneLabel: 'top bins', firstTime: true, keeperWrongWay: false }, 'one-two');
check('top-bin first-time one-two pays 650,000', topBinFirstTime.total === 650000, `total=${topBinFirstTime.total}`);
const maxGoal = priceGoal({ zoneLabel: 'top bins', firstTime: true, keeperWrongWay: true }, 'one-two', { surge: true, starId: 'binsmith', weatherHard: true, facts: {} });
check('surge star rain top bin pays 1,385,000', maxGoal.total === 1385000, `total=${maxGoal.total} parts=${maxGoal.parts.map((p) => `${p.label}=${p.value}`).join(' ')}`);
const placed = priceGoal({ zoneLabel: 'placed near post', firstTime: false, keeperWrongWay: false }, null);
check('placed finish pays 100,000', placed.total === 100000, `total=${placed.total}`);

// Test 4: the 16-club cup completes over six rounds.
function playCup(seed) {
  const world = createWorld(createRandom(seed));
  const cup = createCup(createRandom((seed * 31 + 7) >>> 0));
  const cupRandom = createRandom((seed * 7919 + 13) >>> 0);
  const autopilot = createAutopilot();
  let guard = 0;
  while (!cup.finished && cup.playerAlive && guard < 10) {
    guard += 1;
    const fixture = startFixture(world, cup);
    if (!fixture) break;
    const limit = Math.floor(700 / STEP);
    let steps = 0;
    while (world.state.phase !== 'fulltime' && steps < limit) {
      world.step(STEP, autopilot.input(world.state, STEP));
      steps += 1;
    }
    cup.completeRound(cupRandom, resultForFixture(world, fixture, cup.roundIndex >= 3), world.matchFacts(0));
  }
  return { world, cup };
}
const cupRun = playCup(11);
check('cup finished', cupRun.cup.finished, `champion=${cupRun.cup.champion === null ? 'none' : CLUBS[cupRun.cup.champion].name}`);
check('cup results recorded (24 group + 7 knockout)', cupRun.cup.results.length === 31, `results=${cupRun.cup.results.length}`);
check('player matches played', cupRun.cup.playerMatchesPlayed >= 3, `played=${cupRun.cup.playerMatchesPlayed}`);
check('medals earned', cupRun.cup.medals.size >= 5, `medals=${cupRun.cup.medals.size} ${[...cupRun.cup.medals].join(',')}`);
check('group tables complete', cupRun.cup.table.every((row) => row.p === 3), `played=${cupRun.cup.table.map((r) => r.p).join(',')}`);
check('cup style in millions', cupRun.cup.playerStyleTotal >= 500000, `style=${cupRun.cup.playerStyleTotal}`);

// Test 5: the 15-round league completes.
function playLeague(seed) {
  const world = createWorld(createRandom(seed));
  const league = createLeague(createRandom(seed * 17 + 3));
  const leagueRandom = createRandom(seed * 40503 + 11);
  const autopilot = createAutopilot();
  let guard = 0;
  while (!league.finished && guard < 20) {
    guard += 1;
    const fixture = league.playerFixture();
    if (!fixture) break;
    const opponent = fixture.home === 0 ? fixture.away : fixture.home;
    world.reset({ difficultyIndex: 1, clubHome: 0, clubAway: opponent, matchLabel: `LEAGUE ROUND ${league.roundIndex + 1}`, roundId: 'league', mode: 'league', stadiumId: fixture.stadium.id });
    const limit = Math.floor(700 / STEP);
    let steps = 0;
    while (world.state.phase !== 'fulltime' && steps < limit) {
      world.step(STEP, autopilot.input(world.state, STEP));
      steps += 1;
    }
    league.completeRound(leagueRandom, resultForFixture(world, fixture, false), world.matchFacts(0));
  }
  return { world, league };
}
const leagueRun = playLeague(5);
check('league finished', leagueRun.league.finished, `champion=${leagueRun.league.champion === null ? 'none' : CLUBS[leagueRun.league.champion].name}`);
check('league results 120', leagueRun.league.results.length === 120, `results=${leagueRun.league.results.length}`);
check('league tables complete', leagueRun.league.table.every((row) => row.p === 15), `played=${leagueRun.league.table.map((r) => r.p).join(',')}`);

// Test 6: shootout, golden goal and training resolve.
const shootout = createShootout(createRandom(7), { clubHome: 0, clubAway: 4, weatherId: 'rain', stadiumId: 'lantern-row' });
for (let i = 0; i < 60 * 180 && shootout.state.phase !== 'done'; i += 1) {
  shootout.step(STEP, shootoutAutopilotInput(shootout.state));
}
const soResult = shootout.result();
check('shootout decided', soResult.winner !== null, `pens=${soResult.scored.join('-')} taken=${soResult.taken.join('-')} style=${soResult.style.join('-')}`);
const golden = playMatch(3, { mode: 'golden', matchLabel: 'GOLDEN GOAL', roundId: 'golden' }, 300);
check('golden goal ends on first goal or stalemate', golden.state.phase === 'fulltime' && (golden.state.score[0] + golden.state.score[1] <= 1), `score=${golden.state.score[0]}-${golden.state.score[1]} reason=${golden.state.winReason} winner=${golden.state.winner}`);
const training = playMatch(4, { mode: 'training', trainingChallengeId: 'style-million', trainingSeconds: 120, matchLabel: 'TRAINING', roundId: 'training' }, 300);
const judged = judgeChallenge(CHALLENGES[5], training.matchFacts(0));
check('training judged at cap', training.state.phase === 'fulltime' && training.state.clock <= 121, `clock=${training.state.clock.toFixed(1)} score=${judged.score} passed=${judged.passed}`);

// Test 7: hard weather stays fair (AI-vs-AI possession band).
function aiVsAi(seed, weatherId) {
  const world = createWorld(createRandom(seed));
  world.reset({ difficultyIndex: 1, bothAI: true, clubHome: 0, clubAway: 1, homeFormation: 0, awayFormation: 0, weatherId });
  const limit = Math.floor(600 / STEP);
  let steps = 0;
  while (world.state.phase !== 'fulltime' && steps < limit) { world.step(STEP); steps += 1; }
  return world;
}
const rainWorld = aiVsAi(9, 'downpour');
const rainPoss = rainWorld.possessionPercent(0);
check('downpour AI-vs-AI fair', rainPoss >= 32 && rainPoss <= 68, `poss=${rainPoss}/${100 - rainPoss} score=${rainWorld.state.score[0]}-${rainWorld.state.score[1]}`);

// Test 8: title numbers are true in code.
// "LANTERN STREET LEAGUE: top bins pay x3, miss and the counter
//  flies - 16 clubs, 112 named players, 60 medals, 8 lantern
//  stadiums, 5 modes, 6 shot zones"
const title = 'LANTERN STREET LEAGUE: top bins pay x3, miss and the counter flies - 16 clubs, 112 named players, 60 medals, 8 lantern stadiums, 5 modes, 6 shot zones';
check('title 100-160 chars', title.length >= 100 && title.length <= 160, `chars=${title.length}`);
check('title >=5 numbers', (title.match(/\d+/g) || []).length >= 5, `numbers=${(title.match(/\d+/g) || []).join(',')}`);
check('16 clubs', CLUBS.length === 16, `clubs=${CLUBS.length}`);
check('112 named players', totalNamedPlayers() === 112, `players=${totalNamedPlayers()}`);
check('112 unique names', new Set(CLUBS.flatMap((c) => c.players.map((p) => p.name))).size === 112, 'unique=112');
check('16 stars', CLUBS.every((c) => c.star && c.star.starId) && STARS.length === 16, `stars=${CLUBS.map((c) => c.star.name).join(', ')}`);
check('60 medals', MEDALS.length === 60, `medals=${MEDALS.length}`);
check('8 stadiums', STADIUMS.length === 8, `stadiums=${STADIUMS.map((s) => s.name).join(', ')}`);
check('8 weathers', WEATHERS.length === 8, `weathers=${WEATHERS.map((w) => w.name).join(', ')}`);
check('5 modes', MODES.length === 5, `modes=${MODES.map((m) => m.name).join(', ')}`);
check('6 training challenges', CHALLENGES.length === 6, `challenges=${CHALLENGES.map((c) => c.name).join(', ')}`);
check('6 formations', FORMATIONS.length === 6, `formations=${FORMATIONS.map((f) => f.name).join(', ')}`);
check('6 shot zones, top bins x3', SHOT_ZONES.length === 6 && SHOT_ZONES.filter((z) => z.label === 'top bins').every((z) => z.styleMult === 3), `zones=${SHOT_ZONES.length}`);
check('6-round cup', CUP_ROUNDS.length === 6, `rounds=${CUP_ROUNDS.map((r) => r.name).join(', ')}`);
check('5-a-side, 2x90s, first to 5', SQUAD_SIZE === 5 && HALVES === 2 && HALF_SECONDS === 90 && WIN_GOALS === 5, `squad=${SQUAD_SIZE}`);
check('3 difficulties, 4 celebrations', DIFFICULTIES.length === 3 && CELEBRATIONS.length === 4, `celebrations=${CELEBRATIONS.map((c) => c.name).join(', ')}`);

console.log(failures === 0 ? 'PLAYTEST ALL PASS' : `PLAYTEST ${failures} FAILURES`);
process.exitCode = failures === 0 ? 0 : 1;
