// The Falconer's Moor v0.5.0 — Canvas 2D moor scene.
// Dawn over heather and bracken: a top-down moor with gorse
// clumps, a burrow mound, an authored falcon and hare, drifting
// mist and a field-journal HUD. Sim lives in physics.js.
import {
  VERSION, LEVELS, SYSTEMS, DIRS, newFlight, applyMove, rankFor,
  burrowDistances, isGorse, manhattan, activeSystems,
} from './physics.js?v=0.5.0';

const canvas = document.getElementById('moor');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

// ---------- settings / persistence ----------
const settings = { shake: true, flash: true, volume: 0.7, muted: false };
try {
  const saved = JSON.parse(localStorage.getItem('falconers-moor-settings') || '{}');
  Object.assign(settings, saved);
} catch { /* fresh journal */ }
let best = {};
try { best = JSON.parse(localStorage.getItem('falconers-moor-best') || '{}'); } catch { best = {}; }
function persist() {
  try {
    localStorage.setItem('falconers-moor-settings', JSON.stringify(settings));
    localStorage.setItem('falconers-moor-best', JSON.stringify(best));
  } catch { /* private mode */ }
}

// ---------- audio (WebAudio, all synthesized) ----------
let audio = null;
function ensureAudio() {
  if (audio) { if (audio.state === 'suspended') audio.resume(); return; }
  try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio = null; }
}
function tone(freq, dur, type = 'sine', gain = 0.16, slide = 0) {
  if (!audio || settings.muted) return;
  const t = audio.currentTime;
  const osc = audio.createOscillator(), g = audio.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain * settings.volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(audio.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.12, freq = 900) {
  if (!audio || settings.muted) return;
  const t = audio.currentTime;
  const len = Math.max(1, (audio.sampleRate * dur) | 0);
  const buf = audio.createBuffer(1, len, audio.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audio.createBufferSource(); src.buffer = buf;
  const filter = audio.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = audio.createGain(); g.gain.value = gain * settings.volume;
  src.connect(filter).connect(g).connect(audio.destination);
  src.start(t);
}
const sfx = {
  stoop() { noise(0.22, 0.10, 1400); tone(520, 0.18, 'sine', 0.05, -260); },
  hover() { noise(0.3, 0.05, 700); },
  bolt() { tone(180, 0.12, 'triangle', 0.10, -60); noise(0.08, 0.06, 500); },
  freeze() { tone(880, 0.09, 'sine', 0.05); },
  denied() { tone(140, 0.14, 'square', 0.05, -30); },
  caught() { tone(1320, 0.28, 'sine', 0.14, -500); noise(0.3, 0.12, 1800); setTimeout(() => tone(990, 0.3, 'sine', 0.1, -300), 140); },
  escaped() { tone(330, 0.4, 'sine', 0.1, -160); },
  click() { tone(660, 0.06, 'triangle', 0.07); },
  thermal() { noise(0.35, 0.08, 1100); tone(440, 0.32, 'sine', 0.07, 420); },
  gust() { noise(0.45, 0.14, 600); },
  lure() { tone(1560, 0.16, 'sine', 0.09, -700); setTimeout(() => tone(1560, 0.14, 'sine', 0.07, -700), 150); },
  dawn() { tone(1046, 0.2, 'sine', 0.045); setTimeout(() => tone(1318, 0.24, 'sine', 0.04), 160); },
};

// ---------- state ----------
let mode = 'menu'; // menu | flying | paused | ended
let level = LEVELS[0];
let flight = newFlight(level);
let dist = burrowDistances(level);
let hoverCell = null;
let restartArmed = false;
let shake = 0;
let flash = 0;
let endTimer = null;

// animated positions (cell coords, fractional)
const anim = {
  falcon: level.falcon.slice(), hare: level.hare.slice(),
  falconFrom: level.falcon.slice(), hareFrom: level.hare.slice(),
  t: 1, hareDir: [1, 0], falconDir: [1, 0], falconAng: Math.PI / 2,
};
const particles = [];
const floaters = [];

function readout(text) { $('readout').textContent = text; }
// A flight carries one sign (IV-VI, level.sign) or several (X-XII, level.signs).
function signsOf(lv) { return lv.signs || (lv.sign ? [lv.sign] : []); }

function hareLine(kind) {
  const home = dist.get(flight.hare[0] + ',' + flight.hare[1]);
  switch (kind) {
    case 'bolt': return `The hare bolts for her burrow — ${home} ${home === 1 ? 'bound' : 'bounds'} from home.`;
    case 'freeze': return 'The hare freezes in the heather, ears flat. She dares not move with the falcon so close.';
    case 'shy': return 'The hare shies away from home, turned by the falcon. Corner her.';
    case 'lured': return `The lure swings — she comes to the falcon instead of home, ${home} ${home === 1 ? 'bound' : 'bounds'} from her burrow.`;
    case 'home': return 'Down the burrow and gone.';
    default: return 'The hare is out on the moor.';
  }
}

function syncHud() {
  $('flight-title').textContent = `Flight ${level.roman} — ${level.name}`;
  $('flight-hint').textContent = level.hint;
  $('c-turns').textContent = flight.turns;
  $('c-par').textContent = level.par;
  $('c-left').textContent = Math.max(0, level.budget - flight.turns);
  const home = dist.get(flight.hare[0] + ',' + flight.hare[1]);
  $('c-home').textContent = home === undefined ? '–' : home;
  // depth systems (M4): live systems name their state in their
  // chip — gust countdown owned by the wind chip, swings left by
  // the lure chip; signs before their wake flight stay inert.
  const active = activeSystems(level);
  const kinds = signsOf(level).map((s) => s.kind);
  const gustIn = SYSTEMS.wind.everyTurns - (flight.turns % SYSTEMS.wind.everyTurns);
  const chipState = {
    thermals: active.thermals
      ? [flight.awaitingExtra
          ? 'Thermal! Stoop again — the extra step is yours'
          : 'Thermals awake — land on a shimmer for an extra step', 'active']
      : kinds.includes('thermal')
        ? ['Thermal shimmer on the moor — inert, wakes in flight VII', 'sign']
        : level.id > 7
          ? ['Thermals — none on this flight', 'sealed']
          : ['? Thermals — wakes in flight VII', 'sealed'],
    wind: active.wind
      ? [`Moor wind ${level.wind} — gust in ${gustIn} ${gustIn === 1 ? 'stoop' : 'stoops'}`, 'active']
      : kinds.includes('wind')
        ? ['Moor wind bending the bracken east — inert, wakes in flight VIII', 'sign']
        : level.id > 8
          ? ['Moor wind — none on this flight', 'sealed']
          : ['? Moor wind — wakes in flight VIII', 'sealed'],
    lure: active.lure
      ? [`The lure — L swings it, costs the stoop (${flight.lureLeft} ${flight.lureLeft === 1 ? 'swing' : 'swings'} left)`, 'active']
      : kinds.includes('lure')
        ? ['The lure rests on the glove — inert, wakes in flight IX', 'sign']
        : ['? The lure — wakes in flight IX', 'sealed'],
  };
  for (const [kind, el] of Object.entries({
    thermals: $('chip-thermals'), wind: $('chip-wind'), lure: $('chip-lure'),
  })) {
    el.textContent = chipState[kind][0];
    el.className = 'chip ' + chipState[kind][1];
  }
  const lureBtn = $('btn-lure');
  lureBtn.style.display = active.lure ? '' : 'none';
  lureBtn.disabled = !active.lure || flight.lureLeft <= 0 || flight.awaitingExtra || mode !== 'flying';
  lureBtn.innerHTML = `Swing lure <kbd>L</kbd> · ${flight.lureLeft} left · costs the stoop`;
}

function startLevel(id) {
  level = LEVELS.find((l) => l.id === id) || LEVELS[0];
  resize(); // board size changes per flight (XII is 12x9)
  flight = newFlight(level);
  dist = burrowDistances(level);
  mode = 'flying';
  restartArmed = false;
  clearTimeout(endTimer);
  $('menu').hidden = true;
  $('endcard').hidden = true;
  $('paused').hidden = true;
  anim.falcon = level.falcon.slice(); anim.hare = level.hare.slice();
  anim.falconFrom = level.falcon.slice(); anim.hareFrom = level.hare.slice();
  anim.t = 1;
  particles.length = 0; floaters.length = 0;
  readout(`Flight ${level.roman}. The hare is out, ${dist.get(level.hare[0] + ',' + level.hare[1])} bounds from her burrow. Stoop with the arrow keys.`);
  syncHud();
  sfx.dawn();
}

function showMenu() {
  mode = 'menu';
  clearTimeout(endTimer);
  $('endcard').hidden = true;
  $('paused').hidden = true;
  buildMenu();
  $('menu').hidden = false;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
function buildMenu() {
  const list = $('flight-list');
  list.innerHTML = '';
  for (let i = 0; i < 12; i++) {
    const lv = LEVELS[i];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'flight-entry' + (lv ? '' : ' sealed');
    btn.style.animationDelay = (i * 45) + 'ms';
    if (lv) {
      btn.innerHTML = `<span class="roman">${lv.roman}</span><span>${lv.name}</span>` +
        (best[lv.id] ? `<span class="best">${best[lv.id]}</span>` : '');
      btn.addEventListener('click', () => { ensureAudio(); sfx.click(); startLevel(lv.id); });
    } else {
      btn.innerHTML = `<span class="roman">${ROMAN[i]}</span><span>Sealed in the journal</span>`;
      btn.disabled = true;
    }
    list.appendChild(btn);
  }
  $('set-shake').checked = settings.shake;
  $('set-flash').checked = settings.flash;
  $('set-volume').value = Math.round(settings.volume * 100);
}

function endFlight() {
  mode = 'ended';
  const caught = flight.status === 'caught';
  const rank = caught ? rankFor(level, flight.turns) : null;
  if (caught) {
    const order = { S: 3, A: 2, B: 1 };
    if (!best[level.id] || order[rank] > order[best[level.id]]) best[level.id] = rank;
    persist();
  }
  $('end-kicker').textContent = `Flight ${level.roman} · ${level.name}`;
  $('end-title').textContent = caught ? 'Caught on the moor'
    : flight.status === 'escaped' ? 'Down the burrow' : 'The light fails';
  $('end-stamp').style.display = caught ? '' : 'none';
  $('end-stamp').textContent = rank || '';
  $('end-text').textContent = caught
    ? `The falcon takes the hare in ${flight.turns} stoops (par ${level.par}, budget ${level.budget}). Rank ${rank} is pressed into the journal.`
    : flight.status === 'escaped'
      ? `The hare reaches her burrow in ${flight.turns} stoops. Come at her from the burrow side — never chase her tail.`
      : `The flight budget of ${level.budget} stoops is spent and the hare is still out. Head her off earlier.`;
  $('btn-next').style.display = caught && level.id < LEVELS.length ? '' : 'none';
  endTimer = setTimeout(() => { $('endcard').hidden = false; }, 650);
}

// ---------- actions ----------
function doAction(action) {
  if (mode !== 'flying') return;
  ensureAudio();
  const before = flight;
  const r = applyMove(level, flight, action, dist);
  if (!r.ok) {
    readout(r.reason);
    sfx.denied();
    return;
  }
  restartArmed = false;
  flight = r.state;
  anim.falconFrom = before.falcon.slice();
  anim.hareFrom = before.hare.slice();
  anim.t = 0;
  if (DIRS[action]) {
    anim.falconDir = DIRS[action];
    sfx.stoop();
  } else if (action === 'lure') sfx.lure();
  else sfx.hover();
  const hareEvent = r.events.find((e) => e.type === 'hare');
  if (hareEvent && (hareEvent.to[0] !== hareEvent.from[0] || hareEvent.to[1] !== hareEvent.from[1])) {
    anim.hareDir = [hareEvent.to[0] - hareEvent.from[0], hareEvent.to[1] - hareEvent.from[1]];
  }
  const thermalEvent = r.events.find((e) => e.type === 'thermal');
  const windEvent = r.events.find((e) => e.type === 'wind');
  if (thermalEvent) { sfx.thermal(); floater(flight.falcon, 'thermal!'); burst(flight.falcon, '#ffe3ae', 14); }
  if (windEvent) {
    sfx.gust();
    floater(flight.falcon, windEvent.pushed ? `gust ${windEvent.dir}` : 'gust blocked');
    if (windEvent.pushed) burst(flight.falcon, '#f3e9d2', 10);
  }
  if (action === 'lure') floater(flight.falcon, 'the lure swings');
  if (flight.status === 'caught') {
    const via = (r.events.find((e) => e.type === 'caught') || {}).via;
    readout(via === 'wind'
      ? 'The gust shoves the falcon clean onto the hare — caught by the moor wind.'
      : via === 'thermal'
        ? 'Down the thermal she stoops — caught on the extra step, before the hare could answer.'
        : 'The falcon stoops — caught, cleanly, in the heather.');
    sfx.caught();
    if (settings.shake) shake = Math.max(shake, 0.45);
    if (settings.flash) flash = 0.5;
    burst(flight.hare, '#e8dcc0', 26);
    burst(flight.hare, '#7a5a7e', 14);
    floater(flight.hare, 'caught');
  } else if (thermalEvent) {
    readout('The falcon rides a thermal — stoop once more before the hare answers. The extra step costs no turn.');
  } else {
    let line = hareLine(flight.lastHareKind);
    if (windEvent) {
      line += windEvent.pushed
        ? ` Then the gust shoves the falcon ${windEvent.dir}.`
        : ` The gust breaks on the gorse and edge — the falcon holds her ground.`;
    }
    readout(line);
    if (flight.lastHareKind === 'bolt' || flight.lastHareKind === 'shy' || flight.lastHareKind === 'lured') sfx.bolt();
    if (flight.lastHareKind === 'freeze') sfx.freeze();
    if (flight.status === 'escaped') { sfx.escaped(); floater(flight.hare, 'gone'); }
    if (flight.status === 'spent') floater(flight.falcon, 'spent');
  }
  syncHud();
  if (flight.status !== 'flying') endFlight();
}

function burst(cell, color, n) {
  for (let i = 0; i < n; i++) {
    particles.push({
      x: cell[0] + 0.5, y: cell[1] + 0.5,
      vx: (Math.random() - 0.5) * 3.2, vy: (Math.random() - 0.9) * 3.2,
      life: 0.7 + Math.random() * 0.6, t: 0, color, size: 2 + Math.random() * 3,
    });
  }
}
function floater(cell, text) {
  floaters.push({ x: cell[0] + 0.5, y: cell[1], text, t: 0 });
}

// ---------- layout ----------
let view = { w: 0, h: 0, cell: 64, ox: 0, oy: 0 };
function resize() {
  const dpr = Math.min(1.75, window.devicePixelRatio || 1);
  view.w = window.innerWidth; view.h = window.innerHeight;
  canvas.width = Math.round(view.w * dpr);
  canvas.height = Math.round(view.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const journalW = view.w > 760 ? 336 : 0;
  const availW = view.w - journalW - 40;
  const availH = view.w > 760 ? view.h - 70 : view.h * 0.62;
  view.cell = Math.max(28, Math.min(availW / level.w, availH / level.h, 92));
  view.ox = journalW + (availW - view.cell * level.w) / 2 + 20;
  view.oy = (view.w > 760 ? 35 : view.h * 0.30) + (availH - view.cell * level.h) / 2;
}
window.addEventListener('resize', resize);

// deterministic decoration hash
function hash(x, y, s = 0) {
  let n = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  n = (n ^ (n >> 13)) | 0; n = Math.imul(n, 1274126177);
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

// ---------- drawing ----------
function cellCenter(cx, cy) {
  return [view.ox + (cx + 0.5) * view.cell, view.oy + (cy + 0.5) * view.cell];
}

function drawMoor(now) {
  const { w, h } = view;
  // dawn sky wash behind everything
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#4a4258');
  sky.addColorStop(0.35, '#8a6a72');
  sky.addColorStop(0.62, '#c99a6b');
  sky.addColorStop(1, '#5c4a3a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // low sun
  const sunX = w * 0.86, sunY = h * 0.16;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,224,168,0.95)');
  glow.addColorStop(0.25, 'rgba(255,196,130,0.45)');
  glow.addColorStop(1, 'rgba(255,196,130,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffe3ae';
  ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, Math.PI * 2); ctx.fill();
  // dawn rays fanning from the low sun
  ctx.save();
  ctx.translate(sunX, sunY);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.55 + i * 0.16) + Math.sin(now * 0.00012 + i) * 0.01;
    const grad = ctx.createLinearGradient(0, 0, Math.cos(a) * w * 0.7, Math.sin(a) * w * 0.7);
    grad.addColorStop(0, 'rgba(255,214,150,0.10)');
    grad.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - 0.035) * w * 0.7, Math.sin(a - 0.035) * w * 0.7);
    ctx.lineTo(Math.cos(a + 0.035) * w * 0.7, Math.sin(a + 0.035) * w * 0.7);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // distant dawn birds, wings beating slow
  ctx.strokeStyle = 'rgba(44,36,48,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const bx = ((now * 0.012 * (1 + i * 0.13) + i * 260) % (w + 160)) - 80;
    const by = h * (0.10 + (i % 3) * 0.045) + Math.sin(now * 0.001 + i * 2.1) * 6;
    const flapB = Math.sin(now * 0.008 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by - flapB);
    ctx.quadraticCurveTo(bx - 4, by + 3, bx, by);
    ctx.quadraticCurveTo(bx + 4, by + 3, bx + 11, by - flapB);
    ctx.stroke();
  }
  // distant hill silhouettes
  ctx.fillStyle = 'rgba(58,48,66,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.30);
  for (let x = 0; x <= w; x += 40) {
    ctx.lineTo(x, h * 0.30 - Math.sin(x * 0.004 + 1.7) * 26 - Math.sin(x * 0.011) * 10);
  }
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(70,56,58,0.8)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.38);
  for (let x = 0; x <= w; x += 40) {
    ctx.lineTo(x, h * 0.38 - Math.sin(x * 0.005 + 4.2) * 20 - Math.sin(x * 0.013 + 2) * 8);
  }
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  // heather speckle on the near hill so it is not a flat band
  for (let i = 0; i < 260; i++) {
    const hx = hash(i, 7, 41) * w;
    const hy = h * 0.40 + hash(i, 7, 42) * h * 0.55;
    ctx.fillStyle = i % 3 ? 'rgba(122,90,126,0.20)' : 'rgba(168,95,44,0.18)';
    ctx.beginPath(); ctx.ellipse(hx, hy, 5 + hash(i, 7, 43) * 9, 2.4, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// Painted moor texture, rendered once per flight/size into an
// offscreen canvas (M5): layered heather, bracken, moss and stone
// instead of flat checker fills. Animated things draw over it.
let boardCache = { key: '', canvas: null };
function boardTexture() {
  const { cell } = view;
  const key = [level.id, Math.round(cell * 10), level.w, level.h].join(':');
  if (boardCache.key === key && boardCache.canvas) return boardCache.canvas;
  const S = 1.75;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(cell * level.w * S);
  cv.height = Math.ceil(cell * level.h * S);
  const g = cv.getContext('2d');
  g.scale(S, S);
  const W = cell * level.w, H = cell * level.h;
  const windLean = signsOf(level).some((s) => s.kind === 'wind')
    ? DIRS[level.wind || 'east'][0] : 0;
  for (let y = 0; y < level.h; y++) {
    for (let x = 0; x < level.w; x++) {
      const px = x * cell, py = y * cell;
      const r = hash(x, y, level.id);
      // dawn-lit ground: warm from the east, cool in the west
      const grad = g.createLinearGradient(px, py, px + cell, py + cell);
      const warm = x / Math.max(1, level.w - 1);
      grad.addColorStop(0, r < 0.4 ? '#66583f' : r < 0.7 ? '#5f5c40' : '#6d5a44');
      grad.addColorStop(1, warm > 0.6 ? '#7d6a4a' : '#71634a');
      g.fillStyle = grad;
      g.fillRect(px, py, cell, cell);
    }
  }
  // large soft vegetation drifts crossing cell seams
  for (let i = 0; i < level.w * level.h * 2; i++) {
    const dx = hash(i, level.id, 501) * W, dy = hash(i, level.id, 502) * H;
    const dr = cell * (0.35 + hash(i, level.id, 503) * 0.75);
    const kind = i % 3;
    const rg = g.createRadialGradient(dx, dy, 2, dx, dy, dr);
    rg.addColorStop(0, kind === 0 ? 'rgba(122,90,126,0.18)'
      : kind === 1 ? 'rgba(84,102,58,0.20)' : 'rgba(150,96,52,0.16)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.beginPath(); g.ellipse(dx, dy, dr, dr * 0.62, hash(i, level.id, 504) * 3, 0, Math.PI * 2); g.fill();
  }
  for (let y = 0; y < level.h; y++) {
    for (let x = 0; x < level.w; x++) {
      const px = x * cell, py = y * cell;
      const r = hash(x, y, level.id);
      // moss cushions
      for (let i = 0; i < 5; i++) {
        g.fillStyle = i % 2 ? 'rgba(92,110,62,0.5)' : 'rgba(74,92,52,0.5)';
        g.beginPath();
        g.ellipse(px + hash(x, y, 600 + i) * cell, py + hash(x, y, 620 + i) * cell,
          cell * (0.08 + hash(x, y, 640 + i) * 0.1), cell * 0.055, hash(x, y, 660 + i) * 3, 0, Math.PI * 2);
        g.fill();
      }
      // heather sprigs: wiry stems with flower bells
      if (r > 0.22) {
        for (let i = 0; i < 7; i++) {
          const hx = px + (0.12 + hash(x, y, 700 + i) * 0.76) * cell;
          const hy = py + (0.45 + hash(x, y, 720 + i) * 0.5) * cell;
          const hh = cell * (0.16 + hash(x, y, 740 + i) * 0.14);
          g.strokeStyle = 'rgba(62,74,44,0.8)';
          g.lineWidth = Math.max(1, cell * 0.016);
          g.beginPath(); g.moveTo(hx, hy);
          g.quadraticCurveTo(hx + cell * 0.03, hy - hh * 0.6, hx + (hash(x, y, 760 + i) - 0.5) * cell * 0.1, hy - hh);
          g.stroke();
          for (let b = 0; b < 5; b++) {
            const t = b / 5;
            g.fillStyle = b % 2 ? 'rgba(168,122,168,0.8)' : 'rgba(138,98,146,0.8)';
            g.beginPath();
            g.arc(hx + (hash(x, y, 780 + i * 5 + b) - 0.5) * cell * 0.07,
              hy - hh * (0.45 + t * 0.55), Math.max(1.2, cell * 0.021), 0, Math.PI * 2);
            g.fill();
          }
        }
      }
      // bracken fronds with leaflets, leaning with the wind sign
      for (let i = 0; i < 2; i++) {
        const bx = px + (0.18 + hash(x, y, 900 + i) * 0.64) * cell;
        const by = py + cell * (0.72 + hash(x, y, 920 + i) * 0.24);
        const lean = (hash(x, y, 940 + i) - 0.5) * cell * 0.34 + windLean * cell * 0.30;
        const fh = cell * (0.30 + hash(x, y, 960 + i) * 0.14);
        g.strokeStyle = 'rgba(146,84,38,0.75)';
        g.lineWidth = Math.max(1.2, cell * 0.022);
        g.beginPath(); g.moveTo(bx, by);
        g.quadraticCurveTo(bx + lean * 0.3, by - fh * 0.6, bx + lean, by - fh);
        g.stroke();
        g.strokeStyle = 'rgba(178,104,48,0.55)';
        g.lineWidth = Math.max(1, cell * 0.016);
        for (let lf = 1; lf <= 5; lf++) {
          const t = lf / 6;
          const sx = bx + lean * t * t, sy = by - fh * t;
          const ll = cell * 0.075 * (1 - t * 0.55);
          g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx - ll * 0.6, sy - ll * 0.5, sx - ll, sy - ll * 0.25); g.stroke();
          g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + ll * 0.6, sy - ll * 0.5, sx + ll, sy - ll * 0.25); g.stroke();
        }
      }
      // scattered stones + grit
      for (let i = 0; i < 4; i++) {
        g.fillStyle = i % 2 ? 'rgba(196,178,148,0.55)' : 'rgba(120,104,84,0.6)';
        g.beginPath();
        g.ellipse(px + hash(x, y, 1000 + i) * cell, py + hash(x, y, 1020 + i) * cell,
          cell * (0.03 + hash(x, y, 1040 + i) * 0.035), cell * 0.024, hash(x, y, 1060 + i) * 3, 0, Math.PI * 2);
        g.fill();
      }
      // cell seam: soft shadow + dawn highlight, grid stays readable
      g.strokeStyle = 'rgba(40,30,20,0.34)';
      g.lineWidth = 1;
      g.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
      g.strokeStyle = 'rgba(255,227,174,0.10)';
      g.beginPath(); g.moveTo(px + 1, py + 1); g.lineTo(px + cell - 1, py + 1); g.stroke();
    }
  }
  // dawn light pool from the east + inner edge shade
  const pool = g.createRadialGradient(W * 0.92, H * 0.1, 10, W * 0.92, H * 0.1, W * 0.95);
  pool.addColorStop(0, 'rgba(255,214,150,0.20)');
  pool.addColorStop(1, 'rgba(255,214,150,0)');
  g.fillStyle = pool; g.fillRect(0, 0, W, H);
  boardCache = { key, canvas: cv };
  return cv;
}

function drawBoard(now) {
  const { cell, ox, oy } = view;
  // leather-bound board frame with brass corner studs
  ctx.save();
  ctx.shadowColor = 'rgba(20,12,6,0.6)';
  ctx.shadowBlur = 38; ctx.shadowOffsetY = 16;
  const frame = ctx.createLinearGradient(ox, oy, ox + cell * level.w, oy + cell * level.h);
  frame.addColorStop(0, '#6b4a2f');
  frame.addColorStop(0.5, '#54381f');
  frame.addColorStop(1, '#6b4a2f');
  ctx.fillStyle = frame;
  roundRect(ox - 14, oy - 14, cell * level.w + 28, cell * level.h + 28, 16);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(230,205,160,0.35)';
  ctx.lineWidth = 1;
  roundRect(ox - 14.5, oy - 14.5, cell * level.w + 29, cell * level.h + 29, 16);
  ctx.stroke();
  ctx.save();
  roundRect(ox, oy, cell * level.w, cell * level.h, 6);
  ctx.clip();
  ctx.drawImage(boardTexture(), ox, oy, cell * level.w, cell * level.h);
  ctx.restore();
  for (const [sx, sy] of [[ox - 7, oy - 7], [ox + cell * level.w + 7, oy - 7],
    [ox - 7, oy + cell * level.h + 7], [ox + cell * level.w + 7, oy + cell * level.h + 7]]) {
    ctx.fillStyle = '#c9a24e';
    ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.8)';
    ctx.beginPath(); ctx.arc(sx - 1, sy - 1, 1.2, 0, Math.PI * 2); ctx.fill();
  }

  // hover / legal stoop hints (where the falcon can go, never where she should)
  if (mode === 'flying') {
    for (const [name, d] of Object.entries(DIRS)) {
      const tx = flight.falcon[0] + d[0], ty = flight.falcon[1] + d[1];
      if (tx < 0 || ty < 0 || tx >= level.w || ty >= level.h) continue;
      if (isGorse(level, tx, ty)) continue;
      if (tx === level.burrow[0] && ty === level.burrow[1]) continue;
      const [cx, cy] = cellCenter(tx, ty);
      const isHover = hoverCell && hoverCell[0] === tx && hoverCell[1] === ty;
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.005 + tx + ty);
      ctx.fillStyle = isHover ? 'rgba(255,227,174,0.55)' : `rgba(255,227,174,${0.16 + pulse * 0.10})`;
      ctx.beginPath(); ctx.arc(cx, cy, cell * (isHover ? 0.15 : 0.09), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isHover ? 'rgba(255,227,174,0.95)' : `rgba(255,227,174,${0.35 + pulse * 0.25})`;
      ctx.lineWidth = isHover ? 2.4 : 1.6;
      ctx.beginPath(); ctx.arc(cx, cy, cell * (isHover ? 0.36 : 0.30), 0, Math.PI * 2); ctx.stroke();
      // chevron pointing the stoop direction
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.atan2(d[1], d[0]));
      ctx.strokeStyle = 'rgba(58,44,28,0.85)';
      ctx.lineWidth = Math.max(1.6, cell * 0.035);
      ctx.beginPath();
      ctx.moveTo(-cell * 0.05, -cell * 0.09);
      ctx.lineTo(cell * 0.07, 0);
      ctx.lineTo(-cell * 0.05, cell * 0.09);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawBurrow(now);
  for (const [gx, gy] of level.gorse) drawGorse(gx, gy, now);
  drawSigns(now);
}

// Depth-system signs: visible and named where they stand,
// inert before their wake flight, live after. Each label is
// attached to the thing it describes (Dry Dock readability rule).
function signLabel(text, cx, cy) {
  const c = view.cell;
  ctx.font = `small-caps bold ${Math.max(10.5, c * 0.155)}px Georgia, serif`;
  const w = ctx.measureText(text).width + 13;
  // keep the whole label on the board (edge signs clipped before)
  cx = Math.max(view.ox + w / 2 + 2, Math.min(view.ox + view.cell * level.w - w / 2 - 2, cx));
  cy = Math.max(view.oy + c * 0.17, Math.min(view.oy + view.cell * level.h - c * 0.17, cy));
  ctx.fillStyle = 'rgba(38,28,18,0.82)';
  roundRect(cx - w / 2, cy - c * 0.15, w, c * 0.3, c * 0.15);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,154,107,0.85)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#f3e9d2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 1);
  ctx.textBaseline = 'alphabetic';
}

function drawSigns(now) {
  const signs = signsOf(level);
  if (!signs.length) return;
  const c = view.cell;
  ctx.save();
  roundRect(view.ox - 12, view.oy - 12, c * level.w + 24, c * level.h + 24, 18);
  ctx.clip();
  for (const sign of signs) {
  if (sign.kind === 'thermal') {
    for (const [tx, ty] of level.thermals || []) {
      const [cx, cy] = cellCenter(tx, ty);
      // shimmering updraft column: wavy rising lines + drifting motes
      for (let i = -1; i <= 1; i++) {
        ctx.strokeStyle = 'rgba(255,227,174,0.55)';
        ctx.lineWidth = Math.max(1.5, c * 0.03);
        ctx.beginPath();
        for (let s = 0; s <= 12; s++) {
          const yy = cy + c * 0.42 - (s / 12) * c * 0.95;
          const xx = cx + i * c * 0.18 + Math.sin(now * 0.004 + s * 0.9 + i * 2 + tx) * c * 0.05;
          if (s === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,240,205,0.85)';
      for (let i = 0; i < 6; i++) {
        const phase = (now * 0.00045 + hash(tx, ty, 300 + i)) % 1;
        const mx = cx + (hash(tx, ty, 320 + i) - 0.5) * c * 0.5 + Math.sin(now * 0.003 + i * 2) * c * 0.05;
        const my = cy + c * 0.42 - phase * c * 0.95;
        ctx.beginPath(); ctx.arc(mx, my, Math.max(1.4, c * 0.028), 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = `rgba(255,196,84,${0.55 + 0.3 * Math.sin(now * 0.006 + tx * 2)})`;
      ctx.lineWidth = Math.max(1.6, c * 0.035);
      ctx.beginPath(); ctx.ellipse(cx, cy + c * 0.34, c * 0.30, c * 0.12, 0, 0, Math.PI * 2); ctx.stroke();
      const actorBelow = [flight.falcon, flight.hare].some(([ax, ay]) =>
        Math.abs(ax - tx) <= 1 && ay >= ty && ay <= ty + 1);
      signLabel(activeSystems(level).thermals ? 'thermal · extra step' : 'thermal · inert',
        cx, actorBelow && ty > 0 ? cy - c * 0.66 : cy + c * 0.66);
    }
  } else if (sign.kind === 'wind') {
    // gust ribbons streaming in the wind's direction over the board
    const { ox, oy } = view;
    const dir = level.wind || 'east';
    const horiz = dir === 'east' || dir === 'west';
    const span = horiz ? level.w : level.h;
    const lanes = horiz ? level.h : level.w;
    ctx.save();
    // draw in a frame where +x is downwind, origin at board corner
    ctx.translate(ox, oy);
    if (dir === 'west') { ctx.translate(c * level.w, 0); ctx.scale(-1, 1); }
    if (dir === 'south') { ctx.rotate(Math.PI / 2); ctx.scale(1, -1); }
    if (dir === 'north') { ctx.rotate(-Math.PI / 2); ctx.translate(-c * level.h, 0); }
    for (let r = 0; r < 3; r++) {
      const baseY = c * (0.55 + r * (lanes - 1.1) / 2);
      const speed = 0.06 + r * 0.02;
      for (let seg = 0; seg < 3; seg++) {
        const startX = ((now * speed + seg * c * 3.4 + r * c * 1.3) % (c * span + c * 2)) - c;
        ctx.strokeStyle = 'rgba(243,233,210,0.5)';
        ctx.lineWidth = Math.max(1.5, c * 0.035);
        ctx.beginPath();
        for (let sIdx = 0; sIdx <= 10; sIdx++) {
          const xx = startX + (sIdx / 10) * c * 1.5;
          const yy = baseY + Math.sin(sIdx * 0.9 + now * 0.006 + r) * c * 0.07;
          if (sIdx === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
        const tipX = startX + c * 1.5, tipY = baseY + Math.sin(9 + now * 0.006 + r) * c * 0.07;
        ctx.fillStyle = 'rgba(243,233,210,0.65)';
        ctx.beginPath();
        ctx.moveTo(tipX + c * 0.16, tipY);
        ctx.lineTo(tipX, tipY - c * 0.09);
        ctx.lineTo(tipX, tipY + c * 0.09);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
    // No board pill for wind (M4 defect): the ribbons own the
    // direction, the journal chip owns the gust countdown.
  } else if (sign.kind === 'lure') {
    const [cx, cy] = cellCenter(sign.cell[0], sign.cell[1]);
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(0.74, 0.74); ctx.translate(-cx, -cy);
    ctx.globalAlpha = 0.88;
    // falconer's glove on a perch post, lure resting on it (kept
    // small and muted so the hare wins the eye — M4 defect)
    ctx.fillStyle = '#5a4632';
    ctx.fillRect(cx - c * 0.045, cy + c * 0.05, c * 0.09, c * 0.42);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.35);
    // gauntlet cuff + hand
    ctx.fillStyle = '#7a5230';
    roundRect(-c * 0.30, -c * 0.02, c * 0.34, c * 0.30, c * 0.08); ctx.fill();
    ctx.fillStyle = '#8f6238';
    ctx.beginPath(); ctx.ellipse(c * 0.12, c * 0.10, c * 0.20, c * 0.15, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(243,233,210,0.5)'; ctx.lineWidth = Math.max(1, c * 0.02);
    ctx.beginPath(); ctx.moveTo(-c * 0.28, c * 0.06); ctx.lineTo(c * 0.02, c * 0.06); ctx.stroke();
    ctx.restore();
    // the lure: two wing pads on a cord, resting on the glove
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = Math.max(1.5, c * 0.03);
    ctx.beginPath();
    ctx.moveTo(cx + c * 0.05, cy - c * 0.05);
    ctx.quadraticCurveTo(cx + c * 0.34, cy - c * 0.30, cx + c * 0.30, cy - c * 0.02);
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(cx + c * 0.08, cy - c * 0.10);
      ctx.rotate(side * 0.7 - 0.4);
      ctx.fillStyle = side < 0 ? '#6d4a2e' : '#7d5836';
      ctx.beginPath(); ctx.ellipse(c * 0.16, 0, c * 0.19, c * 0.08, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(243,233,210,0.45)'; ctx.lineWidth = Math.max(1, c * 0.018);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(c * 0.32, 0); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    const falconNear = Math.abs(flight.falcon[0] - sign.cell[0]) <= 1 &&
      Math.abs(flight.falcon[1] - sign.cell[1]) <= 1;
    const labelAbove = sign.cell[1] >= level.h - 1 ||
      (falconNear && flight.falcon[1] >= sign.cell[1]);
    signLabel(activeSystems(level).lure ? `lure · L to swing (${flight.lureLeft} left)` : 'lure · inert',
      cx, labelAbove ? cy - c * 0.58 : cy + c * 0.58);
  }
  }
  ctx.restore();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBurrow(now) {
  const [cx, cy] = cellCenter(level.burrow[0], level.burrow[1]);
  const c = view.cell;
  // spoil mound
  ctx.fillStyle = '#8a6f4e';
  ctx.beginPath(); ctx.ellipse(cx, cy + c * 0.16, c * 0.44, c * 0.30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9a7d58';
  ctx.beginPath(); ctx.ellipse(cx - c * 0.08, cy + c * 0.05, c * 0.34, c * 0.24, -0.3, 0, Math.PI * 2); ctx.fill();
  // the hole
  ctx.fillStyle = '#241a10';
  ctx.beginPath(); ctx.ellipse(cx, cy + c * 0.10, c * 0.20, c * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#120c06';
  ctx.beginPath(); ctx.ellipse(cx, cy + c * 0.13, c * 0.14, c * 0.10, 0, 0, Math.PI * 2); ctx.fill();
  // worn path stones
  ctx.fillStyle = 'rgba(210,190,155,0.7)';
  for (let i = 0; i < 5; i++) {
    const a = i * 1.35 + 0.6;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * c * 0.4, cy + Math.sin(a) * c * 0.3 + c * 0.12, c * 0.05, c * 0.035, a, 0, Math.PI * 2);
    ctx.fill();
  }
  // label
  ctx.fillStyle = 'rgba(243,233,210,0.92)';
  ctx.font = `small-caps bold ${Math.max(11, c * 0.17)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('burrow', cx, cy - c * 0.34);
}

function drawGorse(gx, gy, now) {
  const [cx, cy] = cellCenter(gx, gy);
  const c = view.cell;
  const sway = Math.sin(now * 0.0011 + gx * 1.7 + gy) * c * 0.012;
  // shadow
  ctx.fillStyle = 'rgba(30,22,14,0.35)';
  ctx.beginPath(); ctx.ellipse(cx + c * 0.06, cy + c * 0.30, c * 0.42, c * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  // spiky dark-green mass, layered blobs
  const blobs = [[0, 0.05, 0.40], [-0.24, 0.14, 0.30], [0.24, 0.14, 0.30], [-0.12, -0.16, 0.30], [0.14, -0.14, 0.28], [0, -0.28, 0.24]];
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, br] = blobs[i];
    ctx.fillStyle = i % 2 ? '#3d5230' : '#465c34';
    ctx.beginPath();
    const spikes = 11;
    for (let s = 0; s <= spikes; s++) {
      const a = (s / spikes) * Math.PI * 2;
      const rr = c * br * (s % 2 ? 0.82 : 1.0);
      const px = cx + bx * c + sway + Math.cos(a) * rr;
      const py = cy + by * c + Math.sin(a) * rr * 0.82;
      if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  // dawn rim light on the east edge of the clump
  ctx.strokeStyle = 'rgba(255,214,150,0.28)';
  ctx.lineWidth = Math.max(1.2, c * 0.022);
  ctx.beginPath();
  ctx.ellipse(cx + sway + c * 0.05, cy - c * 0.04, c * 0.42, c * 0.36, 0, -0.9, 0.9);
  ctx.stroke();
  // gorse spines
  ctx.strokeStyle = 'rgba(28,42,22,0.85)';
  ctx.lineWidth = Math.max(1, c * 0.018);
  for (let i = 0; i < 22; i++) {
    const a = hash(gx, gy, 240 + i) * Math.PI * 2;
    const r0 = c * (0.18 + hash(gx, gy, 260 + i) * 0.16);
    const sx = cx + sway + Math.cos(a) * r0, sy = cy - c * 0.03 + Math.sin(a) * r0 * 0.8;
    ctx.beginPath(); ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(a) * c * 0.09, sy + Math.sin(a) * c * 0.07);
    ctx.stroke();
  }
  // gorse flowers with amber centres
  for (let i = 0; i < 18; i++) {
    const a = hash(gx, gy, 200 + i) * Math.PI * 2;
    const rr = hash(gx, gy, 220 + i) * c * 0.36;
    const fx = cx + Math.cos(a) * rr + sway, fy = cy - c * 0.05 + Math.sin(a) * rr * 0.75;
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath(); ctx.arc(fx, fy, Math.max(1.8, c * 0.042), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b87a1e';
    ctx.beginPath(); ctx.arc(fx, fy, Math.max(0.8, c * 0.018), 0, Math.PI * 2); ctx.fill();
  }
}

function drawHare(now) {
  const [cx, cy] = cellCenter(anim.hare[0], anim.hare[1]);
  const c = view.cell;
  const frozen = flight.lastHareKind === 'freeze' && flight.status === 'flying';
  const hop = anim.t < 1 ? Math.sin(anim.t * Math.PI) * c * 0.16 : 0;
  const breathe = Math.sin(now * 0.004) * c * 0.012;
  const [dx, dy] = anim.hareDir;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(cx, cy);
  // shadow
  ctx.fillStyle = 'rgba(30,22,14,0.4)';
  ctx.beginPath(); ctx.ellipse(c * 0.04, c * 0.26, c * 0.30, c * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(0, -hop);
  // ears first, upright in screen space so they always read
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(c * 0.26, -c * 0.10);
    ctx.rotate(frozen ? side * 1.15 : side * 0.38 - 0.25);
    ctx.fillStyle = '#8a6c4e';
    ctx.beginPath(); ctx.ellipse(0, -c * 0.20, c * 0.065, c * 0.23, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e6d3b8';
    ctx.beginPath(); ctx.ellipse(0, -c * 0.20, c * 0.035, c * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e2418';
    ctx.beginPath(); ctx.ellipse(0, -c * 0.41, c * 0.06, c * 0.055, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.rotate(ang);
  // tail
  ctx.fillStyle = '#e8ddc8';
  ctx.beginPath(); ctx.arc(-c * 0.30, 0, c * 0.09, 0, Math.PI * 2); ctx.fill();
  // body
  const bodyGrad = ctx.createLinearGradient(0, -c * 0.2, 0, c * 0.2);
  bodyGrad.addColorStop(0, '#a98a68');
  bodyGrad.addColorStop(1, '#7d6248');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath(); ctx.ellipse(0, breathe * 0.3, c * 0.32, c * (0.20 + breathe / c), 0, 0, Math.PI * 2); ctx.fill();
  // haunch
  ctx.fillStyle = '#8f7154';
  ctx.beginPath(); ctx.ellipse(-c * 0.16, c * 0.08, c * 0.18, c * 0.13, 0.4, 0, Math.PI * 2); ctx.fill();
  // head
  ctx.fillStyle = '#a98a68';
  ctx.beginPath(); ctx.arc(c * 0.30, -c * 0.03, c * 0.15, 0, Math.PI * 2); ctx.fill();
  // fur strokes along the back
  ctx.strokeStyle = 'rgba(84,62,42,0.55)';
  ctx.lineWidth = Math.max(1, c * 0.018);
  for (let i = 0; i < 7; i++) {
    const fx = -c * 0.24 + i * c * 0.075;
    ctx.beginPath();
    ctx.moveTo(fx, -c * 0.13 + (i % 2) * c * 0.03);
    ctx.quadraticCurveTo(fx + c * 0.05, -c * 0.16, fx + c * 0.10, -c * 0.10);
    ctx.stroke();
  }
  // pale belly + long hind foot
  ctx.fillStyle = 'rgba(232,216,188,0.85)';
  ctx.beginPath(); ctx.ellipse(c * 0.02, c * 0.13, c * 0.24, c * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7d6248';
  ctx.beginPath(); ctx.ellipse(-c * 0.10, c * 0.22, c * 0.17, c * 0.055, 0.15, 0, Math.PI * 2); ctx.fill();
  // whiskers
  ctx.strokeStyle = 'rgba(243,233,210,0.8)';
  ctx.lineWidth = Math.max(0.8, c * 0.014);
  for (const wy of [-0.04, 0.0, 0.04]) {
    ctx.beginPath(); ctx.moveTo(c * 0.42, c * wy);
    ctx.lineTo(c * 0.52, c * (wy * 1.8 - 0.02)); ctx.stroke();
  }
  // eye
  ctx.fillStyle = '#1c140c';
  ctx.beginPath(); ctx.arc(c * 0.37, -c * 0.07, c * 0.032, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,210,0.9)';
  ctx.beginPath(); ctx.arc(c * 0.38, -c * 0.085, c * 0.012, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  const hareTag = frozen ? 'frozen'
    : flight.lastHareKind === 'lured' && flight.status === 'flying' ? 'lured' : null;
  if (hareTag) {
    // pill tag above the ears, clamped on-board so gorse/edge
    // can never swallow it (Dry Dock ownership rule)
    ctx.font = `italic bold ${Math.max(11, c * 0.19)}px Georgia, serif`;
    const tw = ctx.measureText(hareTag).width + 16;
    const txp = Math.max(view.ox + tw / 2 + 2,
      Math.min(view.ox + c * level.w - tw / 2 - 2, cx));
    const typ = Math.max(view.oy + c * 0.2, cy - c * 0.62);
    ctx.fillStyle = 'rgba(38,28,18,0.85)';
    roundRect(txp - tw / 2, typ - c * 0.16, tw, c * 0.32, c * 0.16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201,154,107,0.9)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#f3e9d2';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(hareTag, txp, typ + 1);
    ctx.textBaseline = 'alphabetic';
  }
}

function drawFalcon(now) {
  const [cx, cy] = cellCenter(anim.falcon[0], anim.falcon[1]);
  const c = view.cell;
  const stooping = anim.t < 1;
  const flap = Math.sin(now * (stooping ? 0.02 : 0.008)) * (stooping ? 0.16 : 0.30);
  const bob = Math.sin(now * 0.0022) * c * 0.03;
  const [dx, dy] = anim.falconDir;
  const targetAng = Math.atan2(dy, dx) + Math.PI / 2;
  let dAng = targetAng - anim.falconAng;
  while (dAng > Math.PI) dAng -= Math.PI * 2;
  while (dAng < -Math.PI) dAng += Math.PI * 2;
  anim.falconAng += dAng * 0.16;
  const ang = anim.falconAng;
  // shadow on the moor (offset by height)
  ctx.fillStyle = 'rgba(26,18,12,0.38)';
  ctx.save();
  ctx.translate(cx + c * 0.22, cy + c * 0.34);
  ctx.rotate(ang);
  ctx.beginPath(); ctx.ellipse(0, 0, c * 0.42, c * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(cx, cy + bob - c * 0.06);
  ctx.scale(1.08, 1.08);
  ctx.rotate(ang);
  // barred tail fan
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.moveTo(-c * 0.07, c * 0.16);
  ctx.lineTo(c * 0.07, c * 0.16);
  ctx.lineTo(c * 0.17, c * 0.42);
  ctx.lineTo(-c * 0.17, c * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(232,220,192,0.65)';
  ctx.lineWidth = Math.max(1, c * 0.025);
  for (let i = 1; i <= 3; i++) {
    const y = c * (0.16 + i * 0.065);
    ctx.beginPath(); ctx.moveTo(-c * (0.07 + i * 0.03), y); ctx.lineTo(c * (0.07 + i * 0.03), y); ctx.stroke();
  }
  // swept wings
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.rotate(flap * 0.55);
    const wing = ctx.createLinearGradient(0, 0, c * 0.55, 0);
    wing.addColorStop(0, '#8a6f4a');
    wing.addColorStop(1, '#4c3a26');
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.moveTo(c * 0.05, -c * 0.10);
    ctx.quadraticCurveTo(c * 0.38, -c * 0.38, c * 0.66, -c * 0.12);
    ctx.quadraticCurveTo(c * 0.40, c * 0.05, c * 0.30, c * 0.10);
    ctx.quadraticCurveTo(c * 0.16, c * 0.14, c * 0.05, c * 0.12);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(243,233,210,0.55)'; ctx.lineWidth = Math.max(1, c * 0.02); ctx.stroke();
    // covert feather rows + primary separations
    for (let row = 0; row < 3; row++) {
      ctx.strokeStyle = `rgba(232,220,192,${0.20 - row * 0.04})`;
      ctx.lineWidth = Math.max(1, c * 0.02);
      ctx.beginPath();
      ctx.moveTo(c * 0.08, -c * (0.06 - row * 0.055));
      ctx.quadraticCurveTo(c * 0.34, -c * (0.20 - row * 0.07), c * (0.58 - row * 0.05), -c * (0.10 - row * 0.045));
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(40,30,20,0.55)';
    ctx.lineWidth = Math.max(1, c * 0.018);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(c * (0.28 + i * 0.075), c * 0.07);
      ctx.lineTo(c * (0.48 + i * 0.035), -c * (0.01 + i * 0.025));
      ctx.stroke();
    }
    // barred spots on the inner wing
    ctx.fillStyle = 'rgba(232,220,192,0.4)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(c * (0.16 + (i % 3) * 0.11), -c * 0.02 + Math.floor(i / 3) * c * 0.07,
        c * 0.028, c * 0.016, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // body — cream breast, slate back
  const body = ctx.createLinearGradient(0, -c * 0.24, 0, c * 0.2);
  body.addColorStop(0, '#4c4438');
  body.addColorStop(0.55, '#7a6a52');
  body.addColorStop(1, '#e3d3ae');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 0, c * 0.13, c * 0.26, 0, 0, Math.PI * 2); ctx.fill();
  // barred breast chevrons
  ctx.strokeStyle = 'rgba(74,58,40,0.65)';
  ctx.lineWidth = Math.max(1, c * 0.02);
  for (let i = 0; i < 4; i++) {
    const by = c * (-0.02 + i * 0.055);
    ctx.beginPath();
    ctx.moveTo(-c * 0.07, by);
    ctx.quadraticCurveTo(0, by + c * 0.035, c * 0.07, by);
    ctx.stroke();
  }
  // head with moustache marks
  ctx.fillStyle = '#3a342a';
  ctx.beginPath(); ctx.arc(0, -c * 0.26, c * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e3d3ae';
  ctx.beginPath(); ctx.ellipse(0, -c * 0.20, c * 0.065, c * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  // dark moustache marks either side of the cream cheek
  ctx.fillStyle = '#2a241c';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * c * 0.045, -c * 0.27);
    ctx.lineTo(side * c * 0.085, -c * 0.16);
    ctx.lineTo(side * c * 0.04, -c * 0.155);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#2a241c';
  ctx.beginPath(); ctx.moveTo(-c * 0.035, -c * 0.30); ctx.lineTo(0, -c * 0.36); ctx.lineTo(c * 0.035, -c * 0.30); ctx.closePath(); ctx.fill();
  // eyes + cere
  ctx.fillStyle = '#e9b93c';
  ctx.beginPath(); ctx.arc(0, -c * 0.315, c * 0.028, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // focus ring under the falcon
  ctx.strokeStyle = flight.awaitingExtra ? 'rgba(255,196,84,0.98)' : 'rgba(255,227,174,0.75)';
  ctx.lineWidth = flight.awaitingExtra ? 3.5 : 2;
  ctx.setLineDash([6, 5]);
  ctx.lineDashOffset = -now * (flight.awaitingExtra ? 0.06 : 0.02);
  ctx.beginPath(); ctx.arc(cx, cy, c * 0.46, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
}

function drawMist(now) {
  ctx.fillStyle = 'rgba(243,233,210,0.10)';
  for (let i = 0; i < 5; i++) {
    const mx = ((now * 0.008 * (i + 1)) % (view.w + 420)) - 210;
    const my = view.h * (0.55 + i * 0.11);
    ctx.beginPath();
    ctx.ellipse(mx, my, 190 + i * 30, 22 + i * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawForeground(now) {
  // near bracken silhouettes framing the bottom corners
  const { w, h } = view;
  for (const corner of [0, 1]) {
    for (let i = 0; i < 9; i++) {
      const bx = corner ? w - hash(i, corner, 31) * w * 0.16 : hash(i, corner, 31) * w * 0.16;
      const fh = h * (0.10 + hash(i, corner, 32) * 0.13);
      const lean = (corner ? -1 : 1) * (18 + hash(i, corner, 33) * 30)
        + Math.sin(now * 0.0011 + i * 1.3 + corner * 3) * 5;
      ctx.strokeStyle = 'rgba(34,26,30,0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(bx, h + 4);
      ctx.quadraticCurveTo(bx + lean * 0.3, h - fh * 0.6, bx + lean, h - fh);
      ctx.stroke();
      ctx.lineWidth = 2;
      for (let lf = 1; lf <= 5; lf++) {
        const t = lf / 6;
        const sx = bx + lean * t * t, sy = h - fh * t;
        const ll = 26 * (1 - t * 0.55);
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - ll, sy - ll * 0.4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + ll, sy - ll * 0.4); ctx.stroke();
      }
    }
  }
}

function drawParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.t += dt;
    if (p.t >= p.life) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 2.6 * dt;
    const [px, py] = cellCenter(p.x - 0.5, p.y - 0.5);
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(px, py, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.t += dt;
    if (f.t > 1.6) { floaters.splice(i, 1); continue; }
    const [px0, py] = cellCenter(f.x - 0.5, f.y - 0.5);
    ctx.globalAlpha = Math.min(1, (1.6 - f.t) / 0.5);
    ctx.font = `small-caps bold ${Math.max(14, view.cell * 0.27)}px Georgia, serif`;
    const fw = ctx.measureText(f.text).width + 18;
    const px = Math.max(view.ox + fw / 2 + 2,
      Math.min(view.ox + view.cell * level.w - fw / 2 - 2, px0));
    // stack simultaneous floaters so banners never overlap
    const fy = Math.max(view.oy + view.cell * 0.3,
      py - view.cell * 0.55 - f.t * view.cell * 0.4 - i * view.cell * 0.42);
    ctx.fillStyle = 'rgba(38,28,18,0.72)';
    roundRect(px - fw / 2, fy - view.cell * 0.21, fw, view.cell * 0.42, view.cell * 0.21);
    ctx.fill();
    ctx.fillStyle = '#f3e9d2';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(f.text, px, fy + 1);
    ctx.textBaseline = 'alphabetic';
  }
  ctx.globalAlpha = 1;
}

// ---------- main loop ----------
let lastNow = performance.now();
let menuOrbit = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  if (anim.t < 1) {
    anim.t = Math.min(1, anim.t + dt / 0.34);
    const e = 1 - Math.pow(1 - anim.t, 3);
    anim.falcon = [
      anim.falconFrom[0] + (flight.falcon[0] - anim.falconFrom[0]) * e,
      anim.falconFrom[1] + (flight.falcon[1] - anim.falconFrom[1]) * e,
    ];
    const he = Math.min(1, Math.max(0, (anim.t - 0.25) / 0.75));
    const heE = 1 - Math.pow(1 - he, 2);
    anim.hare = [
      anim.hareFrom[0] + (flight.hare[0] - anim.hareFrom[0]) * heE,
      anim.hareFrom[1] + (flight.hare[1] - anim.hareFrom[1]) * heE,
    ];
  } else {
    anim.falcon = flight.falcon.slice();
    anim.hare = flight.hare.slice();
  }
  if (mode === 'menu') {
    // falcon circles the moor behind the journal
    menuOrbit += dt * 0.35;
    const cx = level.w / 2 - 0.5, cy = level.h / 2 - 0.5;
    anim.falcon = [cx + Math.cos(menuOrbit) * level.w * 0.32, cy + Math.sin(menuOrbit) * level.h * 0.32];
    anim.falconDir = [-Math.sin(menuOrbit), Math.cos(menuOrbit)];
    anim.hare = level.hare.slice();
  }

  ctx.save();
  if (shake > 0.01) {
    const s = shake * shake * 14;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    shake *= Math.pow(0.0018, dt);
  } else shake = 0;
  drawMoor(now);
  drawBoard(now);
  if (flight.status !== 'escaped' || mode === 'menu') drawHare(now);
  drawFalcon(now);
  drawMist(now);
  drawParticles(dt);
  ctx.restore();

  if (flash > 0.01) {
    ctx.fillStyle = `rgba(255,236,200,${flash * 0.35})`;
    ctx.fillRect(0, 0, view.w, view.h);
    flash *= Math.pow(0.001, dt);
  } else flash = 0;

  // vignette
  const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, Math.min(view.w, view.h) * 0.42, view.w / 2, view.h / 2, Math.max(view.w, view.h) * 0.78);
  vg.addColorStop(0, 'rgba(20,14,10,0)');
  vg.addColorStop(1, 'rgba(20,14,10,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, view.w, view.h);

  requestAnimationFrame(frame);
}

// ---------- input ----------
const KEY_DIRS = {
  ArrowEast: 'east', ArrowRight: 'east', d: 'east', D: 'east',
  ArrowLeft: 'west', a: 'west', A: 'west',
  ArrowDown: 'south', s: 'south', S: 'south',
  ArrowUp: 'north', w: 'north', W: 'north',
};
document.addEventListener('keydown', (ev) => {
  const key = ev.key;
  if (key === 'Shift' || key === 'Control' || key === 'Alt' || key === 'Meta') return;
  ensureAudio();
  if (mode === 'menu') {
    if (key === 'Enter' || key === ' ') { ev.preventDefault(); startLevel(1); }
    return;
  }
  if (key === 'Escape') { ev.preventDefault(); showMenu(); return; }
  if (key === 'p' || key === 'P') {
    ev.preventDefault();
    if (mode === 'flying') { mode = 'paused'; $('paused').hidden = false; }
    else if (mode === 'paused') { mode = 'flying'; $('paused').hidden = true; }
    return;
  }
  if (key === 'm' || key === 'M') {
    settings.muted = !settings.muted; persist();
    readout(settings.muted ? 'The moor is muted.' : 'Birdsong returns to the moor.');
    return;
  }
  if (mode !== 'flying') return;
  if ((key === 'R') && ev.shiftKey) {
    ev.preventDefault();
    if (!restartArmed) {
      restartArmed = true;
      readout('Fly this flight again? Press Shift+R again to confirm.');
    } else startLevel(level.id);
    return;
  }
  if (key === ' ') { ev.preventDefault(); doAction('wait'); return; }
  if (key === 'l' || key === 'L') { ev.preventDefault(); doAction('lure'); return; }
  const dir = KEY_DIRS[key];
  if (dir) { ev.preventDefault(); doAction(dir); }
});

function cellFromEvent(ev) {
  const x = Math.floor((ev.clientX - view.ox) / view.cell);
  const y = Math.floor((ev.clientY - view.oy) / view.cell);
  if (x < 0 || y < 0 || x >= level.w || y >= level.h) return null;
  return [x, y];
}
canvas.addEventListener('pointermove', (ev) => {
  hoverCell = cellFromEvent(ev);
  if (mode === 'flying' && hoverCell) {
    const d = manhattan(hoverCell, flight.falcon);
    canvas.style.cursor = d === 1 ? 'pointer' : 'default';
  }
});
canvas.addEventListener('pointerdown', (ev) => {
  ensureAudio();
  if (mode !== 'flying') return;
  const cell = cellFromEvent(ev);
  if (!cell) return;
  const dx = cell[0] - flight.falcon[0], dy = cell[1] - flight.falcon[1];
  if (Math.abs(dx) + Math.abs(dy) !== 1) {
    if (cell[0] === flight.falcon[0] && cell[1] === flight.falcon[1]) doAction('wait');
    else readout('One cell at a time — stoop to a neighbouring cell, or hover with Space.');
    return;
  }
  const name = Object.keys(DIRS).find((n) => DIRS[n][0] === dx && DIRS[n][1] === dy);
  doAction(name);
});

$('btn-wait').addEventListener('click', () => doAction('wait'));
$('btn-lure').addEventListener('click', () => doAction('lure'));
$('btn-restart').addEventListener('click', () => {
  if (mode === 'flying' || mode === 'ended') startLevel(level.id);
});
$('btn-menu').addEventListener('click', showMenu);
$('btn-next').addEventListener('click', () => startLevel(level.id + 1));
$('btn-again').addEventListener('click', () => startLevel(level.id));
$('btn-end-menu').addEventListener('click', showMenu);
$('set-shake').addEventListener('change', (e) => { settings.shake = e.target.checked; persist(); });
$('set-flash').addEventListener('change', (e) => { settings.flash = e.target.checked; persist(); });
$('set-volume').addEventListener('input', (e) => { settings.volume = e.target.value / 100; persist(); });

// ---------- boot / deep links ----------
const params = new URLSearchParams(location.search);
resize();
syncHud();
const deepLevel = parseInt(params.get('level') || '', 10);
if (deepLevel >= 1 && deepLevel <= LEVELS.length) startLevel(deepLevel);
else showMenu();
requestAnimationFrame(frame);

// test hook (playtests reach every flight; not player-facing)
window.__falcon = {
  version: VERSION,
  mode: () => mode,
  state: () => ({
    level: level.id, roman: level.roman, name: level.name,
    falcon: flight.falcon.slice(), hare: flight.hare.slice(),
    burrow: level.burrow.slice(), turns: flight.turns,
    par: level.par, budget: level.budget, status: flight.status,
    lastHareKind: flight.lastHareKind,
    hareHome: dist.get(flight.hare[0] + ',' + flight.hare[1]),
    systems: SYSTEMS,
    activeSystems: activeSystems(level),
    awaitingExtra: flight.awaitingExtra,
    lureLeft: flight.lureLeft,
    wind: level.wind || null,
    gustIn: activeSystems(level).wind
      ? SYSTEMS.wind.everyTurns - (flight.turns % SYSTEMS.wind.everyTurns) : null,
    sign: signsOf(level).length ? signsOf(level)[0].kind : null,
    signs: signsOf(level).map((s) => s.kind),
  }),
  startLevel,
  move: (action) => doAction(action),
  settings: () => ({ ...settings }),
};
