// The eight lantern stadiums: each pairs a home ground with its
// signature festival weather, a paper palette for the sky and
// stands, and the banner the home crowd hangs. The cup and the
// league rotate fixtures through all eight, so a season is played
// under every sky the festival owns.

export const STADIUMS = [
  { id: 'paper-crane', name: 'Paper Crane Arena', weatherId: 'clear', skyTop: '#f7e8c9', skyBottom: '#f2c98a', lantern: '#e8483f', banner: 'TOP BINS x3' },
  { id: 'lantern-row', name: 'Lantern Row Bowl', weatherId: 'rain', skyTop: '#cfd8c8', skyBottom: '#9db3a4', lantern: '#f2b134', banner: 'MISS = COUNTER' },
  { id: 'marigold', name: 'Marigold Ground', weatherId: 'golden', skyTop: '#f9d976', skyBottom: '#f08a3c', lantern: '#e8483f', banner: 'LIGHT THE LANTERNS' },
  { id: 'riverlight', name: 'Riverlight Park', weatherId: 'breeze', skyTop: '#cfe8dd', skyBottom: '#8fc7b0', lantern: '#0e8a8a', banner: 'RIDE THE BREEZE' },
  { id: 'tamarind', name: 'Tamarind Court', weatherId: 'snow', skyTop: '#eef2f0', skyBottom: '#cfdcd6', lantern: '#7b2d8b', banner: 'PAPER SNOW FINAL' },
  { id: 'festival-green', name: 'Festival Green', weatherId: 'starlight', skyTop: '#2c4a6b', skyBottom: '#5a7a9e', lantern: '#ffd94d', banner: 'STARLIGHT SURGE' },
  { id: 'copper-bell', name: 'Copper Bell Dome', weatherId: 'mist', skyTop: '#e8dcc3', skyBottom: '#c9b48a', lantern: '#b87333', banner: 'RING THE BELL' },
  { id: 'parade', name: 'Parade Stadium', weatherId: 'downpour', skyTop: '#b9c4c9', skyBottom: '#7d929e', lantern: '#e8483f', banner: 'DOWNPOUR DERBY' },
];

export function stadiumById(id) {
  return STADIUMS.find((stadium) => stadium.id === id) || STADIUMS[0];
}

// Fixtures rotate through the grounds in order, so every round of
// the cup and the league is staged under a different sky.
export function stadiumForFixture(roundIndex, fixtureIndex) {
  return STADIUMS[(roundIndex * 3 + fixtureIndex) % STADIUMS.length];
}
