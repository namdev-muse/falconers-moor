// The Falconer's Moor v0.3.0 — pure simulation.
// A falcon stoops over the moor; a hare makes for her burrow.
// Move the falcon one cell (or hover) and the hare answers: she
// heads home, but shies and freezes when the falcon is close.
// Come at her from the burrow side and corner her against gorse
// and edge; chase her tail and you flush her home. Catch her
// inside the flight budget. No DOM, no randomness in the sim.
export const VERSION = '0.3.0';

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
    falcon: [6, 6], hare: [1, 0], burrow: [6, 5],
    gorse: [[4, 3], [7, 5], [7, 1], [1, 4], [8, 1], [3, 4]],
    par: 10, budget: 14,
    thermals: [[3, 2], [5, 4]],
    signs: [{ kind: 'thermal' }],
    hint: 'Thermals shimmer over the heather, still inert. Her burrow sits beside your perch — do not guard it, go north and turn her against the top edge.',
  },
  {
    id: 8, roman: 'VIII', name: 'Gusts over the Bracken', w: 10, h: 8,
    falcon: [7, 5], hare: [9, 1], burrow: [2, 7],
    gorse: [[4, 7], [8, 1], [0, 5], [6, 7], [3, 3], [7, 0], [9, 6], [7, 7], [5, 6], [9, 4]],
    par: 8, budget: 12,
    wind: 'east',
    signs: [{ kind: 'wind', dir: 'east' }],
    hint: 'The bracken bends east, but the wind does not push yet. She is pinned in the north-east — press her, then let her shy south into your stoop.',
  },
  {
    id: 9, roman: 'IX', name: 'The Lure Unswung', w: 10, h: 8,
    falcon: [4, 5], hare: [0, 3], burrow: [9, 6],
    gorse: [[7, 1], [0, 5], [3, 7], [2, 1], [1, 6], [7, 2]],
    par: 11, budget: 15,
    signs: [{ kind: 'lure', cell: [9, 0] }],
    hint: 'The lure rests unswung in the north-east. She runs south-east for home — feint north, drop south, and walk her back to the west edge.',
  },
  {
    id: 10, roman: 'X', name: 'Shimmer and Gust', w: 11, h: 8,
    falcon: [7, 1], hare: [10, 7], burrow: [1, 7],
    gorse: [[7, 0], [9, 5], [0, 0], [6, 0], [3, 7], [8, 7], [1, 3], [10, 1], [10, 6], [8, 3]],
    par: 9, budget: 13,
    thermals: [[5, 3], [8, 5]],
    wind: 'east',
    signs: [{ kind: 'thermal' }, { kind: 'wind', dir: 'east' }],
    hint: 'Thermal shimmer and an east gust, both inert signs. She is in the south-east corner with home due west — dive south and cut her off at the edge.',
  },
  {
    id: 11, roman: 'XI', name: 'Gust and Glove', w: 11, h: 9,
    falcon: [7, 4], hare: [0, 2], burrow: [3, 8],
    gorse: [[1, 5], [5, 0], [7, 7], [3, 7], [2, 3], [8, 5], [1, 3], [4, 0], [1, 0], [0, 7]],
    par: 11, budget: 15,
    wind: 'east',
    signs: [{ kind: 'wind', dir: 'east' }, { kind: 'lure', cell: [10, 0] }],
    hint: 'Wind in the bracken and the lure on the glove, both inert. Cross the whole moor west, then sweep south — she must not slip past you to the burrow.',
  },
  {
    id: 12, roman: 'XII', name: 'The Whole Moor', w: 12, h: 9,
    falcon: [1, 4], hare: [11, 2], burrow: [0, 4],
    gorse: [[6, 4], [10, 7], [7, 7], [4, 6], [7, 3], [3, 4], [6, 2], [0, 6], [2, 7]],
    par: 12, budget: 16,
    thermals: [[5, 2], [9, 5]],
    wind: 'east',
    signs: [{ kind: 'thermal' }, { kind: 'wind', dir: 'east' }, { kind: 'lure', cell: [11, 8] }],
    hint: 'Every sign on one moor — thermals, wind and lure, all inert. Her burrow is behind you in the west; meet her in the east and never let her past.',
  },
];

// Depth systems, sealed until M4 (wake VII / VIII / IX). Pure
// helpers below are bound and smoke-tested now; flags stay false.
export const SYSTEMS = {
  thermals: { wakes: 7, sealed: true },
  wind: { wakes: 8, sealed: true, everyTurns: 4 },
  lure: { wakes: 9, sealed: true, swings: 2 },
};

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

export function newFlight(level) {
  return {
    levelId: level.id,
    falcon: level.falcon.slice(),
    hare: level.hare.slice(),
    turns: 0,
    status: 'flying', // flying | caught | escaped | spent
    lastHareKind: null,
  };
}

// One falcon action: a direction name, or 'wait' (hover).
// Returns {ok, reason?, state, events[]} — denials are named and
// free (no turn spent, hare does not move).
export function applyMove(level, state, action, dist = burrowDistances(level)) {
  if (state.status !== 'flying') return { ok: false, reason: 'The flight is over.', state, events: [] };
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
  const next = {
    ...state,
    falcon: target,
    hare: state.hare.slice(),
    turns: state.turns + 1,
    events: undefined,
  };
  const events = [];
  if (target[0] === state.hare[0] && target[1] === state.hare[1]) {
    next.status = 'caught';
    next.lastHareKind = 'caught';
    events.push({ type: 'caught' });
    return { ok: true, state: next, events };
  }
  const answer = hareAnswer(level, target, state.hare, dist);
  next.hare = answer.to;
  next.lastHareKind = answer.kind;
  events.push({ type: 'hare', kind: answer.kind, from: state.hare.slice(), to: answer.to.slice() });
  if (answer.kind === 'home') {
    next.status = 'escaped';
    events.push({ type: 'escaped' });
  } else if (next.turns >= level.budget) {
    next.status = 'spent';
    events.push({ type: 'spent' });
  }
  return { ok: true, state: next, events };
}

export function rankFor(level, turns) {
  if (turns <= level.par) return 'S';
  if (turns <= level.par + 2) return 'A';
  return 'B';
}

// Exact BFS solver over (falcon, hare). Actions include 'wait'.
// Returns the optimal action list, or null if uncatchable.
export function solve(level, maxDepth = 16) {
  const dist = burrowDistances(level);
  const start = newFlight(level);
  const seen = new Set([key(...start.falcon) + '|' + key(...start.hare)]);
  const queue = [{ state: start, path: [] }];
  while (queue.length) {
    const { state, path } = queue.shift();
    if (path.length >= maxDepth) continue;
    for (const action of ['east', 'west', 'south', 'north', 'wait']) {
      const r = applyMove(level, state, action, dist);
      if (!r.ok) continue;
      if (r.state.status === 'caught') return [...path, action];
      if (r.state.status !== 'flying') continue;
      const k = key(...r.state.falcon) + '|' + key(...r.state.hare);
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push({ state: r.state, path: [...path, action] });
    }
  }
  return null;
}

// --- Sealed depth-system helpers (M4 binding rules) ---

// Thermals (VII): marked updraft cells. Landing on one grants an
// immediate extra step before the hare answers, once per turn.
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
