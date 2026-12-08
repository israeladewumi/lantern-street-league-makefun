// The Street League: all sixteen clubs in one table, fifteen
// rounds of fixtures dealt by the circle method so every club
// meets every other once. The player's fixture each round is
// played for real; the other seven are simulated with the cup's
// pricing, lanterns and weather. Level points break on goal
// difference, then goals, then style: flair is worth places
// here too, all season long.

import { CLUBS, PLAYER_CLUB_INDEX } from './clubs.js';
import { simulateMatch } from './cup.js';
import { medalsForMatch } from './medals.js';
import { stadiumForFixture } from './stadiums.js';

export const LEAGUE_ROUNDS = 15;

// Circle method: fix club 0, rotate the rest. Fifteen rounds,
// eight fixtures each, every pairing exactly once.
export function leagueFixtures() {
  const ring = CLUBS.map((_, i) => i).slice(1);
  const rounds = [];
  for (let round = 0; round < LEAGUE_ROUNDS; round += 1) {
    const order = [0, ...ring];
    const fixtures = [];
    for (let i = 0; i < 8; i += 1) {
      const a = order[i];
      const b = order[15 - i];
      fixtures.push(round % 2 === 0 ? { home: a, away: b } : { home: b, away: a });
    }
    rounds.push(fixtures);
    ring.unshift(ring.pop());
  }
  return rounds;
}

export function createLeague(random) {
  const schedule = leagueFixtures();
  const table = CLUBS.map(() => ({ p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, style: 0 }));
  const league = {
    schedule,
    table,
    roundIndex: 0,
    results: [],
    scorers: new Map(),
    medals: new Set(),
    playerMatchesPlayed: 0,
    playerStyleTotal: 0,
    champion: null,
    finished: false,
    lastConsequence: '',
    newMedals: [],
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
      const row = league.scorers.get(key) || { club: goal.club, name: goal.name, goals: 0, style: 0 };
      row.goals += 1;
      row.style += goal.style || 0;
      league.scorers.set(key, row);
    }
  }

  league.standings = function standings() {
    return CLUBS.map((_, i) => i).sort((a, b) => {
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

  league.topScorers = function topScorers(limit = 5) {
    return [...league.scorers.values()]
      .sort((a, b) => (b.goals - a.goals) || (b.style - a.style))
      .slice(0, limit);
  };

  league.roundFixtures = function roundFixtures(roundIndex) {
    return schedule[roundIndex].map((fixture, i) => ({ ...fixture, stadium: stadiumForFixture(roundIndex, i) }));
  };

  league.playerFixture = function playerFixture() {
    if (league.finished) return null;
    return league.roundFixtures(league.roundIndex)
      .find((f) => f.home === PLAYER_CLUB_INDEX || f.away === PLAYER_CLUB_INDEX) || null;
  };

  league.nextMatchLabel = function nextMatchLabel() {
    const fixture = league.playerFixture();
    if (!fixture) return '';
    const opponent = fixture.home === PLAYER_CLUB_INDEX ? fixture.away : fixture.home;
    return `LEAGUE ROUND ${league.roundIndex + 1}: ${CLUBS[PLAYER_CLUB_INDEX].name} v ${CLUBS[opponent].name}`;
  };

  league.completeRound = function completeRound(random, playerResult, facts) {
    const roundIndex = league.roundIndex;
    let playerWon = false;
    let playerDrew = false;
    for (const fixture of league.roundFixtures(roundIndex)) {
      const isPlayerFixture = fixture.home === PLAYER_CLUB_INDEX || fixture.away === PLAYER_CLUB_INDEX;
      const result = isPlayerFixture && playerResult
        ? { home: fixture.home, away: fixture.away, stadiumId: fixture.stadium.id, ...playerResult }
        : simulateMatch(random, fixture.home, fixture.away, false, fixture.stadium);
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
      league.results.push(result);
      if (isPlayerFixture) {
        playerWon = result.winner === PLAYER_CLUB_INDEX;
        playerDrew = result.winner === null;
        league.playerStyleTotal += result.home === PLAYER_CLUB_INDEX ? result.style[0] : result.style[1];
      }
    }
    if (playerResult) {
      league.playerMatchesPlayed += 1;
      if (facts) {
        const s = league.season;
        s.topBins += facts.topBinGoals; s.firstTime += facts.firstTimeGoals;
        s.counterGoals += facts.counterGoals; s.surgeGoals += facts.surgeGoals;
        s.starGoals += facts.starGoals; s.oneTwos += facts.oneTwos;
        s.throughBalls += facts.throughBalls; s.posts += facts.posts;
        s.lanterns += facts.lanternsLit; s.surges += facts.surges;
        s.workedMoveGoals += facts.workedMoveGoals || 0; s.curlGoals += facts.curlGoals || 0;
        s.headerGoals += facts.headerGoals || 0; s.cornerGoals += facts.cornerGoals || 0;
        s.freeKickGoals += facts.freeKickGoals || 0; s.corners += facts.corners || 0;
        s.crosses += facts.crosses || 0; s.pressTurnovers += facts.pressTurnovers || 0;
        if (facts.won) s.wins += 1;
        if (facts.won && facts.conceded === 0) s.cleanSheets += 1;
        if (facts.goalsFor > 0) s.weathersScoredSet.add(facts.weatherId);
      }
    }
    const position = league.standings().indexOf(PLAYER_CLUB_INDEX) + 1;
    if (roundIndex === LEAGUE_ROUNDS - 1) {
      league.finished = true;
      league.champion = league.standings()[0];
      league.lastConsequence = league.champion === PLAYER_CLUB_INDEX
        ? `${CLUBS[PLAYER_CLUB_INDEX].name} are Street League champions!`
        : `${CLUBS[league.champion].name} take the Street League title. ${CLUBS[PLAYER_CLUB_INDEX].name} finish ${position}${position === 2 ? 'nd' : position === 3 ? 'rd' : 'th'}.`;
    } else {
      league.lastConsequence = playerWon
        ? `Three points. ${CLUBS[PLAYER_CLUB_INDEX].name} sit ${position}${position === 1 ? 'st' : position === 2 ? 'nd' : position === 3 ? 'rd' : 'th'} of 16.`
        : playerDrew
          ? `A point apiece. ${CLUBS[PLAYER_CLUB_INDEX].name} sit ${position}th of 16.`
          : `Beaten. ${CLUBS[PLAYER_CLUB_INDEX].name} sit ${position}th of 16.`;
      league.roundIndex = roundIndex + 1;
    }
    if (playerResult && facts) {
      const top = league.topScorers(1)[0];
      league.newMedals = medalsForMatch(facts, {
        isCup: false,
        roundId: 'league',
        wonGroup: false,
        reachedQuarter: false,
        reachedSemi: false,
        reachedFinal: false,
        wonCup: false,
        seasonStylePoints: league.playerStyleTotal,
        matchesPlayed: league.playerMatchesPlayed,
        playerClubTopScorer: Boolean(top && top.club === PLAYER_CLUB_INDEX),
        topStyle: false,
        season: { ...league.season, weathersScored: league.season.weathersScoredSet.size },
      }, league.medals);
      for (const id of league.newMedals) league.medals.add(id);
    } else {
      league.newMedals = [];
    }
    return league;
  };

  return league;
}
