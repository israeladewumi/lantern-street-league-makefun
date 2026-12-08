// The Lantern Shootout: best of five penalties each, sudden
// death if level, priced by the one rule. A top-bin penalty pays
// treble style, a placed one pays the base, and the keeper reads
// placement the way match keepers do: skill shrinks the reading
// error, corners stretch it, first-time nerve is replaced by
// power control. The human aims with the mouse and charges with
// shoot; the AI taker prices the same gamble the autopilot does.

import { GOAL, POWER, SHOT_ZONES } from './config.js';
import { CLUBS } from './clubs.js';
import { priceGoal } from './style.js';
import { weatherById } from './weather.js';

export const SHOOTOUT_PENS = 5;
// Taker order by squad slot: the star (slot 4) takes the fifth
// penalty, the one the festival remembers.
export const TAKER_ORDER = [2, 3, 1, 5, 4, 6, 0];

export function currentTaker(state, team) {
  return CLUBS[state.clubIndex[team]].players[TAKER_ORDER[state.taken[team] % TAKER_ORDER.length]];
}

export function createShootout(random, options = {}) {
  const clubIndex = [options.clubHome ?? 0, options.clubAway ?? 1];
  const weather = weatherById(options.weatherId ?? 'rain');
  const state = {
    clubIndex,
    weather,
    stadiumId: options.stadiumId ?? 'lantern-row',
    pens: [[], []],
    scored: [0, 0],
    taken: [0, 0],
    style: [0, 0],
    turn: 0,
    phase: 'aim',
    phaseT: 0,
    charge: { active: false, value: 0, aimY: 0.5, zone: SHOT_ZONES[2] },
    lastPen: null,
    winner: null,
    suddenDeath: false,
  };

  function zoneForAim(aim01) {
    let best = SHOT_ZONES[2];
    let bestDist = Infinity;
    for (const zone of SHOT_ZONES) {
      const d = Math.abs(aim01 - (0.5 + zone.across));
      if (d < bestDist) { bestDist = d; best = zone; }
    }
    return best;
  }

  function keeperRead(zone, power) {
    const skill = 0.72 + weather.keeperDelta;
    const cornerFactor = 0.72 + Math.abs(zone.across) * 0.95;
    const target = 0.5 + zone.across + random.range(-1, 1) * (power >= POWER.sweetLo && power <= POWER.sweetHi ? 0.024 : 0.05);
    // A shootout keeper commits: nearly half the time the dive is
    // a guess at a side, the rest a read with real error in it.
    let dive;
    if (random.chance(0.52)) {
      dive = 0.5 + (random.chance(0.5) ? -0.30 : 0.30) + random.range(-0.05, 0.05);
    } else {
      const readError = (1 - skill) * random.range(-1, 1) * 0.5 * cornerFactor;
      dive = target + readError;
    }
    return { target, dive: Math.max(0.02, Math.min(0.98, dive)) };
  }

  // Strike one penalty for the team whose turn it is. Returns the
  // outcome record the renderer animates and the style it banked.
  function strike(power, aim01) {
    const team = state.turn;
    const zone = zoneForAim(aim01);
    const { target, dive } = keeperRead(zone, power);
    const skied = power >= POWER.skyAt;
    const inMouth = Math.abs(target - 0.5) < 0.5;
    // Reach shrinks as the ball rises and as pace beats the dive:
    // top-bin penalties are the hardest to keep out.
    const reach = (0.175 - zone.height * 0.08) * (power > 0.9 ? 0.8 : 1);
    const saved = inMouth && !skied && Math.abs(target - dive) < reach;
    const post = inMouth && !skied && !saved && Math.abs(Math.abs(target - 0.5) - 0.5) < 0.03;
    const goal = inMouth && !skied && !saved && !post;
    const taker = currentTaker(state, team);
    let priced = { parts: [], total: 0 };
    if (goal) {
      priced = priceGoal(
        { zoneLabel: zone.label, firstTime: false, keeperWrongWay: Math.sign(dive - 0.5) !== Math.sign(target - 0.5) && Math.abs(target - 0.5) > 0.18 },
        null,
        { starId: taker.starId, weatherHard: weather.hard, facts: { weatherHard: weather.hard, minute: 40, firstGoal: false, equaliser: false, winningGoal: false, scorerGoals: 1, counterGoal: false, surgeGoal: false } },
      );
      state.scored[team] += 1;
      state.style[team] += priced.total;
    }
    state.taken[team] += 1;
    state.pens[team].push(goal ? 'goal' : saved ? 'saved' : post ? 'post' : skied ? 'over' : 'wide');
    state.lastPen = {
      team, taker, zone, power, target, dive, goal, saved, post, skied,
      style: priced, round: Math.max(state.taken[0], state.taken[1]),
    };
    state.phase = 'result';
    state.phaseT = 0;
    decide();
    return state.lastPen;
  }

  function decide() {
    const [a, b] = state.scored;
    const [ta, tb] = state.taken;
    const remaining = (taken) => Math.max(0, SHOOTOUT_PENS - taken);
    if (!state.suddenDeath) {
      if (a > b + remaining(tb) || b > a + remaining(ta)) {
        state.winner = a > b ? 0 : 1;
        state.phase = 'done';
        return;
      }
      if (ta >= SHOOTOUT_PENS && tb >= SHOOTOUT_PENS) {
        if (a !== b) { state.winner = a > b ? 0 : 1; state.phase = 'done'; return; }
        state.suddenDeath = true;
      }
    } else if (ta === tb && a !== b) {
      state.winner = a > b ? 0 : 1;
      state.phase = 'done';
      return;
    } else if (ta >= 15 && tb >= 15) {
      // A marathon shootout is settled on style, the festival way.
      state.winner = state.style[0] >= state.style[1] ? 0 : 1;
      state.phase = 'done';
      return;
    }
    state.turn = ta <= tb ? 0 : 1;
    if (state.taken[0] === state.taken[1]) state.turn = 0;
    else state.turn = state.taken[0] < state.taken[1] ? 0 : 1;
  }

  // One step of the human-facing loop: charge while shoot is
  // held, strike on release, rest on the result, then next pen.
  function step(dt, input) {
    state.phaseT += dt;
    if (state.phase === 'done') return;
    if (state.phase === 'result') {
      if (state.phaseT >= 1.6) { state.phase = 'aim'; state.phaseT = 0; }
      return;
    }
    if (state.turn === 1) {
      // The AI taker: top bins often, posts as the percentage
      // balls, power in the green with human wobble.
      if (state.phaseT >= 0.9) {
        const cycle = [0.90, 0.74, 0.90, 0.58, 0.26, 0.10];
        const aim = cycle[state.taken[1] % cycle.length];
        strike(0.62 + random.range(0, 0.18), aim);
      }
      return;
    }
    state.charge.aimY = input.aimY01 ?? 0.5;
    state.charge.zone = zoneForAim(state.charge.aimY);
    if (input.shootHeld) {
      state.charge.active = true;
      state.charge.value = Math.min(1, state.charge.value + dt / POWER.chargeSeconds);
    }
    if (input.shootReleased && state.charge.active) {
      const power = state.charge.value;
      state.charge.active = false;
      state.charge.value = 0;
      strike(power, state.charge.aimY);
    }
  }

  function result() {
    return {
      winner: state.winner,
      scored: [...state.scored],
      taken: [...state.taken],
      style: [...state.style],
      pens: state.pens.map((row) => [...row]),
      suddenDeath: state.suddenDeath,
    };
  }

  return { state, step, strike, result, zoneForAim };
}

// The staging autopilot: scripted nerve for the screenshot
// shootout, aiming the same corners a human would.
export function shootoutAutopilotInput(state) {
  const aims = [0.90, 0.10, 0.74, 0.26, 0.90, 0.10];
  return {
    aimY01: aims[state.taken[0] % aims.length],
    shootHeld: state.phase === 'aim' && state.turn === 0 && state.charge.value < 0.68,
    shootReleased: state.phase === 'aim' && state.turn === 0 && state.charge.value >= 0.68,
  };
}

export { GOAL };
