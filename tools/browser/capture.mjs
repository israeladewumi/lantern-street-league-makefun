// Screenshot capture: real headless Chromium renders of game/index.html.
// Usage: node capture.mjs <output-dir> [seed]
// Each scene waits for window.__shotReady (the page raises it after
// the staged scene has painted twice), then captures the 1280x720
// viewport. Every scene stages real play from the seed: the cover
// catches a curled top-bin shot in flight in the cup final with
// the keeper diving, the goal scene catches the celebration and
// the itemised style banner, the hub shows four group tables,
// the bracket and the 84-medal wall on final eve, and the trophy
// shot closes the final with the winners celebrating.

import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const outDir = process.argv[2];
const seed = process.argv[3] || '11';
if (!outDir) {
  console.error('usage: node capture.mjs <output-dir> [seed]');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const scenes = [
  ['1-cover-final.jpg', 'cover'],
  ['2-goal-final.jpg', 'goal'],
  ['3-cup-hub.jpg', 'cuphub'],
  ['4-trophy-final.jpg', 'finalfulltime'],
];

const executablePath = process.env.CHROMIUM_PATH || '/opt/meta-chromium/chrome';
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--disable-gpu', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (err) => console.error(`pageerror: ${err.message}`));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.error(`console: ${msg.text()}`);
});

for (const [file, scene] of scenes) {
  const started = Date.now();
  await page.goto(`http://127.0.0.1:8123/?shot=${scene}&seed=${seed}`, { waitUntil: 'load', timeout: 240000 });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 180000 });
  const state = await page.evaluate(() => {
    const s = window.__world.state;
    const cup = window.__cup;
    const so = window.__shootout;
    return {
      phase: s.phase,
      round: s.matchLabel,
      clock: Math.round(s.clock * 10) / 10,
      score: s.score.join('-'),
      style: `${s.style[0].total}-${s.style[1].total}`,
      lanterns: s.lanterns.join('-'),
      weather: s.weather.id,
      charge: s.charge.active ? Math.round(s.charge.value * 100) / 100 : null,
      zone: s.charge.zone ? s.charge.zone.label : null,
      carrier: s.ball && s.ball.owner ? `${s.ball.owner.name} star=${s.ball.owner.starId}` : null,
      stats: `shots ${s.stats[0].shots}-${s.stats[1].shots} passes ${s.stats[0].passes}-${s.stats[1].passes}`,
      cup: cup ? `round ${cup.roundIndex} medals ${cup.medals.size} champion ${cup.champion}` : null,
      shootout: so ? `pens ${so.state.scored.join('-')} taken ${so.state.taken.join('-')} turn ${so.state.turn} phase ${so.state.phase} style ${so.state.style.join('-')}` : null,
    };
  });
  await page.screenshot({ path: join(outDir, file), type: 'jpeg', quality: 85 });
  console.log(`captured ${file} in ${Date.now() - started}ms ${JSON.stringify(state)}`);
}

await browser.close();
console.log('CAPTURE DONE');
