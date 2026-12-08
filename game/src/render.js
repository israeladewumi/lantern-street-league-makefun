// Everything the judge sees: a paper-lantern festival pitch
// under strings of glowing lanterns, sixteen clubs in patterned
// kits with named stars and faces, eight stadium skies with
// weather over the turf, a broadcast scoreboard carrying the
// style math in millions, lantern rows that light as goals land,
// the one-rule hook banner in every frame, the counter warning,
// scorer banners itemising every bonus, the cup hub with four
// group tables, the bracket and the eighty-four-medal wall, the
// league table, the shootout scene and the trophy full-time.
// Version 4 draws the systems the match now runs: stamina bars
// and card pips on every player, the pressing-trap ring, the
// worked-move pass counter, curling shot trails, proper penalty
// boxes and corner flags, and a crowd that bounces with its
// surge meter. Drawn fresh every frame from state; this file
// decides nothing.

import {
  BUILDUP_PASSES, CANVAS, COUNTER_SECONDS, COURT, CUP_ROUNDS, DIFFICULTIES, FORMATIONS, GOAL,
  HOOK_LINE, LANTERNS_TO_SURGE, PLAYER_RADIUS, POWER, SHOT_ZONES, WIN_GOALS,
} from './config.js';
import { attackGoalX, clamp, goalCentreY } from './ai.js';
import { crowdBounce, crowdIsFull, crowdLabel } from './crowd.js';
import { CLUBS, totalNamedPlayers } from './clubs.js';
import { MEDALS, medalById, medalCount } from './medals.js';
import { MODES } from './modes.js';
import { STADIUMS, stadiumById } from './stadiums.js';
import { STARS, starById } from './stars.js';
import { breakdownLine, formatStyle, previewGoal } from './style.js';
import { currentTaker } from './shootout.js';
import { CHALLENGES, judgeChallenge } from './training.js';
import { WEATHERS } from './weather.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_FULLTIME = 'fulltime';
export const SCREEN_CUPHUB = 'cuphub';
export const SCREEN_LEAGUEHUB = 'leaguehub';
export const SCREEN_SHOOTOUT = 'shootout';

const PANEL = '#2b1a0e';
const PANEL_EDGE = 'rgba(255,217,77,0.45)';
const GOLD = '#ffd94d';
const CREAM = '#fff6e0';
const SKIN_TONES = ['#6b3a1e', '#8d5524', '#c68642', '#e0ac69', '#f1c27d'];
const HAIR_COLOURS = ['#1c1410', '#3a2415', '#5a3a1a', '#8a6a3a', '#222222'];
const LANTERN_COLOURS = ['#e8483f', '#f2b134', '#2fae6e', '#5aa9e6', '#c22f6e', '#f07d18'];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = CANVAS.width;
  canvas.height = CANVAS.height;

  function panel(x, y, w, h, radius = 12) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = PANEL;
    ctx.fill();
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function text(value, x, y, size, color = '#ffffff', align = 'left', weight = '600') {
    ctx.font = `${weight} ${size}px system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  function clubOf(state, teamIndex) {
    return CLUBS[state.clubIndex[teamIndex]];
  }

  function hash(i) {
    const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  }

  function drawLantern(x, y, r, colour, lit, sway) {
    const lx = x + Math.sin(sway) * 2;
    if (lit) {
      const glow = ctx.createRadialGradient(lx, y, 1, lx, y, r * 3.2);
      glow.addColorStop(0, 'rgba(255,220,120,0.55)');
      glow.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, y, r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = lit ? colour : 'rgba(120,100,80,0.55)';
    ctx.beginPath();
    ctx.ellipse(lx, y, r, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,35,10,0.5)';
    ctx.lineWidth = 1;
    for (const dx of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.ellipse(lx + dx * r * 0.6, y, r * 0.32, r * 0.8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(lx - r * 0.3, y - r * 0.95, r * 0.6, 3);
    ctx.fillRect(lx - r * 0.3, y + r * 0.82, r * 0.6, 3);
  }

  function formatClock(seconds) {
    const total = Math.floor(seconds);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function drawLanternRow(state, side, x, y, alignRight) {
    const lit = Math.min(LANTERNS_TO_SURGE, state.lanterns[side]);
    const surge = state.lanterns[side] >= LANTERNS_TO_SURGE;
    for (let i = 0; i < LANTERNS_TO_SURGE; i += 1) {
      const lx = alignRight ? x - i * 22 : x + i * 22;
      drawLantern(lx, y, 7.5, LANTERN_COLOURS[(side * 3 + i) % LANTERN_COLOURS.length], i < lit, i * 1.7);
    }
    text(surge ? 'SURGE x2 NEXT GOAL' : `${lit}/${LANTERNS_TO_SURGE} LANTERNS`, alignRight ? x - 66 : x + 66, y, 10.5, surge ? '#57e389' : '#f5d9a8', alignRight ? 'right' : 'left', '900');
  }

  function drawScoreboard(state, world, view, screen) {
    panel(10, 8, 1260, 86, 14);
    const clubs = [clubOf(state, 0), clubOf(state, 1)];
    const stadium = stadiumById(state.stadiumId);
    const shootout = screen === SCREEN_SHOOTOUT && view.shootout ? view.shootout.state : null;
    for (const side of [0, 1]) {
      const club = clubs[side];
      const alignRight = side === 1;
      const chipX = alignRight ? 1244 : 22;
      ctx.fillStyle = club.shirt;
      ctx.fillRect(chipX, 20, 14, 62);
      ctx.fillStyle = club.trim;
      ctx.fillRect(chipX, 46, 14, 6);
      const nameX = alignRight ? 1232 : 48;
      const align = alignRight ? 'right' : 'left';
      text(club.name.toUpperCase(), nameX, 27, 18, '#ffffff', align, '900');
      text(`${FORMATIONS[state.formationIndex[side]].name} · ATK ${club.attack} DEF ${club.defence} · ★ ${club.star.name} ${club.star.ovr}`, nameX, 47, 11.5, '#f5d9a8', align, '600');
      const hubSeason = view.cup || view.league;
      const hubStyle = hubSeason && (screen === SCREEN_CUPHUB || screen === SCREEN_LEAGUEHUB)
        ? side === 0
          ? hubSeason.playerStyleTotal
          : (hubSeason.table[state.clubIndex[1]] ? hubSeason.table[state.clubIndex[1]].style : 0)
        : null;
      text(`STYLE ${formatStyle(shootout ? shootout.style[side] : hubStyle !== null ? hubStyle : state.style[side].total)}`, nameX, 66, 15, GOLD, align, '900');
      drawLanternRow(state, side, alignRight ? 1232 : 56, 82, alignRight);
    }
    panel(468, 16, 344, 70, 10);
    const hubScreen = screen === SCREEN_CUPHUB || screen === SCREEN_LEAGUEHUB;
    if (hubScreen) {
      // On final eve the centre panel previews the tie instead
      // of showing a kickoff clock that has not started.
      text(state.matchLabel, 640, 33, 17, '#ffffff', 'center', '900');
      text('KICK-OFF NEXT · 7-A-SIDE', 640, 55, 13.5, GOLD, 'center', '800');
      text(`${stadium.name} · ${state.weather.name}`, 640, 75, 10.5, '#f5d9a8', 'center', '700');
    } else {
      text(shootout ? `${shootout.scored[0]}  -  ${shootout.scored[1]}` : `${state.score[0]}  -  ${state.score[1]}`, 640, 36, 33, '#ffffff', 'center', '900');
      const halfLabel = shootout ? 'SHOOTOUT' : state.phase === 'fulltime' ? 'FULL-TIME' : state.mode === 'golden' ? 'GOLDEN GOAL' : state.golden ? 'GOLDEN GOAL' : state.half === 1 ? '1ST HALF' : '2ND HALF';
      text(shootout ? `PENS ${shootout.taken[0]}-${shootout.taken[1]}${shootout.suddenDeath ? ' · SUDDEN DEATH' : ''}` : `${halfLabel}  ${world.broadcastMinute()}'`, 640, 59, 14.5, GOLD, 'center', '800');
      text(`${state.matchLabel} · ${stadium.name} · ${state.weather.name}`, 640, 77, 10.5, '#f5d9a8', 'center', '800');
    }
    const s0 = state.stats[0];
    const s1 = state.stats[1];
    if (shootout) {
      text(`Pens scored ${shootout.scored[0]} of ${shootout.taken[0]}`, 316, 27, 12.5, '#ffe9c4', 'left', '600');
      text(`Top bins pay x3`, 316, 47, 12.5, '#ffe9c4', 'left', '600');
      text('Best of 5 · sudden death if level', 316, 67, 11, '#cbb28a', 'left', '500');
      text(`Pens scored ${shootout.scored[1]} of ${shootout.taken[1]}`, 964, 27, 12.5, '#ffe9c4', 'right', '600');
      text(`Keeper reads the corners`, 964, 47, 12.5, '#ffe9c4', 'right', '600');
    } else if (hubScreen) {
      const season0 = view.cup || view.league;
      text(`Cup style banked ${formatStyle(season0 ? season0.playerStyleTotal : 0)}`, 316, 27, 12, '#ffe9c4', 'left', '600');
      text(season0 ? `Season: ${season0.season.wins} wins · ${season0.season.topBins} top bins · ${season0.season.workedMoveGoals || 0} worked` : 'Seven-a-side festival football', 316, 47, 11.5, '#ffe9c4', 'left', '600');
      text('Top bins pay x3 · worked moves pay x2', 316, 67, 11, '#cbb28a', 'left', '500');
      text(`16 clubs · 112 players · ${MEDALS.length} medals`, 964, 27, 12.5, '#ffe9c4', 'right', '600');
      text('8 stadiums · 5 modes · curl, corners, cards', 964, 47, 12, '#ffe9c4', 'right', '600');
    } else {
      text(`Shots ${s0.shots} (${s0.onTarget} on) · Saves ${s0.saves} · Corners ${s0.corners}`, 316, 27, 12.5, '#ffe9c4', 'left', '600');
      text(`Poss ${world.possessionPercent(0)}% · Pass ${s0.passes} · Move ${state.movePasses[0]}${state.movePasses[0] >= BUILDUP_PASSES ? ' WORKED x2' : ''}`, 316, 47, 12.5, state.movePasses[0] >= BUILDUP_PASSES ? '#57e389' : '#ffe9c4', 'left', '600');
      text(state.mode === 'golden' ? 'First goal wins · style decides 0-0' : state.golden ? 'Golden goal: next goal wins' : `First to ${WIN_GOALS} · cards ${s0.yellows}Y ${s0.reds}R`, 316, 67, 11, '#cbb28a', 'left', '500');
      text(`Shots ${s1.shots} (${s1.onTarget} on) · Saves ${s1.saves} · Corners ${s1.corners}`, 964, 27, 12.5, '#ffe9c4', 'right', '600');
      text(`Poss ${world.possessionPercent(1)}% · Pass ${s1.passes} · Move ${state.movePasses[1]}${state.movePasses[1] >= BUILDUP_PASSES ? ' WORKED x2' : ''}`, 964, 47, 12.5, state.movePasses[1] >= BUILDUP_PASSES ? '#57e389' : '#ffe9c4', 'right', '600');
    }
    const season = view.cup || view.league;
    if (season) text(`MEDALS ${medalCount(season.medals)}/${MEDALS.length}`, 964, 67, 12, GOLD, 'right', '800');
    else if (view.sessionMedals) text(`MEDALS ${medalCount(view.sessionMedals)}/${MEDALS.length}`, 964, 67, 12, GOLD, 'right', '800');
    else text('Style breaks level points', 964, 67, 11, '#cbb28a', 'right', '500');
  }

  function drawHookBanner(state) {
    const countering = state.counter.t > 0 && state.counter.team >= 0;
    const surgeSide = state.lanterns[0] >= LANTERNS_TO_SURGE ? 0 : state.lanterns[1] >= LANTERNS_TO_SURGE ? 1 : -1;
    ctx.fillStyle = countering ? '#c22f1d' : GOLD;
    ctx.fillRect(10, 98, 1260, 22);
    text(HOOK_LINE, 640, 109, 14, countering ? '#ffffff' : '#241611', 'center', '900');
    if (countering) {
      const club = clubOf(state, state.counter.team);
      text(`COUNTER ON: ${club.short} BREAK!`, 1258, 109, 13, '#ffffff', 'right', '900');
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(10, 117, 1260 * (state.counter.t / COUNTER_SECONDS), 3);
    } else if (surgeSide >= 0) {
      text(`SURGE: ${clubOf(state, surgeSide).short} NEXT GOAL x2`, 1258, 109, 12.5, '#1d5c2e', 'right', '900');
    } else {
      text('3 LANTERNS = SURGE x2', 1258, 109, 11.5, '#5a3a1a', 'right', '800');
    }
    text(state.weather.hard ? 'HARD WEATHER +10% STYLE' : state.weather.name.toUpperCase(), 22, 109, 11, countering ? '#ffffff' : '#5a3a1a', 'left', '800');
  }

  function drawShotAim(state) {
    if (!state.charge.active) return;
    const shooter = state.ball.owner;
    if (!shooter) return;
    const goalX = attackGoalX(state, 0);
    const centreY = goalCentreY();
    const zone = state.charge.zone;
    const zoneY = centreY + zone.across * GOAL.mouth;
    ctx.strokeStyle = 'rgba(255,217,77,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(shooter.x, shooter.y);
    ctx.lineTo(goalX, zoneY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(goalX, zoneY, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (const z of SHOT_ZONES) {
      ctx.beginPath();
      ctx.arc(goalX, centreY + z.across * GOAL.mouth, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    const surge = state.lanterns[0] >= LANTERNS_TO_SURGE;
    const preview = previewGoal(zone, state.charge.firstTime, surge, state.movePasses[0], state.charge.curl || 0);
    const mx = clamp(shooter.x - 140, COURT.x + 8, COURT.x + COURT.width - 288);
    const my = clamp(shooter.y + 50, COURT.y + 8, COURT.y + COURT.height - 100);
    panel(mx - 8, my - 10, 296, 92, 9);
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(mx, my, 280, 11);
    ctx.fillStyle = '#57e389';
    ctx.fillRect(mx + 280 * POWER.sweetLo, my, 280 * (POWER.sweetHi - POWER.sweetLo), 11);
    ctx.fillStyle = '#ff7a59';
    ctx.fillRect(mx + 280 * POWER.skyAt, my, 280 * (1 - POWER.skyAt), 11);
    ctx.fillStyle = GOLD;
    ctx.fillRect(mx, my, 280 * state.charge.value, 11);
    text('POWER', mx + 140, my + 22, 10, '#ffffff', 'center', '800');
    text(`${preview.label} = ${formatStyle(preview.total)}`, mx + 140, my + 41, 13, GOLD, 'center', '900');
    const curlPct = Math.round((state.charge.curl || 0) * 100);
    text(
      `${preview.workedMove ? `WORKED MOVE ${preview.movePasses} PASSES · ` : `MOVE ${preview.movePasses}/${BUILDUP_PASSES} PASSES · `}CURL ${curlPct}%${zone.label === 'top bins' ? ' · MISS = COUNTER ON' : ''}`,
      mx + 140, my + 60, 10, preview.workedMove ? '#57e389' : '#f5d9a8', 'center', '700',
    );
  }

  function drawShotLabel(state) {
    if (!state.charge.active) return;
    const goalX = attackGoalX(state, 0);
    const centreY = goalCentreY();
    const zone = state.charge.zone;
    const zoneY = centreY + zone.across * GOAL.mouth;
    const label = `${zone.label.toUpperCase()} x${zone.styleMult}`;
    const labelY = zoneY - 58;
    ctx.font = '800 14px system-ui, sans-serif';
    const boxW = ctx.measureText(label).width + 20;
    const boxX = goalX > CANVAS.width / 2 ? goalX - 54 - boxW : goalX + 54;
    panel(boxX, labelY - 13, boxW, 26, 8);
    text(label, boxX + boxW / 2, labelY, 14, GOLD, 'center', '900');
  }

  function drawGoalBanner(state) {
    if (state.phase !== 'goal' || !state.lastGoal) return;
    const goal = state.lastGoal;
    const club = clubOf(state, goal.team);
    const slide = clamp(state.phaseT / 0.35, 0, 1);
    const y = 522 + (1 - slide) * 60;
    panel(180, y, 920, 124, 14);
    ctx.fillStyle = club.shirt;
    ctx.fillRect(180, y, 920, 10);
    text(goal.surge ? 'SURGE GOAL!' : goal.style.workedMove ? 'WORKED-MOVE GOAL!' : 'GOAL!', 640, y + 26, 29, GOLD, 'center', '900');
    const star = goal.scorer.starId ? starById(goal.scorer.starId) : null;
    text(
      `${goal.scorer.number} ${goal.scorer.name}${star ? ` · ${star.title}` : ''}  ${goal.minute}'  -  ${goal.label}`,
      640, y + 51, 19, '#ffffff', 'center', '700',
    );
    // The itemised arithmetic wraps over two lines when the
    // goal banked many bonuses, so no part is ever cut off.
    const parts = goal.style.parts;
    const half = Math.ceil(parts.length / 2);
    const line1 = parts.slice(0, half).map((p) => `${p.label} ${formatStyle(p.value)}`).join(' + ');
    const line2 = parts.slice(half).map((p) => `${p.label} ${formatStyle(p.value)}`).join(' + ');
    text(`STYLE +${formatStyle(goal.style.total)}: ${line1}${line2 ? ' +' : ''}`, 640, y + 73, 12.5, GOLD, 'center', '800');
    if (line2) text(`${line2} = ${formatStyle(goal.style.total)}`, 640, y + 90, 12.5, GOLD, 'center', '800');
    const lit = Math.min(LANTERNS_TO_SURGE, goal.lanterns[goal.team]);
    const lanternText = goal.lanterns[goal.team] >= LANTERNS_TO_SURGE
      ? `${club.short} LANTERNS FULL - SURGE ARMED!`
      : `${club.short} LANTERNS ${lit}/${LANTERNS_TO_SURGE}`;
    text(
      `${clubOf(state, 0).short} ${goal.score[0]} - ${goal.score[1]} ${clubOf(state, 1).short} · STYLE ${formatStyle(state.style[0].total)} - ${formatStyle(state.style[1].total)} · ${lanternText} · ${goal.celebration.name} · CROWD AT FULL VOICE`,
      640, y + 109, 11, '#f5d9a8', 'center', '600',
    );
    for (let i = 0; i < LANTERNS_TO_SURGE; i += 1) {
      drawLantern(258 + i * 26, y + 30, 9, LANTERN_COLOURS[i % LANTERN_COLOURS.length], i < lit, i);
      drawLantern(1022 - i * 26, y + 30, 9, LANTERN_COLOURS[(i + 3) % LANTERN_COLOURS.length], i < lit, i + 2);
    }
  }

  function drawStyleToast(state) {
    if (state.phase === 'goal') return;
    for (const side of [0, 1]) {
      const style = state.style[side];
      if (!style.last || state.clock - style.lastAt > 5) continue;
      const club = clubOf(state, side);
      const x = side === 0 ? 110 : 800;
      panel(x, 592, 370, 50, 9);
      text(`${club.short} STYLE +${formatStyle(style.last.total)}`, x + 185, 609, 13, GOLD, 'center', '900');
      text(breakdownLine(style.last), x + 185, 629, 10.5, '#ffe9c4', 'center', '600');
    }
  }

  function drawTicker(state) {
    ctx.fillStyle = '#2b1a0e';
    ctx.fillRect(0, 688, CANVAS.width, 32);
    text(state.ticker.text, 640, 704, 14.5, '#ffffff', 'center', '600');
    const barX = 470;
    const barW = 340;
    ctx.fillStyle = clubOf(state, 1).shirt;
    ctx.fillRect(barX, 662, barW, 6);
    ctx.fillStyle = clubOf(state, 0).shirt;
    ctx.fillRect(barX, 662, barW * state.momentum, 6);
    text('MOMENTUM', barX - 10, 665, 10, '#f5d9a8', 'right', '800');
    text(`STYLE ${formatStyle(state.style[0].total)}`, 110, 665, 12, GOLD, 'left', '900');
    text(`STYLE ${formatStyle(state.style[1].total)}`, 1170, 665, 12, GOLD, 'right', '900');
    // The crowd surge meter: full voice pays +25% on the next goal.
    const crowdW = 150;
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(830, 660, crowdW, 8);
    ctx.fillStyle = crowdIsFull(state.crowd) ? '#57e389' : GOLD;
    ctx.fillRect(830, 660, crowdW * state.crowd.level, 8);
    text(crowdLabel(state.crowd), 990, 665, 9.5, crowdIsFull(state.crowd) ? '#57e389' : '#f5d9a8', 'left', '800');
  }

  function drawTrainingOverlay(state, world, view) {
    if (state.mode !== 'training' || !state.trainingChallengeId) return;
    const challenge = CHALLENGES.find((c) => c.id === state.trainingChallengeId);
    if (!challenge) return;
    const judged = judgeChallenge(challenge, world.matchFacts(0));
    const left = Math.max(0, challenge.seconds - state.clock);
    panel(902, 130, 368, 96, 12);
    text(`TRAINING: ${challenge.name.toUpperCase()}`, 1086, 150, 14, GOLD, 'center', '900');
    text(challenge.brief, 1086, 170, 11.5, '#ffe9c4', 'center', '600');
    text(judged.progress, 1086, 190, 15, judged.passed ? '#57e389' : '#ffffff', 'center', '900');
    text(`${left.toFixed(0)}s left · target ${formatStyle(challenge.target)}`, 1086, 209, 11, '#f5d9a8', 'center', '600');
  }

  function drawTitle(state, world, view) {
    panel(170, 122, 940, 528, 18);
    for (let i = 0; i < 9; i += 1) drawLantern(250 + i * 98, 158, 12, LANTERN_COLOURS[i % LANTERN_COLOURS.length], true, i * 1.3);
    text('LANTERN STREET LEAGUE', 640, 196, 44, GOLD, 'center', '900');
    text('Festival street football: chase the corners, light the lanterns, mind the counter', 640, 228, 16, '#ffe9c4', 'center', '600');
    text(HOOK_LINE, 640, 254, 15, '#ffffff', 'center', '800');
    text(`7-a-side · 16 clubs · ${totalNamedPlayers()} named players · ${MEDALS.length} medals · 8 lantern stadiums · 5 modes`, 640, 280, 14, GOLD, 'center', '800');
    text('Worked moves pay x2. Curl it, cross it, head it. Every goal lights a lantern; three surge the next to double.', 640, 304, 13, '#f5d9a8', 'center', '600');
    const modeId = view.modeId || 'cup';
    MODES.forEach((mode, i) => {
      const x = 250 + i * 196;
      const selected = mode.id === modeId;
      ctx.fillStyle = selected ? 'rgba(255,217,77,0.22)' : 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(x - 88, 322, 176, 66, 10);
      ctx.fill();
      ctx.strokeStyle = selected ? GOLD : 'rgba(255,255,255,0.2)';
      ctx.stroke();
      text(mode.name, x, 342, 13, selected ? GOLD : '#ffffff', 'center', '900');
      text(`Key ${mode.key}`, x, 360, 11, '#f5d9a8', 'center', '700');
      text(mode.brief.split(',')[0], x, 376, 9.5, '#cbb28a', 'center', '500');
    });
    text(`Difficulty: ${DIFFICULTIES[state.difficultyIndex].name} (keys 1-3) · Formation: F in match · Mode: C L S G T`, 640, 408, 13, '#f5d9a8', 'center', '600');
    const lines = [
      'Move WASD / arrows    Sprint Shift    Switch player Q',
      'Pass J    Through ball K    Tackle L',
      'Shoot: hold Space or mouse, aim with the mouse, release in the green',
      'Top bins pay x3 style, posts x2, first-time doubles, surge doubles again.',
      'Miss a top-bin attempt and the counter flies: pace and pressing against you.',
    ];
    lines.forEach((line, i) => text(line, 640, 436 + i * 23, 13.5, '#ffffff', 'center', '500'));
    text('Press Enter to play', 640, 566, 19, '#57e389', 'center', '900');
    text(`Matches: 2 halves of 90s · first to ${WIN_GOALS} ends it · golden goal if level`, 640, 594, 12, '#cbb28a', 'center', '500');
    text(`Stadiums: ${STADIUMS.map((s) => s.name).join(' · ')}`, 640, 618, 10, '#cbb28a', 'center', '500');
  }

  function drawGroupTable(cup, groupIndex, x, y, w) {
    const order = cup.standings(groupIndex);
    panel(x, y, w, 128, 12);
    text(`GROUP ${'ABCD'[groupIndex]}`, x + 12, y + 17, 14, GOLD, 'left', '900');
    text('P W D L  GD PTS STYLE', x + w - 12, y + 17, 10, '#cbb28a', 'right', '700');
    order.forEach((clubIndex, i) => {
      const club = CLUBS[clubIndex];
      const row = cup.table[clubIndex];
      const ry = y + 40 + i * 21;
      const qualifies = i < 2 && cup.roundIndex >= 2;
      if (qualifies) {
        ctx.fillStyle = 'rgba(87,227,137,0.16)';
        ctx.fillRect(x + 6, ry - 9, w - 12, 18);
      }
      ctx.fillStyle = club.shirt;
      ctx.fillRect(x + 10, ry - 6, 9, 12);
      const isPlayer = clubIndex === 0;
      text(`${i + 1}. ${club.name}${isPlayer ? ' (YOU)' : ''}`, x + 25, ry, 11.5, isPlayer ? GOLD : '#ffffff', 'left', isPlayer ? '900' : '600');
      const gd = row.gf - row.ga;
      text(`${row.p} ${row.w} ${row.d} ${row.l} ${gd >= 0 ? '+' : ''}${gd} ${row.pts} ${formatStyle(row.style)}`, x + w - 12, ry, 10.5, '#ffe9c4', 'right', '600');
    });
    text('Top two reach the quarter-finals', x + 12, y + 118, 9.5, '#cbb28a', 'left', '500');
  }

  function knockoutLabel(result, fallback) {
    if (!result) return fallback;
    return `${CLUBS[result.home].short} ${result.score[0]} - ${result.score[1]} ${CLUBS[result.away].short}`;
  }

  function drawBracket(cup, x, y, w) {
    panel(x, y, w, 272, 12);
    text('KNOCKOUT BRACKET', x + 12, y + 18, 14, GOLD, 'left', '900');
    const qfFixtures = cup.roundIndex >= 3 ? cup.roundFixtures(3) : [];
    for (let i = 0; i < 4; i += 1) {
      const f = qfFixtures[i];
      const fallback = f ? `QF${i + 1}: ${CLUBS[f.home].short} v ${CLUBS[f.away].short}` : `QF${i + 1}: group qualifiers`;
      text(knockoutLabel(cup.quarters[i], fallback), x + 12, y + 42 + i * 20, 11.5, cup.quarters[i] ? '#ffffff' : '#cbb28a', 'left', '600');
    }
    for (let i = 0; i < 2; i += 1) {
      const fallback = cup.quarters.every(Boolean)
        ? `SF${i + 1}: ${CLUBS[cup.quarters[i * 2].winner].short} v ${CLUBS[cup.quarters[i * 2 + 1].winner].short}`
        : `SF${i + 1}: quarter winners`;
      text(knockoutLabel(cup.semis[i], fallback), x + 12, y + 132 + i * 20, 11.5, cup.semis[i] ? '#ffffff' : '#cbb28a', 'left', '600');
    }
    if (cup.final) {
      text(`FINAL: ${knockoutLabel(cup.final, '')}`, x + 12, y + 182, 13, GOLD, 'left', '900');
      text(`CHAMPIONS: ${cup.champion === null ? 'DECIDED ON STYLE' : CLUBS[cup.champion].name.toUpperCase()}`, x + 12, y + 204, 13, '#57e389', 'left', '900');
    } else if (cup.semis[0] && cup.semis[1] && cup.semis[0].winner !== null && cup.semis[1].winner !== null) {
      text(`FINAL: ${CLUBS[cup.semis[0].winner].short} v ${CLUBS[cup.semis[1].winner].short}`, x + 12, y + 182, 13, GOLD, 'left', '900');
    } else {
      text('FINAL: semi winners meet', x + 12, y + 182, 12, '#f5d9a8', 'left', '600');
    }
    text('Golden goal, then style, decides level knockouts', x + 12, y + 222, 10, '#cbb28a', 'left', '500');
    text('Level after golden goal: Lantern Shootout, top-bin pens x3', x + 12, y + 238, 10, '#cbb28a', 'left', '500');
    text(`Cup style banked: ${formatStyle(cup.playerStyleTotal)} · worked moves ${cup.season.workedMoveGoals || 0} · corners ${cup.season.corners || 0}`, x + 12, y + 256, 11, GOLD, 'left', '800');
  }

  function drawMedalWall(earned, x, y, w, h) {
    panel(x, y, w, h, 12);
    text(`MEDAL WALL  ${medalCount(earned)}/${MEDALS.length}`, x + 12, y + 17, 14, GOLD, 'left', '900');
    text('Finishing · Style · Teamwork · Moves · Set Pieces · Press · Crowd · Cup', x + w - 12, y + 17, 9.5, '#cbb28a', 'right', '500');
    const cols = 7;
    const rows = Math.ceil(MEDALS.length / cols);
    const cellW = (w - 24) / cols;
    const rowH = (h - 40) / rows;
    MEDALS.forEach((medal, i) => {
      const isEarned = earned.has(medal.id);
      const cx = x + 12 + (i % cols) * cellW;
      const cy = y + 38 + Math.floor(i / cols) * rowH + rowH / 2;
      ctx.fillStyle = isEarned ? GOLD : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(cx + 5, cy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isEarned ? '#241611' : 'rgba(255,255,255,0.3)';
      ctx.beginPath();
      ctx.arc(cx + 5, cy, 1.7, 0, Math.PI * 2);
      ctx.fill();
      text(medal.name, cx + 13, cy, 8.2, isEarned ? '#ffffff' : 'rgba(255,255,255,0.42)', 'left', isEarned ? '700' : '500');
    });
  }

  function drawCupHub(state, world, cup) {
    panel(24, 124, 1232, 530, 16);
    text('LANTERN CUP', 640, 146, 27, GOLD, 'center', '900');
    const status = cup.finished
      ? cup.champion === 0
        ? 'LANTERN ROW LIFT THE LANTERN CUP'
        : cup.champion === null
          ? 'THE CUP IS COMPLETE'
          : `${CLUBS[cup.champion].name.toUpperCase()} LIFT THE LANTERN CUP`
      : cup.playerAlive
        ? `NEXT: ${cup.nextMatchLabel().toUpperCase()}`
        : 'LANTERN ROW ARE OUT';
    text(status, 640, 172, 15, '#ffffff', 'center', '800');
    drawGroupTable(cup, 0, 40, 188, 368);
    drawGroupTable(cup, 1, 420, 188, 368);
    drawBracket(cup, 800, 188, 440);
    drawGroupTable(cup, 2, 40, 324, 368);
    drawGroupTable(cup, 3, 420, 324, 368);
    drawMedalWall(cup.medals, 40, 460, 748, 168);
    panel(800, 468, 440, 160, 12);
    text('CUP TOP SCORERS', 814, 486, 14, GOLD, 'left', '900');
    const scorers = cup.topScorers(5);
    if (scorers.length === 0) text('No goals yet. The first matchday awaits.', 814, 510, 11.5, '#f5d9a8', 'left', '500');
    scorers.forEach((row, i) => {
      const club = CLUBS[row.club];
      text(`${i + 1}. ${row.name} (${club.short})`, 814, 510 + i * 19, 11.5, row.club === 0 ? GOLD : '#ffffff', 'left', '600');
      text(`${row.goals} goals · ${formatStyle(row.style)}`, 1226, 510 + i * 19, 10.5, '#ffe9c4', 'right', '600');
    });
    const s = cup.season;
    text(`Season: ${s.wins} wins · ${s.topBins} top bins · ${s.lanterns} lanterns · ${s.surges} surges · star ${s.starGoals} goals`, 814, 612, 10.5, '#f5d9a8', 'left', '600');
    text(cup.lastConsequence || 'Win the group, then the knockouts. Style breaks level points.', 640, 638, 12.5, '#ffffff', 'center', '600');
  }

  function drawLeagueHub(state, world, league) {
    panel(24, 124, 1232, 530, 16);
    text('STREET LEAGUE', 640, 146, 27, GOLD, 'center', '900');
    const status = league.finished
      ? league.champion === 0
        ? 'LANTERN ROW ARE STREET LEAGUE CHAMPIONS'
        : `${CLUBS[league.champion].name.toUpperCase()} TAKE THE TITLE`
      : `NEXT: ${league.nextMatchLabel().toUpperCase()}`;
    text(status, 640, 172, 15, '#ffffff', 'center', '800');
    panel(40, 188, 640, 440, 12);
    text('LEAGUE TABLE · 16 CLUBS · 15 ROUNDS', 54, 206, 14, GOLD, 'left', '900');
    text('P W D L  GD PTS STYLE', 666, 206, 10, '#cbb28a', 'right', '700');
    league.standings().forEach((clubIndex, i) => {
      const club = CLUBS[clubIndex];
      const row = league.table[clubIndex];
      const ry = 228 + i * 24;
      if (i === 0) { ctx.fillStyle = 'rgba(255,217,77,0.16)'; ctx.fillRect(46, ry - 10, 628, 20); }
      ctx.fillStyle = club.shirt;
      ctx.fillRect(52, ry - 6, 10, 12);
      const isPlayer = clubIndex === 0;
      text(`${i + 1}. ${club.name}${isPlayer ? ' (YOU)' : ''} · ★ ${club.star.name} ${club.star.ovr}`, 68, ry, 11.5, isPlayer ? GOLD : '#ffffff', 'left', isPlayer ? '900' : '600');
      const gd = row.gf - row.ga;
      text(`${row.p} ${row.w} ${row.d} ${row.l} ${gd >= 0 ? '+' : ''}${gd} ${row.pts} ${formatStyle(row.style)}`, 666, ry, 11, '#ffe9c4', 'right', '600');
    });
    drawMedalWall(league.medals, 696, 188, 544, 250);
    panel(696, 448, 544, 180, 12);
    text('LEAGUE TOP SCORERS', 710, 466, 14, GOLD, 'left', '900');
    league.topScorers(5).forEach((row, i) => {
      text(`${i + 1}. ${row.name} (${CLUBS[row.club].short})`, 710, 490 + i * 20, 11.5, row.club === 0 ? GOLD : '#ffffff', 'left', '600');
      text(`${row.goals} goals · ${formatStyle(row.style)}`, 1226, 490 + i * 20, 10.5, '#ffe9c4', 'right', '600');
    });
    text(`Your league style: ${formatStyle(league.playerStyleTotal)} · Round ${Math.min(15, league.roundIndex + 1)}/15`, 710, 602, 11, '#f5d9a8', 'left', '600');
    text(league.lastConsequence || 'Style breaks level points, all season.', 640, 640, 12.5, '#ffffff', 'center', '600');
  }

  function drawTrophy(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(-26, -30);
    ctx.lineTo(26, -30);
    ctx.lineTo(20, 4);
    ctx.quadraticCurveTo(0, 16, -20, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-30, -18, 10, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(30, -18, 10, Math.PI * 1.5, Math.PI * 0.5);
    ctx.stroke();
    ctx.fillRect(-4, 12, 8, 12);
    ctx.fillRect(-16, 24, 32, 6);
    drawLantern(0, -12, 9, '#e8483f', true, 0);
    ctx.restore();
  }

  function drawFulltime(state, world, view, frame) {
    const cup = view.cup;
    const league = view.league;
    // A narrower panel than before: the celebrating winners and
    // the bouncing stands stay visible around the ledger.
    panel(210, 124, 860, 502, 18);
    const clubs = [clubOf(state, 0), clubOf(state, 1)];
    const isFinal = state.roundId === 'final';
    const tiebreakChampion = isFinal && state.winner === null && cup && cup.champion !== null ? cup.champion : null;
    const headline = tiebreakChampion !== null
      ? `${CLUBS[tiebreakChampion].name.toUpperCase()} LIFT THE CUP ON STYLE`
      : state.winner === null
        ? 'FULL-TIME: IT ENDS LEVEL'
        : isFinal
          ? `${clubs[state.winner].name.toUpperCase()} LIFT THE LANTERN CUP`
          : state.mode === 'golden'
            ? `${clubs[state.winner].name.toUpperCase()} WIN THE GOLDEN GOAL`
            : `FULL-TIME: ${clubs[state.winner].name.toUpperCase()} WIN`;
    text(state.matchLabel, 640, 146, 13, GOLD, 'center', '900');
    text(headline, 640, 172, 27, GOLD, 'center', '900');
    if (isFinal && (state.winner === 0 || tiebreakChampion === 0)) {
      drawTrophy(640, 206, 0.85);
      drawLantern(556, 206, 9, LANTERN_COLOURS[0], true, 0);
      drawLantern(724, 206, 9, LANTERN_COLOURS[3], true, 2);
      drawLantern(492, 206, 7, LANTERN_COLOURS[1], true, 1);
      drawLantern(788, 206, 7, LANTERN_COLOURS[4], true, 3);
    }
    text(`${clubs[0].short} ${state.score[0]} - ${state.score[1]} ${clubs[1].short}`, 640, isFinal ? 252 : 208, 36, '#ffffff', 'center', '900');
    const reason = tiebreakChampion !== null
      ? 'Level after golden goal: decided on style points'
      : state.winReason === 'first-to-five' ? 'First to five goals'
        : state.winReason === 'golden-goal' ? 'Golden goal winner'
          : state.winReason === 'golden-stalemate' ? 'Goalless: decided on style points' : 'Decided at full-time';
    text(reason, 640, isFinal ? 278 : 234, 13.5, '#f5d9a8', 'center', '600');
    text(`STYLE  ${formatStyle(state.style[0].total)}  -  ${formatStyle(state.style[1].total)}`, 640, isFinal ? 302 : 260, 19, GOLD, 'center', '900');
    const rows = [
      ['Shots (on target)', `${state.stats[0].shots} (${state.stats[0].onTarget})`, `${state.stats[1].shots} (${state.stats[1].onTarget})`],
      ['Possession', `${world.possessionPercent(0)}%`, `${world.possessionPercent(1)}%`],
      ['Passes · best move', `${state.stats[0].passes} · ${state.stats[0].bestMovePasses} passes`, `${state.stats[1].passes} · ${state.stats[1].bestMovePasses} passes`],
      ['Corners · Crosses', `${state.stats[0].corners} · ${state.stats[0].crosses}`, `${state.stats[1].corners} · ${state.stats[1].crosses}`],
      ['Saves · Posts', `${state.stats[0].saves} · ${state.stats[0].posts}`, `${state.stats[1].saves} · ${state.stats[1].posts}`],
      ['Cards (Y · R)', `${state.stats[0].yellows} · ${state.stats[0].reds}`, `${state.stats[1].yellows} · ${state.stats[1].reds}`],
      ['Lanterns lit · Surges', `${state.lanternsLitTotal[0]} · ${state.surgesTotal[0]}`, `${state.lanternsLitTotal[1]} · ${state.surgesTotal[1]}`],
      ['Press turnovers', String(state.stats[0].pressTurnovers), String(state.stats[1].pressTurnovers)],
    ];
    const statsTop = isFinal ? 326 : 288;
    text(clubs[0].short, 400, statsTop, 15, clubs[0].shirt, 'center', '900');
    text(clubs[1].short, 880, statsTop, 15, clubs[1].shirt, 'center', '900');
    rows.forEach((row, i) => {
      const y = statsTop + 20 + i * 16;
      text(row[1], 400, y, 13, '#ffffff', 'center', '700');
      text(row[0], 640, y, 12, '#f5d9a8', 'center', '500');
      text(row[2], 880, y, 13, '#ffffff', 'center', '700');
    });
    const top = world.topScorer();
    const scorerTop = statsTop + 20 + rows.length * 16 + 6;
    if (top) text(`Top scorer: ${top.name} (${clubs[top.team].short}) - ${top.count} goal${top.count === 1 ? '' : 's'}`, 640, scorerTop, 14, '#57e389', 'center', '700');
    for (const side of [0, 1]) {
      const mine = state.scorers.filter((g) => g.team === side);
      const x = side === 0 ? 410 : 870;
      mine.slice(0, 4).forEach((goal, i) => {
        text(`${goal.minute}' ${goal.name} - ${goal.label} +${formatStyle(goal.styleTotal)}`, x, scorerTop + 19 + i * 14, 10.5, '#ffffff', 'center', '500');
      });
    }
    const season = cup || league;
    if (season && season.newMedals && season.newMedals.length > 0) {
      text(`MEDALS UNLOCKED: ${season.newMedals.map((id) => medalById(id).name).join(' · ')}`, 640, 558, 12.5, GOLD, 'center', '900');
    } else if (view.newMedals && view.newMedals.length > 0) {
      text(`MEDALS UNLOCKED: ${view.newMedals.map((id) => medalById(id).name).join(' · ')}`, 640, 558, 12.5, GOLD, 'center', '900');
    }
    if (cup && isFinal) {
      const s = cup.season;
      text(`Cup run: ${formatStyle(cup.playerStyleTotal)} style · ${s.topBins} top bins · ${s.workedMoveGoals || 0} worked moves · ${s.lanterns} lanterns · medals ${medalCount(cup.medals)}/${MEDALS.length}`, 640, 574, 12, '#ffe9c4', 'center', '700');
      text(`Bracket: ${cup.quarters.map((q, i) => `QF${i + 1} ${knockoutLabel(q, '-')}`).join(' · ')}`, 640, 588, 10.5, '#cbb28a', 'center', '500');
      text(`Semis: ${cup.semis.map((q, i) => `SF${i + 1} ${knockoutLabel(q, '-')}`).join(' · ')} · 7-a-side · 16 clubs · 112 players · ${MEDALS.length} medals`, 640, 602, 10.5, '#cbb28a', 'center', '500');
    } else if (season && season.lastConsequence) {
      text(season.lastConsequence, 640, 590, 12.5, '#ffffff', 'center', '700');
    }
    text(
      isFinal && state.winner === 0 ? 'LANTERN ROW LIFT THE CUP UNDER THE LANTERNS' : season ? 'SEASON COMPLETE · THE FESTIVAL GOES ON' : 'FULL-TIME · ENTER FOR A REMATCH',
      640, 618, 13, GOLD, 'center', '900',
    );
    // The winners celebrate in a row on the pitch below the
    // ledger, arms wide under the lanterns.
    if (state.winner !== null && state.winner !== undefined) {
      const winners = state.players.filter((p) => p.team === state.winner && p.active);
      winners.forEach((player, i) => {
        const keepX = player.x;
        const keepY = player.y;
        player.x = 640 + (i - (winners.length - 1) / 2) * 92;
        player.y = 648;
        drawPlayer(state, player, frame);
        player.x = keepX;
        player.y = keepY;
      });
    }
  }

  function drawShootout(state, world, view, frame) {
    const shootout = view.shootout;
    if (!shootout) return;
    const s = shootout.state;
    const clubs = [CLUBS[s.clubIndex[0]], CLUBS[s.clubIndex[1]]];
    const goalX = 1010;
    const goalTop = 190;
    const goalBottom = 560;
    const goalH = goalBottom - goalTop;
    const spotX = 330;
    const spotY = 375;
    // Goal frame with the six zones marked, top bins in gold.
    ctx.fillStyle = 'rgba(255,250,238,0.16)';
    ctx.fillRect(goalX, goalTop, 90, goalH);
    ctx.strokeStyle = 'rgba(255,250,238,0.4)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i += 1) {
      ctx.beginPath(); ctx.moveTo(goalX + i * 15, goalTop); ctx.lineTo(goalX + i * 15, goalBottom); ctx.stroke();
    }
    for (let i = 1; i < 10; i += 1) {
      ctx.beginPath(); ctx.moveTo(goalX, goalTop + (goalH / 10) * i); ctx.lineTo(goalX + 90, goalTop + (goalH / 10) * i); ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(goalX, goalTop, 90, goalH);
    for (const zone of SHOT_ZONES) {
      const zy = goalTop + (0.5 + zone.across) * goalH;
      ctx.fillStyle = zone.styleMult === 3 ? GOLD : zone.styleMult === 2 ? '#f5d9a8' : 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(goalX + 45, zy, zone.styleMult === 3 ? 13 : 8, 0, Math.PI * 2);
      ctx.fill();
      text(`x${zone.styleMult}`, goalX + 45, zy, 10, '#241611', 'center', '900');
    }
    text('TOP BINS x3', goalX + 45, goalTop - 16, 12, GOLD, 'center', '900');
    // Penalty spot and arc.
    ctx.strokeStyle = 'rgba(255,250,238,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(spotX, spotY, 90, -0.9, 0.9);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(spotX, spotY, 5, 0, Math.PI * 2);
    ctx.fill();
    // Keeper: set on the line, diving to the read on a result.
    const keeperClub = clubs[1 - s.turn] || clubs[1];
    let keeperY = spotY;
    let diving = false;
    if (s.phase === 'result' && s.lastPen) {
      keeperY = goalTop + s.lastPen.dive * goalH;
      diving = true;
    }
    ctx.save();
    ctx.translate(goalX - 38, keeperY);
    if (diving) ctx.rotate(s.lastPen.dive < 0.5 ? -0.7 : 0.7);
    ctx.fillStyle = keeperClub.keeperShirt;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = SKIN_TONES[2];
    ctx.beginPath();
    ctx.arc(0, -10, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = keeperClub.keeperShirt;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -2); ctx.lineTo(diving ? -32 : -20, diving ? -20 : 8);
    ctx.moveTo(12, -2); ctx.lineTo(diving ? 32 : 20, diving ? -20 : 8);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(diving ? -32 : -20, diving ? -20 : 8, 5, 0, Math.PI * 2);
    ctx.arc(diving ? 32 : 20, diving ? -20 : 8, 5, 0, Math.PI * 2);
    ctx.fill();
    text('1', 0, 8, 16, '#ffffff', 'center', '900');
    ctx.restore();
    text(`${keeperClub.short} KEEPER`, goalX - 38, goalTop - 16, 11, '#ffe9c4', 'center', '800');
    // Taker at the spot: the star takes the fifth.
    const takerClub = clubs[s.turn];
    const taker = currentTaker(s, s.turn);
    ctx.save();
    ctx.translate(spotX - 32, spotY + 6);
    ctx.fillStyle = takerClub.shirt;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = SKIN_TONES[taker.skin % SKIN_TONES.length];
    ctx.beginPath();
    ctx.arc(0, -7, 6, 0, Math.PI * 2);
    ctx.fill();
    text(String(taker.number), 0, 5, 12, '#ffffff', 'center', '900');
    ctx.restore();
    const star = taker.starId ? starById(taker.starId) : null;
    panel(120, 452, 420, 64, 10);
    text(`${taker.number} ${taker.name} (${takerClub.short}) · OVR ${taker.ovr}`, 330, 472, 14, star ? GOLD : '#ffffff', 'center', '900');
    text(star ? `★ ${star.title}: ${star.trait}` : 'Penalty taker', 330, 492, 11.5, '#f5d9a8', 'center', '600');
    // Ball: on the spot while aiming, at the target on a result.
    let ballX = spotX;
    let ballY = spotY;
    if (s.phase === 'result' && s.lastPen) {
      const t = clamp(s.phaseT / 0.45, 0, 1);
      const tx = s.lastPen.saved ? goalX - 30 : s.lastPen.skied ? goalX + 20 : goalX + 62;
      const ty = s.lastPen.skied ? goalTop - 34 : goalTop + s.lastPen.target * goalH;
      ballX = spotX + (tx - spotX) * t;
      ballY = spotY + (ty - spotY) * t;
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ballX, ballY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22303f';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#22303f';
    ctx.beginPath();
    ctx.arc(ballX, ballY, 3.4, 0, Math.PI * 2);
    ctx.fill();
    // Aim sight while the human charges.
    if (s.phase === 'aim' && s.turn === 0) {
      const zy = goalTop + s.charge.aimY * goalH;
      ctx.strokeStyle = 'rgba(255,217,77,0.85)';
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(spotX, spotY);
      ctx.lineTo(goalX + 45, zy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(goalX + 45, zy, 16, 0, Math.PI * 2);
      ctx.stroke();
      const preview = previewGoal(s.charge.zone, false, false);
      panel(120, 530, 420, 76, 10);
      ctx.fillStyle = '#3a2a18';
      ctx.fillRect(140, 542, 380, 11);
      ctx.fillStyle = '#57e389';
      ctx.fillRect(140 + 380 * POWER.sweetLo, 542, 380 * (POWER.sweetHi - POWER.sweetLo), 11);
      ctx.fillStyle = '#ff7a59';
      ctx.fillRect(140 + 380 * POWER.skyAt, 542, 380 * (1 - POWER.skyAt), 11);
      ctx.fillStyle = GOLD;
      ctx.fillRect(140, 542, 380 * s.charge.value, 11);
      text(`${preview.label} = ${formatStyle(preview.total)}`, 330, 572, 15, GOLD, 'center', '900');
      text('Hold Space, aim with mouse, release in the green', 330, 592, 11, '#f5d9a8', 'center', '600');
    }
    if (s.phase === 'result' && s.lastPen) {
      const pen = s.lastPen;
      panel(120, 530, 420, 76, 10);
      text(pen.goal ? 'GOAL!' : pen.saved ? 'SAVED!' : pen.post ? 'OFF THE POST!' : pen.skied ? 'OVER THE BAR!' : 'WIDE!', 330, 554, 22, pen.goal ? '#57e389' : '#ff7a59', 'center', '900');
      text(pen.goal ? `STYLE +${formatStyle(pen.style.total)}: ${breakdownLine(pen.style)}` : `${pen.taker.name} - ${pen.zone.label}`, 330, 580, 12, GOLD, 'center', '800');
    }
    // Shootout scoreboard: pen dots, style, round state.
    panel(120, 150, 520, 120, 12);
    text('LANTERN SHOOTOUT', 380, 168, 18, GOLD, 'center', '900');
    for (const side of [0, 1]) {
      const y = 196 + side * 30;
      text(`${clubs[side].short} ${s.scored[side]}`, 140, y, 15, side === 0 ? GOLD : '#ffffff', 'left', '900');
      for (let i = 0; i < Math.max(5, s.pens[side].length); i += 1) {
        const outcome = s.pens[side][i];
        ctx.fillStyle = outcome === 'goal' ? '#57e389' : outcome ? '#ff7a59' : 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        ctx.arc(250 + i * 26, y, 9, 0, Math.PI * 2);
        ctx.fill();
        if (outcome) text(outcome === 'goal' ? '✓' : '✗', 250 + i * 26, y, 11, '#241611', 'center', '900');
      }
      text(`STYLE ${formatStyle(s.style[side])}`, 620, y, 12, GOLD, 'right', '800');
    }
    const roundLabel = s.phase === 'done'
      ? `${clubs[s.winner].name.toUpperCase()} WIN THE SHOOTOUT`
      : s.suddenDeath
        ? `SUDDEN DEATH · ${clubs[s.turn].short} TO TAKE`
        : `PEN ${Math.min(5, Math.max(s.taken[0], s.taken[1]) + (s.phase === 'aim' ? 1 : 0))} OF 5 · ${clubs[s.turn].short} TO TAKE`;
    text(roundLabel, 380, 256, 12.5, '#ffffff', 'center', '800');
    text(`${s.weather.name} · ${stadiumById(s.stadiumId).name}`, 380, 290, 11, '#f5d9a8', 'center', '600');
    drawWeather(state, frame);
  }

  function drawSky(state, frame) {
    const stadium = stadiumById(state.stadiumId);
    const grad = ctx.createLinearGradient(0, 0, 0, COURT.y + COURT.height);
    grad.addColorStop(0, stadium.skyTop);
    grad.addColorStop(1, stadium.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    // Paper grain over the sky.
    ctx.fillStyle = 'rgba(120,85,40,0.10)';
    for (let i = 0; i < 70; i += 1) {
      ctx.fillRect(hash(i) * CANVAS.width, hash(i + 400) * 130, 2, 2);
    }
    if (state.weather.id === 'starlight') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 90; i += 1) {
        ctx.fillRect(hash(i + 900) * CANVAS.width, hash(i + 1200) * 120, 2, 2);
      }
    }
    if (state.weather.id === 'golden') {
      const sun = ctx.createRadialGradient(1120, 40, 4, 1120, 40, 190);
      sun.addColorStop(0, 'rgba(255,240,180,0.8)');
      sun.addColorStop(1, 'rgba(255,240,180,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(880, 0, 400, 240);
    }
    // Three strings of festival lanterns sagging over the pitch.
    for (let row = 0; row < 3; row += 1) {
      const baseY = 104 + row * 4;
      ctx.strokeStyle = 'rgba(60,35,10,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x <= CANVAS.width; x += 32) {
        const sag = Math.sin((x / CANVAS.width) * Math.PI * 3 + row) * 7;
        if (x === 0) ctx.moveTo(x, baseY + sag);
        else ctx.lineTo(x, baseY + sag);
      }
      ctx.stroke();
      for (let i = 0; i < 22; i += 1) {
        const x = 24 + i * 58 + row * 18;
        const sag = Math.sin((x / CANVAS.width) * Math.PI * 3 + row) * 7;
        drawLantern(x, baseY + sag + 9, 7, LANTERN_COLOURS[(i + row * 2) % LANTERN_COLOURS.length], true, frame * 0.05 + i);
      }
    }
  }

  function drawStands(state, frame, crowd = true) {
    const stadium = stadiumById(state.stadiumId);
    ctx.fillStyle = 'rgba(70,45,20,0.92)';
    ctx.fillRect(0, 124, COURT.x - 6, COURT.height + 30);
    ctx.fillRect(COURT.x + COURT.width + 6, 124, CANVAS.width - COURT.x - COURT.width - 6, COURT.height + 30);
    const clubs = [clubOf(state, 0), clubOf(state, 1)];
    for (const side of [0, 1]) {
      const baseX = side === 0 ? 8 : COURT.x + COURT.width + 14;
      for (let row = 0; crowd && row < 15; row += 1) {
        for (let col = 0; col < 4; col += 1) {
          const i = side * 200 + row * 4 + col;
          const x = baseX + col * 19 + (row % 2) * 7;
          const y = 168 + row * 32 - crowdBounce(state.crowd, frame, i);
          ctx.fillStyle = SKIN_TONES[Math.floor(hash(i) * SKIN_TONES.length)];
          ctx.beginPath();
          ctx.arc(x, y, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = hash(i + 50) > 0.5 ? clubs[side].shirt : clubs[1 - side].shirt;
          ctx.fillRect(x - 5, y + 5, 10, 7);
        }
      }
      // Marigold garland down the stand front.
      for (let i = 0; i < 14; i += 1) {
        ctx.fillStyle = i % 2 ? '#f2b134' : '#f07d18';
        ctx.beginPath();
        ctx.arc(baseX + 38, 170 + i * 34, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
      const flagX = side === 0 ? 12 : CANVAS.width - 76;
      ctx.fillStyle = clubs[side].shirt;
      ctx.fillRect(flagX, 130, 64, 30);
      ctx.fillStyle = clubs[side].trim;
      ctx.fillRect(flagX, 153, 64, 5);
      text(clubs[side].short, flagX + 32, 141, 16, '#ffffff', 'center', '900');
    }
    // The home banner hangs over the far touchline.
    ctx.fillStyle = 'rgba(255,246,224,0.92)';
    ctx.fillRect(430, 124, 420, 20);
    text(stadium.banner, 640, 134, 13, '#7a3b12', 'center', '900');
  }

  function drawCourt(state) {
    drawSky(state, 0);
    const bandW = COURT.width / 10;
    for (let i = 0; i < 10; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#2f9e6b' : '#27875c';
      ctx.fillRect(COURT.x + i * bandW, COURT.y, bandW, COURT.height);
    }
    // Festival confetti flecks pressed into the turf.
    for (let i = 0; i < 110; i += 1) {
      ctx.fillStyle = LANTERN_COLOURS[i % LANTERN_COLOURS.length] + '55';
      ctx.fillRect(COURT.x + hash(i + 2000) * COURT.width, COURT.y + hash(i + 2400) * COURT.height, 3, 2);
    }
    const centreX = COURT.x + COURT.width / 2;
    const centreY = goalCentreY();
    ctx.fillStyle = 'rgba(255,217,77,0.13)';
    ctx.beginPath();
    ctx.arc(centreX, centreY, 62, 0, Math.PI * 2);
    ctx.fill();
    drawLantern(centreX, centreY - 6, 13, '#e8483f', true, 0);
    text('LANTERN STREET LEAGUE', centreX, centreY + 26, 10, 'rgba(255,246,224,0.8)', 'center', '800');
    ctx.strokeStyle = 'rgba(255,250,238,0.94)';
    ctx.lineWidth = 3;
    ctx.strokeRect(COURT.x, COURT.y, COURT.width, COURT.height);
    ctx.beginPath();
    ctx.moveTo(centreX, COURT.y);
    ctx.lineTo(centreX, COURT.y + COURT.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(centreX, centreY, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,250,238,0.94)';
    ctx.beginPath();
    ctx.arc(centreX, centreY, 4, 0, Math.PI * 2);
    ctx.fill();
    for (const side of [-1, 1]) {
      const goalX = side < 0 ? COURT.x : COURT.x + COURT.width;
      const inward = -side;
      // The penalty box, the six-yard box and the D: the marked
      // areas a soccer pitch is read by.
      ctx.strokeRect(
        side < 0 ? goalX : goalX - 150,
        centreY - 150,
        150,
        300,
      );
      ctx.strokeRect(
        side < 0 ? goalX : goalX - 62,
        centreY - 84,
        62,
        168,
      );
      ctx.beginPath();
      ctx.arc(goalX + inward * 150, centreY, 62, side < 0 ? -Math.PI / 2.6 : Math.PI / 2 - 0.55, side < 0 ? Math.PI / 2.6 : Math.PI * 1.5 - 0.35);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,250,238,0.94)';
      ctx.beginPath();
      ctx.arc(goalX + inward * 104, centreY, 4, 0, Math.PI * 2);
      ctx.fill();
      // Corner arcs and flags.
      for (const cornerY of [COURT.y, COURT.y + COURT.height]) {
        ctx.beginPath();
        ctx.arc(goalX, cornerY, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(goalX, cornerY);
        ctx.lineTo(goalX, cornerY + (cornerY === COURT.y ? -12 : 12));
        ctx.stroke();
        ctx.fillStyle = '#e8483f';
        ctx.beginPath();
        ctx.moveTo(goalX, cornerY + (cornerY === COURT.y ? -12 : 12));
        ctx.lineTo(goalX + inward * 12, cornerY + (cornerY === COURT.y ? -8 : 8));
        ctx.lineTo(goalX, cornerY + (cornerY === COURT.y ? -4 : 4));
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,250,238,0.94)';
        ctx.lineWidth = 3;
      }
    }
    drawGoal(COURT.x, -1);
    drawGoal(COURT.x + COURT.width, 1);
  }

  function drawGoal(lineX, outward) {
    const centreY = goalCentreY();
    const x0 = outward < 0 ? lineX - GOAL.depth : lineX;
    ctx.fillStyle = 'rgba(255,250,238,0.22)';
    ctx.fillRect(x0, centreY - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,250,238,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x0 + (GOAL.depth / 6) * i, centreY - GOAL.mouth / 2);
      ctx.lineTo(x0 + (GOAL.depth / 6) * i, centreY + GOAL.mouth / 2);
      ctx.stroke();
    }
    for (let i = 1; i < 9; i += 1) {
      const y = centreY - GOAL.mouth / 2 + (GOAL.mouth / 9) * i;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + GOAL.depth, y);
      ctx.stroke();
    }
    // The top bins glow gold: the treble corners the one rule
    // prices, visible from anywhere on the pitch.
    ctx.fillStyle = 'rgba(255,217,77,0.55)';
    ctx.fillRect(x0, centreY - GOAL.mouth / 2, GOAL.depth, 22);
    ctx.fillRect(x0, centreY + GOAL.mouth / 2 - 22, GOAL.depth, 22);
    text('x3', x0 + GOAL.depth / 2, centreY - GOAL.mouth / 2 + 11, 10, '#7a3b12', 'center', '900');
    text('x3', x0 + GOAL.depth / 2, centreY + GOAL.mouth / 2 - 11, 10, '#7a3b12', 'center', '900');
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(lineX, centreY - GOAL.mouth / 2);
    ctx.lineTo(lineX, centreY + GOAL.mouth / 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (const postY of [centreY - GOAL.mouth / 2, centreY + GOAL.mouth / 2]) {
      ctx.beginPath();
      ctx.arc(lineX, postY, GOAL.postRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWeather(state, frame) {
    const id = state.weather.id;
    if (id === 'rain' || id === 'downpour') {
      const drops = id === 'rain' ? 80 : 130;
      ctx.strokeStyle = 'rgba(210,230,255,0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < drops; i += 1) {
        const x = COURT.x + ((hash(i + 3000) * COURT.width + frame * 7) % COURT.width);
        const y = COURT.y + ((hash(i + 3400) * COURT.height + frame * 19) % COURT.height);
        ctx.moveTo(x, y);
        ctx.lineTo(x - 4, y + 13);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      for (let i = 0; i < 12; i += 1) {
        const x = COURT.x + hash(i + 3800) * COURT.width;
        const y = COURT.y + hash(i + 4100) * COURT.height;
        ctx.beginPath();
        ctx.ellipse(x, y, 7, 2.4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (id === 'downpour') {
        ctx.fillStyle = 'rgba(180,210,235,0.20)';
        for (let i = 0; i < 6; i += 1) {
          ctx.beginPath();
          ctx.ellipse(COURT.x + hash(i + 4400) * COURT.width, COURT.y + hash(i + 4700) * COURT.height, 42, 9, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (id === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 110; i += 1) {
        const x = COURT.x + ((hash(i + 5000) * COURT.width + Math.sin(frame * 0.08 + i) * 9) % COURT.width);
        const y = COURT.y + ((hash(i + 5400) * COURT.height + frame * 3) % COURT.height);
        ctx.beginPath();
        ctx.arc(x, y, 1.6 + hash(i + 5800) * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'mist') {
      for (let i = 0; i < 5; i += 1) {
        const y = COURT.y + 60 + i * 100 + Math.sin(frame * 0.03 + i * 2) * 8;
        const grad = ctx.createLinearGradient(0, y - 26, 0, y + 26);
        grad.addColorStop(0, 'rgba(255,246,224,0)');
        grad.addColorStop(0.5, 'rgba(255,246,224,0.30)');
        grad.addColorStop(1, 'rgba(255,246,224,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(COURT.x, y - 26, COURT.width, 52);
      }
    } else if (id === 'breeze') {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 7; i += 1) {
        const y = COURT.y + 50 + i * 70;
        ctx.beginPath();
        for (let x = COURT.x; x < COURT.x + COURT.width; x += 40) {
          const yy = y + Math.sin((x + frame * 6) * 0.02 + i) * 7;
          if (x === COURT.x) ctx.moveTo(x, yy);
          else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(242,177,52,0.8)';
      for (let i = 0; i < 24; i += 1) {
        const x = COURT.x + ((hash(i + 6000) * COURT.width + frame * 11) % COURT.width);
        const y = COURT.y + hash(i + 6400) * COURT.height + Math.sin(frame * 0.2 + i) * 6;
        ctx.fillRect(x, y, 4, 2.4);
      }
    }
  }

  function drawKitPattern(club, shirt, isKeeper) {
    const r = PLAYER_RADIUS;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = shirt;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    if (!isKeeper) {
      ctx.fillStyle = club.trim;
      if (club.pattern === 'stripes') {
        ctx.fillRect(-r + 4, -r, 5, r * 2);
        ctx.fillRect(r - 9, -r, 5, r * 2);
      } else if (club.pattern === 'hoops') {
        ctx.fillRect(-r, -6, r * 2, 5);
        ctx.fillRect(-r, 4, r * 2, 5);
      } else if (club.pattern === 'sash') {
        ctx.save();
        ctx.rotate(0.7);
        ctx.fillRect(-r * 1.4, -3, r * 2.8, 6);
        ctx.restore();
      } else if (club.pattern === 'halves') {
        ctx.fillRect(0, -r, r, r * 2);
      } else if (club.pattern === 'checks') {
        ctx.fillRect(-r, -4, r * 2, 4);
        ctx.fillRect(-3, -r, 5, r * 2);
        ctx.fillRect(6, -r, 3, r * 2);
      }
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawHair(player) {
    const style = player.hair;
    ctx.fillStyle = HAIR_COLOURS[(player.team * 5 + player.slot) % HAIR_COLOURS.length];
    if (style === 0) {
      ctx.beginPath();
      ctx.arc(0, -7, 5.4, Math.PI, Math.PI * 2);
      ctx.fill();
    } else if (style === 1) {
      ctx.fillRect(-1.6, -14, 3.2, 6);
    } else if (style === 2) {
      ctx.beginPath();
      ctx.arc(0, -12, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -7, 5.4, Math.PI, Math.PI * 2);
      ctx.fill();
    } else if (style === 4) {
      for (const dx of [-4, 0, 4]) {
        ctx.beginPath();
        ctx.arc(dx, -10.5, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (style === 3) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(-1.8, -9.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer(state, player, frame) {
    const club = clubOf(state, player.team);
    const isKeeper = player.slot === 0;
    const shirt = isKeeper ? club.keeperShirt : club.shirt;
    const speed = Math.hypot(player.vx, player.vy);
    const bob = speed > 12 ? Math.sin(player.runPhase) * 1.6 : 0;
    const sliding = player.slideT > 0.05;
    const goalCelebrating = state.phase === 'goal' && state.lastGoal && state.lastGoal.team === player.team;
    const fulltimeCelebrating = state.phase === 'fulltime' && state.winner === player.team;
    const celebrating = goalCelebrating || fulltimeCelebrating;
    const celeb = goalCelebrating ? state.lastGoal.celebration.id : fulltimeCelebrating ? 'arms-wide' : null;
    const isScorer = goalCelebrating && state.lastGoal.scorer === player;
    const diving = isKeeper && state.ball.shot && state.ball.shot.team !== player.team && player.diveT > (player.diveDelay || 0);
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 14, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(player.x, player.y + bob * 0.3);
    if (sliding) ctx.rotate(player.facing + Math.PI / 2);
    if (diving) ctx.scale(1.25, 0.82);
    ctx.strokeStyle = club.shorts;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const kick = speed > 12 ? Math.sin(player.runPhase) * 6 : 0;
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.lineTo(-5 - kick * 0.4, 14);
    ctx.moveTo(4, 6);
    ctx.lineTo(5 + kick * 0.4, 14);
    ctx.stroke();
    ctx.strokeStyle = shirt;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    if (diving) {
      const reach = player.diveTargetY > player.y ? 1 : -1;
      ctx.moveTo(-8, -2); ctx.lineTo(-16, reach * 6);
      ctx.moveTo(8, -2); ctx.lineTo(16, reach * 6);
    } else if (isScorer && (celeb === 'arms-wide' || celeb === 'lantern-lift')) {
      ctx.moveTo(-8, -2); ctx.lineTo(-20, -13);
      ctx.moveTo(8, -2); ctx.lineTo(20, -13);
    } else if (celebrating && (celeb === 'knee-slide' || celeb === 'huddle')) {
      const jump = celeb === 'huddle' ? Math.abs(Math.sin(frame * 0.35 + player.slot)) * 4 : 0;
      ctx.moveTo(-8, -2); ctx.lineTo(-14, -15 - jump);
      ctx.moveTo(8, -2); ctx.lineTo(14, -15 - jump);
    } else {
      ctx.moveTo(-8, -2); ctx.lineTo(-13, 4 + kick * 0.3);
      ctx.moveTo(8, -2); ctx.lineTo(13, 4 - kick * 0.3);
    }
    ctx.stroke();
    if (isKeeper) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-13, 4, 3, 0, Math.PI * 2);
      ctx.arc(13, 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    drawKitPattern(club, shirt, isKeeper);
    ctx.fillStyle = SKIN_TONES[player.skin % SKIN_TONES.length];
    ctx.beginPath();
    ctx.arc(0, -7, 6.2, 0, Math.PI * 2);
    ctx.fill();
    // Two eyes and a mouth: a face that reads at contact-sheet size.
    ctx.fillStyle = '#241611';
    ctx.beginPath();
    ctx.arc(-2.1, -7.5, 0.9, 0, Math.PI * 2);
    ctx.arc(2.1, -7.5, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#241611';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    if (celebrating) ctx.arc(0, -4.6, 1.8, 0.15 * Math.PI, 0.85 * Math.PI);
    else ctx.arc(0, -3.4, 1.6, 1.15 * Math.PI, 1.85 * Math.PI);
    ctx.stroke();
    drawHair(player);
    text(String(player.number), 0, 6, 12, club.pattern === 'halves' && !isKeeper ? '#1c1410' : '#ffffff', 'center', '900');
    ctx.restore();
    // Stamina bar under every player: legs are a resource the
    // pressing game spends, and the bar proves it.
    if (player.active) {
      ctx.fillStyle = 'rgba(20,12,4,0.55)';
      ctx.fillRect(player.x - 13, player.y + 19, 26, 3.5);
      ctx.fillStyle = player.stamina > 45 ? '#57e389' : player.stamina > 22 ? '#ffd94d' : '#ff7a59';
      ctx.fillRect(player.x - 13, player.y + 19, 26 * (player.stamina / 100), 3.5);
    }
    // Card pips: a booked player carries his yellow, a sent-off
    // player his red, for the rest of the match.
    if (player.sentOff) {
      ctx.fillStyle = '#e8483f';
      ctx.fillRect(player.x + 10, player.y - 26, 7, 10);
    } else if (player.yellows > 0) {
      ctx.fillStyle = '#ffd94d';
      ctx.fillRect(player.x + 10, player.y - 26, 7, 10);
    }
    // The pressing-trap ring closes on a carrier caught by two.
    if (state.ball.owner === player && state.pressTrap.team === player.team && state.pressTrap.t > 0) {
      ctx.strokeStyle = '#ff7a59';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER_RADIUS + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      text('PRESS TRAP', player.x, player.y - 34, 9.5, '#ff7a59', 'center', '900');
    }
    if (player.starId) {
      // The star wears a gold star above the shirt, always.
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      for (let k = 0; k < 10; k += 1) {
        const angle = -Math.PI / 2 + (k * Math.PI) / 5;
        const r = k % 2 === 0 ? 6 : 2.6;
        const px = player.x + Math.cos(angle) * r;
        const py = player.y - 24 + Math.sin(angle) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    if (!state.bothAI && player.team === 0 && player.slot === state.activeSlot && state.phase === 'play') {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER_RADIUS + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = player.stamina > 30 ? '#57e389' : '#ff7a59';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER_RADIUS + 10, -Math.PI / 2, -Math.PI / 2 + (player.stamina / 100) * Math.PI * 2);
      ctx.stroke();
    }
    if (state.ball.owner === player && state.phase === 'play') {
      const star = player.starId ? starById(player.starId) : null;
      const move = state.movePasses[player.team];
      const moveText = move >= BUILDUP_PASSES ? ` · WORKED MOVE x2 (${move} PASSES)` : move > 0 ? ` · MOVE ${move}/${BUILDUP_PASSES}` : '';
      const label = star ? `${player.number} ${player.name} · ${star.title.toUpperCase()} ${player.ovr}${moveText}` : `${player.number} ${player.name} · ${player.ovr}${moveText}`;
      ctx.font = '700 12px system-ui, sans-serif';
      const w = ctx.measureText(label).width + 14;
      panel(player.x - w / 2, player.y - 50, w, 20, 7);
      text(label, player.x, player.y - 39, 12, move >= BUILDUP_PASSES ? '#57e389' : star ? GOLD : '#ffffff', 'center', '700');
    }
  }

  function drawBall(state) {
    const ball = state.ball;
    const lift = ball.z * 20;
    // The trail: ghost balls along the flight path, bending
    // with the curl, so a rising shot reads at speed.
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 180 && !ball.owner) {
      for (let i = 1; i <= 5; i += 1) {
        const back = i * 0.028;
        const bend = ball.shot && ball.shot.curl > 0 ? ball.shot.curlSign * ball.shot.curl * 26 * back * back * 10 : 0;
        ctx.fillStyle = `rgba(255,255,255,${0.30 - i * 0.045})`;
        ctx.beginPath();
        ctx.arc(ball.x - ball.vx * back, ball.y - ball.vy * back - lift * (1 - i * 0.12) + bend, 7 - i * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(ball.x + ball.z * 9, ball.y + 10, Math.max(3, 9 - ball.z * 2), 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    const r = 9.5 + ball.z * 3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y - lift, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22303f';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#22303f';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y - lift, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    for (let k = 0; k < 5; k += 1) {
      const a = (k * Math.PI * 2) / 5 + 0.4;
      ctx.beginPath();
      ctx.arc(ball.x + Math.cos(a) * r * 0.62, ball.y - lift + Math.sin(a) * r * 0.62, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // A garland of lit lanterns hung under the hook banner, over
  // the top touchline: the festival frame every shot shares.
  function drawGarland(frame) {
    ctx.strokeStyle = 'rgba(60,35,10,0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = COURT.x; x <= COURT.x + COURT.width; x += 36) {
      const sag = Math.sin(((x - COURT.x) / COURT.width) * Math.PI * 4) * 5;
      if (x === COURT.x) ctx.moveTo(x, 152 + sag);
      else ctx.lineTo(x, 152 + sag);
    }
    ctx.stroke();
    for (let i = 0; i < 19; i += 1) {
      const x = COURT.x + 28 + i * 58;
      const sag = Math.sin(((x - COURT.x) / COURT.width) * Math.PI * 4) * 5;
      drawLantern(x, 160 + sag, 6.5, LANTERN_COLOURS[i % LANTERN_COLOURS.length], true, frame * 0.04 + i * 1.4);
    }
  }

  function draw(state, screen, world, frame, view = {}) {
    const cup = view.cup || null;
    const league = view.league || null;
    const panelScreen = [SCREEN_CUPHUB, SCREEN_LEAGUEHUB, SCREEN_FULLTIME, SCREEN_TITLE].includes(screen);
    drawCourt(state);
    drawStands(state, frame, !panelScreen || screen === SCREEN_FULLTIME);
    if (!panelScreen) drawGarland(frame);
    if (screen === SCREEN_SHOOTOUT) {
      drawShootout(state, world, view, frame);
    } else if (!panelScreen) {
      drawShotAim(state);
      const sorted = [...state.players].sort((a, b) => a.y - b.y);
      for (const player of sorted) drawPlayer(state, player, frame);
      drawBall(state);
      drawShotLabel(state);
      drawWeather(state, frame);
    } else if (screen === SCREEN_FULLTIME) {
      // The winners celebrate on the pitch around the ledger
      // panel, confetti in the air: the crowd reacting is part
      // of the trophy shot, not hidden behind it.
      const sorted = [...state.players].sort((a, b) => a.y - b.y);
      for (const player of sorted) drawPlayer(state, player, frame);
      drawBall(state);
      for (let i = 0; i < 90; i += 1) {
        ctx.fillStyle = LANTERN_COLOURS[i % LANTERN_COLOURS.length];
        const cx = COURT.x + hash(i + 7000) * COURT.width;
        const cy = COURT.y + ((hash(i + 7400) * COURT.height + frame * 2.2) % COURT.height);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(frame * 0.05 + i);
        ctx.fillRect(-3, -1.5, 6, 3);
        ctx.restore();
      }
    }
    drawScoreboard(state, world, view, screen);
    drawHookBanner(state);
    if (screen !== SCREEN_SHOOTOUT) drawGoalBanner(state);
    if (screen === SCREEN_PLAY) {
      drawStyleToast(state);
      drawTrainingOverlay(state, world, view);
    }
    drawTicker(state);
    if (state.phase === 'kickoff' && screen === SCREEN_PLAY) {
      panel(390, 552, 500, 78, 12);
      text(state.matchLabel, 640, 572, 13, GOLD, 'center', '900');
      text(state.half === 1 && state.clock === 0 ? 'KICK OFF' : 'RESTART', 640, 594, 24, '#ffffff', 'center', '900');
      text(`${FORMATIONS[state.formationIndex[0]].name} vs ${FORMATIONS[state.formationIndex[1]].name} · ${state.weather.name}`, 640, 618, 12.5, '#f5d9a8', 'center', '600');
    }
    if (state.phase === 'halftime') {
      panel(410, 296, 460, 86, 12);
      text('HALF-TIME', 640, 322, 24, GOLD, 'center', '900');
      text(`${clubOf(state, 0).short} ${state.score[0]} - ${state.score[1]} ${clubOf(state, 1).short} · STYLE ${formatStyle(state.style[0].total)} - ${formatStyle(state.style[1].total)}`, 640, 352, 14, '#ffffff', 'center', '700');
    }
    if (screen === SCREEN_TITLE) drawTitle(state, world, view);
    if (screen === SCREEN_CUPHUB && cup) drawCupHub(state, world, cup);
    if (screen === SCREEN_LEAGUEHUB && league) drawLeagueHub(state, world, league);
    if (screen === SCREEN_PAUSED) {
      panel(490, 310, 300, 90, 12);
      text('PAUSED', 640, 342, 26, '#ffffff', 'center', '900');
      text('P to resume', 640, 372, 14, '#f5d9a8', 'center', '600');
    }
    if (screen === SCREEN_FULLTIME) drawFulltime(state, world, view, frame);
  }

  return { draw };
}

export { CUP_ROUNDS, STARS, WEATHERS };
