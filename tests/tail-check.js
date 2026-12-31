// The Falconer's Moor v0.2.0 — tail check: shipped files,
// version strings, identity.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}

for (const f of ['index.html', 'style.css', 'game.js', 'physics.js', 'package.json',
  'README.md', 'LICENSE', 'favicon.svg', 'docs/DEVLOG.md',
  'tests/smoke.js', 'tests/bot.js', 'tests/tail-check.js',
  'tests/render-check.js', 'tests/browser-harness.js']) {
  check('ships ' + f, fs.existsSync(path.join(root, f)));
}
const pkg = JSON.parse(read('package.json'));
check('package name falconers-moor', pkg.name === 'falconers-moor');
check('package version 0.2.0', pkg.version === '0.2.0', pkg.version);
const index = read('index.html');
check('style cache-bust 0.2.0', index.includes('style.css?v=0.2.0'));
check('game cache-bust 0.2.0', index.includes('game.js?v=0.2.0'));
check('title present', index.includes("The Falconer's Moor"));
check('journal HUD shipped', index.includes('id="journal"') && index.includes('id="readout"'));
check('sealed system chips shipped',
  index.includes('Thermals — wakes in flight VII') &&
  index.includes('Moor wind — wakes in flight VIII') &&
  index.includes('The lure — wakes in flight IX'));
check('settings wired in markup',
  index.includes('id="set-shake"') && index.includes('id="set-flash"') &&
  index.includes('id="set-volume"'));
const game = read('game.js');
check('game.js header version 0.2.0', game.includes("Falconer's Moor v0.2.0"));
check('physics import cache-bust 0.2.0', game.includes('physics.js?v=0.2.0'));
check('test hook window.__falcon', game.includes('window.__falcon'));
check('deep links supported', game.includes("params.get('level')"));
check('DPR capped at 1.75', game.includes('Math.min(1.75'));
check('authored falcon + hare shipped',
  game.includes('drawFalcon') && game.includes('drawHare') && game.includes('drawGorse'));
check('M2 sign drawing shipped', game.includes('drawSigns') && game.includes('thermal · inert') && game.includes('moor wind · inert') && game.includes('lure · inert'));
check('no neon identity', !/neon/i.test(game + index));
check('no bonsai leftovers', !/bonsai/i.test(game + index));
const physics = read('physics.js');
check('physics header version 0.2.0', physics.includes("Falconer's Moor v0.2.0"));
check('physics VERSION 0.2.0', physics.includes("VERSION = '0.2.0'"));
check('sim has no DOM', !/document|window/.test(physics));
check('sim has no Math.random', !physics.includes('Math.random'));
check('depth systems sealed in sim',
  physics.includes('sealed: true') && physics.includes('lureAnswer'));
const readme = read('README.md');
check('README play link', readme.includes('https://namdev-muse.github.io/falconers-moor/'));
check('README lists flights', readme.includes('First Flight') && readme.includes('The Long Moor') && readme.includes('The Lure on the Glove'));
check('README controls', readme.includes('Space') && readme.includes('Shift+R'));

console.log(`\ntail-check: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
