// Lantern Street League: every shared number the match, the AI, the
// cup, the league and the HUD agree on. The entry title quotes
// several of these constants, so they live here and only here:
// 7-a-side matches, 16 clubs, 112 named players, 84 medals,
// 8 lantern stadiums, 5 modes, 6 formations, 6 shot zones and a
// 6-round cup. Version 4 adds the worked-move build-up bonus,
// curling shots, crosses and headers, corner and free-kick
// set pieces, yellow and red cards, the two-man pressing trap
// and the crowd surge meter.

export const STEP = 1 / 60;
export const CANVAS = { width: 1280, height: 720 };

// The festival pitch sits below the scoreboard and hook banner,
// above the ticker.
export const COURT = { x: 96, y: 124, width: 1088, height: 530 };
export const GOAL = { mouth: 152, depth: 30, postRadius: 5, barHeight: 1.0 };

// Match format: two halves of ninety seconds, first to five goals
// ends it early, and a level score at full-time goes to a
// thirty-second golden goal. The keeper and defence tuning in
// world.js and ai.js is set so the clock ends most matches.
// Seven-a-side: a keeper and six outfield players, so passing
// triangles, a pressing pair and a far-post runner all exist at
// once. The pool stays seven named players per club, so every
// named player takes the pitch.
export const SQUAD_SIZE = 7;
export const SQUAD_POOL = 7;
export const HALVES = 2;
export const HALF_SECONDS = 90;
export const MATCH_SECONDS = HALVES * HALF_SECONDS;
export const WIN_GOALS = 5;
export const GOLDEN_SECONDS = 30;
// The broadcast minute compresses the match onto a forty-minute clock.
export const BROADCAST_MINUTES = 40;

// The one rule, printed on screen in every frame of play: corner
// finishes multiply style points, and a missed top-bin attempt
// leaves the shooting team stretched for the counter-attack.
export const HOOK_LINE = 'ONE RULE: TOP BINS PAY x3 - MISS AND THE COUNTER FLIES';
export const HOOK_SHORT = 'TOP BINS x3 - MISS = COUNTER';

// The lanterns: every goal lights a paper lantern for the scoring
// team (a top-bin goal lights two). Three lit lanterns trigger a
// Lantern Surge: the next goal that team scores pays double style,
// then the lanterns go dark and the count starts again.
export const LANTERNS_TO_SURGE = 3;
export const SURGE_STYLE_MULT = 2;

// Six places a shot can be aimed, measured across the goal mouth.
// The top bins are hardest for a keeper to reach, easiest to put
// over the bar, and worth treble style points. Both corner finishes
// at the posts pay double; the placed finishes pay the base.
export const SHOT_ZONES = [
  { label: 'top bins', across: -0.40, height: 0.88, styleMult: 3 },
  { label: 'far post', across: -0.24, height: 0.50, styleMult: 2 },
  { label: 'placed far post', across: -0.08, height: 0.26, styleMult: 1 },
  { label: 'placed near post', across: 0.08, height: 0.26, styleMult: 1 },
  { label: 'near post', across: 0.24, height: 0.50, styleMult: 2 },
  { label: 'top bins', across: 0.40, height: 0.88, styleMult: 3 },
];

// Holding shoot charges power. The green band is the sweet spot.
// Past the sky line the shot rises over the bar.
export const POWER = { chargeSeconds: 0.85, sweetLo: 0.55, sweetHi: 0.82, skyAt: 0.95 };
// A shot struck within half a second of receiving the pass is a
// first-time finish: truer, harder for the keeper to read, and
// worth double style points.
export const FIRST_TIME_WINDOW = 0.5;
export const FIRST_TIME_STYLE_MULT = 2;

// Style points: the flair score that runs beside the goals. Every
// goal banks a base 100,000, multiplied by where it was placed and
// whether it was struck first time, with bonuses for the pass that
// made it. A festival crowd prices flair in millions.
export const STYLE = {
  goalBase: 100000,
  wrongWayBonus: 30000,
  oneTwoBonus: 50000,
  throughBallBonus: 40000,
  postBonus: 15000,
  curlBonus: 50000,
  headerBonus: 40000,
  crossBonus: 35000,
  setPieceBonus: 45000,
};

// The worked move: a goal that ends a move of three or more
// completed passes pays double style, because shaping a move
// through the press is the skill the festival prices highest.
// The pass counter on the HUD shows the move building.
export const BUILDUP_PASSES = 3;
export const BUILDUP_STYLE_MULT = 2;

// Curl: leaning into the shot bends it in flight. A curled
// finish (curl of 0.5 or more) pays the curl bonus and is
// harder for the keeper to read, because the ball arrives
// laterally displaced from where it was struck.
export const CURL_MAX = 1;
export const CURL_BONUS_AT = 0.5;
export const CURL_ACCEL = 460;

// The pressing trap: two defenders closing inside the trap
// radius drain the carrier's stamina and sharpen their tackles,
// so carrying into a touchline trap is a real risk and passing
// out of it is a real skill.
export const PRESS_TRAP_RADIUS = 58;
export const PRESS_TRAP_STAMINA_DRAIN = 8;
export const PRESS_TRAP_TACKLE_BONUS = 0.10;

// Cards: a late tackle from behind is a foul, a second foul by
// the same player is a yellow card, and a second yellow sends
// him off: his team plays the rest of the match a man short.
export const FOULS_PER_YELLOW = 3;
export const YELLOWS_PER_RED = 2;

// The crowd surge: the festival crowd's noise meter rises on
// chances and goals and falls in quiet spells. A goal scored
// while the meter is full pays a quarter more style, and the
// stands bounce in time with the meter.
export const CROWD_FULL_AT = 0.85;
export const CROWD_SURGE_BONUS_PCT = 0.25;

// Set pieces: a corner is crossed to the far post for a header,
// a free kick in the attacking third is struck direct with a
// two-man wall to beat. Both pay the set-piece bonus on a goal.
export const WALL_SIZE = 2;
export const CROSS_SPEED = 520;

// The counter window: a top-bin attempt that does not go in springs
// the defending team forward for three and a half seconds of extra
// pace and pressing. This is the price of chasing the treble.
export const COUNTER_SECONDS = 3.5;
export const COUNTER_SPEED_MULT = 1.12;

// Team shot cooldown for AI carriers, and the shared passing
// cadence both teams keep, so possession stays honest.
export const TEAM_SHOT_COOLDOWN = 7.2;
export const CARRIER_HOLD_SECONDS = 0.35;
export const PASS_COOLDOWN_SECONDS = 0.55;

// Six named seven-a-side shapes. Spots are normalised: x runs
// from a team's own goal (0) to the goal it attacks (1), y
// across the pitch (0 top, 1 bottom). Slot 4 is the pivot who
// attacks the far post, slot 6 the second forward.
export const FORMATIONS = [
  { name: '2-3-1 Diamond', spots: [
    { x: 0.05, y: 0.50, role: 'Keeper' }, { x: 0.24, y: 0.30, role: 'Defender' },
    { x: 0.24, y: 0.70, role: 'Defender' }, { x: 0.48, y: 0.50, role: 'Playmaker' },
    { x: 0.76, y: 0.50, role: 'Pivot' }, { x: 0.50, y: 0.16, role: 'Wing' },
    { x: 0.50, y: 0.84, role: 'Wing' } ] },
  { name: '3-2-1', spots: [
    { x: 0.05, y: 0.50, role: 'Keeper' }, { x: 0.22, y: 0.20, role: 'Defender' },
    { x: 0.22, y: 0.80, role: 'Defender' }, { x: 0.46, y: 0.34, role: 'Midfield' },
    { x: 0.76, y: 0.50, role: 'Pivot' }, { x: 0.22, y: 0.50, role: 'Defender' },
    { x: 0.46, y: 0.66, role: 'Midfield' } ] },
  { name: '2-2-2', spots: [
    { x: 0.05, y: 0.50, role: 'Keeper' }, { x: 0.24, y: 0.28, role: 'Defender' },
    { x: 0.24, y: 0.72, role: 'Defender' }, { x: 0.48, y: 0.30, role: 'Midfield' },
    { x: 0.74, y: 0.34, role: 'Pivot' }, { x: 0.48, y: 0.70, role: 'Midfield' },
    { x: 0.74, y: 0.66, role: 'Forward' } ] },
  { name: '1-3-2', spots: [
    { x: 0.05, y: 0.50, role: 'Keeper' }, { x: 0.26, y: 0.50, role: 'Fix' },
    { x: 0.48, y: 0.20, role: 'Wing' }, { x: 0.48, y: 0.80, role: 'Wing' },
    { x: 0.74, y: 0.34, role: 'Pivot' }, { x: 0.50, y: 0.50, role: 'Playmaker' },
    { x: 0.74, y: 0.66, role: 'Forward' } ] },
  { name: '3-1-2', spots: [
    { x: 0.05, y: 0.50, role: 'Keeper' }, { x: 0.23, y: 0.22, role: 'Defender' },
    { x: 0.23, y: 0.78, role: 'Defender' }, { x: 0.52, y: 0.50, role: 'Playmaker' },
    { x: 0.75, y: 0.36, role: 'Pivot' }, { x: 0.23, y: 0.50, role: 'Defender' },
    { x: 0.75, y: 0.64, role: 'Forward' } ] },
  { name: '2-1-3 Lantern', spots: [
    { x: 0.05, y: 0.50, role: 'Keeper' }, { x: 0.24, y: 0.30, role: 'Defender' },
    { x: 0.24, y: 0.70, role: 'Defender' }, { x: 0.48, y: 0.50, role: 'Playmaker' },
    { x: 0.74, y: 0.50, role: 'Pivot' }, { x: 0.72, y: 0.18, role: 'Wing' },
    { x: 0.72, y: 0.82, role: 'Wing' } ] },
];

// Three difficulty tiers: opponent legs, reaction time, pressing
// and keeper reading all move together.
export const DIFFICULTIES = [
  { name: 'Amateur', aiSpeed: 0.82, reaction: 0.34, keeperSkill: 0.55, press: 0.38, shotError: 0.15 },
  { name: 'Pro', aiSpeed: 0.96, reaction: 0.24, keeperSkill: 0.72, press: 0.66, shotError: 0.10 },
  { name: 'Legend', aiSpeed: 1.07, reaction: 0.16, keeperSkill: 0.86, press: 0.92, shotError: 0.06 },
];

// The Lantern Cup: sixteen clubs in four groups of four. Three
// group matchdays, quarter-finals, semi-finals and a final: a
// six-round run for the champions.
export const CUP_ROUNDS = [
  { id: 'group1', name: 'GROUP MATCHDAY 1' },
  { id: 'group2', name: 'GROUP MATCHDAY 2' },
  { id: 'group3', name: 'GROUP MATCHDAY 3' },
  { id: 'quarter', name: 'QUARTER-FINAL' },
  { id: 'semi', name: 'SEMI-FINAL' },
  { id: 'final', name: 'LANTERN CUP FINAL' },
];

export const PLAYER_RADIUS = 16;
export const BALL_RADIUS = 9.5;
export const RUN_SPEED = 215;
export const SPRINT_SPEED = 300;
export const KEEPER_SPEED = 268;
export const PASS_SPEED = 505;
export const THROUGH_SPEED = 565;
export const BALL_FRICTION = 0.55;
export const TACKLE_RANGE = 30;
export const STAMINA_MAX = 100;
