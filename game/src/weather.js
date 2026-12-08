// Festival weather: eight conditions that change how the ball and
// the keepers behave, always for both teams alike, so a wet night
// is harder football but never an unfair one. The wind flips at
// half-time with the ends. Hard-weather goals pay a flair bonus:
// the crowd prices a top bin in a downpour above one on a calm
// night, and the goal banner says so.

export const WEATHERS = [
  { id: 'clear', name: 'Clear Festival Night', retention: 0.55, shotError: 0, speedMult: 1, wind: 0, keeperDelta: 0, hard: false },
  { id: 'rain', name: 'Lantern Rain', retention: 0.68, shotError: 0.012, speedMult: 0.98, wind: 0, keeperDelta: 0, hard: true },
  { id: 'golden', name: 'Golden Hour Glow', retention: 0.55, shotError: 0.004, speedMult: 1, wind: 0, keeperDelta: -0.04, hard: false },
  { id: 'breeze', name: 'River Breeze', retention: 0.57, shotError: 0.006, speedMult: 1, wind: 22, keeperDelta: 0, hard: true },
  { id: 'snow', name: 'Paper Snow', retention: 0.42, shotError: 0.010, speedMult: 0.97, wind: 0, keeperDelta: 0, hard: true },
  { id: 'starlight', name: 'Starlight Clear', retention: 0.55, shotError: 0, speedMult: 1, wind: 0, keeperDelta: 0.02, hard: false },
  { id: 'mist', name: 'Marigold Mist', retention: 0.56, shotError: 0.008, speedMult: 0.99, wind: 0, keeperDelta: -0.06, hard: true },
  { id: 'downpour', name: 'Festival Downpour', retention: 0.72, shotError: 0.020, speedMult: 0.96, wind: 8, keeperDelta: -0.02, hard: true },
];

export function weatherById(id) {
  return WEATHERS.find((weather) => weather.id === id) || WEATHERS[0];
}

// The wind on the ball this half: it blows one way before the
// break and the other after it, so neither team owns it.
export function windForHalf(weather, half) {
  return half === 1 ? weather.wind : -weather.wind;
}

export const HARD_WEATHER_STYLE_PCT = 0.10;
