// The sixteen clubs of the Lantern Street League. Each carries
// its own festival kit and pattern, a home formation, attack and
// defence ratings the season simulators use, and a seven-player
// squad: five starters and two impact subs, 112 named players in
// all, every one with a rating, a face and a shirt number. One
// player per club is its star, with a trait from stars.js that
// pays real style points. Lantern Row is the player's club.

import { STARS } from './stars.js';

export const HAIR_STYLES = ['crop', 'mohawk', 'bun', 'bald', 'curls'];

const CLUB_DEFS = [
  { name: 'Lantern Row', short: 'LRO', shirt: '#e8483f', trim: '#ffd94d', shorts: '#ffffff', keeperShirt: '#f2b134', pattern: 'solid', formationIndex: 0, attack: 76, defence: 73, starName: 'A. Mensah', starId: 'binsmith' },
  { name: 'Paper Crane FC', short: 'PCR', shirt: '#f2ead8', trim: '#2456c8', shorts: '#2456c8', keeperShirt: '#e8483f', pattern: 'sash', formationIndex: 3, attack: 74, defence: 72, starName: 'Y. Tanaka', starId: 'first-touch' },
  { name: 'Marigold Market', short: 'MMK', shirt: '#f2b134', trim: '#0e8a8a', shorts: '#0e8a8a', keeperShirt: '#7b2d8b', pattern: 'hoops', formationIndex: 1, attack: 73, defence: 71, starName: 'K. Boateng', starId: 'counter-king' },
  { name: 'Kite & String', short: 'KST', shirt: '#5aa9e6', trim: '#ffffff', shorts: '#ffffff', keeperShirt: '#f07d18', pattern: 'stripes', formationIndex: 5, attack: 72, defence: 70, starName: 'L. Haddad', starId: 'post-poet' },
  { name: 'Velvet Drum', short: 'VDR', shirt: '#7b2d8b', trim: '#ffd94d', shorts: '#1c1c22', keeperShirt: '#2fae6e', pattern: 'halves', formationIndex: 4, attack: 75, defence: 70, starName: 'N. Diallo', starId: 'surge-lighter' },
  { name: 'Riverlight Rovers', short: 'RLR', shirt: '#0e8a8a', trim: '#f7e8c9', shorts: '#083f3f', keeperShirt: '#e8483f', pattern: 'solid', formationIndex: 0, attack: 73, defence: 72, starName: 'S. Onyema', starId: 'wrong-way' },
  { name: 'Tamarind Town', short: 'TAM', shirt: '#8a5a2b', trim: '#f07d18', shorts: '#f2ead8', keeperShirt: '#2456c8', pattern: 'checks', formationIndex: 2, attack: 70, defence: 74, starName: 'Z. Ahmed', starId: 'rain-dancer' },
  { name: 'Festival Foxes', short: 'FFX', shirt: '#f07d18', trim: '#ffffff', shorts: '#1c1c22', keeperShirt: '#0e8a8a', pattern: 'stripes', formationIndex: 5, attack: 74, defence: 69, starName: 'F. Osei', starId: 'golden-hour' },
  { name: 'Mooncake Athletic', short: 'MCK', shirt: '#c98d4e', trim: '#8a2432', shorts: '#8a2432', keeperShirt: '#f2f2f2', pattern: 'hoops', formationIndex: 1, attack: 71, defence: 71, starName: 'M. Kovac', starId: 'one-two' },
  { name: 'Bunting United', short: 'BUN', shirt: '#2fae6e', trim: '#ffd94d', shorts: '#ffffff', keeperShirt: '#e8483f', pattern: 'checks', formationIndex: 3, attack: 72, defence: 71, starName: 'J. Alvarez', starId: 'through-ball' },
  { name: 'Copper Bell', short: 'CBL', shirt: '#b87333', trim: '#f7e8c9', shorts: '#3a2415', keeperShirt: '#2456c8', pattern: 'solid', formationIndex: 2, attack: 69, defence: 75, starName: 'D. Kruger', starId: 'placed' },
  { name: 'Night Market', short: 'NMT', shirt: '#c22f6e', trim: '#0e8a8a', shorts: '#14264d', keeperShirt: '#f2b134', pattern: 'sash', formationIndex: 4, attack: 75, defence: 69, starName: 'E. Rossi', starId: 'closer' },
  { name: 'Saffron Street', short: 'SAF', shirt: '#e8a33d', trim: '#c22f1d', shorts: '#ffffff', keeperShirt: '#1d9e57', pattern: 'stripes', formationIndex: 0, attack: 73, defence: 70, starName: 'R. Mensah', starId: 'opener' },
  { name: 'Willow Lanterns', short: 'WIL', shirt: '#1d9e57', trim: '#f7e8c9', shorts: '#083f3f', keeperShirt: '#f07d18', pattern: 'halves', formationIndex: 1, attack: 70, defence: 72, starName: 'H. Lindqvist', starId: 'equaliser' },
  { name: 'Firefly Field', short: 'FFF', shirt: '#8bc34a', trim: '#14264d', shorts: '#14264d', keeperShirt: '#c22f6e', pattern: 'checks', formationIndex: 5, attack: 72, defence: 70, starName: 'B. Osei', starId: 'hat-trick' },
  { name: 'Parade Ground', short: 'PRG', shirt: '#f2f2f2', trim: '#e8483f', shorts: '#e8483f', keeperShirt: '#7b2d8b', pattern: 'sash', formationIndex: 3, attack: 74, defence: 71, starName: 'O. Bakker', starId: 'festival' },
];

const SURNAMES = ['Okafor', 'Novak', 'Silva', 'Petrov', 'Wright', 'Adeyemi', 'Doyle', 'Horvat', 'Popov', 'Clarke', 'Moreau', 'Vidal', 'Byrne', 'Ndiaye', 'Larsen', 'Costa', 'Lindberg', 'Asante', 'Fischer', 'Romano', 'Kane', 'Diallo', 'Mensah', 'Osei', 'Boateng', 'Haddad', 'Tanaka', 'Kovac', 'Rossi', 'Bakker', 'Ahmed', 'Santos', 'Kruger', 'Lindqvist', 'Alvarez', 'Onyema', 'Mensa', 'Adeola', 'Berg', 'Costa', 'Dube', 'Eriksen', 'Farrell', 'Gomes', 'Haugen', 'Iversen', 'Johansson', 'Keller', 'Lombardi', 'Marino', 'Nilsen', 'Osei', 'Pereira', 'Quinn', 'Riva', 'Sorensen', 'Tomas', 'Ueda', 'Varga', 'Weber', 'Yamada', 'Zielinski'];
const INITIALS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const SLOT_NUMBERS = [1, 4, 7, 10, 9, 12, 14];
const SLOT_ROLES = ['Keeper', 'Fix', 'Wing', 'Playmaker', 'Pivot', 'Impact Sub', 'Festival Sub'];

function hash01(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

// Squads are dealt deterministically from the name pools so the
// same 112 players, faces and ratings appear in every match,
// every screenshot and every headless run. The star always wears
// the pivot shirt (slot 4); the two subs join the season
// simulators' scorer pool.
function buildSquads() {
  const taken = new Set(CLUB_DEFS.map((club) => club.starName));
  let counter = 0;
  return CLUB_DEFS.map((def, clubIndex) => {
    const players = [];
    for (let slot = 0; slot < 7; slot += 1) {
      const isStar = slot === 4;
      let name = def.starName;
      if (!isStar) {
        let surnameAt = (counter * 13 + clubIndex * 7) % SURNAMES.length;
        name = `${INITIALS[(counter * 7 + slot) % 26]}. ${SURNAMES[surnameAt]}`;
        while (taken.has(name)) {
          surnameAt = (surnameAt + 1) % SURNAMES.length;
          name = `${INITIALS[(counter * 7 + slot) % 26]}. ${SURNAMES[surnameAt]}`;
        }
        taken.add(name);
        counter += 1;
      }
      const base = slot === 0 ? def.defence : def.attack;
      const ovr = isStar ? 88 + Math.floor(hash01(clubIndex * 31 + 7) * 6) : Math.round(base - 4 + hash01(clubIndex * 97 + slot * 13) * 10);
      players.push({
        name,
        number: SLOT_NUMBERS[slot],
        role: SLOT_ROLES[slot],
        ovr,
        skin: Math.floor(hash01(clubIndex * 57 + slot * 3) * 5),
        hair: Math.floor(hash01(clubIndex * 71 + slot * 5) * 5),
        starId: isStar ? def.starId : null,
      });
    }
    return { ...def, players, star: players[4] };
  });
}

export const CLUBS = buildSquads();

// The player's club is always index 0; the cup draw places it in
// Group A and the league fixture list opens at home.
export const PLAYER_CLUB_INDEX = 0;

export function clubByShort(short) {
  return CLUBS.find((club) => club.short === short) || CLUBS[0];
}

export function totalNamedPlayers() {
  return CLUBS.reduce((sum, club) => sum + club.players.length, 0);
}

export function starOf(clubIndex) {
  return CLUBS[clubIndex].star;
}

export function starTraitOf(clubIndex) {
  return STARS.find((star) => star.id === CLUBS[clubIndex].starId) || null;
}
