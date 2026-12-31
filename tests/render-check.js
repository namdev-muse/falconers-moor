// The Falconer's Moor v0.2.0 — headless render check.
// Menu, flight I solver-line win by keyboard, hover-escape fail,
// flight III deep link, portrait and wide screenshots, settings,
// sealed chips, denials, pause, restart guard, no page errors.
import path from 'node:path';
import { launchGame, makeChecker, GAME_DIR } from './browser-harness.js';

const shots = path.join(GAME_DIR, 'docs', 'screenshots');
const { check, summary } = makeChecker('render-check');
const game = await launchGame({ width: 1600, height: 900 });
const { page } = game;
try {
  await game.goto('');
  check('hook version 0.2.0', await page.evaluate(() => window.__falcon.version) === '0.2.0');
  check('menu mode at boot', await page.evaluate(() => window.__falcon.mode()) === 'menu');
  const menuText = await page.evaluate(() => document.getElementById('menu').innerText);
  check('menu title', menuText.includes("Falconer's Moor"));
  check('menu lists flight I open', menuText.includes('First Flight'));
  check('menu lists flight III open', menuText.includes('The Long Moor'));
  check('menu has 6 open + 6 sealed entries', await page.evaluate(() =>
    document.querySelectorAll('#flight-list .flight-entry:not(.sealed)').length === 6 &&
    document.querySelectorAll('#flight-list .flight-entry.sealed').length === 6));
  check('menu lists flight VI open', menuText.includes('The Lure on the Glove'));
  check('menu sealed system chips',
    menuText.includes('Thermals — wakes in flight VII') &&
    menuText.includes('Moor wind — wakes in flight VIII') &&
    menuText.includes('The lure — wakes in flight IX'));
  const settings = await page.evaluate(() => window.__falcon.settings());
  check('settings present', typeof settings.shake === 'boolean' &&
    typeof settings.flash === 'boolean' && typeof settings.volume === 'number',
    JSON.stringify(settings));
  check('settings controls in DOM', await page.evaluate(() =>
    !!document.getElementById('set-shake') && !!document.getElementById('set-flash') &&
    !!document.getElementById('set-volume')));
  await page.waitForTimeout(700);
  await game.shot(path.join(shots, 'menu.png'));

  // Flight I: denial first (west, then south into gorse), restart,
  // then the solver line south x5, east to a par catch.
  await page.evaluate(() => window.__falcon.startLevel(1));
  await page.waitForTimeout(500);
  let state = await page.evaluate(() => window.__falcon.state());
  check('flight I flying', state.level === 1 && state.status === 'flying');
  check('flight I par 6 budget 10', state.par === 6 && state.budget === 10, JSON.stringify(state));
  check('flight I hare 12 bounds from burrow', state.hareHome === 12, state.hareHome);
  await game.shot(path.join(shots, 'flight1.png'));
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(450);
  state = await page.evaluate(() => window.__falcon.state());
  check('stoop west spends a turn', state.turns === 1 && state.falcon.join() === '1,1');
  await page.keyboard.press('ArrowDown'); // gorse at (1,2)
  await page.waitForTimeout(250);
  state = await page.evaluate(() => window.__falcon.state());
  check('gorse denial free', state.turns === 1);
  check('gorse denial named', await page.evaluate(() =>
    document.getElementById('readout').textContent.includes('Gorse')));
  // restart guard: single Shift+R arms only
  await page.keyboard.press('Shift+R');
  await page.waitForTimeout(200);
  state = await page.evaluate(() => window.__falcon.state());
  check('single Shift+R arms only', state.turns === 1);
  await page.keyboard.press('Shift+R');
  await page.waitForTimeout(400);
  state = await page.evaluate(() => window.__falcon.state());
  check('second Shift+R flies again', state.turns === 0 && state.status === 'flying');

  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(430);
    if (i === 2) await game.shot(path.join(shots, 'mid.png'));
  }
  state = await page.evaluate(() => window.__falcon.state());
  check('hare frozen or shy under pressure',
    state.lastHareKind === 'freeze' || state.lastHareKind === 'shy', state.lastHareKind);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(900);
  state = await page.evaluate(() => window.__falcon.state());
  check('flight I caught at par', state.status === 'caught' && state.turns === 6,
    JSON.stringify(state));
  check('end card shown with S stamp', await page.evaluate(() =>
    !document.getElementById('endcard').hidden &&
    document.getElementById('end-stamp').textContent === 'S'));
  await game.shot(path.join(shots, 'win.png'));

  // Fail state: hover forever, she escapes (or budget spent)
  await page.evaluate(() => window.__falcon.startLevel(1));
  await page.waitForTimeout(400);
  for (let i = 0; i < 12; i++) {
    const s = await page.evaluate(() => window.__falcon.state());
    if (s.status !== 'flying') break;
    await page.keyboard.press(' ');
    await page.waitForTimeout(380);
  }
  state = await page.evaluate(() => window.__falcon.state());
  check('hovering forever fails', state.status === 'escaped' || state.status === 'spent',
    state.status);
  await page.waitForTimeout(800);
  await game.shot(path.join(shots, 'fail.png'));

  // Pause + deep link flight III
  await game.goto('?level=3');
  await page.waitForTimeout(500);
  state = await page.evaluate(() => window.__falcon.state());
  check('deep link level=3 par 8', state.level === 3 && state.par === 8, JSON.stringify(state));
  await page.keyboard.press('p');
  await page.waitForTimeout(200);
  check('P pauses', await page.evaluate(() => window.__falcon.mode()) === 'paused');
  await page.keyboard.press('p');
  await page.waitForTimeout(200);
  check('P resumes', await page.evaluate(() => window.__falcon.mode()) === 'flying');
  await game.shot(path.join(shots, 'flight3.png'));

  // M2 signs: IV thermal, V wind, VI lure — named in chips, inert
  await game.goto('?level=4');
  await page.waitForTimeout(500);
  state = await page.evaluate(() => window.__falcon.state());
  check('deep link level=4 thermal sign par 7',
    state.level === 4 && state.par === 7 && state.sign === 'thermal', JSON.stringify(state));
  check('flight IV chip names the thermal sign', await page.evaluate(() =>
    document.getElementById('chip-thermals').textContent.includes('Thermal shimmer') &&
    document.getElementById('chip-thermals').className.includes('sign')));
  await game.shot(path.join(shots, 'flight4.png'));
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowLeft']) {
    await page.keyboard.press(k);
    await page.waitForTimeout(430);
  }
  state = await page.evaluate(() => window.__falcon.state());
  check('flight IV caught at par 7 by keyboard',
    state.status === 'caught' && state.turns === 7, JSON.stringify(state));

  await game.goto('?level=5');
  await page.waitForTimeout(500);
  state = await page.evaluate(() => window.__falcon.state());
  check('deep link level=5 wind sign par 10',
    state.level === 5 && state.par === 10 && state.sign === 'wind', JSON.stringify(state));
  check('flight V chip names the wind sign', await page.evaluate(() =>
    document.getElementById('chip-wind').textContent.includes('Moor wind bending')));
  await game.shot(path.join(shots, 'flight5.png'));

  await game.goto('?level=6');
  await page.waitForTimeout(500);
  state = await page.evaluate(() => window.__falcon.state());
  check('deep link level=6 lure sign par 8',
    state.level === 6 && state.par === 8 && state.sign === 'lure', JSON.stringify(state));
  check('flight VI chip names the lure sign', await page.evaluate(() =>
    document.getElementById('chip-lure').textContent.includes('lure rests on the glove')));
  await game.shot(path.join(shots, 'flight6.png'));

  // Portrait + wide (flight VI, hardest new board)
  await page.setViewportSize({ width: 720, height: 1280 });
  await page.waitForTimeout(600);
  await game.shot(path.join(shots, 'portrait.png'));
  await page.setViewportSize({ width: 2560, height: 1080 });
  await page.waitForTimeout(600);
  await game.shot(path.join(shots, 'wide.png'));
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(500);
  await game.shot(path.join(shots, 'flight3-1280.png'));

  check('no page errors', game.errors.length === 0, game.errors.join(' | '));
} finally {
  await game.close();
}
summary();
