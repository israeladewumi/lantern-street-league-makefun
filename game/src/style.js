// Style points: the flair score that runs beside the goals and
// gives the one rule its teeth. A goal banks a base 100,000,
// multiplied by where it was placed (top bins treble, posts
// double), doubled again when struck first time, doubled again
// under a Lantern Surge, with bonuses for a star trait, hard
// weather, sending the keeper the wrong way and the pass that
// made the chance. The breakdown is itemised so the HUD can show
// the arithmetic, and season tables break level points on style.

import {
  BUILDUP_PASSES, BUILDUP_STYLE_MULT, CURL_BONUS_AT, FIRST_TIME_STYLE_MULT,
  SHOT_ZONES, STYLE, SURGE_STYLE_MULT,
} from './config.js';
import { crowdSurgePart } from './crowd.js';
import { starStylePart } from './stars.js';
import { HARD_WEATHER_STYLE_PCT } from './weather.js';

export function zoneStyleMult(zoneLabel) {
  const zone = SHOT_ZONES.find((z) => z.label === zoneLabel);
  return zone ? zone.styleMult : 1;
}

export function zoneStyleName(zoneLabel) {
  if (zoneLabel === 'top bins') return 'TOP BIN';
  if (zoneLabel === 'far post') return 'FAR POST';
  if (zoneLabel === 'near post') return 'NEAR POST';
  if (zoneLabel === 'placed far post') return 'PLACED FAR';
  if (zoneLabel === 'placed near post') return 'PLACED NEAR';
  return 'FINISH';
}

// Price one goal. The shot carries its zone, whether it was
// struck first time and whether the keeper went the wrong way;
// the assist names the pass that created it; extras carry the
// surge, the scorer's star trait facts and the weather. Returns
// the itemised parts the goal banner prints and the total.
export function priceGoal(shot, assist, extras = {}) {
  const mult = zoneStyleMult(shot.zoneLabel);
  const zoneBase = STYLE.goalBase * mult;
  const parts = [{ label: `${zoneStyleName(shot.zoneLabel)} x${mult}`, value: zoneBase }];
  let total = zoneBase;
  if (shot.firstTime) {
    parts.push({ label: `FIRST-TIME x${FIRST_TIME_STYLE_MULT}`, value: total });
    total *= FIRST_TIME_STYLE_MULT;
  }
  // The worked move: a goal ending a move of three or more
  // completed passes doubles, the reward for shaping the attack
  // through the press instead of chasing the ball.
  const workedMove = (extras.movePasses || 0) >= BUILDUP_PASSES;
  if (workedMove) {
    parts.push({ label: `WORKED MOVE x${BUILDUP_STYLE_MULT}`, value: total });
    total *= BUILDUP_STYLE_MULT;
  }
  if (extras.surge) {
    parts.push({ label: `SURGE x${SURGE_STYLE_MULT}`, value: total });
    total *= SURGE_STYLE_MULT;
  }
  if ((shot.curl || 0) >= CURL_BONUS_AT) {
    parts.push({ label: 'CURL', value: STYLE.curlBonus });
    total += STYLE.curlBonus;
  }
  if (shot.header) {
    parts.push({ label: 'HEADER', value: STYLE.headerBonus });
    total += STYLE.headerBonus;
  }
  if (shot.fromCross) {
    parts.push({ label: 'CROSS', value: STYLE.crossBonus });
    total += STYLE.crossBonus;
  }
  if (shot.setPiece) {
    parts.push({ label: shot.setPiece === 'corner' ? 'CORNER' : 'FREE KICK', value: STYLE.setPieceBonus });
    total += STYLE.setPieceBonus;
  }
  const crowdPart = extras.crowd ? crowdSurgePart(extras.crowd, zoneBase) : null;
  if (crowdPart) {
    parts.push(crowdPart);
    total += crowdPart.value;
  }
  const starPart = starStylePart(extras.starId, { ...shot, assist, ...(extras.facts || {}) }, zoneBase);
  if (starPart) {
    parts.push({ label: starPart.label, value: starPart.value });
    total += starPart.value;
  }
  if (extras.weatherHard) {
    const bonus = Math.round(zoneBase * HARD_WEATHER_STYLE_PCT);
    parts.push({ label: 'HARD WEATHER +10%', value: bonus });
    total += bonus;
  }
  if (shot.keeperWrongWay) {
    parts.push({ label: 'WRONG WAY', value: STYLE.wrongWayBonus });
    total += STYLE.wrongWayBonus;
  }
  if (assist === 'one-two') {
    parts.push({ label: 'ONE-TWO', value: STYLE.oneTwoBonus });
    total += STYLE.oneTwoBonus;
  } else if (assist === 'through') {
    parts.push({ label: 'THROUGH BALL', value: STYLE.throughBallBonus });
    total += STYLE.throughBallBonus;
  }
  return {
    parts,
    total,
    mult,
    firstTime: Boolean(shot.firstTime),
    surge: Boolean(extras.surge),
    workedMove,
    movePasses: extras.movePasses || 0,
    curled: (shot.curl || 0) >= CURL_BONUS_AT,
    header: Boolean(shot.header),
    fromCross: Boolean(shot.fromCross),
    setPiece: shot.setPiece || null,
    crowdSurge: Boolean(crowdPart),
  };
}

// The preview shown while a human shot charges: what the aimed
// zone pays if it goes in, surge included, so the risk is priced
// before the release.
export function previewGoal(zone, firstTime, surge = false, movePasses = 0, curl = 0) {
  const mult = zone ? zone.styleMult : 1;
  const ftMult = firstTime ? FIRST_TIME_STYLE_MULT : 1;
  const surgeMult = surge ? SURGE_STYLE_MULT : 1;
  const workedMove = movePasses >= BUILDUP_PASSES;
  const moveMult = workedMove ? BUILDUP_STYLE_MULT : 1;
  const curlBonus = curl >= CURL_BONUS_AT ? STYLE.curlBonus : 0;
  return {
    mult,
    firstTime: Boolean(firstTime),
    surge: Boolean(surge),
    workedMove,
    movePasses,
    total: STYLE.goalBase * mult * ftMult * surgeMult * moveMult + curlBonus,
    label: `${zoneStyleName(zone ? zone.label : '')} x${mult}${firstTime ? ` FIRST-TIME x${FIRST_TIME_STYLE_MULT}` : ''}${workedMove ? ` WORKED MOVE x${BUILDUP_STYLE_MULT}` : ''}${surge ? ` SURGE x${SURGE_STYLE_MULT}` : ''}${curlBonus ? ' +CURL' : ''}`,
  };
}

// Off the woodwork still pays a little: the crowd saw the intent.
export function pricePost() {
  return { parts: [{ label: 'OFF THE POST', value: STYLE.postBonus }], total: STYLE.postBonus };
}

export function formatStyle(points) {
  return Math.round(points).toLocaleString('en-GB');
}

// One line of arithmetic for the HUD, e.g.
// "TOP BIN x3 300,000 + SURGE x2 300,000 = 600,000".
export function breakdownLine(priced) {
  const bits = priced.parts.map((part) => `${part.label} ${formatStyle(part.value)}`);
  return `${bits.join(' + ')} = ${formatStyle(priced.total)}`;
}
