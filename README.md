# LANTERN STREET LEAGUE

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/israeladewumi/lantern-street-league-makefun/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/israeladewumi/lantern-street-league-makefun/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

Entered in the make.fun [best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

**LANTERN STREET LEAGUE: top bins pay x3, miss and the counter flies - 7-a-side, 16 clubs, 112 players, 84 medals, 8 stadiums, 5 modes, curl, corners, cards**

Seven-a-side festival street football under strings of paper
lanterns, built around one rule: corner finishes pay treble style
points, but a missed top-bin attempt springs the counter-attack.
Every goal lights a lantern for the scoring team (a top bin lights
two); three lit lanterns surge the next goal to double style. Work
a move of three or more passes through the press and the goal pays
double again; bend a shot around the keeper, head a cross home,
score from a corner or a free kick over the wall, or finish while
the crowd is at full voice, and the banner itemises every bonus.
You are Lantern Row, chasing the Lantern Cup through four groups
of four, quarter-finals, semi-finals and a final, or a
fifteen-round Street League season where style breaks level points.

## The one rule

Every goal banks style points beside the score: a base 100,000,
trebled in the top bins, doubled at either post, doubled again for
a first-time finish, doubled again under a Lantern Surge, doubled
again for a worked move of three or more passes, with bonuses for
curl (+50,000), a header (+40,000), a cross (+35,000), a set piece
(+45,000), a full-voice crowd (+25%), a star trait (+15% to +50%),
hard weather (+10%), sending the keeper the wrong way (+30,000), a
one-two assist (+50,000) and a through-ball assist (+40,000). Off
the post still pays 15,000. But a top-bin attempt that does not go
in triggers the counter: the defending team gets three and a half
seconds of extra pace and pressing while your shape is stretched.
The HUD prices every shot, surge included, before you release it,
and counts the passes of the move you are building.

## The festival

- **7-a-side, 16 clubs, 112 named players** - every named player
  takes the pitch: keeper, back line, pivot, second forward and
  star, in patterned kits (stripes, hoops, sashes, halves,
  checks) with faces, ratings, stamina bars and shirt numbers. One
  named star per club carries a style-paying trait: A. Mensah the
  Binsmith, Y. Tanaka First Touch, N. Diallo Surge Lighter and
  thirteen more.
- **Passing, pressing and set pieces** - one-twos, through balls,
  crosses swung to the far post for headers, corners won from
  saves and blocks turned behind, direct free kicks curled over a
  two-man wall, and a two-man press trap that drains a trapped
  carrier's stamina. Late tackles foul; every third foul is a
  yellow card and a second yellow sends a player to the touchline
  bench, leaving his team a man down. Keepers parry some saves
  into the box for rebounds.
- **Curl** - lean while a shot charges and the ball bends in
  flight, around the keeper's read and into the gold top-bin
  corners.
- **The crowd** - the stands rise with every chance, save, post
  and counter, and bounce at full voice; a goal scored while they
  are roaring pays a quarter more.
- **8 lantern stadiums, 8 weathers** - Paper Crane Arena to Parade
  Stadium, each with its sky: Lantern Rain skids the ball, Paper
  Snow holds it up, the River Breeze leans on it and flips at
  half-time, Marigold Mist and Golden Hour glare beat the keepers.
  Weather falls on both teams alike, and hard-weather goals pay
  +10% style.
- **5 modes** - Lantern Cup (6 rounds), Street League (15 rounds),
  Lantern Shootout (best of 5, top-bin pens x3), Golden Goal
  (first goal wins, style decides 0-0) and the Training Yard (6
  scored challenges).
- **84 medals** - finishing, style, teamwork, defence, drama, cup,
  weather, mode, worked-move, curl, set-piece, discipline and
  crowd honours, each checked against real match and season facts.
- **6 formations, 6 shot zones** - 2-3-1 Diamond to the 2-1-3
  Lantern, aimed with the mouse against a diving keeper who reads
  placement and reacts late to first-time strikes.

Matches run 2 halves of 90 seconds; first to 5 goals ends one
early, and a level score at full-time goes to a 30-second golden
goal. The keeper, the screening second defender, the press trap
and the shared passing cadence keep matches honest: AI against AI
at Pro holds possession at 50.7/49.3 with 186 passes a side and
5.0 goals a match (`node tools/balance.mjs`).

## How to play

- **Mode** — C Cup · L League · S Shootout · G Golden Goal · T Training, then Enter
- **Move** — WASD / arrow keys · **Sprint** — Shift (drains stamina)
- **Pass** — J · **Through ball** — K · **Cross** — U or E (wide, for the far post) · **Switch player** — Q
- **Shoot** — hold Space or the mouse, aim with the mouse, release
  in the green; lean with A/D while it charges to curl the shot
- **Tackle / press** — L (slide tackles cost stamina; late ones foul and can card)
- **Formation** — F cycles the six shapes
- **Difficulty** — 1 Amateur · 2 Pro · 3 Legend · **Pause** — P

Every goal brings a celebration (knee slide, arms-wide run, team
huddle or lantern lift), lights its lanterns and banks its
itemised style on the banner. The full-time screen shows style
totals in millions, lanterns and surges, passes and the best move,
corners, crosses, cards, every scorer, medals unlocked and what
the result means for the season.

## Running it

Static files, no build step: serve `game/` with any static server
(for example `node serve.ts`, or `python3 -m http.server` inside
`game/`) and open `index.html` in desktop Chrome. It makes no
network requests.

Checks: `node tools/playtest.mjs` (matches, style pricing, cup,
league, shootout, golden, training, weather fairness, title-number
checks and the worked-move, curl, cross, corner, card, press-trap
and crowd systems firing in AI-against-AI play) and
`node tools/balance.mjs` (AI-against-AI balance evidence with a
weather sweep).

## Layout

- `game/src/config.js` — every shared number: match format, shot
  zones, lanterns and surge, worked moves, curl, press trap,
  cards, formations, difficulties, cup rounds
- `game/src/clubs.js` — the 16 clubs: kits, patterns, ratings and
  the 112 named players with stars, faces and shirt numbers
- `game/src/stars.js` — the 16 star traits and their style bonuses
- `game/src/stadiums.js` — the 8 lantern stadiums and fixture rotation
- `game/src/weather.js` — the 8 festival weathers and their effects
- `game/src/style.js` — style pricing: zone multipliers, first-time,
  surge and worked-move doubling, curl, header, cross, set-piece
  and crowd bonuses, HUD arithmetic
- `game/src/crowd.js` — the crowd voice: chances raise it, goals
  fill it, full voice pays +25% and sets the stands bouncing
- `game/src/setpieces.js` — corners, crosses, far-post headers and
  direct free kicks over the wall
- `game/src/medals.js` — the 84 medals and the facts that earn them
- `game/src/modes.js` — the 5 modes and golden-goal rules
- `game/src/cup.js` — four groups, standings with style tiebreaks,
  the QF/SF/F bracket, simulated fixtures, season totals, scorers
- `game/src/league.js` — the 15-round Street League table and fixtures
- `game/src/shootout.js` — the Lantern Shootout: keeper reads,
  guesses, sudden death and style-priced penalties
- `game/src/training.js` — the 6 Training Yard challenges
- `game/src/world.js` — the match: ball physics and curl, passing
  and interceptions, shooting, keeper parries and rebounds,
  tackles, fouls and cards, the press trap, corners and free
  kicks, goals, lanterns and surges, the counter, clock, stamina,
  stats
- `game/src/ai.js` — shared carrier cadence, worked-move patience,
  crosses, formation shape, pressing, the two-man trap and
  screening, far-post and rebound runs, keeper positioning and dives
- `game/src/celebrations.js` — the four goal celebrations and commentary
- `game/src/render.js` — lantern festival pitch with boxes, arcs
  and corner flags, weather, bouncing stands, scoreboard with
  style math, move counter, crowd meter and lantern rows, hook
  banner, cup hub, league table, medal wall, shootout, trophy
- `game/src/input.js` — keyboard and mouse into one input struct,
  with cross and curl-lean keys
- `game/src/shots.js` — screenshot scenes staged by an autopilot
  playing real cup runs to the final
- `game/src/main.js` — boot, the five mode flows and the fixed loop
