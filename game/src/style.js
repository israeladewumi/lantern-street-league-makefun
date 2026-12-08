// Style points: the flair score that runs beside the goals and
// gives the one rule its teeth. A goal banks a base 100,000,
// multiplied by where it was placed (top bins treble, posts
// double), doubled again when struck first time, doubled again
// under a Lantern Surge, with bonuses for a star trait, hard
// weather, sending the keeper the wrong way and the pass that
// made the chance. The breakdown is itemised so the HUD can show
// the arithmetic, and season tables break level points on style.

import { FIRST_TIME_STYLE_MULT, SHOT_ZONES, STYLE, SURGE_STYLE_MULT } from './config.js';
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
  if (extras.surge) {
    parts.push({ label: `SURGE x${SURGE_STYLE_MULT}`, value: total });
    total *= SURGE_STYLE_MULT;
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
  return { parts, total, mult, firstTime: Boolean(shot.firstTime), surge: Boolean(extras.surge) };
}

// The preview shown while a human shot charges: what the aimed
// zone pays if it goes in, surge included, so the risk is priced
// before the release.
export function previewGoal(zone, firstTime, surge = false) {
  const mult = zone ? zone.styleMult : 1;
  const ftMult = firstTime ? FIRST_TIME_STYLE_MULT : 1;
  const surgeMult = surge ? SURGE_STYLE_MULT : 1;
  return {
    mult,
    firstTime: Boolean(firstTime),
    surge: Boolean(surge),
    total: STYLE.goalBase * mult * ftMult * surgeMult,
    label: `${zoneStyleName(zone ? zone.label : '')} x${mult}${firstTime ? ` FIRST-TIME x${FIRST_TIME_STYLE_MULT}` : ''}${surge ? ` SURGE x${SURGE_STYLE_MULT}` : ''}`,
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
