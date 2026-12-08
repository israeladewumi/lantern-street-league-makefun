// The match itself: two teams of seven under festival lanterns,
// a ball with height and curl, weather both teams share, a clock
// that ends the game, and every rule the screenshots promise.
// Fixed timestep, seeded randomness, no DOM: the same step
// function runs in the browser, the screenshot scenes and the
// playtest. Beside the goals runs the style score: corner
// finishes treble it, first-time strikes and worked moves
// double it, three lit lanterns surge it, and a missed top-bin
// attempt springs the counter. Around the style sit the match's
// other systems: crosses and headers, corner and free-kick set
// pieces, yellow and red cards, the two-man pressing trap and
// the crowd surge meter.

import {
  BALL_RADIUS,
  BROADCAST_MINUTES,
  COUNTER_SECONDS,
  COUNTER_SPEED_MULT,
  COURT,
  CURL_ACCEL,
  CURL_MAX,
  DIFFICULTIES,
  FIRST_TIME_WINDOW,
  FORMATIONS,
  FOULS_PER_YELLOW,
  GOAL,
  GOLDEN_SECONDS,
  HALF_SECONDS,
  KEEPER_SPEED,
  LANTERNS_TO_SURGE,
  MATCH_SECONDS,
  PASS_COOLDOWN_SECONDS,
  PASS_SPEED,
  PLAYER_RADIUS,
  POWER,
  PRESS_TRAP_RADIUS,
  PRESS_TRAP_STAMINA_DRAIN,
  PRESS_TRAP_TACKLE_BONUS,
  RUN_SPEED,
  SHOT_ZONES,
  SPRINT_SPEED,
  SQUAD_SIZE,
  STAMINA_MAX,
  TACKLE_RANGE,
  TEAM_SHOT_COOLDOWN,
  THROUGH_SPEED,
  WIN_GOALS,
  YELLOWS_PER_RED,
} from './config.js';
import { createCrowd, crowdChance, crowdGoal, crowdTick } from './crowd.js';
import { cornerSpot, crossBall, headerShotParams, headerTarget, isDirectFreeKick, wallSpots } from './setpieces.js';
import {
  attackGoalX,
  choosePassTarget,
  clamp,
  courtCentre,
  decideTeam,
  defendGoalX,
  distance,
  formationHome,
  goalCentreY,
  nearestPlayer,
  opponentsOf,
  teammatesOf,
} from './ai.js';
import {
  celebrationForGoal,
  commentaryForChance,
  commentaryForCounter,
  commentaryForGoal,
  commentaryForMiss,
  commentaryForSave,
  describeGoal,
} from './celebrations.js';
import { CLUBS } from './clubs.js';
import { GOLDEN_MODE_SECONDS, goldenModeWinner } from './modes.js';
import { stadiumById } from './stadiums.js';
import { priceGoal, pricePost } from './style.js';
import { weatherById, windForHalf } from './weather.js';

export const NEUTRAL_INPUT = {
  moveX: 0,
  moveY: 0,
  sprint: false,
  pass: false,
  through: false,
  cross: false,
  shootHeld: false,
  shootReleased: false,
  tackle: false,
  switchPlayer: false,
  aimY: goalCentreY(),
  curl: 0,
  formationCycle: false,
};

function freshStats() {
  return {
    shots: 0,
    onTarget: 0,
    passes: 0,
    throughBalls: 0,
    oneTwos: 0,
    tackles: 0,
    fouls: 0,
    saves: 0,
    posts: 0,
    topBinMisses: 0,
    countersOn: 0,
    possessionTime: 0,
    corners: 0,
    freeKicks: 0,
    crosses: 0,
    headers: 0,
    yellows: 0,
    reds: 0,
    workedMoves: 0,
    curlGoals: 0,
    setPieceGoals: 0,
    crowdSurgeGoals: 0,
    pressTurnovers: 0,
    rebounds: 0,
    bestMovePasses: 0,
  };
}

function freshStyle() {
  return { total: 0, last: null, lastAt: -99 };
}

export function createWorld(random) {
  const state = {
    phase: 'kickoff',
    phaseT: 0,
    clock: 0,
    half: 1,
    golden: false,
    attackDir: [1, -1],
    score: [0, 0],
    clubIndex: [0, 1],
    matchLabel: 'LANTERN CUP',
    roundId: 'group1',
    mode: 'cup',
    stadiumId: 'paper-crane',
    weather: weatherById('clear'),
    lanterns: [0, 0],
    lanternsLitTotal: [0, 0],
    surgesTotal: [0, 0],
    trainingChallengeId: null,
    bothAI: false,
    players: [],
    ball: null,
    activeSlot: 4,
    difficultyIndex: 1,
    formationIndex: [CLUBS[0].formationIndex, CLUBS[1].formationIndex],
    stats: [freshStats(), freshStats()],
    style: [freshStyle(), freshStyle()],
    counter: { team: -1, t: 0 },
    shotCd: [0, 0],
    scorers: [],
    goalFacts: [],
    trailed: [false, false],
    charge: { active: false, value: 0, aimY: goalCentreY(), zone: SHOT_ZONES[2], firstTime: false },
    lastGoal: null,
    goalCount: 0,
    ticker: { text: 'Welcome to the Lantern Street League.', t: 0 },
    crowd: createCrowd(),
    movePasses: [0, 0],
    pressTrap: { team: -1, t: 0 },
    momentum: 0.5,
    aiDecisionT: [0, 0],
    tick: 0,
    switchT: 0,
    chanceT: 6,
    restart: null,
    lastPassBy: null,
    winner: null,
    winReason: '',
    eventLog: [],
  };

  function club(teamIndex) {
    return CLUBS[state.clubIndex[teamIndex]];
  }

  function logEvent(text) {
    state.eventLog.push(text);
  }

  function setTicker(text) {
    state.ticker = { text, t: 0 };
  }

  function makePlayers() {
    const players = [];
    state.clubIndex.forEach((clubIdx, teamIndex) => {
      // All seven named players take the pitch in seven-a-side.
      CLUBS[clubIdx].players.slice(0, SQUAD_SIZE).forEach((person, slot) => {
        players.push({
          team: teamIndex,
          slot,
          name: person.name,
          number: person.number,
          ovr: person.ovr,
          starId: person.starId,
          skin: person.skin,
          hair: person.hair,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          facing: teamIndex === 0 ? 0 : Math.PI,
          stamina: STAMINA_MAX,
          tackleCd: 0,
          passCd: 0,
          slideT: 0,
          stumbleT: 0,
          foulsByPlayer: 0,
          yellows: 0,
          sentOff: false,
          active: true,
          gainedAt: -10,
          receivedPass: false,
          gainedVia: null,
          diveTargetY: goalCentreY(),
          diveT: 0,
          celebT: 0,
          runPhase: random.range(0, Math.PI * 2),
        });
      });
    });
    return players;
  }

  function resetPositions(kickoffTeam) {
    const centre = courtCentre();
    for (const player of state.players) {
      if (!player.active) {
        // A sent-off player stays on the touchline bench: the
        // red card lasts the whole match.
        player.x = centre.x + (player.team === 0 ? -70 : 70);
        player.y = COURT.y - 14;
        player.vx = 0;
        player.vy = 0;
        continue;
      }
      const home = formationHome(state, player);
      player.x = home.x;
      player.y = home.y;
      player.vx = 0;
      player.vy = 0;
      player.slideT = 0;
      player.stumbleT = 0;
      player.celebT = 0;
      player.facing = state.attackDir[player.team] > 0 ? 0 : Math.PI;
    }
    state.movePasses = [0, 0];
    state.pressTrap = { team: -1, t: 0 };
    const pivot = state.players.find((p) => p.team === kickoffTeam && p.slot === 4);
    pivot.x = centre.x - state.attackDir[kickoffTeam] * 16;
    pivot.y = centre.y;
    state.ball = {
      x: centre.x,
      y: centre.y,
      vx: 0,
      vy: 0,
      z: 0,
      vz: 0,
      owner: pivot,
      pass: null,
      shot: null,
      lastTouch: kickoffTeam,
      looseT: 0,
    };
    pivot.gainedAt = state.clock;
    pivot.receivedPass = false;
    pivot.gainedVia = null;
    if (kickoffTeam === 0) state.activeSlot = 4;
    state.phase = 'kickoff';
    state.phaseT = 0;
  }

  function reset(options = {}) {
    state.difficultyIndex = options.difficultyIndex ?? 1;
    state.clubIndex = [options.clubHome ?? 0, options.clubAway ?? 1];
    state.matchLabel = options.matchLabel ?? 'LANTERN CUP';
    state.roundId = options.roundId ?? 'group1';
    state.mode = options.mode ?? 'cup';
    state.stadiumId = options.stadiumId ?? 'paper-crane';
    state.weather = weatherById(options.weatherId ?? stadiumById(state.stadiumId).weatherId);
    state.trainingChallengeId = options.trainingChallengeId ?? null;
    state.trainingSeconds = options.trainingSeconds ?? 0;
    state.lanterns = [0, 0];
    state.lanternsLitTotal = [0, 0];
    state.surgesTotal = [0, 0];
    state.bothAI = Boolean(options.bothAI);
    state.formationIndex = [
      options.homeFormation ?? CLUBS[state.clubIndex[0]].formationIndex,
      options.awayFormation ?? CLUBS[state.clubIndex[1]].formationIndex,
    ];
    state.clock = 0;
    state.half = 1;
    state.golden = false;
    state.attackDir = [1, -1];
    state.score = [0, 0];
    state.stats = [freshStats(), freshStats()];
    state.style = [freshStyle(), freshStyle()];
    state.counter = { team: -1, t: 0 };
    state.shotCd = [0, 0];
    state.scorers = [];
    state.goalFacts = [];
    state.trailed = [false, false];
    state.goalCount = 0;
    state.lastGoal = null;
    state.winner = null;
    state.winReason = '';
    state.eventLog = [];
    state.crowd = createCrowd();
    state.movePasses = [0, 0];
    state.pressTrap = { team: -1, t: 0 };
    state.momentum = 0.5;
    state.players = makePlayers();
    resetPositions(0);
    setTicker(`${state.matchLabel} at ${stadiumById(state.stadiumId).name}, ${state.weather.name}: ${club(0).name} in the ${FORMATIONS[state.formationIndex[0]].name}, ${club(1).name} in the ${FORMATIONS[state.formationIndex[1]].name}.`);
    logEvent('MATCH_START');
  }

  function broadcastMinute() {
    return Math.min(BROADCAST_MINUTES, Math.floor((state.clock / MATCH_SECONDS) * BROADCAST_MINUTES) + 1);
  }

  function zoneForAim(aimY) {
    const centreY = goalCentreY();
    let best = SHOT_ZONES[2];
    let bestDist = Infinity;
    for (const zone of SHOT_ZONES) {
      const zoneY = centreY + zone.across * GOAL.mouth;
      const d = Math.abs(aimY - zoneY);
      if (d < bestDist) {
        bestDist = d;
        best = zone;
      }
    }
    return best;
  }

  function gainPossession(player, fromPass) {
    const ball = state.ball;
    const previousPass = ball.pass;
    ball.owner = player;
    ball.pass = null;
    ball.shot = null;
    ball.vx = 0;
    ball.vy = 0;
    ball.z = 0;
    ball.vz = 0;
    ball.lastTouch = player.team;
    player.gainedAt = state.clock;
    player.receivedPass = Boolean(fromPass);
    player.facing = state.attackDir[player.team] > 0 ? 0 : Math.PI;
    player.gainedVia = previousPass && previousPass.to === player
      ? {
          through: Boolean(previousPass.through),
          returnBall: Boolean(previousPass.returnBall),
          cross: Boolean(previousPass.cross),
          setPiece: previousPass.setPiece || null,
          at: state.clock,
        }
      : null;
    // The worked-move counter: a completed pass to a teammate
    // builds the move, any other gain (a tackle, an interception,
    // a loose ball) starts a fresh one.
    if (previousPass && previousPass.to === player && previousPass.from.team === player.team) {
      state.movePasses[player.team] += 1;
      state.stats[player.team].bestMovePasses = Math.max(
        state.stats[player.team].bestMovePasses,
        state.movePasses[player.team],
      );
    } else {
      state.movePasses[player.team] = 0;
    }
    if (previousPass && previousPass.to === player) {
      if (previousPass.returnBall) {
        state.stats[player.team].oneTwos += 1;
        setTicker('Lovely one-two!');
        logEvent('ONE_TWO');
      }
      state.lastPassBy = { from: previousPass.from, to: player, at: state.clock };
    }
    if (player.team === 0) state.activeSlot = player.slot;
  }

  // The cross: a wide carrier swings the ball to the far post,
  // where the pivot heads it. The cross counts as a pass for the
  // worked move, and the header is priced as a first-time finish.
  function executeCross(carrier, setPiece = null) {
    const target = state.players.find((p) => p.team === carrier.team && p.slot === 4 && p.active)
      || state.players.find((p) => p.team === carrier.team && p.slot === 6 && p.active);
    if (!target) return;
    const spot = headerTarget(state, carrier.team, carrier.y);
    crossBall(state, carrier, target, spot);
    state.ball.pass.setPiece = setPiece;
    state.stats[carrier.team].crosses += 1;
    state.stats[carrier.team].passes += 1;
    carrier.passCd = PASS_COOLDOWN_SECONDS;
    carrier.facing = Math.atan2(spot.y - carrier.y, spot.x - carrier.x);
    logEvent(`CROSS team=${carrier.team}${setPiece ? ` via=${setPiece}` : ''}`);
    setTicker(setPiece === 'corner' ? 'Corner swung to the far post!' : `${carrier.name} crosses to the far post!`);
    crowdChance(state.crowd, 0.10);
  }

  // The header itself: struck first time off the cross, flatter
  // and harder for the keeper to read than a shot from the boot.
  function executeHeader(player) {
    const via = player.gainedVia;
    const { across, power } = headerShotParams(random);
    const centreY = goalCentreY();
    const keeper = state.players.find((p) => p.team !== player.team && p.slot === 0);
    const aimSide = keeper && keeper.y > centreY ? -1 : 1;
    state.stats[player.team].headers += 1;
    executeShot(player, power, centreY + aimSide * GOAL.mouth * across, true, {
      header: true,
      fromCross: true,
      setPiece: via ? via.setPiece : null,
      curl: 0.25,
    });
    logEvent(`HEADER team=${player.team} player=${player.name}`);
  }

  function executePass(passer, target, through) {
    if (!target) return;
    const ball = state.ball;
    let tx = target.x;
    let ty = target.y;
    if (through) {
      tx = target.x + state.attackDir[passer.team] * 105;
      ty = target.y + (goalCentreY() - target.y) * 0.25;
      tx = clamp(tx, COURT.x + 24, COURT.x + COURT.width - 24);
    } else {
      // Lead a moving receiver a little, the way a pass is played to feet.
      const dist = Math.hypot(tx - ball.x, ty - ball.y);
      const lead = (dist / PASS_SPEED) * 0.65;
      tx += target.vx * lead;
      ty += target.vy * lead;
    }
    const dx = tx - ball.x;
    const dy = ty - ball.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const speed = through ? THROUGH_SPEED : PASS_SPEED;
    // A return ball is the second pass of a one-two: the passer just
    // received it from the player now getting it back.
    const last = state.lastPassBy;
    const returnBall = Boolean(last && last.to === passer && last.from === target && state.clock - last.at < 2);
    ball.vx = (dx / len) * speed;
    ball.vy = (dy / len) * speed;
    ball.owner = null;
    ball.shot = null;
    ball.pass = { from: passer, to: target, through, returnBall, at: state.clock };
    ball.lastTouch = passer.team;
    state.stats[passer.team].passes += 1;
    if (through) state.stats[passer.team].throughBalls += 1;
    passer.passCd = PASS_COOLDOWN_SECONDS;
    passer.facing = Math.atan2(dy, dx);
    if (passer.team === 0) state.activeSlot = target.slot;
  }

  // The assist behind a shot: the pass that put the shooter in, if it
  // was recent enough to have made the chance.
  function assistFor(shooter) {
    const via = shooter.gainedVia;
    if (!via || state.clock - via.at > 3.5) return null;
    if (via.returnBall) return 'one-two';
    if (via.through) return 'through';
    return null;
  }

  function executeShot(shooter, power, aimY, chargeFirstTime, options = {}) {
    const ball = state.ball;
    const difficulty = DIFFICULTIES[state.difficultyIndex];
    const goalX = attackGoalX(state, shooter.team);
    const centreY = goalCentreY();
    const zone = zoneForAim(aimY);
    const inSweet = power >= POWER.sweetLo && power <= POWER.sweetHi;
    const pressure = nearestPlayer(opponentsOf(state, shooter), shooter);
    const pressureDist = pressure ? distance(pressure, shooter) : Infinity;
    const firstTime = chargeFirstTime !== undefined
      ? Boolean(chargeFirstTime)
      : shooter.receivedPass && state.clock - shooter.gainedAt < FIRST_TIME_WINDOW;
    // Curl bends the ball in flight: it leaves the boot toward a
    // more central line and swings out to the aimed zone, so the
    // keeper's early read is wrong by the bend.
    const curl = clamp(Math.abs(options.curl || 0), 0, CURL_MAX);

    let errorScale = inSweet ? 0.030 : 0.050 + Math.abs(power - 0.68) * 0.15;
    if (pressureDist < 45) errorScale += 0.018;
    // Longer shots wander more: efforts from range drag wide or
    // climb, close finishes stay true.
    const shotDistance = Math.hypot(goalX - ball.x, centreY - ball.y);
    errorScale += Math.max(0, (shotDistance - 210) / 500) * 0.035;
    if (firstTime) errorScale *= 0.6;
    // The difficulty's shot error handicaps the AI side against a
    // human; in AI-against-AI matches both sides share it, so the
    // balance harness measures the tactics, not the handicap. The
    // weather's error falls on every shooter alike.
    if (shooter.team === 1 || state.bothAI) errorScale += difficulty.shotError * 0.45;
    errorScale += state.weather.shotError;

    const skied = power >= POWER.skyAt;
    const targetY = centreY + zone.across * GOAL.mouth + random.range(-1, 1) * errorScale * GOAL.mouth;
    const peak = skied ? 1.55 : zone.height * (0.5 + power * 0.55);
    // A curled shot starts toward a straighter, more central
    // line and bends out to the target under CURL_ACCEL.
    const startTargetY = centreY + (targetY - centreY) * (1 - 0.38 * curl);
    const dx = goalX - ball.x;
    const dy = startTargetY - ball.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const speed = 510 + power * 460;
    ball.vx = (dx / len) * speed;
    ball.vy = (dy / len) * speed;
    ball.z = 0.02;
    // Height is set so the ball is at its peak as it reaches the goal
    // line: top-bin shots arrive high, placed shots arrive low, and
    // an overcharged shot arrives over the bar.
    const flightTime = len / speed;
    ball.vz = (peak + 1.7 * flightTime * flightTime) / flightTime;
    ball.owner = null;
    ball.pass = null;
    ball.lastTouch = shooter.team;
    ball.shot = {
      team: shooter.team,
      shooter,
      zoneLabel: zone.label,
      firstTime,
      skied,
      targetY,
      curl,
      curlSign: Math.sign(targetY - centreY) || 1,
      header: Boolean(options.header),
      fromCross: Boolean(options.fromCross),
      setPiece: options.setPiece || null,
      movePasses: state.movePasses[shooter.team],
      keeperWrongWay: false,
      deflection: false,
      assist: assistFor(shooter),
      counterGoal: state.counter.team === shooter.team && state.counter.t > 0,
      at: state.clock,
    };
    crowdChance(state.crowd, 0.07);
    state.stats[shooter.team].shots += 1;
    state.shotCd[shooter.team] = TEAM_SHOT_COOLDOWN;

    // The keeper reads the shot: skill shrinks the reading error,
    // corner placement stretches it, and a first-time strike gives
    // the keeper less time to set. The dive itself starts after a
    // reaction delay.
    const keeper = state.players.find((p) => p.team !== shooter.team && p.slot === 0);
    const cornerFactor = 0.72 + Math.abs(zone.across) * 0.95;
    const keeperSkill = Math.max(0.2, Math.min(0.95, difficulty.keeperSkill + state.weather.keeperDelta));
    // Curl and headers both spoil the read: the bend arrives
    // late, and a header gives the keeper no set position.
    const readSpoil = (firstTime ? 1.35 : 1) * (1 + curl * 0.55) * (options.header ? 1.25 : 1);
    const readError = (1 - keeperSkill) * GOAL.mouth * random.range(-0.40, 0.40) * cornerFactor * readSpoil;
    keeper.diveTargetY = clamp(targetY + readError, centreY - GOAL.mouth * 0.55, centreY + GOAL.mouth * 0.55);
    keeper.diveT = 0;
    keeper.diveDelay = difficulty.reaction * 0.22 * (firstTime ? 1.3 : 1);
    shooter.facing = Math.atan2(dy, dx);
    state.charge.active = false;
    state.charge.value = 0;
    logEvent(`SHOT team=${shooter.team} power=${power.toFixed(2)} zone=${zone.label} curl=${curl.toFixed(2)} move=${state.movePasses[shooter.team]}`);
  }

  // A top-bin attempt that does not go in springs the counter: the
  // defending team gets pace and pressing for a few seconds while the
  // shooting team is stretched. This is the price of the treble.
  function resolveShotMiss(shot, outcome) {
    if (!shot) return;
    if (outcome === 'post') {
      state.stats[shot.team].posts += 1;
      const priced = pricePost();
      state.style[shot.team].total += priced.total;
      state.style[shot.team].last = priced;
      state.style[shot.team].lastAt = state.clock;
    }
    if (shot.zoneLabel === 'top bins') {
      state.stats[shot.team].topBinMisses += 1;
      state.stats[1 - shot.team].countersOn += 1;
      state.counter = { team: 1 - shot.team, t: COUNTER_SECONDS };
      logEvent(`COUNTER_ON team=${1 - shot.team} via=${outcome}`);
      setTicker(commentaryForCounter(random, club(1 - shot.team).name));
    }
  }

  function executeTackle(defender) {
    if (defender.tackleCd > 0 || defender.slideT > 0) return;
    const ball = state.ball;
    const carrier = ball.owner;
    defender.tackleCd = 1.15;
    defender.slideT = 0.45;
    defender.stamina = Math.max(0, defender.stamina - 11);
    if (!carrier || carrier.team === defender.team) return;
    const dist = distance(defender, carrier);
    if (dist > TACKLE_RANGE + 14) return;
    const behindBy = (defender.x - carrier.x) * state.attackDir[carrier.team];
    const inFront = behindBy > -6;
    state.stats[defender.team].tackles += 1;
    if (behindBy < -14 && random.chance(0.18)) {
      state.stats[defender.team].fouls += 1;
      defender.foulsByPlayer += 1;
      // Cards: every second foul by the same player is a yellow,
      // and a second yellow is a red: his team plays a man short.
      if (defender.foulsByPlayer % FOULS_PER_YELLOW === 0) {
        defender.yellows += 1;
        state.stats[defender.team].yellows += 1;
        if (defender.yellows >= YELLOWS_PER_RED) {
          defender.sentOff = true;
          defender.active = false;
          state.stats[defender.team].reds += 1;
          setTicker(`RED CARD! ${defender.name} is sent off. ${club(defender.team).short} play with six!`);
          logEvent(`RED_CARD player=${defender.name}`);
          crowdChance(state.crowd, 0.22);
        } else {
          setTicker(`Yellow card for ${defender.name}. One more and he walks.`);
          logEvent(`YELLOW_CARD player=${defender.name}`);
        }
      } else {
        setTicker(`Foul by ${defender.name}. Free kick.`);
      }
      logEvent('FOUL');
      state.stats[carrier.team].freeKicks += 1;
      beginRestart(carrier.team, carrier.x, carrier.y, 'free-kick');
      return;
    }
    // The pressing trap sharpens the tackle: a carrier caught by
    // two pressers is easier to rob.
    const trapped = state.pressTrap.team === carrier.team && state.pressTrap.t > 0;
    const winChance = (inFront ? 0.58 : 0.38) + (trapped ? PRESS_TRAP_TACKLE_BONUS : 0);
    if (random.chance(winChance)) {
      carrier.stumbleT = 0.45;
      if (trapped) {
        state.stats[defender.team].pressTurnovers += 1;
        setTicker(`The press trap springs: ${defender.name} wins it!`);
        logEvent('PRESS_TURNOVER');
      } else {
        setTicker(`${defender.name} wins it back!`);
      }
      gainPossession(defender, false);
      logEvent('TACKLE_WON');
    } else {
      setTicker(`${carrier.name} rides the challenge!`);
    }
  }

  function beginRestart(teamIndex, x, y, kind) {
    if (kind === 'corner') {
      const spot = cornerSpot(state, teamIndex, y);
      x = spot.x;
      y = spot.y;
      state.stats[teamIndex].corners += 1;
    }
    const taker = nearestPlayer(
      state.players.filter((p) => p.team === teamIndex && p.slot > 0 && p.active),
      { x, y },
    ) || state.players.find((p) => p.team === teamIndex && p.slot === 0);
    state.restart = {
      team: teamIndex,
      taker,
      kind,
      x: clamp(x, COURT.x + 16, COURT.x + COURT.width - 16),
      y: clamp(y, COURT.y + 16, COURT.y + COURT.height - 16),
    };
    state.ball.owner = null;
    state.ball.pass = null;
    state.ball.shot = null;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.z = 0;
    state.phase = 'restart';
    state.phaseT = 0;
  }

  function scoreGoal(shot) {
    const ball = state.ball;
    const scoringTeam = shot.team;
    const wasTrailing = state.score[scoringTeam] < state.score[1 - scoringTeam];
    state.score[scoringTeam] += 1;
    state.stats[scoringTeam].onTarget += 1;
    if (state.score[0] < state.score[1]) state.trailed[0] = true;
    if (state.score[1] < state.score[0]) state.trailed[1] = true;
    const keeper = state.players.find((p) => p.team !== scoringTeam && p.slot === 0);
    shot.keeperWrongWay = Math.sign(keeper.diveTargetY - goalCentreY()) !== Math.sign(ball.y - goalCentreY())
      && Math.abs(ball.y - goalCentreY()) > GOAL.mouth * 0.18;
    const label = describeGoal(shot);
    const scorer = shot.shooter;
    const minute = broadcastMinute();
    // Lanterns and surge: the goal is priced under the surge the
    // team carried into it, then lights its own lanterns.
    const surge = state.lanterns[scoringTeam] >= LANTERNS_TO_SURGE;
    const scorerGoals = state.goalFacts.filter((g) => g.scorerName === scorer.name && g.team === scoringTeam).length + 1;
    const priced = priceGoal(shot, shot.assist || null, {
      surge,
      starId: scorer.starId,
      weatherHard: state.weather.hard,
      movePasses: shot.movePasses || 0,
      crowd: state.crowd,
      facts: {
        counterGoal: Boolean(shot.counterGoal),
        surgeGoal: surge,
        weatherHard: state.weather.hard,
        minute,
        firstGoal: state.goalCount === 0,
        equaliser: wasTrailing && state.score[0] === state.score[1],
        winningGoal: minute >= 35 && state.score[scoringTeam] > state.score[1 - scoringTeam],
        scorerGoals,
        workedMove: (shot.movePasses || 0) >= 3,
        curled: (shot.curl || 0) >= 0.5,
        header: Boolean(shot.header),
        setPiece: shot.setPiece || null,
      },
    });
    if (priced.workedMove) state.stats[scoringTeam].workedMoves += 1;
    if (priced.curled) state.stats[scoringTeam].curlGoals += 1;
    if (priced.setPiece) state.stats[scoringTeam].setPieceGoals += 1;
    if (priced.crowdSurge) state.stats[scoringTeam].crowdSurgeGoals += 1;
    state.style[scoringTeam].total += priced.total;
    state.style[scoringTeam].last = priced;
    state.style[scoringTeam].lastAt = state.clock;
    if (surge) {
      state.lanterns[scoringTeam] = 0;
      state.surgesTotal[scoringTeam] += 1;
    }
    const lit = shot.zoneLabel === 'top bins' ? 2 : 1;
    state.lanterns[scoringTeam] += lit;
    state.lanternsLitTotal[scoringTeam] += lit;
    state.scorers.push({
      team: scoringTeam,
      name: scorer.name,
      number: scorer.number,
      minute,
      label,
      zoneLabel: shot.zoneLabel,
      styleTotal: priced.total,
      styleParts: priced.parts,
    });
    state.goalFacts.push({
      team: scoringTeam,
      scorerName: scorer.name,
      zoneLabel: shot.zoneLabel,
      firstTime: Boolean(shot.firstTime),
      wrongWay: Boolean(shot.keeperWrongWay),
      counterGoal: Boolean(shot.counterGoal),
      surgeGoal: surge,
      starGoal: Boolean(scorer.starId),
      equaliser: wasTrailing && state.score[0] === state.score[1],
      weatherId: state.weather.id,
      minute,
      styleTotal: priced.total,
      workedMove: priced.workedMove,
      movePasses: priced.movePasses,
      curled: priced.curled,
      header: priced.header,
      fromCross: priced.fromCross,
      setPiece: priced.setPiece,
      crowdSurge: priced.crowdSurge,
    });
    state.goalCount += 1;
    state.lastGoal = {
      team: scoringTeam,
      scorer,
      minute,
      label,
      zoneLabel: shot.zoneLabel,
      style: priced,
      assist: shot.assist || null,
      surge,
      lanterns: [...state.lanterns],
      celebration: celebrationForGoal(state.goalCount - 1),
      score: [...state.score],
    };
    crowdGoal(state.crowd);
    setTicker(commentaryForGoal(random, scorer.name, shot));
    logEvent(`GOAL team=${scoringTeam} scorer=${scorer.name} minute=${minute} label=${label} style=${priced.total} score=${state.score[0]}-${state.score[1]}`);
    ball.shot = null;
    state.phase = 'goal';
    state.phaseT = 0;
    for (const player of state.players) player.celebT = 0;
  }

  function finishMatch(reason, winnerOverride = undefined) {
    state.phase = 'fulltime';
    state.phaseT = 0;
    state.winReason = reason;
    if (winnerOverride !== undefined) state.winner = winnerOverride;
    else if (state.score[0] > state.score[1]) state.winner = 0;
    else if (state.score[1] > state.score[0]) state.winner = 1;
    else state.winner = null;
    logEvent(`FULLTIME score=${state.score[0]}-${state.score[1]} reason=${reason} style=${state.style[0].total}-${state.style[1].total}`);
    setTicker(state.winner === null ? 'Full-time. It ends level.' : `Full-time. ${club(state.winner).name} win it.`);
  }

  function checkClock() {
    if (state.mode === 'training' && state.trainingSeconds > 0 && state.clock >= state.trainingSeconds) {
      const winner = goldenModeWinner(
        state.score,
        [state.style[0].total, state.style[1].total],
        [state.stats[0].onTarget, state.stats[1].onTarget],
      );
      finishMatch('training-time', winner);
      return;
    }
    if (state.mode === 'golden' && state.clock >= GOLDEN_MODE_SECONDS) {
      const winner = goldenModeWinner(
        state.score,
        [state.style[0].total, state.style[1].total],
        [state.stats[0].onTarget, state.stats[1].onTarget],
      );
      finishMatch('golden-stalemate', winner);
      return;
    }
    if (state.score[0] >= WIN_GOALS || state.score[1] >= WIN_GOALS) return;
    if (state.half === 1 && state.clock >= HALF_SECONDS) {
      state.phase = 'halftime';
      state.phaseT = 0;
      setTicker(`Half-time: ${club(0).short} ${state.score[0]} - ${state.score[1]} ${club(1).short}. Style ${state.style[0].total} - ${state.style[1].total}.`);
      logEvent('HALFTIME');
      return;
    }
    if (state.half === 2 && state.clock >= MATCH_SECONDS) {
      if (state.score[0] === state.score[1] && !state.golden) {
        state.golden = true;
        setTicker('Level at full-time. Golden goal decides it!');
        logEvent('GOLDEN_GOAL_START');
      } else if (!state.golden) {
        finishMatch('full-time');
      } else if (state.clock >= MATCH_SECONDS + GOLDEN_SECONDS) {
        finishMatch('golden-goal-expired');
      }
    }
  }

  function movePlayer(player, tx, ty, sprint, dt) {
    if (player.stumbleT > 0) {
      player.vx = 0;
      player.vy = 0;
      return;
    }
    const dx = tx - player.x;
    const dy = ty - player.y;
    const dist = Math.hypot(dx, dy);
    const wantsSprint = sprint && player.stamina > 4 && dist > 24;
    let speed = wantsSprint ? SPRINT_SPEED : RUN_SPEED;
    // Against a human the difficulty scales the AI side's legs; in
    // AI-against-AI matches both sides share the scale.
    if (player.team === 1 || state.bothAI) speed *= DIFFICULTIES[state.difficultyIndex].aiSpeed;
    if (state.counter.team === player.team && state.counter.t > 0) speed *= COUNTER_SPEED_MULT;
    speed *= state.weather.speedMult;
    if (player.slot === 0) speed = Math.min(speed, KEEPER_SPEED);
    if (player.slideT > 0) speed *= 0.35;
    speed *= 0.72 + (player.stamina / STAMINA_MAX) * 0.28;
    if (dist > 4) {
      player.vx = (dx / dist) * Math.min(speed, dist / dt);
      player.vy = (dy / dist) * Math.min(speed, dist / dt);
      player.facing = Math.atan2(dy, dx);
      player.runPhase += dt * (wantsSprint ? 13 : 9);
    } else {
      player.vx = 0;
      player.vy = 0;
    }
    if (wantsSprint) player.stamina = Math.max(0, player.stamina - dt * 16);
    else player.stamina = Math.min(STAMINA_MAX, player.stamina + dt * 7);
  }

  function moveActivePlayer(input, dt) {
    const player = state.players.find((p) => p.team === 0 && p.slot === state.activeSlot);
    if (!player) return;
    const len = Math.hypot(input.moveX, input.moveY);
    if (len > 0.01) {
      const tx = player.x + (input.moveX / len) * 60;
      const ty = player.y + (input.moveY / len) * 60;
      movePlayer(player, tx, ty, input.sprint, dt);
    } else {
      player.vx = 0;
      player.vy = 0;
      player.stamina = Math.min(STAMINA_MAX, player.stamina + dt * 7);
      if (state.ball.owner === player) {
        player.facing = Math.atan2(input.aimY - player.y, attackGoalX(state, 0) - player.x);
      }
    }
  }

  function handlePlayerActions(input) {
    const active = state.players.find((p) => p.team === 0 && p.slot === state.activeSlot);
    if (!active) return;
    if (input.formationCycle) {
      state.formationIndex[0] = (state.formationIndex[0] + 1) % FORMATIONS.length;
      setTicker(`${club(0).name} switch to the ${FORMATIONS[state.formationIndex[0]].name}.`);
    }
    if (input.switchPlayer) {
      const outfield = state.players.filter((p) => p.team === 0 && p.slot > 0 && p.slot !== state.activeSlot);
      const next = nearestPlayer(outfield, state.ball);
      if (next) state.activeSlot = next.slot;
    }
    const ball = state.ball;
    if (ball.owner === active) {
      if (input.pass) {
        const target = choosePassTarget(state, active, false);
        executePass(active, target, false);
        return;
      }
      if (input.through) {
        const target = choosePassTarget(state, active, true);
        executePass(active, target, true);
        return;
      }
      if (input.cross) {
        executeCross(active);
        return;
      }
      if (input.shootHeld) {
        if (!state.charge.active) {
          // The first-time window is judged as the charge starts, so
          // a cutback met promptly still counts as first time.
          state.charge.firstTime = active.receivedPass && state.clock - active.gainedAt < FIRST_TIME_WINDOW;
        }
        state.charge.active = true;
        state.charge.aimY = input.aimY;
        state.charge.zone = zoneForAim(input.aimY);
        state.charge.curl = clamp(Math.abs(input.curl || 0), 0, CURL_MAX);
      }
      if (input.shootReleased && state.charge.active) {
        executeShot(active, state.charge.value, input.aimY, state.charge.firstTime, { curl: state.charge.curl || 0 });
        return;
      }
    } else {
      state.charge.active = false;
      state.charge.value = 0;
      if (input.tackle) executeTackle(active);
      if ((input.pass || input.through) && ball.owner && ball.owner.team === 0) {
        // Ask for the ball: the AI carrier plays it to the human's player.
        executePass(ball.owner, active, input.through);
      }
    }
  }

  function executeIntent(player, intent) {
    if (!intent || !intent.action) return;
    if (intent.action === 'pass') executePass(player, intent.target, false);
    else if (intent.action === 'through') executePass(player, intent.target, true);
    else if (intent.action === 'cross') executeCross(player);
    else if (intent.action === 'shoot') executeShot(player, intent.power, intent.aimY, undefined, { curl: intent.curl || 0 });
    else if (intent.action === 'tackle') executeTackle(player);
  }

  function updateBall(dt) {
    const ball = state.ball;
    if (ball.owner) {
      const owner = ball.owner;
      const dribbleX = owner.x + Math.cos(owner.facing) * 19;
      const dribbleY = owner.y + Math.sin(owner.facing) * 19;
      ball.x += (dribbleX - ball.x) * Math.min(1, dt * 14);
      ball.y += (dribbleY - ball.y) * Math.min(1, dt * 14);
      ball.z = 0;
      ball.lastTouch = owner.team;
      state.stats[owner.team].possessionTime += dt;
      if (owner.slot === 0) {
        owner.keeperHoldT = (owner.keeperHoldT || 0) + dt;
        if (owner.keeperHoldT > 0.9) {
          owner.keeperHoldT = 0;
          const wide = teammatesOf(state, owner).sort((a, b) => Math.abs(b.y - goalCentreY()) - Math.abs(a.y - goalCentreY()))[0];
          executePass(owner, wide, false);
        }
      }
      return;
    }

    ball.looseT += dt;
    // The river breeze leans on a loose ball, one way before the
    // break and the other after it, so neither team owns it.
    ball.vy += windForHalf(state.weather, state.half) * dt;
    // Curl: a bent shot keeps swinging toward its far side for
    // the whole flight, which is why the keeper's read spoils.
    if (ball.shot && ball.shot.curl > 0) {
      ball.vy += ball.shot.curlSign * ball.shot.curl * CURL_ACCEL * dt;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.z > 0 || ball.vz > 0) {
      ball.z += ball.vz * dt;
      ball.vz -= 3.4 * dt;
      if (ball.z < 0) {
        ball.z = 0;
        ball.vz = 0;
      }
    }
    const friction = Math.pow(state.weather.retention, dt);
    if (!ball.shot) {
      ball.vx *= friction;
      ball.vy *= friction;
    }

    const centreY = goalCentreY();
    const leftGoalX = COURT.x;
    const rightGoalX = COURT.x + COURT.width;
    const inMouth = Math.abs(ball.y - centreY) < GOAL.mouth / 2;

    // Posts bounce the ball back into play.
    for (const postX of [leftGoalX, rightGoalX]) {
      for (const postY of [centreY - GOAL.mouth / 2, centreY + GOAL.mouth / 2]) {
        if (Math.hypot(ball.x - postX, ball.y - postY) < GOAL.postRadius + BALL_RADIUS * 0.6 && ball.z < GOAL.barHeight) {
          ball.vx = -ball.vx * 0.55;
          ball.vy += (ball.y < postY ? -60 : 60);
          if (ball.shot) {
            state.stats[ball.shot.team].onTarget += 1;
            const shot = ball.shot;
            ball.shot = null;
            setTicker(commentaryForMiss(random, 'post'));
            logEvent('POST');
            resolveShotMiss(shot, 'post');
          }
          ball.x += ball.vx * dt * 2;
        }
      }
    }

    // Crossing a goal line: goal, save, or over the bar.
    const crossingRight = ball.x >= rightGoalX && ball.vx > 0;
    const crossingLeft = ball.x <= leftGoalX && ball.vx < 0;
    if ((crossingRight || crossingLeft) && ball.shot) {
      const shot = ball.shot;
      const defendingTeam = crossingRight ? (state.attackDir[0] > 0 ? 1 : 0) : (state.attackDir[0] > 0 ? 0 : 1);
      const keeper = state.players.find((p) => p.team === defendingTeam && p.slot === 0);
      if (inMouth && ball.z <= GOAL.barHeight) {
        // Keeper reach shrinks as the ball rises: placed finishes are
        // reachable, top-bin finishes mostly are not.
        const reach = Math.max(15, 40 - ball.z * 19.5);
        if (Math.abs(ball.y - keeper.y) < reach) {
          state.stats[shot.team].onTarget += 1;
          state.stats[defendingTeam].saves += 1;
          ball.shot = null;
          ball.lastTouch = defendingTeam;
          // Half of all saves are parried back into the box: a
          // rebound the forwards can follow up, and a corner if
          // the parry runs behind.
          if (random.chance(0.5)) {
            ball.vx = -ball.vx * 0.24;
            ball.vy = (centreY - ball.y) * random.range(0.4, 0.9) + random.range(-60, 60);
            ball.z = Math.min(ball.z, 0.3);
            state.stats[shot.team].rebounds += 1;
            setTicker('Parried back into danger!');
            logEvent('SAVE_PARRY');
          } else if (random.chance(0.45)) {
            // Turned behind for a corner: the save is real, and
            // so is the set piece it concedes. The parry climbs
            // over the bar height so it cannot trickle in.
            ball.vx = (crossingRight ? 1 : -1) * random.range(140, 210);
            ball.vy = (ball.y < centreY ? -1 : 1) * random.range(300, 400);
            ball.z = 1.15;
            ball.vz = 0.4;
            setTicker('Turned behind for a corner!');
            logEvent('SAVE_CORNER');
          } else {
            ball.vx = -ball.vx * 0.38;
            ball.vy = (ball.y < centreY ? -1 : 1) * random.range(140, 260);
            setTicker(commentaryForSave(random));
            logEvent('SAVE');
          }
          ball.x = crossingRight ? rightGoalX - 12 : leftGoalX + 12;
          crowdChance(state.crowd, 0.16);
          resolveShotMiss(shot, 'save');
          return;
        }
        scoreGoal(shot);
        return;
      }
      if (inMouth && ball.z > GOAL.barHeight) {
        setTicker(commentaryForMiss(random, 'over'));
        logEvent('OVER_BAR');
        ball.shot = null;
        resolveShotMiss(shot, 'over');
        beginRestart(defendingTeam, defendingTeam === 0 ? COURT.x + 60 : COURT.x + COURT.width - 60, centreY, 'goal-kick');
        return;
      }
      // Wide of the post: goal kick.
      setTicker(commentaryForMiss(random, 'wide'));
      logEvent('WIDE');
      ball.shot = null;
      resolveShotMiss(shot, 'wide');
      beginRestart(defendingTeam, defendingTeam === 0 ? COURT.x + 60 : COURT.x + COURT.width - 60, centreY, 'goal-kick');
      return;
    }
    if ((crossingRight || crossingLeft) && inMouth && !ball.shot && ball.z <= GOAL.barHeight && Math.abs(ball.vx) > 30) {
      // A loose ball trickling over the line still counts.
      const scoringTeam = crossingRight ? (state.attackDir[0] > 0 ? 0 : 1) : (state.attackDir[0] > 0 ? 1 : 0);
      const scorer = nearestPlayer(state.players.filter((p) => p.team === scoringTeam && p.slot > 0), ball);
      scoreGoal({ team: scoringTeam, shooter: scorer, zoneLabel: 'bundled in', firstTime: false, keeperWrongWay: false, deflection: true, assist: null });
      return;
    }

    // Out of play: kick-ins on the sides, goal kicks and corners behind.
    if (ball.y < COURT.y - 4 || ball.y > COURT.y + COURT.height + 4) {
      const restartTeam = ball.lastTouch === 0 ? 1 : 0;
      setTicker('Kick-in.');
      beginRestart(restartTeam, ball.x, ball.y < COURT.y ? COURT.y + 18 : COURT.y + COURT.height - 18, 'kick-in');
      return;
    }
    if (ball.x < COURT.x - GOAL.depth - 6 || ball.x > COURT.x + COURT.width + GOAL.depth + 6) {
      const defendingTeam = ball.x < COURT.x ? (state.attackDir[0] > 0 ? 0 : 1) : (state.attackDir[0] > 0 ? 1 : 0);
      if (ball.lastTouch === defendingTeam) {
        const attackingTeam = defendingTeam === 0 ? 1 : 0;
        setTicker('Corner kick.');
        beginRestart(attackingTeam, ball.x < COURT.x ? COURT.x + 22 : COURT.x + COURT.width - 22, ball.y < centreY ? COURT.y + 22 : COURT.y + COURT.height - 22, 'corner');
      } else {
        beginRestart(defendingTeam, defendingTeam === 0 ? COURT.x + 60 : COURT.x + COURT.width - 60, centreY, 'goal-kick');
      }
      return;
    }

    // Control and interceptions. A fast shot can only be blocked or
    // saved; a pass can be cut out by anyone who gets to it first.
    // The nearest player to the ball acts first, so loose balls are
    // won on distance, not on which team is listed first. Restarts
    // and celebrations never hand the ball over early.
    if (state.phase !== 'play') return;
    const speed = Math.hypot(ball.vx, ball.vy);
    const contenders = state.players
      .filter((player) => player.active && player.stumbleT <= 0)
      .map((player) => ({ player, dist: distance(player, ball) }))
      .sort((a, b) => a.dist - b.dist);
    for (const { player, dist } of contenders) {
      // A pass leaves the passer's feet before anyone can take
      // it: the passer cannot regain his own ball in the first
      // instants, and a teammate who is not the named receiver
      // lets it run to its man.
      if (ball.pass) {
        const passAge = state.clock - ball.pass.at;
        if (player === ball.pass.from && passAge < 0.35) continue;
        if (player.team === ball.pass.from.team && player !== ball.pass.to && passAge < 0.45) continue;
      }
      if (ball.shot) {
        // A shot cannot be blocked in the first instant off the boot,
        // and only a defender whose body is truly in the lane (not
        // merely near it) gets the block: most efforts reach the
        // keeper, as they should.
        const shotAge = state.clock - ball.shot.at;
        if (shotAge < 0.08 || dist > PLAYER_RADIUS * 0.95 + BALL_RADIUS) continue;
        if (player.slot === 0 && player.team !== ball.shot.team && ball.z < 1.1) {
          state.stats[ball.shot.team].onTarget += 1;
          state.stats[player.team].saves += 1;
          const shot = ball.shot;
          ball.shot = null;
          ball.lastTouch = player.team;
          ball.vx = -ball.vx * 0.3;
          if (random.chance(0.4)) {
            // Spilled into the six-yard box: a rebound chance.
            ball.vy = random.range(-90, 90);
            ball.z = 0.1;
            state.stats[shot.team].rebounds += 1;
            setTicker('Spilled by the keeper! Follow it in!');
            logEvent('SAVE_SPILL');
          } else {
            // Parry it wide, away from the tap-in zone.
            ball.vy = (ball.y < goalCentreY() ? -1 : 1) * random.range(210, 330);
            setTicker(commentaryForSave(random));
            logEvent('SAVE_CLOSE');
          }
          crowdChance(state.crowd, 0.14);
          resolveShotMiss(shot, 'save');
          return;
        }
        if (player.team !== ball.shot.team && ball.z < 0.46) {
          const shot = ball.shot;
          ball.shot.deflection = true;
          ball.lastTouch = player.team;
          if (random.chance(0.5)) {
            // Deflected behind: a corner, the block's price.
            ball.vx = Math.sign(ball.vx || 1) * random.range(270, 390);
            ball.vy += (ball.y < goalCentreY() ? -1 : 1) * random.range(120, 220);
            setTicker('Blocked behind for a corner!');
            logEvent('BLOCK_CORNER');
          } else {
            ball.vx *= 0.35;
            ball.vy += random.range(-120, 120);
            logEvent('BLOCK');
          }
          ball.shot = null;
          crowdChance(state.crowd, 0.10);
          resolveShotMiss(shot, 'block');
          return;
        }
        continue;
      }
      // A cross is met with the head: the named receiver heads
      // it first time instead of controlling it, reaching it
      // from further out than a ground pass allows.
      if (ball.pass && ball.pass.cross && ball.pass.to === player && ball.z > 0.04 && dist < PLAYER_RADIUS + BALL_RADIUS + 20) {
        gainPossession(player, true);
        executeHeader(player);
        return;
      }
      if (dist > PLAYER_RADIUS + BALL_RADIUS + 6) continue;
      if (speed < 560) {
        const fromPass = ball.pass && ball.pass.to === player;
        gainPossession(player, fromPass);
        return;
      }
    }
  }

  function updateCelebration(dt) {
    const goal = state.lastGoal;
    if (!goal) return;
    const scorer = goal.scorer;
    scorer.celebT += dt;
    const centre = courtCentre();
    const goalX = attackGoalX(state, scorer.team);
    const dir = state.attackDir[scorer.team];
    if (goal.celebration.id === 'knee-slide') {
      // Slide toward the goal and stop short of the line, so the ball
      // stays visible in the net behind the celebration.
      movePlayer(scorer, goalX - dir * 58, scorer.y, true, dt);
      scorer.slideT = 0.2;
    } else if (goal.celebration.id === 'arms-wide') {
      movePlayer(scorer, goalX - dir * 60, scorer.y < centre.y ? COURT.y + 60 : COURT.y + COURT.height - 60, true, dt);
    } else if (goal.celebration.id === 'lantern-lift') {
      // Run to the centre lantern post and lift both arms to the
      // lanterns the goal just lit.
      movePlayer(scorer, centre.x, centre.y - 40, true, dt);
    } else {
      movePlayer(scorer, scorer.x, scorer.y, false, dt);
    }
    // Teammates join the scorer for every celebration; the beaten
    // team walks back to its shape.
    for (const mate of teammatesOf(state, scorer).filter((p) => p.active)) {
      const ringX = scorer.x + Math.cos(mate.slot * 1.7) * 42;
      const ringY = scorer.y + Math.sin(mate.slot * 1.7) * 42;
      movePlayer(mate, clamp(ringX, COURT.x + 16, COURT.x + COURT.width - 16), clamp(ringY, COURT.y + 16, COURT.y + COURT.height - 16), true, dt);
    }
    for (const player of state.players) {
      if (player.active && player.team !== scorer.team) movePlayer(player, formationHome(state, player).x, formationHome(state, player).y, false, dt);
    }
    // The ball settles in the net: strong friction, and clamped
    // inside the goal mouth so it stays visible behind the
    // celebration.
    const ball = state.ball;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.vx *= Math.pow(0.02, dt);
    ball.vy *= Math.pow(0.02, dt);
    ball.x = clamp(ball.x, Math.min(goalX, goalX + dir * GOAL.depth), Math.max(goalX, goalX + dir * GOAL.depth));
    ball.y = clamp(ball.y, goalCentreY() - GOAL.mouth / 2 + 7, goalCentreY() + GOAL.mouth / 2 - 7);
    ball.z = Math.max(0, ball.z - dt * 1.6);
  }

  function step(dt, input = NEUTRAL_INPUT) {
    state.phaseT += dt;
    state.ticker.t += dt;
    crowdTick(state.crowd, dt);
    state.pressTrap.t = Math.max(0, state.pressTrap.t - dt);
    state.aiDecisionT[0] = Math.max(0, state.aiDecisionT[0] - dt);
    state.aiDecisionT[1] = Math.max(0, state.aiDecisionT[1] - dt);
    state.shotCd[0] = Math.max(0, state.shotCd[0] - dt);
    state.shotCd[1] = Math.max(0, state.shotCd[1] - dt);
    state.counter.t = Math.max(0, state.counter.t - dt);
    for (const player of state.players) {
      player.tackleCd = Math.max(0, player.tackleCd - dt);
      player.passCd = Math.max(0, player.passCd - dt);
      player.slideT = Math.max(0, player.slideT - dt);
      player.stumbleT = Math.max(0, player.stumbleT - dt);
      player.diveT += dt;
    }

    if (state.phase === 'kickoff') {
      if (state.phaseT > 1.1) {
        state.phase = 'play';
        state.phaseT = 0;
      }
      return;
    }
    if (state.phase === 'goal') {
      updateCelebration(dt);
      integratePlayers(dt);
      if (state.phaseT > 3.4) {
        if (state.mode === 'golden') {
          finishMatch('golden-goal');
        } else if (state.score[0] >= WIN_GOALS || state.score[1] >= WIN_GOALS) {
          finishMatch('first-to-five');
        } else if (state.golden) {
          finishMatch('golden-goal');
        } else {
          resetPositions(state.lastGoal.team === 0 ? 1 : 0);
        }
      }
      return;
    }
    if (state.phase === 'halftime') {
      if (state.phaseT > 2.6) {
        state.half = 2;
        state.attackDir = [-1, 1];
        resetPositions(1);
        setTicker(`Second half. ${club(1).name} kick off.`);
      }
      return;
    }
    if (state.phase === 'restart') {
      const restart = state.restart;
      if (restart) {
        movePlayer(restart.taker, restart.x, restart.y, false, dt);
        state.ball.x = restart.x;
        state.ball.y = restart.y;
        // A direct free kick sets its wall before the strike:
        // the nearest two defenders take the wall spots.
        if (restart.kind === 'free-kick' && isDirectFreeKick(state, restart.team, restart.x, restart.y)) {
          const spots = wallSpots(state, 1 - restart.team, restart);
          const wall = state.players
            .filter((p) => p.team !== restart.team && p.slot > 0 && p.active)
            .sort((a, b) => distance(a, restart) - distance(b, restart))
            .slice(0, spots.length);
          wall.forEach((defender, i) => movePlayer(defender, spots[i].x, spots[i].y, true, dt));
        }
        integratePlayers(dt);
      }
      if (state.phaseT > 0.85 && restart) {
        state.phase = 'play';
        state.phaseT = 0;
        const taker = restart.taker;
        const kind = restart.kind;
        state.restart = null;
        gainPossession(taker, false);
        // Set pieces are delivered, not just possessed: a corner
        // is crossed for the header, a direct free kick is
        // struck with curl over the wall.
        if (kind === 'corner') {
          executeCross(taker, 'corner');
        } else if (kind === 'free-kick' && isDirectFreeKick(state, taker.team, taker.x, taker.y)) {
          const keeper = state.players.find((p) => p.team !== taker.team && p.slot === 0);
          const aimSide = keeper && keeper.y > goalCentreY() ? -1 : 1;
          executeShot(taker, random.range(0.62, 0.80), goalCentreY() + aimSide * GOAL.mouth * 0.36, false, {
            curl: random.range(0.55, 0.9),
            setPiece: 'free-kick',
          });
          setTicker('Free kick curled over the wall!');
          logEvent('FREE_KICK_SHOT');
        }
      }
      return;
    }
    if (state.phase === 'fulltime') return;

    // Play.
    state.clock += dt;
    checkClock();
    if (state.phase !== 'play') return;

    if (state.charge.active) {
      state.charge.value = Math.min(1, state.charge.value + dt / POWER.chargeSeconds);
      state.charge.aimY = input.aimY;
      state.charge.zone = zoneForAim(input.aimY);
    }

    if (!state.bothAI) {
      moveActivePlayer(input, dt);
      handlePlayerActions(input);
    }

    // The teams take turns moving first, alternating every tick, so
    // neither side owns the first step of every race for the ball.
    state.tick += 1;
    const teamOrder = state.tick % 2 === 0 ? [0, 1] : [1, 0];
    for (const teamIndex of teamOrder) {
      const intents = decideTeam(state, teamIndex, random);
      for (const [player, intent] of intents) {
        movePlayer(player, intent.tx, intent.ty, intent.sprint, dt);
        executeIntent(player, intent);
      }
    }

    updateBall(dt);
    integratePlayers(dt);

    // The pressing trap: two opponents inside the trap radius
    // drain the carrier and arm the sharper tackle.
    const carrier = state.ball.owner;
    if (carrier && carrier.slot > 0) {
      const pressers = state.players.filter(
        (p) => p.active && p.team !== carrier.team && p.slot > 0 && distance(p, carrier) < PRESS_TRAP_RADIUS,
      );
      if (pressers.length >= 2) {
        state.pressTrap = { team: carrier.team, t: 0.4 };
        carrier.stamina = Math.max(0, carrier.stamina - PRESS_TRAP_STAMINA_DRAIN * dt);
      }
    }

    // Auto-switch: the human always steers the carrier, or the
    // nearest defender when the opponents have it.
    if (!state.bothAI) {
      state.switchT -= dt;
      if (state.switchT <= 0) {
        state.switchT = 0.25;
        const owner = state.ball.owner;
        if (owner && owner.team === 0 && owner.slot > 0) state.activeSlot = owner.slot;
        else if (owner && owner.team === 1) {
          const nearest = nearestPlayer(state.players.filter((p) => p.team === 0 && p.slot > 0), owner);
          if (nearest) state.activeSlot = nearest.slot;
        }
      }
    }

    // Momentum follows possession and shots, smoothed for the HUD bar.
    const totalPossession = Math.max(1, state.stats[0].possessionTime + state.stats[1].possessionTime);
    const share = state.stats[0].possessionTime / totalPossession;
    const shotShare = (state.stats[0].shots + 1) / (state.stats[0].shots + state.stats[1].shots + 2);
    state.momentum += ((share * 0.65 + shotShare * 0.35) - state.momentum) * Math.min(1, dt * 0.8);

    state.chanceT -= dt;
    if (state.chanceT <= 0) {
      state.chanceT = random.range(7, 13);
      const owner = state.ball.owner;
      if (owner) setTicker(commentaryForChance(random, club(owner.team).name));
    }
  }

  function integratePlayers(dt) {
    for (const player of state.players) {
      if (!player.active) continue;
      player.x += player.vx * dt;
      player.y += player.vy * dt;
      player.x = clamp(player.x, COURT.x + 10, COURT.x + COURT.width - 10);
      player.y = clamp(player.y, COURT.y + 10, COURT.y + COURT.height - 10);
    }
    // Gentle separation so bodies never stack into one sprite.
    for (let i = 0; i < state.players.length; i += 1) {
      for (let j = i + 1; j < state.players.length; j += 1) {
        const a = state.players[i];
        const b = state.players[j];
        if (!a.active || !b.active) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = PLAYER_RADIUS * 2 - 2;
        if (dist > 0.01 && dist < minDist) {
          const push = ((minDist - dist) / dist) * 0.5;
          a.x -= dx * push;
          a.y -= dy * push;
          b.x += dx * push;
          b.y += dy * push;
        }
      }
    }
  }

  function possessionPercent(teamIndex) {
    const total = state.stats[0].possessionTime + state.stats[1].possessionTime;
    if (total < 1) return 50;
    return Math.round((state.stats[teamIndex].possessionTime / total) * 100);
  }

  function topScorer() {
    const counts = new Map();
    for (const goal of state.scorers) {
      const key = `${goal.team}:${goal.name}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    let best = null;
    for (const goal of state.scorers) {
      const count = counts.get(`${goal.team}:${goal.name}`);
      if (!best || count > best.count) best = { name: goal.name, team: goal.team, count };
    }
    return best;
  }

  // The facts the medal wall and the training yard judge, for
  // one team of this match: every goal's zone, lanterns, surge
  // and counter flags, the woodwork, the weather and the clock.
  function matchFacts(teamIndex = 0) {
    const mine = state.goalFacts.filter((g) => g.team === teamIndex);
    const byScorer = new Map();
    for (const goal of mine) byScorer.set(goal.scorerName, (byScorer.get(goal.scorerName) || 0) + 1);
    const firstGoal = state.goalFacts[0];
    const winningGoal = state.winner === teamIndex
      ? [...state.goalFacts].reverse().find((g) => g.team === teamIndex)
      : null;
    return {
      won: state.winner === teamIndex,
      goalsFor: state.score[teamIndex],
      conceded: state.score[1 - teamIndex],
      scoredFirst: Boolean(firstGoal && firstGoal.team === teamIndex),
      firstGoalMinute: firstGoal && firstGoal.team === teamIndex ? firstGoal.minute : 0,
      topBinGoals: mine.filter((g) => g.zoneLabel === 'top bins').length,
      firstTimeGoals: mine.filter((g) => g.firstTime).length,
      farPostGoals: mine.filter((g) => g.zoneLabel === 'far post').length,
      nearPostGoals: mine.filter((g) => g.zoneLabel === 'near post').length,
      placedGoals: mine.filter((g) => g.zoneLabel.startsWith('placed')).length,
      wrongWayGoals: mine.filter((g) => g.wrongWay).length,
      counterGoals: mine.filter((g) => g.counterGoal).length,
      surgeGoals: mine.filter((g) => g.surgeGoal).length,
      starGoals: mine.filter((g) => g.starGoal).length,
      equaliserScored: mine.some((g) => g.equaliser),
      bestScorerGoals: byScorer.size ? Math.max(...byScorer.values()) : 0,
      tackles: state.stats[teamIndex].tackles,
      passes: state.stats[teamIndex].passes,
      oneTwos: state.stats[teamIndex].oneTwos,
      throughBalls: state.stats[teamIndex].throughBalls,
      posts: state.stats[teamIndex].posts,
      workedMoveGoals: mine.filter((g) => g.workedMove).length,
      bestMovePasses: state.stats[teamIndex].bestMovePasses,
      curlGoals: mine.filter((g) => g.curled).length,
      headerGoals: mine.filter((g) => g.header).length,
      crossGoals: mine.filter((g) => g.fromCross).length,
      cornerGoals: mine.filter((g) => g.setPiece === 'corner').length,
      freeKickGoals: mine.filter((g) => g.setPiece === 'free-kick').length,
      crowdSurgeGoals: mine.filter((g) => g.crowdSurge).length,
      corners: state.stats[teamIndex].corners,
      crosses: state.stats[teamIndex].crosses,
      headers: state.stats[teamIndex].headers,
      pressTurnovers: state.stats[teamIndex].pressTurnovers,
      rebounds: state.stats[teamIndex].rebounds,
      yellows: state.stats[teamIndex].yellows,
      reds: state.stats[teamIndex].reds,
      opponentReds: state.stats[1 - teamIndex].reds,
      crowdPeak: state.crowd.peak,
      countersFaced: state.stats[1 - teamIndex].countersOn,
      lanternsLit: state.lanternsLitTotal[teamIndex],
      surges: state.surgesTotal[teamIndex],
      weatherId: state.weather.id,
      weatherHard: state.weather.hard,
      trailed: state.trailed[teamIndex],
      winningGoalMinute: winningGoal ? winningGoal.minute : 0,
      winReason: state.winReason,
      stylePoints: state.style[teamIndex].total,
      seconds: state.clock,
    };
  }

  reset();

  return { state, reset, step, broadcastMinute, possessionPercent, topScorer, zoneForAim, matchFacts };
}
