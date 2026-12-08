// Set pieces: the placed-ball restarts that stop a match being
// only open play. A corner is crossed toward the far post for a
// header, a free kick in the attacking third is struck direct
// over a two-man wall with curl to beat the keeper, and a wide
// carrier in open play can cross to the pivot's run. Headers are
// first-time finishes by nature: truer, and priced with the
// header and cross bonuses on the goal banner.

import { COURT, CROSS_SPEED, GOAL, WALL_SIZE } from './config.js';
import { attackGoalX, clamp, goalCentreY } from './ai.js';

// Where a corner is taken from: just inside the corner arc on
// the side the ball went out.
export function cornerSpot(state, attackingTeam, ballY) {
  const goalX = attackGoalX(state, attackingTeam);
  const dir = state.attackDir[attackingTeam];
  return {
    x: goalX - dir * 14,
    y: ballY < goalCentreY() ? COURT.y + 16 : COURT.y + COURT.height - 16,
  };
}

// The cross itself: a driven ball toward the far-post zone,
// arriving at heading height as the pivot reaches it. The ball
// is aimed at the heading spot the pivot is running to, not at
// where he stands when the cross is swung.
export function crossBall(state, from, target, aim = target) {
  const ball = state.ball;
  const dx = aim.x - ball.x;
  const dy = aim.y - ball.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  ball.vx = (dx / len) * CROSS_SPEED;
  ball.vy = (dy / len) * CROSS_SPEED;
  ball.z = 0.42;
  ball.vz = 0.55;
  ball.owner = null;
  ball.shot = null;
  ball.pass = { from, to: target, through: false, returnBall: false, cross: true, at: state.clock };
  ball.lastTouch = from.team;
}

// The far-post heading target for a cross: just inside the far
// post, where the pivot's run ends.
export function headerTarget(state, teamIndex, fromY) {
  const goalX = attackGoalX(state, teamIndex);
  const dir = state.attackDir[teamIndex];
  const centreY = goalCentreY();
  const farSide = fromY < centreY ? 1 : -1;
  return { x: goalX - dir * 62, y: centreY + farSide * GOAL.mouth * 0.30 };
}

// The two-man wall for a direct free kick: the nearest two
// defenders stand shoulder to shoulder on the line between ball
// and goal, far enough back to be legal, close enough to matter.
export function wallSpots(state, defendingTeam, ballPos) {
  const goalX = attackGoalX(state, 1 - defendingTeam);
  const centreY = goalCentreY();
  const spots = [];
  for (let i = 0; i < WALL_SIZE; i += 1) {
    const t = 0.34 + i * 0.02;
    spots.push({
      x: clamp(ballPos.x + (goalX - ballPos.x) * t, COURT.x + 18, COURT.x + COURT.width - 18),
      y: clamp(ballPos.y + (centreY - ballPos.y) * t + (i === 0 ? -17 : 17), COURT.y + 18, COURT.y + COURT.height - 18),
    });
  }
  return spots;
}

// Is this free kick close enough to strike direct? Inside the
// attacking third and within shooting distance of the goal.
export function isDirectFreeKick(state, teamIndex, x, y) {
  const goalX = attackGoalX(state, teamIndex);
  const dist = Math.hypot(goalX - x, goalCentreY() - y);
  return dist < 330;
}

// The header: a first-time shot struck with the head off a
// cross. It travels flatter than a struck shot and the keeper
// reads it late, because the cross gives him no set position.
export function headerShotParams(random) {
  const roll = random.next();
  const across = roll < 0.30 ? 0.36 : roll < 0.70 ? 0.22 : 0.08;
  return { across, power: random.range(0.58, 0.80) };
}
