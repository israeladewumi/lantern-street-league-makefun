// The four screenshot scenes. Each plays real football forward
// from a seeded draw: the cover catches a curled top-bin shot
// in flight in the Lantern Cup final with the keeper diving,
// the goal scene catches the celebration and the itemised
// style banner with the ball in the net, the hub shows four
// group tables, the bracket and the eighty-four-medal wall on
// final eve, and the trophy shot closes the final with the
// winners celebrating around the ledger. The autopilot uses
// the same input struct a human produces and the same passing
// cadence the AI uses, so the stats around every staged moment
// read like a real match.

import { CUP_ROUNDS, GOAL, LANTERNS_TO_SURGE, STEP } from './config.js';
import { attackGoalX, clamp, defendGoalX, distance, goalCentreY, laneClearance, nearestPlayer, opponentsOf } from './ai.js';
import { CLUBS, PLAYER_CLUB_INDEX } from './clubs.js';
import { createCup } from './cup.js';
import { createRandom } from './random.js';
import { SCREEN_CUPHUB, SCREEN_FULLTIME, SCREEN_PLAY, SCREEN_SHOOTOUT } from './render.js';
import { createShootout, shootoutAutopilotInput } from './shootout.js';
import { NEUTRAL_INPUT } from './world.js';

// A patient Lantern Row player: builds with passes at the shared
// cadence, cuts back for first-time finishes, chases the top
// bins when the move has earned the gamble, and presses or
// screens the way the AI does when defending.
export function createAutopilot() {
  let charging = false;
  let releaseAt = 0.68;
  let passCooldown = 0;
  let aimY = goalCentreY();
  let lastCarrier = null;
  let holdT = 0;
  let possessionTeam = -1;
  let passesInPossession = 0;
  let seenShots = 0;
  let lastShotClock = -99;
  let cutbackArmed = false;

  function input(state, dt) {
    passCooldown = Math.max(0, passCooldown - dt);
    const active = state.players.find((p) => p.team === 0 && p.slot === state.activeSlot);
    const ball = state.ball;
    const result = { ...NEUTRAL_INPUT, aimY };
    if (!active || state.phase !== 'play') {
      charging = false;
      return result;
    }
    const goalX = attackGoalX(state, 0);
    const centreY = goalCentreY();
    const dir = state.attackDir[0];
    if (ball.owner && ball.owner.team !== possessionTeam) {
      possessionTeam = ball.owner.team;
      passesInPossession = 0;
      cutbackArmed = false;
    }
    if (ball.owner !== lastCarrier) {
      lastCarrier = ball.owner;
      holdT = 0;
    } else {
      holdT += dt;
    }
    if (state.stats[0].shots > seenShots) {
      seenShots = state.stats[0].shots;
      lastShotClock = state.clock;
    }
    if (ball.owner && ball.owner.team === 0 && ball.owner.slot > 0) {
      const carrier = ball.owner;
      const keeper = state.players.find((p) => p.team === 1 && p.slot === 0);
      const distToGoal = Math.hypot(goalX - carrier.x, centreY - carrier.y);
      const pressure = nearestPlayer(opponentsOf(state, carrier), carrier);
      const pressureDist = pressure ? distance(pressure, carrier) : Infinity;
      const mayShoot = state.shotCd[0] <= 0;
      if (charging) {
        result.shootHeld = true;
        result.aimY = aimY;
        result.curl = 0.75;
        result.moveX = (goalX - carrier.x) * 0.4;
        result.moveY = (centreY + (keeper.y > centreY ? -80 : 80) - carrier.y) * 0.4;
        if (state.charge.value >= releaseAt) {
          result.shootHeld = false;
          result.shootReleased = true;
          charging = false;
        }
        return result;
      }
      // Cross from wide when the pivot has reached the far post.
      const pivotRun = state.players.find((p) => p.team === 0 && p.slot === 4 && p.active);
      if (
        Math.abs(carrier.y - centreY) > 150 && distToGoal < 370 && pivotRun
        && Math.abs(goalX - pivotRun.x) < 190 && passCooldown <= 0 && holdT > 0.3
        && state.shotCd[0] <= 0
      ) {
        result.cross = true;
        passesInPossession += 1;
        passCooldown = 0.8;
        return result;
      }
      const inRange = distToGoal < 310 && Math.abs(carrier.y - centreY) < 180;
      const clearChance = distToGoal < 175 && Math.abs(carrier.y - centreY) < 195;
      const builtUp = passesInPossession >= 3;
      const latePush = state.clock > 140 && state.score[0] <= state.score[1];
      const rested = state.clock - lastShotClock >= 6;
      const aimSidePre = keeper.y > centreY ? -1 : 1;
      const laneToGoal = laneClearance(state, carrier, { x: goalX, y: centreY + aimSidePre * GOAL.mouth * 0.24 });
      const laneOpen = laneToGoal > 22;
      const firstTimeChance = cutbackArmed && state.clock - carrier.gainedAt < 0.35 && inRange;
      const calmShot = inRange && distToGoal < 280 && (builtUp || latePush) && pressureDist >= 50 && rested && laneOpen;
      const possessionShot = inRange && passesInPossession >= 5 && rested;
      const rushedShot = clearChance && pressureDist < 45;
      if (mayShoot && (firstTimeChance || calmShot || possessionShot || (clearChance && laneOpen))) {
        const acrossCycle = [0.40, 0.24, 0.24, 0.08];
        let across = acrossCycle[state.stats[0].shots % acrossCycle.length];
        if (across === 0.40 && pressureDist < 40 && !firstTimeChance) across = 0.24;
        if (firstTimeChance) across = 0.40;
        aimY = centreY + (keeper.y > centreY ? -1 : 1) * GOAL.mouth * across;
        releaseAt = rushedShot ? 0.88 : 0.68;
        charging = true;
        cutbackArmed = false;
        result.shootHeld = true;
        result.aimY = aimY;
        return result;
      }
      const last = state.lastPassBy;
      if (last && last.to === carrier && state.clock - last.at < 1.2 && passCooldown <= 0 && pressureDist < 130) {
        result.pass = true;
        passesInPossession += 1;
        passCooldown = 0.8;
        return result;
      }
      const wide = Math.abs(carrier.y - centreY) > 120;
      const pivot = state.players.find((p) => p.team === 0 && p.slot === 4 && p !== carrier);
      if (wide && distToGoal < 300 && pivot && Math.abs(pivot.y - centreY) < 120 && passCooldown <= 0 && holdT > 0.3) {
        result.pass = true;
        cutbackArmed = true;
        passesInPossession += 1;
        passCooldown = 0.8;
        return result;
      }
      const runner = state.players.find(
        (p) => p.team === 0 && p.slot > 0 && p !== carrier
          && (p.x - carrier.x) * dir > 85
          && laneClearance(state, carrier, p) > 38,
      );
      const mayPass = passCooldown <= 0 && (holdT >= 0.55 || pressureDist < 52);
      if (mayPass && (pressureDist < 115 || holdT > 1.6)) {
        if (runner && (pressureDist < 115 || passesInPossession >= 1)) result.through = true;
        else result.pass = true;
        passesInPossession += 1;
        passCooldown = 0.8;
        return result;
      }
      let targetY = centreY + clamp(carrier.y - centreY, -130, 130) * 0.35;
      if (pressure && pressureDist < 120) targetY += carrier.y < pressure.y ? -80 : 80;
      if (distToGoal < 400) targetY = centreY + (keeper.y > centreY ? -95 : 95);
      if (!builtUp && distToGoal >= 200) {
        result.moveX = dir * 95;
        result.moveY = clamp(targetY, 160, 620) - carrier.y;
        result.sprint = pressureDist > 130;
      } else {
        result.moveX = goalX - carrier.x;
        result.moveY = clamp(targetY, 160, 620) - carrier.y;
        result.sprint = pressureDist > 120 && distToGoal > 260;
      }
      result.aimY = centreY;
      return result;
    }
    charging = false;
    if (ball.owner && ball.owner.team === 1) {
      const owner = ball.owner;
      const dist = distance(active, owner);
      const ownerToOurGoal = Math.hypot(defendGoalX(state, 0) - owner.x, centreY - owner.y);
      const countering = state.counter.team === 0 && state.counter.t > 0;
      if (ownerToOurGoal < 520 || countering) {
        result.moveX = owner.x - active.x;
        result.moveY = owner.y - active.y;
        result.sprint = dist > 55;
        if (dist < 38) result.tackle = true;
      } else {
        const screenX = owner.x - dir * 120;
        const screenY = centreY + (owner.y - centreY) * 0.72;
        result.moveX = screenX - active.x;
        result.moveY = screenY - active.y;
        result.sprint = dist > 170;
        if (dist < 26) result.tackle = true;
      }
      return result;
    }
    result.moveX = ball.x - active.x;
    result.moveY = ball.y - active.y;
    result.sprint = true;
    return result;
  }

  return { input };
}

function runSteps(world, autopilot, maxSeconds, stopWhen) {
  const limit = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < limit; i += 1) {
    world.step(STEP, autopilot.input(world.state, STEP));
    if (stopWhen(world.state)) return true;
  }
  return false;
}

// The cup result of a played match, mapped onto the fixture's
// sides. A knockout left level after golden goal is decided on
// style, then shots on target, then the home club.
export function resultForFixture(world, fixture, knockout = false) {
  const state = world.state;
  const playerHome = fixture.home === PLAYER_CLUB_INDEX;
  const goals = state.scorers.map((goal) => ({
    club: goal.team === 0 ? PLAYER_CLUB_INDEX : playerHome ? fixture.away : fixture.home,
    name: goal.name,
    number: goal.number,
    minute: goal.minute,
    label: goal.label,
    style: goal.styleTotal || 0,
  }));
  let winnerClub = state.winner === null
    ? null
    : state.winner === 0
      ? PLAYER_CLUB_INDEX
      : playerHome
        ? fixture.away
        : fixture.home;
  if (winnerClub === null && knockout) {
    const style0 = state.style[0].total;
    const style1 = state.style[1].total;
    if (style0 !== style1) {
      winnerClub = style0 > style1 ? PLAYER_CLUB_INDEX : playerHome ? fixture.away : fixture.home;
    } else if (state.stats[0].onTarget !== state.stats[1].onTarget) {
      winnerClub = state.stats[0].onTarget > state.stats[1].onTarget ? PLAYER_CLUB_INDEX : playerHome ? fixture.away : fixture.home;
    } else {
      winnerClub = fixture.home;
    }
  }
  return {
    score: playerHome ? [...state.score] : [state.score[1], state.score[0]],
    style: playerHome ? [state.style[0].total, state.style[1].total] : [state.style[1].total, state.style[0].total],
    goals,
    golden: state.winReason === 'golden-goal',
    winner: winnerClub,
  };
}

// Set the world up for the player's next cup fixture, at the
// fixture's stadium under its weather.
export function startFixture(world, cup, difficultyIndex = 1) {
  const fixture = cup.playerFixture();
  if (!fixture) return null;
  const opponent = fixture.home === PLAYER_CLUB_INDEX ? fixture.away : fixture.home;
  world.reset({
    difficultyIndex,
    clubHome: PLAYER_CLUB_INDEX,
    clubAway: opponent,
    matchLabel: CUP_ROUNDS[cup.roundIndex].name,
    roundId: CUP_ROUNDS[cup.roundIndex].id,
    mode: 'cup',
    stadiumId: fixture.stadium.id,
  });
  return fixture;
}

function playFixture(world, cup, cupRandom, autopilot, watch) {
  const fixture = startFixture(world, cup);
  if (!fixture) return false;
  const watched = watch ? runSteps(world, autopilot, 700, watch) : false;
  if (watched) return true;
  runSteps(world, autopilot, 700, (state) => state.phase === 'fulltime');
  cup.completeRound(cupRandom, resultForFixture(world, fixture, cup.roundIndex >= 3), world.matchFacts(0));
  return false;
}

// Play a whole cup attempt: groups, quarter, semi, final. The
// watch is offered the knockout rounds; stopAtRound halts the
// attempt with that round next (the catalog stages on final eve).
function runCupAttempt(world, baseSeed, attempt, watch, stopAtRound = -1) {
  const cupRandom = createRandom((baseSeed * 7919 + attempt * 104729 + 13) >>> 0);
  const cup = createCup(createRandom((baseSeed * 31 + attempt * 1013 + 7) >>> 0));
  const autopilot = createAutopilot();
  world.reset({ difficultyIndex: 1 });
  while (!cup.finished && cup.playerAlive) {
    if (cup.roundIndex === stopAtRound) break;
    const roundIndex = cup.roundIndex;
    const useWatch = watch && roundIndex >= 3;
    const watched = playFixture(world, cup, cupRandom, autopilot, useWatch ? watch : null);
    if (watched) return { cup, staged: true };
    if (roundIndex > 5) break;
  }
  return { cup, staged: false };
}

function stageShootout(world, seed) {
  world.reset({
    difficultyIndex: 1, clubHome: 0, clubAway: 4,
    matchLabel: 'LANTERN SHOOTOUT', roundId: 'shootout', mode: 'shootout', stadiumId: 'lantern-row',
  });
  for (let attempt = 0; attempt < 160; attempt += 1) {
    const shootout = createShootout(createRandom((seed * 104729 + attempt * 7919 + 5) >>> 0), {
      clubHome: 0, clubAway: 4, weatherId: 'rain', stadiumId: 'lantern-row',
    });
    const s = shootout.state;
    let staged = false;
    for (let i = 0; i < 60 * 120 && s.phase !== 'done'; i += 1) {
      shootout.step(STEP, shootoutAutopilotInput(s));
      const dramatic = s.phase === 'aim' && s.turn === 0
        && s.taken[0] === 4 && s.taken[1] === 4
        && s.scored[0] === 3 && s.scored[1] === 3
        && s.charge.active && s.charge.value >= 0.6 && s.charge.value <= 0.8
        && s.charge.zone.label === 'top bins';
      const late = s.phase === 'aim' && s.turn === 0
        && s.taken[0] === 4 && s.taken[1] === 4 && s.scored[0] >= 2 && s.scored[1] >= 2
        && s.charge.active && s.charge.value >= 0.6 && s.charge.value <= 0.8
        && s.charge.zone.label === 'top bins';
      if (dramatic || (attempt >= 120 && late)) { staged = true; break; }
    }
    if (staged) return { screen: SCREEN_SHOOTOUT, cup: null, shootout, modeId: 'shootout' };
    if (attempt === 159) return { screen: SCREEN_SHOOTOUT, cup: null, shootout, modeId: 'shootout' };
  }
  return null;
}

// Stage one named scene and return the view to draw.
export function stageShot(name, world, seed = 1) {
  if (name === 'shootout') return stageShootout(world, seed);

  if (name === 'cuphub') {
    // Final eve: groups and knockouts played, the medal wall
    // well filled, the final set. The world behind the hub is
    // the final's kickoff under its stadium sky.
    let best = null;
    for (let attempt = 0; attempt < 64; attempt += 1) {
      const { cup } = runCupAttempt(world, seed, attempt, null, 5);
      const inFinal = cup.playerAlive && cup.roundIndex === 5;
      if (inFinal && (!best || cup.medals.size > best.cup.medals.size)) best = { cup };
      if (inFinal && cup.medals.size >= 54) break;
    }
    const cup = best ? best.cup : runCupAttempt(world, seed, 0, null, 5).cup;
    if (cup.playerAlive && cup.roundIndex === 5) {
      startFixture(world, cup);
      for (let i = 0; i < 24; i += 1) world.step(STEP, NEUTRAL_INPUT);
    }
    return { screen: SCREEN_CUPHUB, cup, modeId: 'cup' };
  }

  if (name === 'cover') {
    // The cover: the Lantern Cup final, late, a curled top-bin
    // shot in flight with the keeper at full stretch, the ball
    // rising on its trail and the worked-move counter showing
    // the move that made the chance.
    const shotInFlight = (state) => {
      const ball = state.ball;
      if (!ball.shot || ball.shot.team !== 0) return false;
      const age = state.clock - ball.shot.at;
      if (age < 0.10 || age > 0.42) return false;
      const distToGoal = Math.hypot(attackGoalX(state, 0) - ball.x, goalCentreY() - ball.y);
      if (distToGoal < 130 || distToGoal > 430) return false;
      const keeper = state.players.find((p) => p.team === 1 && p.slot === 0);
      return keeper && keeper.diveT > (keeper.diveDelay || 0);
    };
    const finalFlight = (state) => (
      state.roundId === 'final'
      && state.phase === 'play'
      && shotInFlight(state)
      && state.ball.shot.zoneLabel === 'top bins'
      && state.clock - state.style[0].lastAt > 6
      && state.clock - state.style[1].lastAt > 6
    );
    const dreamTier = (state) => finalFlight(state)
      && !state.ball.shot.setPiece
      && state.ball.shot.movePasses >= 3
      && state.ball.shot.curl >= 0.5
      && state.clock >= 95
      && state.crowd.voice >= 0.35
      && state.style[0].total >= 400000;
    const workedTier = (state) => finalFlight(state)
      && !state.ball.shot.setPiece
      && state.ball.shot.movePasses >= 3
      && state.clock >= 80
      && state.crowd.voice >= 0.3
      && state.style[0].total >= 250000;
    const lateTier = (state) => finalFlight(state)
      && !state.ball.shot.setPiece
      && state.clock >= 70
      && state.crowd.voice >= 0.25;
    const cleanFrame = (state) => state.clock - state.style[0].lastAt > 6 && state.clock - state.style[1].lastAt > 6;
    const finalOpenTier = (state) => finalFlight(state)
      && !state.ball.shot.setPiece
      && state.ball.shot.curl >= 0.3
      && state.score[0] >= state.score[1]
      && cleanFrame(state)
      && state.clock >= 60;
    const finalAnyTier = (state) => finalFlight(state) && cleanFrame(state) && state.clock >= 60;
    const tiers = [dreamTier, workedTier, lateTier, finalOpenTier, finalAnyTier];
    for (let tier = 0; tier < tiers.length; tier += 1) {
      for (let attempt = 0; attempt < 28; attempt += 1) {
        const { cup, staged } = runCupAttempt(world, seed, attempt, tiers[tier], -1);
        if (staged) return { screen: SCREEN_PLAY, cup, modeId: 'cup' };
      }
    }
  }

  if (name === 'goal') {
    // The goal scene: a knockout goal caught mid-celebration,
    // the ball in the net, the scorer sliding, the banner
    // itemising every bonus the goal banked.
    const goalMoment = (state) => (
      state.phase === 'goal'
      && state.phaseT >= 0.9
      && state.phaseT <= 2.4
      && state.lastGoal
      && state.lastGoal.team === 0
    );
    const finalTier = (state) => goalMoment(state)
      && state.roundId === 'final'
      && state.lastGoal.style.parts.length >= 4
      && state.score[0] + state.score[1] >= 3;
    const knockoutTier = (state) => goalMoment(state)
      && state.lastGoal.style.parts.length >= 4
      && state.score[0] + state.score[1] >= 3;
    const richTier = (state) => goalMoment(state) && state.lastGoal.style.parts.length >= 3;
    const anyTier = (state) => goalMoment(state);
    const tiers = [finalTier, knockoutTier, richTier, anyTier];
    for (let tier = 0; tier < tiers.length; tier += 1) {
      for (let attempt = 0; attempt < 20; attempt += 1) {
        const { cup, staged } = runCupAttempt(world, seed, attempt, tiers[tier], -1);
        if (staged) return { screen: SCREEN_PLAY, cup, modeId: 'cup' };
      }
    }
  }

  if (name === 'finalfulltime') {
    // The trophy shot: Lantern Row lift the cup outright, with
    // millions banked, a worked-move goal in the final and the
    // bracket complete behind them.
    let fallback = null;
    for (let attempt = 0; attempt < 48; attempt += 1) {
      const { cup } = runCupAttempt(world, seed, attempt, null, -1);
      const wonCup = cup.champion === PLAYER_CLUB_INDEX;
      const outright = world.state.winner === 0;
      const totalGoals = world.state.score[0] + world.state.score[1];
      const styleSum = world.state.style[0].total + world.state.style[1].total;
      const workedFinal = world.state.stats[0].workedMoves >= 1;
      if (wonCup && outright && totalGoals >= 3 && totalGoals <= 8 && styleSum >= 2200000 && workedFinal) {
        return { screen: SCREEN_FULLTIME, cup, modeId: 'cup' };
      }
      if (wonCup && outright && totalGoals >= 3 && styleSum >= 1800000 && !fallback) fallback = { cup, attempt };
      else if (wonCup && !fallback) fallback = { cup, attempt };
    }
    if (fallback) {
      // Re-run the exact attempt so the world behind the trophy
      // screen is the final that crowned the champions.
      const { cup } = runCupAttempt(world, seed, fallback.attempt, null, -1);
      return { screen: SCREEN_FULLTIME, cup, modeId: 'cup' };
    }
  }

  // Fallback: a group match in play, so the scene still renders.
  const cup = createCup(createRandom(seed * 31 + 7));
  const autopilot = createAutopilot();
  startFixture(world, cup);
  runSteps(world, autopilot, 120, (state) => state.clock >= 60);
  return { screen: SCREEN_PLAY, cup, modeId: 'cup' };
}

export { CLUBS };
