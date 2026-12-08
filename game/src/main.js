// Boot and the one loop. The world advances in fixed 1/60 second
// steps, input is read every frame, and the renderer paints the
// result. Five modes share the loop: the Lantern Cup and the
// Street League run seasons through their hubs, the shootout
// runs its own penalty state, and golden-goal and training run
// single matches with their own clocks. One medal wall follows
// the player across every mode. With ?shot=<scene>&seed=1 the
// page stages a screenshot scene and raises window.__shotReady.

import { STEP } from './config.js';
import { CLUBS, PLAYER_CLUB_INDEX } from './clubs.js';
import { createCup } from './cup.js';
import { createLeague } from './league.js';
import { medalsForGolden, medalsForShootout, medalsForTraining } from './medals.js';
import { createRandom } from './random.js';
import {
  createRenderer, SCREEN_CUPHUB, SCREEN_FULLTIME, SCREEN_LEAGUEHUB,
  SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SHOOTOUT, SCREEN_TITLE,
} from './render.js';
import { resultForFixture, stageShot, startFixture } from './shots.js';
import { createShootout } from './shootout.js';
import { STADIUMS } from './stadiums.js';
import { CHALLENGES, judgeChallenge } from './training.js';
import { createWorld } from './world.js';
import { ACTION_PAUSE, ACTION_RESTART, ACTION_START, createInput } from './input.js';

const MAX_FRAME = 0.25;
const SHOT_FRAME = 24;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
window.__world = world;

function runShot(name) {
  const view = stageShot(name, world, seed);
  window.__cup = view.cup || null;
  window.__shootout = view.shootout || null;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, view.screen, world, SHOT_FRAME, view);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  renderer.draw(world.state, view.screen, world, SHOT_FRAME, view);
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let modeId = 'cup';
  let difficultyIndex = 1;
  let accumulator = 0;
  let last = performance.now();
  let frame = 0;
  const sessionMedals = new Set();
  let newMedals = [];
  let cup = null;
  let cupRandom = null;
  let league = null;
  let leagueRandom = null;
  let shootout = null;
  let currentFixture = null;
  let roundRecorded = false;
  let challengeIndex = 0;

  function announce(message) {
    status.textContent = message;
  }

  function view() {
    return { cup, league, shootout, modeId, sessionMedals, newMedals };
  }

  function rivalIndex() {
    return 1 + ((seed + frame * 7) % 15);
  }

  function stadiumNow() {
    return STADIUMS[(seed + frame) % STADIUMS.length];
  }

  function newCup() {
    const drawSeed = (seed + frame * 2654435761) >>> 0;
    cup = createCup(createRandom((drawSeed * 31 + 7) >>> 0));
    cup.medals = sessionMedals;
    cupRandom = createRandom((drawSeed * 7919 + 13) >>> 0);
    league = null;
    currentFixture = null;
    roundRecorded = false;
    window.__cup = cup;
  }

  function newLeague() {
    const drawSeed = (seed + frame * 2246822519) >>> 0;
    league = createLeague(createRandom((drawSeed * 17 + 3) >>> 0));
    league.medals = sessionMedals;
    leagueRandom = createRandom((drawSeed * 40503 + 11) >>> 0);
    cup = null;
    currentFixture = null;
    roundRecorded = false;
  }

  function startCupMatch() {
    currentFixture = startFixture(world, cup, difficultyIndex);
    if (!currentFixture) {
      screen = SCREEN_CUPHUB;
      return;
    }
    roundRecorded = false;
    accumulator = 0;
    screen = SCREEN_PLAY;
    const opponent = currentFixture.home === PLAYER_CLUB_INDEX ? currentFixture.away : currentFixture.home;
    announce(`${world.state.matchLabel}. Lantern Row against ${CLUBS[opponent].name} at ${world.state.stadiumId}.`);
  }

  function startLeagueMatch() {
    const fixture = league.playerFixture();
    if (!fixture) {
      screen = SCREEN_LEAGUEHUB;
      return;
    }
    currentFixture = fixture;
    const opponent = fixture.home === PLAYER_CLUB_INDEX ? fixture.away : fixture.home;
    world.reset({
      difficultyIndex,
      clubHome: PLAYER_CLUB_INDEX,
      clubAway: opponent,
      matchLabel: `LEAGUE ROUND ${league.roundIndex + 1}`,
      roundId: 'league',
      mode: 'league',
      stadiumId: fixture.stadium.id,
    });
    roundRecorded = false;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`${world.state.matchLabel}. Lantern Row against ${CLUBS[opponent].name}.`);
  }

  function startShootout() {
    const stadium = stadiumNow();
    const opponent = rivalIndex();
    world.reset({
      difficultyIndex, clubHome: PLAYER_CLUB_INDEX, clubAway: opponent,
      matchLabel: 'LANTERN SHOOTOUT', roundId: 'shootout', mode: 'shootout', stadiumId: stadium.id,
    });
    shootout = createShootout(createRandom((seed + frame * 97) >>> 0), {
      clubHome: PLAYER_CLUB_INDEX, clubAway: opponent, weatherId: stadium.weatherId, stadiumId: stadium.id,
    });
    screen = SCREEN_SHOOTOUT;
    announce(`Lantern Shootout against ${CLUBS[opponent].name}. Top-bin penalties pay treble.`);
  }

  function startGolden() {
    const stadium = stadiumNow();
    const opponent = rivalIndex();
    world.reset({
      difficultyIndex, clubHome: PLAYER_CLUB_INDEX, clubAway: opponent,
      matchLabel: 'GOLDEN GOAL', roundId: 'golden', mode: 'golden', stadiumId: stadium.id,
    });
    screen = SCREEN_PLAY;
    announce(`Golden Goal against ${CLUBS[opponent].name}. First goal wins.`);
  }

  function startTraining() {
    const stadium = stadiumNow();
    const opponent = rivalIndex();
    const challenge = CHALLENGES[challengeIndex % CHALLENGES.length];
    world.reset({
      difficultyIndex, clubHome: PLAYER_CLUB_INDEX, clubAway: opponent,
      matchLabel: `TRAINING: ${challenge.name.toUpperCase()}`, roundId: 'training', mode: 'training',
      stadiumId: stadium.id, trainingChallengeId: challenge.id, trainingSeconds: challenge.seconds,
    });
    screen = SCREEN_PLAY;
    announce(`Training Yard. ${challenge.brief}.`);
  }

  function startMode() {
    newMedals = [];
    if (modeId === 'cup') {
      if (!cup || cup.finished) newCup();
      screen = SCREEN_CUPHUB;
      announce('The Lantern Cup draw. Lantern Row in Group A.');
    } else if (modeId === 'league') {
      if (!league || league.finished) newLeague();
      screen = SCREEN_LEAGUEHUB;
      announce('The Street League. Sixteen clubs, fifteen rounds.');
    } else if (modeId === 'shootout') startShootout();
    else if (modeId === 'golden') startGolden();
    else startTraining();
  }

  function recordRound() {
    if (roundRecorded) return;
    roundRecorded = true;
    const facts = world.matchFacts(0);
    if (modeId === 'cup' && cup && currentFixture) {
      cup.completeRound(cupRandom, resultForFixture(world, currentFixture, cup.roundIndex >= 3), facts);
      newMedals = cup.newMedals;
    } else if (modeId === 'league' && league && currentFixture) {
      league.completeRound(leagueRandom, resultForFixture(world, currentFixture, false), facts);
      newMedals = league.newMedals;
    } else if (modeId === 'golden') {
      newMedals = medalsForGolden({ won: facts.won, seconds: facts.seconds, winReason: facts.winReason }, sessionMedals);
      for (const id of newMedals) sessionMedals.add(id);
    } else if (modeId === 'training') {
      const challenge = CHALLENGES[challengeIndex % CHALLENGES.length];
      const judged = judgeChallenge(challenge, facts);
      newMedals = medalsForTraining(judged.score, judged.target, sessionMedals);
      for (const id of newMedals) sessionMedals.add(id);
      challengeIndex += 1;
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const pick = input.takeDifficultyPick();
    if (pick >= 0 && screen === SCREEN_TITLE) difficultyIndex = pick;
    const modePick = input.takeModePick();
    if (modePick && screen === SCREEN_TITLE) modeId = modePick;
    if (screen === SCREEN_TITLE && (actions & ACTION_START)) {
      startMode();
    } else if (screen === SCREEN_CUPHUB && (actions & ACTION_START)) {
      if (cup.finished) {
        newCup();
        announce('A new Lantern Cup draw. Lantern Row in Group A.');
      } else startCupMatch();
    } else if (screen === SCREEN_LEAGUEHUB && (actions & ACTION_START)) {
      if (league.finished) {
        newLeague();
        announce('A new Street League season.');
      } else startLeagueMatch();
    } else if (screen === SCREEN_PLAY && (actions & ACTION_PAUSE)) screen = SCREEN_PAUSED;
    else if (screen === SCREEN_PAUSED && (actions & (ACTION_PAUSE | ACTION_START))) screen = SCREEN_PLAY;
    else if (screen === SCREEN_SHOOTOUT && shootout && shootout.state.phase === 'done' && (actions & (ACTION_RESTART | ACTION_START))) {
      screen = SCREEN_TITLE;
    } else if (screen === SCREEN_FULLTIME && (actions & (ACTION_RESTART | ACTION_START))) {
      screen = modeId === 'cup' ? SCREEN_CUPHUB : modeId === 'league' ? SCREEN_LEAGUEHUB : SCREEN_TITLE;
    }
  }

  function frameLoop(now) {
    requestAnimationFrame(frameLoop);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    frame += 1;
    handleActions();
    if (screen === SCREEN_PLAY) {
      let frameInput = input.read();
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        world.step(STEP, frameInput);
        accumulator -= STEP;
        frameInput = {
          ...frameInput,
          pass: false, through: false, tackle: false,
          switchPlayer: false, shootReleased: false, formationCycle: false,
        };
        if (world.state.phase === 'fulltime') {
          recordRound();
          screen = SCREEN_FULLTIME;
          announce(`Full-time. Lantern Row ${world.state.score[0]}, ${CLUBS[world.state.clubIndex[1]].name} ${world.state.score[1]}.`);
        }
      }
    } else if (screen === SCREEN_SHOOTOUT && shootout) {
      const frameInput = input.read();
      while (accumulator >= STEP && screen === SCREEN_SHOOTOUT) {
        shootout.step(STEP, frameInput);
        accumulator -= STEP;
        if (shootout.state.phase === 'done' && !roundRecorded) {
          roundRecorded = true;
          newMedals = medalsForShootout(shootout.result(), sessionMedals);
          for (const id of newMedals) sessionMedals.add(id);
          announce('Shootout decided. Press Enter for the title screen.');
        }
      }
    } else {
      accumulator = 0;
      input.read();
    }
    renderer.draw(world.state, screen, world, frame, view());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });

  announce('Lantern Street League. Pick a mode with C, L, S, G or T, then press Enter.');
  requestAnimationFrame(frameLoop);
}

if (shot) runShot(shot);
else runGame();
