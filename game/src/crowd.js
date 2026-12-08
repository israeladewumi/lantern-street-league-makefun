// The festival crowd: a noise meter that rises when the ball
// threatens a goal and falls away in quiet spells. The meter is
// honest feedback, not decoration: a goal scored while the crowd
// is at full voice pays a quarter more style, the stands bounce
// in time with the meter, and the full-time screen records the
// loudest the crowd got. Both ends of the ground feed the same
// meter, so neither team owns it.

import { CROWD_FULL_AT, CROWD_SURGE_BONUS_PCT } from './config.js';

export function createCrowd() {
  return { level: 0.12, peak: 0.12, surgeGoals: 0 };
}

// A chance the crowd can feel: a shot on target, a post, a save,
// a counter breaking. Bigger moments lift the meter more.
export function crowdChance(crowd, strength) {
  crowd.level = Math.min(1, crowd.level + strength);
  crowd.peak = Math.max(crowd.peak, crowd.level);
}

// A goal sends the meter to full voice whatever it was.
export function crowdGoal(crowd) {
  crowd.level = 1;
  crowd.peak = 1;
}

// Quiet football lets the noise settle back toward a murmur.
export function crowdTick(crowd, dt) {
  crowd.level = Math.max(0.12, crowd.level - dt * 0.055);
  crowd.peak = Math.max(crowd.peak, crowd.level);
}

export function crowdIsFull(crowd) {
  return crowd.level >= CROWD_FULL_AT;
}

// The style bonus a goal earns for landing at full voice: a
// quarter of the goal's zone base, itemised on the banner.
export function crowdSurgePart(crowd, zoneBase) {
  if (!crowdIsFull(crowd)) return null;
  return { label: 'CROWD SURGE +25%', value: Math.round(zoneBase * CROWD_SURGE_BONUS_PCT) };
}

// How hard the stands bounce this frame, for the renderer.
export function crowdBounce(crowd, frame, index) {
  const amp = 0.6 + crowd.level * 3.4;
  return Math.abs(Math.sin(frame * (0.10 + crowd.level * 0.22) + index * 1.31)) * amp;
}

export function crowdLabel(crowd) {
  if (crowd.level >= CROWD_FULL_AT) return 'CROWD AT FULL VOICE';
  if (crowd.level >= 0.6) return 'CROWD RISING';
  if (crowd.level >= 0.35) return 'CROWD HUMMING';
  return 'CROWD MURMUR';
}
