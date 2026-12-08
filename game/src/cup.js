// The Lantern Cup run: sixteen clubs in four groups of four,
// three group matchdays, quarter-finals, semi-finals and a final.
// The player's matches are played for real in world.js; the other
// fixtures are simulated here from club ratings with the same
// style pricing, lanterns, star traits and weather, so the
// tables, bracket and top-scorer chart are one competition.
// Level points break on goal difference, then goals, then style.

import { CUP_ROUNDS, LANTERNS_TO_SURGE } from './config.js';
import { CLUBS, PLAYER_CLUB_INDEX } from './clubs.js';
import { medalsForMatch } from './medals.js';
import { stadiumForFixture } from './stadiums.js';
import { priceGoal } from './style.js';
import { weatherById } from './weather.js';

const GROUP_FIXTURES = [
  [[0, 3], [1, 2]],
  [[0, 2], [3, 1]],
  [[0, 1], [2, 3]],
];

const SCORER_SLOT_WEIGHTS = [0.02, 0.10, 0.18, 0.22, 0.34, 0.08, 0.06];
const ZONE_DRAWS = [
  { label: 'top bins', weight: 0.26 },
  { label: 'far post', weight: 0.22 },
  { label: 'near post', weight: 0.24 },
  { label: 'placed far post', weight: 0.14 },
  { label: 'placed near post', weight: 0.14 },
];

function pickScorer(random, clubIndex) {
  let roll = random.next();
  for (let slot = 0; slot < SCORER_SLOT_WEIGHTS.length; slot += 1) {
    roll -= SCORER_SLOT_WEIGHTS[slot];
    if (roll <= 0) return CLUBS[clubIndex].players[slot];
  }
  return CLUBS[clubIndex].players[4];
}

function pickZone(random) {
  let roll = random.next();
  for (const zone of ZONE_DRAWS) {
    roll -= zone.weight;
    if (roll <= 0) return zone.label;
  }
  return 'near post';
}

// Simulate one match between two clubs from their ratings. Goals
// are Poisson draws around an expectation the ratings set; every
// goal is priced in minute order with lanterns, surges, star
// traits and the fixture's weather, exactly as a played match
// prices them, and scorers are drawn from the real squads.
export function simulateMatch(random, homeIndex, awayIndex, knockout, stadium = null) {
  const home = CLUBS[homeIndex];
  const away = CLUBS[awayIndex];
  const weather = stadium ? weatherById(stadium.weatherId) : weatherById('clear');
  const lambdaHome = 1.5 * (home.attack / away.defence) * 1.06;
  const lambdaAway = 1.5 * (away.attack / home.defence);
  let homeGoals = Math.min(6, random.poisson(lambdaHome));
  let awayGoals = Math.min(6, random.poisson(lambdaAway));
  let golden = false;
  if (knockout && homeGoals === awayGoals) {
    golden = true;
    if (random.chance(home.attack / (home.attack + away.attack))) homeGoals += 1;
    else awayGoals += 1;
  }
  const events = [];
  const addEvents = (clubIndex, count, side) => {
    for (let i = 0; i < count; i += 1) {
      const scorer = pickScorer(random, clubIndex);
      const assistRoll = random.next();
      events.push({
        club: clubIndex,
        side,
        name: scorer.name,
        number: scorer.number,
        starId: scorer.starId,
        minute: 2 + Math.floor(random.next() * 38),
        zoneLabel: pickZone(random),
        firstTime: random.chance(0.2),
        keeperWrongWay: random.chance(0.12),
        assist: assistRoll < 0.15 ? 'one-two' : assistRoll < 0.33 ? 'through' : null,
      });
    }
  };
  addEvents(homeIndex, homeGoals, 0);
  addEvents(awayIndex, awayGoals, 1);
  events.sort((a, b) => a.minute - b.minute);
  const winner = homeGoals > awayGoals ? homeIndex : awayGoals > homeGoals ? awayIndex : null;
  const style = [0, 0];
  const lanterns = [0, 0];
  const scorerCounts = new Map();
  const running = [0, 0];
  const goals = events.map((event, index) => {
    running[event.side] += 1;
    const surge = lanterns[event.side] >= LANTERNS_TO_SURGE;
    scorerCounts.set(event.name, (scorerCounts.get(event.name) || 0) + 1);
    const priced = priceGoal(
      { zoneLabel: event.zoneLabel, firstTime: event.firstTime, keeperWrongWay: event.keeperWrongWay },
      event.assist,
      {
        surge,
        starId: event.starId,
        weatherHard: weather.hard,
        facts: {
          counterGoal: false,
          surgeGoal: surge,
          weatherHard: weather.hard,
          minute: event.minute,
          firstGoal: index === 0,
          equaliser: running[0] === running[1],
          winningGoal: winner === event.club && index === events.length - 1,
          scorerGoals: scorerCounts.get(event.name),
        },
      },
    );
    style[event.side] += priced.total;
    if (surge) lanterns[event.side] = 0;
    lanterns[event.side] += event.zoneLabel === 'top bins' ? 2 : 1;
    return {
      club: event.club,
      name: event.name,
      number: event.number,
      minute: event.minute,
      label: event.firstTime ? 'first-time finish' : event.zoneLabel,
      style: priced.total,
    };
  });
  return {
    home: homeIndex,
    away: awayIndex,
    score: [homeGoals, awayGoals],
    style,
    goals,
    golden,
    winner,
    stadiumId: stadium ? stadium.id : 'paper-crane',
  };
}

export function createCup(random) {
  const rivals = random.shuffled(CLUBS.map((_, i) => i).filter((i) => i !== PLAYER_CLUB_INDEX));
  const groups = [
    [PLAYER_CLUB_INDEX, rivals[0], rivals[1], rivals[2]],
    [rivals[3], rivals[4], rivals[5], rivals[6]],
    [rivals[7], rivals[8], rivals[9], rivals[10]],
    [rivals[11], rivals[12], rivals[13], rivals[14]],
  ];
  const table = CLUBS.map(() => ({ p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, style: 0 }));
  const cup = {
    groups,
    table,
    roundIndex: 0,
    results: [],
    scorers: new Map(),
    medals: new Set(),
    playerMatchesPlayed: 0,
    playerStyleTotal: 0,
    quarters: [null, null, null, null],
    semis: [null, null],
    final: null,
    champion: null,
    playerAlive: true,
    finished: false,
    lastConsequence: '',
    newMedals: [],
    wonGroup: false,
    season: {
      topBins: 0, firstTime: 0, counterGoals: 0, surgeGoals: 0, weatherGoals: 0,
      starGoals: 0, oneTwos: 0, throughBalls: 0, posts: 0, lanterns: 0, surges: 0,
      wins: 0, cleanSheets: 0, weathersScoredSet: new Set(),
      workedMoveGoals: 0, curlGoals: 0, headerGoals: 0, cornerGoals: 0,
      freeKickGoals: 0, corners: 0, crosses: 0, pressTurnovers: 0,
    },
  };

  function recordScorers(goals) {
    for (const goal of goals) {
      const key = `${goal.club}:${goal.name}`;
      const row = cup.scorers.get(key) || { club: goal.club, name: goal.name, goals: 0, style: 0 };
      row.goals += 1;
      row.style += goal.style || 0;
      cup.scorers.set(key, row);
    }
  }

  function applyGroupResult(result) {
    const home = table[result.home];
    const away = table[result.away];
    home.p += 1; away.p += 1;
    home.gf += result.score[0]; home.ga += result.score[1];
    away.gf += result.score[1]; away.ga += result.score[0];
    home.style += result.style[0]; away.style += result.style[1];
    if (result.score[0] > result.score[1]) { home.w += 1; home.pts += 3; away.l += 1; }
    else if (result.score[1] > result.score[0]) { away.w += 1; away.pts += 3; home.l += 1; }
    else { home.d += 1; away.d += 1; home.pts += 1; away.pts += 1; }
    recordScorers(result.goals);
    cup.results.push(result);
  }

  function applyKnockoutResult(result) {
    table[result.home].style += result.style[0];
    table[result.away].style += result.style[1];
    recordScorers(result.goals);
    cup.results.push(result);
  }

  cup.standings = function standings(groupIndex) {
    return [...groups[groupIndex]].sort((a, b) => {
      const ta = table[a];
      const tb = table[b];
      if (tb.pts !== ta.pts) return tb.pts - ta.pts;
      const gdA = ta.gf - ta.ga;
      const gdB = tb.gf - tb.ga;
      if (gdB !== gdA) return gdB - gdA;
      if (tb.gf !== ta.gf) return tb.gf - ta.gf;
      return tb.style - ta.style;
    });
  };

  cup.topScorers = function topScorers(limit = 5) {
    return [...cup.scorers.values()]
      .sort((a, b) => (b.goals - a.goals) || (b.style - a.style))
      .slice(0, limit);
  };

  cup.roundFixtures = function roundFixtures(roundIndex) {
    const withStadiums = (fixtures) => fixtures.map((fixture, i) => ({ ...fixture, stadium: stadiumForFixture(roundIndex, i) }));
    if (roundIndex < 3) {
      const fixtures = [];
      for (let g = 0; g < 4; g += 1) {
        for (const [h, a] of GROUP_FIXTURES[roundIndex]) {
          fixtures.push({ home: groups[g][h], away: groups[g][a], group: g });
        }
      }
      return withStadiums(fixtures);
    }
    if (roundIndex === 3) {
      const a = cup.standings(0); const b = cup.standings(1);
      const c = cup.standings(2); const d = cup.standings(3);
      return withStadiums([
        { home: a[0], away: b[1], quarter: 0 },
        { home: b[0], away: a[1], quarter: 1 },
        { home: c[0], away: d[1], quarter: 2 },
        { home: d[0], away: c[1], quarter: 3 },
      ]);
    }
    if (roundIndex === 4 && cup.quarters.every(Boolean)) {
      return withStadiums([
        { home: cup.quarters[0].winner, away: cup.quarters[1].winner, semi: 0 },
        { home: cup.quarters[2].winner, away: cup.quarters[3].winner, semi: 1 },
      ]);
    }
    if (roundIndex === 5 && cup.semis[0] && cup.semis[1]) {
      return withStadiums([{ home: cup.semis[0].winner, away: cup.semis[1].winner, final: true }]);
    }
    return [];
  };

  cup.playerFixture = function playerFixture() {
    if (cup.finished || !cup.playerAlive) return null;
    const fixtures = cup.roundFixtures(cup.roundIndex);
    return fixtures.find((f) => f.home === PLAYER_CLUB_INDEX || f.away === PLAYER_CLUB_INDEX) || null;
  };

  cup.nextMatchLabel = function nextMatchLabel() {
    const fixture = cup.playerFixture();
    if (!fixture) return '';
    const opponent = fixture.home === PLAYER_CLUB_INDEX ? fixture.away : fixture.home;
    return `${CUP_ROUNDS[cup.roundIndex].name}: ${CLUBS[PLAYER_CLUB_INDEX].name} v ${CLUBS[opponent].name}`;
  };

  function bankSeasonFacts(facts) {
    if (!facts) return;
    const s = cup.season;
    s.topBins += facts.topBinGoals;
    s.firstTime += facts.firstTimeGoals;
    s.counterGoals += facts.counterGoals;
    s.surgeGoals += facts.surgeGoals;
    s.starGoals += facts.starGoals;
    s.oneTwos += facts.oneTwos;
    s.throughBalls += facts.throughBalls;
    s.posts += facts.posts;
    s.lanterns += facts.lanternsLit;
    s.surges += facts.surges;
    s.workedMoveGoals += facts.workedMoveGoals || 0;
    s.curlGoals += facts.curlGoals || 0;
    s.headerGoals += facts.headerGoals || 0;
    s.cornerGoals += facts.cornerGoals || 0;
    s.freeKickGoals += facts.freeKickGoals || 0;
    s.corners += facts.corners || 0;
    s.crosses += facts.crosses || 0;
    s.pressTurnovers += facts.pressTurnovers || 0;
    if (facts.won) s.wins += 1;
    if (facts.won && facts.conceded === 0) s.cleanSheets += 1;
    if (facts.goalsFor > 0) s.weathersScoredSet.add(facts.weatherId);
  }

  // Complete the current round: the player's played result fills
  // their fixture, every other fixture is simulated, and tables,
  // bracket, season totals, medals and the next fixture update.
  cup.completeRound = function completeRound(random, playerResult, facts) {
    if (cup.finished) return cup;
    const roundIndex = cup.roundIndex;
    const round = CUP_ROUNDS[roundIndex];
    const fixtures = cup.roundFixtures(roundIndex);
    let playerWon = false;
    let playerDrew = false;

    for (const fixture of fixtures) {
      const isPlayerFixture = fixture.home === PLAYER_CLUB_INDEX || fixture.away === PLAYER_CLUB_INDEX;
      let result;
      if (isPlayerFixture && playerResult) {
        result = { home: fixture.home, away: fixture.away, stadiumId: fixture.stadium.id, ...playerResult };
      } else {
        result = simulateMatch(random, fixture.home, fixture.away, roundIndex >= 3, fixture.stadium);
      }
      if (roundIndex < 3) applyGroupResult(result);
      else applyKnockoutResult(result);
      if (fixture.quarter !== undefined) cup.quarters[fixture.quarter] = result;
      if (fixture.semi !== undefined) cup.semis[fixture.semi] = result;
      if (fixture.final) {
        cup.final = result;
        cup.champion = result.winner;
      }
      if (isPlayerFixture) {
        playerWon = result.winner === PLAYER_CLUB_INDEX;
        playerDrew = result.winner === null;
        cup.playerStyleTotal += result.home === PLAYER_CLUB_INDEX ? result.style[0] : result.style[1];
      }
    }

    if (playerResult) {
      cup.playerMatchesPlayed += 1;
      bankSeasonFacts(facts);
    }

    if (roundIndex < 3) {
      if (roundIndex === 2) {
        const groupA = cup.standings(0);
        cup.wonGroup = groupA[0] === PLAYER_CLUB_INDEX;
        const qualified = groupA[0] === PLAYER_CLUB_INDEX || groupA[1] === PLAYER_CLUB_INDEX;
        cup.playerAlive = qualified;
        cup.lastConsequence = qualified
          ? `${CLUBS[PLAYER_CLUB_INDEX].name} are through to the quarter-finals.`
          : `${CLUBS[PLAYER_CLUB_INDEX].name} go out in the group stage.`;
        if (!qualified) {
          // Play the knockouts out so the bracket still crowns a
          // champion: each round cascades into the next.
          cup.roundIndex = 3;
          cup.completeRound(random, null, null);
          cup.finished = true;
          return cup;
        }
      } else {
        cup.lastConsequence = playerWon
          ? 'Three points banked. The group table moves.'
          : playerDrew
            ? 'A point apiece. Style points keep the table honest.'
            : 'Beaten this time. The next matchday matters more.';
      }
    } else if (roundIndex === 3) {
      cup.playerAlive = playerWon;
      cup.lastConsequence = playerWon
        ? `${CLUBS[PLAYER_CLUB_INDEX].name} are into the semi-finals!`
        : `${CLUBS[PLAYER_CLUB_INDEX].name} fall at the quarter-final.`;
      if (!playerWon) {
        cup.roundIndex = 4;
        cup.completeRound(random, null, null);
        cup.finished = true;
        return cup;
      }
    } else if (roundIndex === 4) {
      cup.playerAlive = playerWon;
      cup.lastConsequence = playerWon
        ? `${CLUBS[PLAYER_CLUB_INDEX].name} are into the Lantern Cup final!`
        : `${CLUBS[PLAYER_CLUB_INDEX].name} fall at the semi-final.`;
      if (!playerWon) {
        cup.roundIndex = 5;
        cup.completeRound(random, null, null);
        cup.finished = true;
        return cup;
      }
    } else if (roundIndex === 5) {
      cup.finished = true;
      cup.lastConsequence = cup.champion === PLAYER_CLUB_INDEX
        ? `${CLUBS[PLAYER_CLUB_INDEX].name} lift the Lantern Cup!`
        : cup.champion === null
          ? 'The cup final ends level.'
          : `${CLUBS[cup.champion].name} lift the Lantern Cup.`;
    }

    if (playerResult && facts) {
      const top = cup.topScorers(1)[0];
      const topStyle = Math.max(...table.map((row) => row.style));
      const context = {
        isCup: true,
        roundId: round.id,
        wonGroup: cup.wonGroup,
        reachedQuarter: roundIndex >= 3 || (roundIndex === 2 && cup.playerAlive),
        reachedSemi: roundIndex >= 4 || (roundIndex === 3 && playerWon),
        reachedFinal: roundIndex === 5 || (roundIndex === 4 && playerWon),
        wonCup: cup.champion === PLAYER_CLUB_INDEX,
        seasonStylePoints: cup.playerStyleTotal,
        matchesPlayed: cup.playerMatchesPlayed,
        playerClubTopScorer: Boolean(top && top.club === PLAYER_CLUB_INDEX),
        topStyle: table[PLAYER_CLUB_INDEX].style >= topStyle,
        season: { ...cup.season, weathersScored: cup.season.weathersScoredSet.size },
      };
      cup.newMedals = medalsForMatch(facts, context, cup.medals);
      for (const id of cup.newMedals) cup.medals.add(id);
    } else {
      cup.newMedals = [];
    }

    if (!cup.finished) cup.roundIndex = roundIndex + 1;
    return cup;
  };

  return cup;
}

// Build a played match's result in the shape the cup records,
// from the world state at full-time.
export function resultFromWorld(world, fixture) {
  const state = world.state;
  const goals = state.scorers.map((goal) => ({
    club: goal.team === 0 ? fixture.home : fixture.away,
    name: goal.name,
    number: goal.number,
    minute: goal.minute,
    label: goal.label,
    style: goal.styleTotal || 0,
  }));
  return {
    score: [...state.score],
    style: [state.style[0].total, state.style[1].total],
    goals,
    golden: state.winReason === 'golden-goal',
    winner: state.winner === null ? null : state.winner === 0 ? fixture.home : fixture.away,
  };
}
