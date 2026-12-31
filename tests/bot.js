// The Falconer's Moor v0.4.0 — bot certification.
// Solver wins at par rank S; greedy chase-the-hare fails;
// random stooping wins <=5%; hovering forever never wins.
import {
  LEVELS, DIRS, newFlight, applyMove, solve, replay, rankFor,
  burrowDistances, activeSystems,
} from '../physics.js';

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}

// seeded RNG (mulberry32) so metrics are reproducible
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ACTIONS = ['east', 'west', 'south', 'north', 'wait', 'lure'];
function legalActions(level, state, dist) {
  return ACTIONS.filter((a) => applyMove(level, state, a, dist).ok);
}

for (const level of LEVELS) {
  const dist = burrowDistances(level);
  const sol = solve(level, level.budget);
  const solEnd = sol && replay(level, sol);
  check(`flight ${level.roman} solver wins at par ${level.par} rank S`,
    solEnd && solEnd.status === 'caught' && solEnd.turns === level.par &&
    rankFor(level, solEnd.turns) === 'S', sol && sol.join(' '));
  console.log(`    flight ${level.roman} ${level.name}: par ${level.par}, budget ${level.budget}, line ${sol.join(' ')}`);

  // greedy: always stoop to the cell nearest the hare (ties in
  // ACTIONS order) — the tail-chase that must flush her home
  let state = newFlight(level);
  while (state.status === 'flying') {
    const options = legalActions(level, state, dist)
      .filter((a) => DIRS[a])
      .map((a) => {
        const d = DIRS[a];
        const cell = [state.falcon[0] + d[0], state.falcon[1] + d[1]];
        return { a, cell, dist: Math.abs(cell[0] - state.hare[0]) + Math.abs(cell[1] - state.hare[1]) };
      })
      // nearest cell, ties in reading order (top-to-bottom, left-to-right)
      .sort((x, y) => x.dist - y.dist || x.cell[1] - y.cell[1] || x.cell[0] - y.cell[0]);
    state = applyMove(level, state, options[0].a, dist).state;
  }
  check(`flight ${level.roman} greedy tail-chase fails`, state.status !== 'caught', state.status);
  console.log(`    flight ${level.roman} greedy ends ${state.status} after ${state.turns} stoops`);

  // random legal stooping, 2000 seeded trials
  const rand = rng(1000 + level.id);
  let wins = 0;
  const trials = 2000;
  for (let t = 0; t < trials; t++) {
    let s = newFlight(level);
    while (s.status === 'flying') {
      const legal = legalActions(level, s, dist);
      s = applyMove(level, s, legal[(rand() * legal.length) | 0], dist).state;
    }
    if (s.status === 'caught') wins++;
  }
  check(`flight ${level.roman} random win rate <= 5%`, wins / trials <= 0.05,
    `${wins}/${trials}`);
  console.log(`    flight ${level.roman} random wins ${wins}/${trials} (${(100 * wins / trials).toFixed(1)}%)`);

  // no-input: hover forever
  let idle = newFlight(level);
  while (idle.status === 'flying') idle = applyMove(level, idle, 'wait', dist).state;
  check(`flight ${level.roman} no-input does not win`, idle.status !== 'caught', idle.status);

  // M4: every live system is used by the solver line and is
  // load-bearing — switch it off and par worsens by 2+ turns
  // (wind may also load as a hazard: par improves by 2+ with it
  // off) or the flight becomes uncatchable inside the budget.
  const active = activeSystems(level);
  for (const sys of ['thermals', 'wind', 'lure']) {
    if (!active[sys]) continue;
    let s2 = newFlight(level);
    let used = 0;
    for (const a of sol) {
      const r = applyMove(level, s2, a, dist);
      s2 = r.state;
      used += r.events.filter((e) =>
        (sys === 'thermals' && e.type === 'thermal') ||
        (sys === 'lure' && e.type === 'lure') ||
        (sys === 'wind' && e.type === 'wind' && e.pushed)).length;
    }
    check(`flight ${level.roman} solver line uses ${sys}`, used >= 1, used);
    const offSol = solve(level, level.budget, { disable: [sys] });
    const offPar = offSol ? replay(level, offSol, { disable: [sys] }).turns : null;
    const loadBearing = offPar === null ||
      (sys === 'wind' ? Math.abs(offPar - level.par) >= 2 : offPar >= level.par + 2);
    check(`flight ${level.roman} ${sys} load-bearing (ablation)`,
      loadBearing, `par ${level.par}, ${sys} off: ${offPar === null ? 'uncatchable in budget' : offPar}`);
    console.log(`    flight ${level.roman} ${sys}: used x${used}, ablation par ${offPar === null ? 'none in budget' : offPar}`);
  }
}

console.log(`\nbot: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
