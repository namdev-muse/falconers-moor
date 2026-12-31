// The Falconer's Moor v0.5.0 — pure simulation.
// A falcon stoops over the moor; a hare makes for her burrow.
// Move the falcon one cell (or hover) and the hare answers: she
// heads home, but shies and freezes when the falcon is close.
// Come at her from the burrow side and corner her against gorse
// and edge; chase her tail and you flush her home. Catch her
// inside the flight budget. No DOM, no randomness in the sim.
export const VERSION = '0.5.0';

export const DIRS = {
  east: [1, 0], west: [-1, 0], south: [0, 1], north: [0, -1],
};
// Hare candidate order is part of the rules (deterministic ties):
// stay, east, west, south, north.
const HARE_CANDIDATES = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];

export const LEVELS = [
  {
    id: 1, roman: 'I', name: 'First Flight', w: 9, h: 7,
    falcon: [2, 1], hare: [0, 6], burrow: [7, 5],
    gorse: [[1, 2], [3, 2], [3, 5], [4, 4], [4, 6], [5, 0]],
    par: 6, budget: 10,
    hint: 'She makes for her burrow in the east. Come at her from the burrow side — chase her tail and you flush her home.',
  },
  {
    id: 2, roman: 'II', name: 'The Gorse Corner', w: 9, h: 7,
    falcon: [5, 4], hare: [7, 1], burrow: [7, 6],
    gorse: [[0, 1], [1, 6], [3, 4], [4, 6], [6, 0], [7, 2], [7, 5], [8, 1]],
    par: 7, budget: 11,
    hint: 'Gorse guards her east and south. Pin her in the north-east corner before she slips down to the burrow.',
  },
  {
    id: 3, roman: 'III', name: 'The Long Moor', w: 10, h: 8,
    falcon: [4, 3], hare: [0, 7], burrow: [7, 7],
    gorse: [[1, 7], [3, 7], [4, 4], [6, 4], [8, 7], [9, 2]],
    par: 8, budget: 12,
    hint: 'A long moor and a straight run home along the south edge. Head her off, then walk her back into the corner.',
  },
  {
    id: 4, roman: 'IV', name: 'Shimmer over the Heather', w: 9, h: 7,
    falcon: [2, 5], hare: [0, 3], burrow: [8, 6],
    gorse: [[3, 2], [5, 5], [7, 4], [5, 1], [0, 5], [4, 0], [0, 1]],
    par: 7, budget: 11,
    thermals: [[4, 3], [6, 2]],
    sign: { kind: 'thermal' },
    hint: 'A thermal shimmers over the heather — a sign only, inert until flight VII. She makes south-east for home; turn her back against the west edge.',
  },
  {
    id: 5, roman: 'V', name: 'Wind in the Bracken', w: 11, h: 8,
    falcon: [6, 3], hare: [1, 5], burrow: [7, 7],
    gorse: [[2, 1], [0, 6], [4, 2], [3, 5], [6, 2], [1, 2], [7, 1], [0, 0], [7, 5], [1, 3]],
    par: 10, budget: 14,
    wind: 'east',
    sign: { kind: 'wind', dir: 'east' },
    hint: 'The bracken bends east under a moor wind that does not yet push — it wakes in flight VIII. She runs south-east for home; meet her from the burrow side.',
  },
  {
    id: 6, roman: 'VI', name: 'The Lure on the Glove', w: 9, h: 7,
    falcon: [5, 3], hare: [1, 6], burrow: [7, 6],
    gorse: [[6, 5], [7, 4], [8, 0], [0, 5], [4, 3], [3, 3], [6, 2], [5, 0]],
    par: 8, budget: 12,
    sign: { kind: 'lure', cell: [8, 1] },
    hint: 'The lure rests on the glove in the north-east, inert until flight IX. She is in the south-west with home due east — drop south first, then walk her back.',
  },
  {
    id: 7, roman: 'VII', name: 'Where the Air Rises', w: 9, h: 7,
    falcon: [5, 6], hare: [0, 2], burrow: [6, 0],
    gorse: [[8, 2], [1, 5], [6, 2], [3, 5], [6, 6], [4, 3]],
    par: 10, budget: 14,
    thermals: [[4, 6], [2, 1]],
    signs: [{ kind: 'thermal' }],
    hint: 'The thermals wake: land on a shimmer and stoop again at once, before she answers — one extra step, no turn spent. She makes north-east for home; ride the rising air and turn her against the west edge.',
  },
  {
    id: 8, roman: 'VIII', name: 'Gusts over the Bracken', w: 10, h: 8,
    falcon: [6, 6], hare: [0, 4], burrow: [7, 0],
    gorse: [[8, 5], [0, 7], [6, 0], [2, 3], [2, 0], [2, 6], [9, 2], [8, 1], [7, 3]],
    par: 9, budget: 13,
    wind: 'east',
    signs: [{ kind: 'wind', dir: 'east' }],
    hint: 'The moor wind wakes: every fourth stoop, after she answers, a gust shoves the falcon east — the journal chip counts it down. She runs north-east for home; plan where the gust will leave you.',
  },
  {
    id: 9, roman: 'IX', name: 'Swing the Lure', w: 10, h: 8,
    falcon: [2, 0], hare: [4, 7], burrow: [9, 3],
    gorse: [[7, 1], [0, 5], [3, 7], [2, 1], [1, 6], [7, 2]],
    par: 11, budget: 15,
    signs: [{ kind: 'lure', cell: [9, 7] }],
    hint: 'The lure wakes: press L to swing it — two swings a flight — and she comes to the falcon instead of home, at the cost of the stoop. She runs east for her burrow; pull her off that line, then corner her.',
  },
  {
    id: 10, roman: 'X', name: 'Shimmer and Gust', w: 11, h: 8,
    falcon: [10, 2], hare: [7, 0], burrow: [2, 7],
    gorse: [[1, 2], [6, 7], [8, 2], [7, 5], [2, 3], [2, 2], [0, 0], [1, 0], [0, 5]],
    par: 9, budget: 13,
    thermals: [[9, 1], [6, 3]],
    wind: 'east',
    signs: [{ kind: 'thermal' }, { kind: 'wind', dir: 'east' }],
    hint: 'Thermals and the east gust together: an extra step can cut her line home, but every fourth stoop the gust blows you east. Her burrow is south-west — get to that side of her and stay there.',
  },
  {
    id: 11, roman: 'XI', name: 'Gust and Glove', w: 11, h: 9,
    falcon: [2, 0], hare: [0, 8], burrow: [10, 3],
    gorse: [[0, 6], [9, 2], [6, 2], [8, 5], [1, 2], [1, 5], [8, 6], [1, 3], [9, 8], [1, 1]],
    par: 11, budget: 15,
    wind: 'east',
    signs: [{ kind: 'wind', dir: 'east' }, { kind: 'lure', cell: [10, 8] }],
    hint: 'Gust and lure together: swing the lure (L) to pull her off the burrow line, but count the gust — it shoves you east every fourth stoop, lure turns included. She is in the south-west with home far east.',
  },
  {
    id: 12, roman: 'XII', name: 'The Whole Moor', w: 12, h: 9,
    falcon: [3, 1], hare: [3, 8], burrow: [11, 6],
    gorse: [[3, 7], [1, 6], [6, 3], [10, 7], [1, 0], [5, 0], [3, 6], [9, 3], [9, 0], [7, 8]],
    par: 12, budget: 16,
    thermals: [[9, 1], [8, 3]],
    wind: 'west',
    signs: [{ kind: 'thermal' }, { kind: 'wind', dir: 'west' }, { kind: 'lure', cell: [2, 0] }],
    hint: 'The whole moor awake — thermals for the extra step, a west gust every fourth stoop, two lure swings (L) to pull her off home. Her burrow is far east; meet her on that side and never let her past.',
  },
];

// Depth systems, unsealed at M4 (wake VII / VIII / IX). A system
// is live only on flights at or past its wake flight that carry
// its sign; the IV-VI signs stay inert teaching signs.
export const SYSTEMS = {
  thermals: { wakes: 7, sealed: false },
  wind: { wakes: 8, sealed: false, everyTurns: 4 },
  lure: { wakes: 9, sealed: false, swings: 2 },
};

// Which systems bind on this flight. opts.disable (array of
// 'thermals'|'wind'|'lure') exists for ablation evidence: solve
// with a system off and compare pars.
export function activeSystems(level, opts = {}) {
  const kinds = (level.signs || (level.sign ? [level.sign] : [])).map((s) => s.kind);
  const off = new Set(opts.disable || []);
  return {
    thermals: level.id >= SYSTEMS.thermals.wakes && kinds.includes('thermal') && !off.has('thermals'),
    wind: level.id >= SYSTEMS.wind.wakes && kinds.includes('wind') && !off.has('wind'),
    lure: level.id >= SYSTEMS.lure.wakes && kinds.includes('lure') && !off.has('lure'),
  };
}

const key = (x, y) => x + ',' + y;
export function gorseSet(level) {
  return new Set(level.gorse.map(([x, y]) => key(x, y)));
}
export function inBounds(level, x, y) {
  return x >= 0 && y >= 0 && x < level.w && y < level.h;
}
export function isGorse(level, x, y) {
  return level.gorse.some(([gx, gy]) => gx === x && gy === y);
}
export const manhattan = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

// BFS distance-to-burrow over open cells (gorse blocks the hare;
// the falcon's cell is handled by the caller).
export function burrowDistances(level) {
  const dist = new Map([[key(level.burrow[0], level.burrow[1]), 0]]);
  const queue = [level.burrow];
  while (queue.length) {
    const [x, y] = queue.shift();
    const d = dist.get(key(x, y));
    for (const [dx, dy] of Object.values(DIRS)) {
      const nx = x + dx, ny = y + dy;
      if (!inBounds(level, nx, ny) || isGorse(level, nx, ny)) continue;
      if (dist.has(key(nx, ny))) continue;
      dist.set(key(nx, ny), d + 1);
      queue.push([nx, ny]);
    }
  }
  return dist;
}

// The hare's answer to a falcon at `falcon`, from `hare`.
// Score: 2 * burrow distance - falcon distance, +6 fear for
// stepping within one cell of the falcon (unless it is the
// burrow dash itself), +0.5 for staying put. Lowest score wins;
// ties break by candidate order. Returns {to, kind} where kind
// is 'home' (reached burrow), 'freeze' (stayed), 'shy' (moved
// away from home) or 'bolt' (moved toward home).
export function hareAnswer(level, falcon, hare, dist = burrowDistances(level)) {
  let best = null, bestScore = Infinity;
  for (const [dx, dy] of HARE_CANDIDATES) {
    const c = [hare[0] + dx, hare[1] + dy];
    if (!inBounds(level, c[0], c[1]) || isGorse(level, c[0], c[1])) continue;
    if (c[0] === falcon[0] && c[1] === falcon[1]) continue;
    const bd = dist.get(key(c[0], c[1]));
    if (bd === undefined) continue;
    const fd = manhattan(c, falcon);
    const isBurrow = c[0] === level.burrow[0] && c[1] === level.burrow[1];
    const fear = !isBurrow && fd <= 1 ? 6 : 0;
    const score = 2 * bd - fd + fear + (dx === 0 && dy === 0 ? 0.5 : 0);
    if (score < bestScore) { bestScore = score; best = c; }
  }
  const to = best || hare.slice();
  const before = dist.get(key(hare[0], hare[1]));
  const after = dist.get(key(to[0], to[1]));
  let kind = 'bolt';
  if (to[0] === level.burrow[0] && to[1] === level.burrow[1]) kind = 'home';
  else if (to[0] === hare[0] && to[1] === hare[1]) kind = 'freeze';
  else if (after > before) kind = 'shy';
  return { to, kind };
}

export function newFlight(level, opts = {}) {
  const active = activeSystems(level, opts);
  return {
    levelId: level.id,
    falcon: level.falcon.slice(),
    hare: level.hare.slice(),
    turns: 0,
    status: 'flying', // flying | caught | escaped | spent
    lastHareKind: null,
    // M4 depth-system state: a thermal extra step waiting to be
    // flown, and lure swings left on this flight.
    awaitingExtra: false,
    lureLeft: active.lure ? SYSTEMS.lure.swings : 0,
  };
}

// After the hare has answered (or been lured): the moor wind,
// then the escape/spent checks. Resolution order per GOAL.md:
// falcon move -> catch check -> hare answer -> wind push ->
// escape/spent check. No system fires on the catching stoop,
// and the gust does not blow once she is down the burrow.
function settleTurn(level, next, events, active) {
  if (next.hare[0] === level.burrow[0] && next.hare[1] === level.burrow[1]) {
    next.status = 'escaped';
    next.lastHareKind = 'home';
    events.push({ type: 'escaped' });
    return { ok: true, state: next, events };
  }
  if (active.wind && windTurn(next.turns)) {
    const push = windPush(level, next.falcon);
    events.push({
      type: 'wind', dir: level.wind || 'east', pushed: push.pushed,
      from: next.falcon.slice(), to: push.to.slice(),
    });
    next.falcon = push.to;
    if (push.pushed && push.to[0] === next.hare[0] && push.to[1] === next.hare[1]) {
      next.status = 'caught';
      next.lastHareKind = 'caught';
      events.push({ type: 'caught', via: 'wind' });
      return { ok: true, state: next, events };
    }
  }
  if (next.turns >= level.budget) {
    next.status = 'spent';
    events.push({ type: 'spent' });
  }
  return { ok: true, state: next, events };
}

function hareAnswers(level, next, events, active, dist, lured) {
  const from = next.hare.slice();
  if (lured) {
    next.hare = lureAnswer(level, next.falcon, next.hare);
    const moved = next.hare[0] !== from[0] || next.hare[1] !== from[1];
    next.lastHareKind = 'lured';
    events.push({ type: 'hare', kind: 'lured', moved, from, to: next.hare.slice() });
  } else {
    const answer = hareAnswer(level, next.falcon, next.hare, dist);
    next.hare = answer.to;
    next.lastHareKind = answer.kind;
    events.push({ type: 'hare', kind: answer.kind, from, to: answer.to.slice() });
  }
  return settleTurn(level, next, events, active);
}

// One falcon action: a direction name, 'wait' (hover) or 'lure'
// (swing the lure, IX+). Returns {ok, reason?, state, events[]} —
// denials are named and free (no turn spent, hare does not move).
// A turn is one hare answer: landing on a thermal (VII+) holds
// her answer while the falcon stoops once more for free.
export function applyMove(level, state, action, dist = burrowDistances(level), opts = {}) {
  if (state.status !== 'flying') return { ok: false, reason: 'The flight is over.', state, events: [] };
  const active = activeSystems(level, opts);
  const events = [];

  if (action === 'lure') {
    if (state.awaitingExtra)
      return { ok: false, reason: 'Ride the thermal first — stoop once more before she answers.', state, events: [] };
    if (!active.lure)
      return { ok: false, reason: level.id < SYSTEMS.lure.wakes
        ? 'The lure is still sealed in the journal — it wakes in flight IX.'
        : 'No lure on this flight.', state, events: [] };
    if (state.lureLeft <= 0)
      return { ok: false, reason: 'Both lure swings are spent — she will not come again.', state, events: [] };
    const next = {
      ...state, falcon: state.falcon.slice(), hare: state.hare.slice(),
      turns: state.turns + 1, lureLeft: state.lureLeft - 1, awaitingExtra: false,
    };
    events.push({ type: 'lure', swingsLeft: next.lureLeft });
    return hareAnswers(level, next, events, active, dist, true);
  }

  let target = state.falcon.slice();
  if (action !== 'wait') {
    const d = DIRS[action];
    if (!d) return { ok: false, reason: 'No such stoop.', state, events: [] };
    target = [state.falcon[0] + d[0], state.falcon[1] + d[1]];
    if (!inBounds(level, target[0], target[1]))
      return { ok: false, reason: 'The moor ends there — the falcon will not stoop past the edge.', state, events: [] };
    if (isGorse(level, target[0], target[1]))
      return { ok: false, reason: 'Gorse — she will not stoop into the thicket.', state, events: [] };
    if (target[0] === level.burrow[0] && target[1] === level.burrow[1])
      return { ok: false, reason: 'The burrow mouth — too low and dark to stoop into.', state, events: [] };
  }

  const extra = state.awaitingExtra;
  const next = {
    ...state,
    falcon: target,
    hare: state.hare.slice(),
    turns: extra ? state.turns : state.turns + 1,
    awaitingExtra: false,
  };
  if (extra) events.push({ type: 'extra-step' });
  // catch check before any system fires
  if (target[0] === state.hare[0] && target[1] === state.hare[1]) {
    next.status = 'caught';
    next.lastHareKind = 'caught';
    events.push({ type: 'caught', via: extra ? 'thermal' : 'stoop' });
    return { ok: true, state: next, events };
  }
  // thermal: landing on an updraft holds the hare's answer while
  // the falcon stoops once more, once per turn (the extra step
  // itself never chains, and a wind push onto a thermal does
  // not trigger one — only a stoop landing does)
  if (!extra && action !== 'wait' && active.thermals && isThermal(level, target[0], target[1])) {
    next.awaitingExtra = true;
    events.push({ type: 'thermal', cell: target.slice() });
    return { ok: true, state: next, events };
  }
  return hareAnswers(level, next, events, active, dist, false);
}

export function rankFor(level, turns) {
  if (turns <= level.par) return 'S';
  if (turns <= level.par + 2) return 'A';
  return 'B';
}

// Replay an action list; returns the final state (or null if a
// denial interrupts the line).
export function replay(level, actions, opts = {}) {
  const dist = burrowDistances(level);
  let state = newFlight(level, opts);
  for (const action of actions) {
    const r = applyMove(level, state, action, dist, opts);
    if (!r.ok) return null;
    state = r.state;
  }
  return state;
}

// Exact solver over (falcon, hare, lure swings, thermal pending,
// turn modulo the gust). Cost is turns (hare answers); a thermal
// extra step is free, so this is Dijkstra, not plain BFS. Ties
// prefer lines that actually use the depth systems, so the
// certified line shows the systems working. Returns the optimal
// action list, or null if uncatchable inside maxTurns.
export function solve(level, maxTurns = 20, opts = {}) {
  const dist = burrowDistances(level);
  const start = newFlight(level, opts);
  const stateKey = (st) => key(...st.falcon) + '|' + key(...st.hare) +
    '|' + st.lureLeft + '|' + (st.awaitingExtra ? 1 : 0) + '|' + (st.turns % SYSTEMS.wind.everyTurns);
  const best = new Map([[stateKey(start), [0, 0, 0]]]);
  // tiny binary heap on (turns, -systemUses, actions)
  const heap = [{ state: start, path: [], uses: 0 }];
  const cost = (n) => [n.state.turns, -n.uses, n.path.length];
  const less = (a, b) => {
    const ca = cost(a), cb = cost(b);
    return ca[0] !== cb[0] ? ca[0] < cb[0] : ca[1] !== cb[1] ? ca[1] < cb[1] : ca[2] < cb[2];
  };
  const push = (n) => {
    heap.push(n);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!less(heap[i], heap[parent])) break;
      [heap[i], heap[parent]] = [heap[parent], heap[i]];
      i = parent;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < heap.length && less(heap[l], heap[m])) m = l;
        if (r < heap.length && less(heap[r], heap[m])) m = r;
        if (m === i) break;
        [heap[i], heap[m]] = [heap[m], heap[i]];
        i = m;
      }
    }
    return top;
  };
  while (heap.length) {
    const node = pop();
    const { state, path } = node;
    if (state.turns > maxTurns) continue;
    for (const action of ['east', 'west', 'south', 'north', 'wait', 'lure']) {
      const r = applyMove(level, state, action, dist, opts);
      if (!r.ok) continue;
      const uses = node.uses + r.events.filter((e) =>
        e.type === 'thermal' || e.type === 'lure' || (e.type === 'wind' && e.pushed)).length;
      if (r.state.status === 'caught') return [...path, action];
      if (r.state.status !== 'flying') continue;
      const child = { state: r.state, path: [...path, action], uses };
      const k = stateKey(r.state);
      const c = cost(child);
      const seen = best.get(k);
      if (seen && (seen[0] < c[0] || (seen[0] === c[0] &&
        (seen[1] < c[1] || (seen[1] === c[1] && seen[2] <= c[2]))))) continue;
      best.set(k, c);
      push(child);
    }
  }
  return null;
}

// --- Depth-system helpers (M4 binding rules, live) ---

// Thermals (VII): marked updraft cells. Landing on one grants an
// immediate extra step before the hare answers, once per turn.
// The extra step costs no turn; declining it is a hover.
export function isThermal(level, x, y) {
  return (level.thermals || []).some(([tx, ty]) => tx === x && ty === y);
}
export function thermalExtraStep(level, falcon, usedThisTurn) {
  return !usedThisTurn && isThermal(level, falcon[0], falcon[1]);
}

// Wind (VIII): every 4th turn, after the hare answers, the wind
// pushes the falcon one cell in the level's wind direction if
// that cell is open; a blocked push is named, never silent.
// Resolution order: falcon move -> catch check -> hare answer ->
// wind push -> escape/spent check. No system fires on the
// catching turn.
export function windTurn(turn) {
  return turn > 0 && turn % SYSTEMS.wind.everyTurns === 0;
}
export function windPush(level, falcon) {
  const dir = DIRS[level.wind || 'east'];
  const to = [falcon[0] + dir[0], falcon[1] + dir[1]];
  if (!inBounds(level, to[0], to[1]) || isGorse(level, to[0], to[1]) ||
      (to[0] === level.burrow[0] && to[1] === level.burrow[1])) {
    return { to: falcon.slice(), pushed: false };
  }
  return { to, pushed: true };
}

// Lure (IX): swinging the lure costs the turn (falcon hovers);
// the hare's answer that turn is toward the falcon instead of
// home — she minimises falcon distance, ignoring burrow and
// fear, but will not enter the falcon's cell. Two swings a flight.
export function lureAnswer(level, falcon, hare) {
  let best = null, bestScore = Infinity;
  for (const [dx, dy] of HARE_CANDIDATES) {
    const c = [hare[0] + dx, hare[1] + dy];
    if (!inBounds(level, c[0], c[1]) || isGorse(level, c[0], c[1])) continue;
    if (c[0] === falcon[0] && c[1] === falcon[1]) continue;
    const score = manhattan(c, falcon) + (dx === 0 && dy === 0 ? 0.5 : 0);
    if (score < bestScore) { bestScore = score; best = c; }
  }
  return best || hare.slice();
}
