# LANTERN STREET LEAGUE

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/israeladewumi/lantern-street-league-makefun/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/israeladewumi/lantern-street-league-makefun/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

Entered in the make.fun [best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

**LANTERN STREET LEAGUE: top bins pay x3, miss and the counter flies - 16 clubs, 112 named players, 60 medals, 8 lantern stadiums, 5 modes, 6 shot zones**

Festival street football under strings of paper lanterns, built
around one rule: corner finishes pay treble style points, but a
missed top-bin attempt springs the counter-attack. Every goal
lights a lantern for the scoring team (a top bin lights two);
three lit lanterns surge the next goal to double style. You are
Lantern Row, chasing the Lantern Cup through four groups of
four, quarter-finals, semi-finals and a final, or a fifteen-round
Street League season where style breaks level points.

## The one rule

Every goal banks style points beside the score: a base 100,000,
trebled in the top bins, doubled at either post, doubled again
for a first-time finish, doubled again under a Lantern Surge,
with bonuses for a star trait (+15% to +50%), hard weather
(+10%), sending the keeper the wrong way (+30,000), a one-two
assist (+50,000) and a through-ball assist (+40,000). One goal
can bank 1,385,000. Off the post still pays 15,000. But a
top-bin attempt that does not go in triggers the counter: the
defending team gets three and a half seconds of extra pace and
pressing while your shape is stretched. The HUD prices every
shot, surge included, before you release it.

## The festival

- **16 clubs, 112 named players** - patterned kits (stripes,
  hoops, sashes, halves, checks), faces, ratings and one named
  star per club with a style-paying trait: A. Mensah the
  Binsmith, Y. Tanaka First Touch, N. Diallo Surge Lighter and
  thirteen more.
- **8 lantern stadiums, 8 weathers** - Paper Crane Arena to
  Parade Stadium, each with its sky: Lantern Rain skids the
  ball, Paper Snow holds it up, the River Breeze leans on it
  and flips at half-time, Marigold Mist and Golden Hour glare
  beat the keepers. Weather falls on both teams alike, and
  hard-weather goals pay +10% style.
- **5 modes** - Lantern Cup (6 rounds), Street League (15
  rounds), Lantern Shootout (best of 5, top-bin pens x3),
  Golden Goal (first goal wins, style decides 0-0) and the
  Training Yard (6 scored challenges).
- **60 medals** - finishing, style, teamwork, defence, drama,
  cup, weather and mode honours, each checked against real
  match and season facts.
- **6 formations, 6 shot zones** - aimed with the mouse against
  a diving keeper who reads placement and reacts late to
  first-time strikes.

Matches run 2 halves of 90 seconds; first to 5 goals ends one
early, and a level score at full-time goes to a 30-second golden
goal. The keeper, the screening second defender and the shared
passing cadence keep matches honest (`node tools/balance.mjs`).

## How to play

- **Mode** — C Cup · L League · S Shootout · G Golden Goal · T Training, then Enter
- **Move** — WASD / arrow keys · **Sprint** — Shift (drains stamina)
- **Pass** — J · **Through ball** — K · **Switch player** — Q
- **Shoot** — hold Space or the mouse, aim with the mouse, release
  in the green; keep moving while it charges
- **Tackle / press** — L (slide tackles cost stamina; late ones foul)
- **Formation** — F cycles the six shapes
- **Difficulty** — 1 Amateur · 2 Pro · 3 Legend · **Pause** — P

Every goal brings a celebration (knee slide, arms-wide run, team
huddle or lantern lift), lights its lanterns and banks its
itemised style on the banner. The full-time screen shows style
totals in millions, lanterns and surges, every scorer, medals
unlocked and what the result means for the season.

## Running it

Static files, no build step: serve `game/` with any static server
(for example `node serve.ts`, or `python3 -m http.server` inside
`game/`) and open `index.html` in desktop Chrome. It makes no
network requests.

Checks: `node tools/playtest.mjs` (matches, style pricing, cup,
league, shootout, golden, training, weather fairness and
title-number checks) and `node tools/balance.mjs` (AI-against-AI
balance evidence with a weather sweep).

## Layout

- `game/src/config.js` — every shared number: match format, shot
  zones, lanterns and surge, formations, difficulties, cup rounds
- `game/src/clubs.js` — the 16 clubs: kits, patterns, ratings and
  the 112 named players with stars, faces and shirt numbers
- `game/src/stars.js` — the 16 star traits and their style bonuses
- `game/src/stadiums.js` — the 8 lantern stadiums and fixture rotation
- `game/src/weather.js` — the 8 festival weathers and their effects
- `game/src/style.js` — style pricing: zone multipliers, first-time
  and surge doubling, star and weather bonuses, HUD arithmetic
- `game/src/medals.js` — the 60 medals and the facts that earn them
- `game/src/modes.js` — the 5 modes and golden-goal rules
- `game/src/cup.js` — four groups, standings with style tiebreaks,
  the QF/SF/F bracket, simulated fixtures, season totals, scorers
- `game/src/league.js` — the 15-round Street League table and fixtures
- `game/src/shootout.js` — the Lantern Shootout: keeper reads,
  guesses, sudden death and style-priced penalties
- `game/src/training.js` — the 6 Training Yard challenges
- `game/src/world.js` — the match: ball physics, weather, shooting,
  goals, lanterns and surges, the counter, clock, stamina, stats
- `game/src/ai.js` — shared carrier cadence, formation shape,
  pressing and screening, runs, keeper positioning and dives
- `game/src/celebrations.js` — the four goal celebrations and commentary
- `game/src/render.js` — lantern festival pitch, weather, stands and
  banners, scoreboard with style math and lantern rows, hook
  banner, cup hub, league table, medal wall, shootout, trophy
- `game/src/input.js` — keyboard and mouse into one input struct
- `game/src/shots.js` — screenshot scenes staged by an autopilot
  playing real cup runs and a real shootout
- `game/src/main.js` — boot, the five mode flows and the fixed loop
