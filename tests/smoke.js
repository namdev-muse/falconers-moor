// The Falconer's Moor v0.3.0 — pure-sim smoke tests.
import {
  VERSION, LEVELS, SYSTEMS, newFlight, applyMove, hareAnswer,
  burrowDistances, solve, rankFor, isThermal, thermalExtraStep,
  windTurn, windPush, lureAnswer,
} from '../physics.js';

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}

check('version 0.3.0', VERSION === '0.3.0', VERSION);
check('twelve flights shipped', LEVELS.length === 12);
check('pars sawtooth 6/7/8/7/10/8/10/8/11/9/11/12', LEVELS.map((l) => l.par).join(',') === '6,7,8,7,10,8,10,8,11,9,11,12');
check('budgets par+4', LEVELS.every((l) => l.budget === l.par + 4));
check('systems sealed', SYSTEMS.thermals.sealed && SYSTEMS.wind.sealed && SYSTEMS.lure.sealed);
check('systems wake VII/VIII/IX',
  SYSTEMS.thermals.wakes === 7 && SYSTEMS.wind.wakes === 8 && SYSTEMS.lure.wakes === 9);

for (const level of LEVELS) {
  const dist = burrowDistances(level);
  check(`flight ${level.roman} hare can reach burrow`, dist.has(level.hare[0] + ',' + level.hare[1]));
  check(`flight ${level.roman} falcon/hare/burrow distinct`,
    new Set([level.falcon, level.hare, level.burrow].map((c) => c.join(','))).size === 3);
  const sol = solve(level);
  check(`flight ${level.roman} solver par ${level.par}`, sol && sol.length === level.par,
    sol && sol.join(' '));
  // replay solver line through the sim
  let state = newFlight(level);
  for (const action of sol) {
    const r = applyMove(level, state, action, dist);
    if (!r.ok) { state = null; break; }
    state = r.state;
  }
  check(`flight ${level.roman} solver line catches at par rank S`,
    state && state.status === 'caught' && state.turns === level.par &&
    rankFor(level, state.turns) === 'S');
}

// M2 signs: visible, named, inert — sim rules unchanged
{
  check('flight IV thermal sign', LEVELS[3].sign.kind === 'thermal' &&
    LEVELS[3].thermals.length === 2 &&
    LEVELS[3].thermals.every(([x, y]) => isThermal(LEVELS[3], x, y)));
  check('flight V wind sign east', LEVELS[4].sign.kind === 'wind' && LEVELS[4].wind === 'east');
  check('flight VI lure sign', LEVELS[5].sign.kind === 'lure' && LEVELS[5].sign.cell.join() === '8,1');
  check('flights I-III carry no sign', LEVELS.slice(0, 3).every((l) => !l.sign && !l.signs));
  // M3: VII-XII signs, combined on X-XII, still inert
  const kinds = (l) => (l.signs || []).map((s) => s.kind).join('+');
  check('flight VII thermal sign', kinds(LEVELS[6]) === 'thermal' && LEVELS[6].thermals.length === 2);
  check('flight VIII wind sign', kinds(LEVELS[7]) === 'wind' && LEVELS[7].wind === 'east');
  check('flight IX lure sign', kinds(LEVELS[8]) === 'lure');
  check('flight X thermal+wind signs', kinds(LEVELS[9]) === 'thermal+wind');
  check('flight XI wind+lure signs', kinds(LEVELS[10]) === 'wind+lure');
  check('flight XII all three signs', kinds(LEVELS[11]) === 'thermal+wind+lure');
  check('sign cells are open ground', LEVELS.every((l) => {
    const blocked = new Set([...l.gorse, l.falcon, l.hare, l.burrow].map((c) => c.join(',')));
    const cells = [...(l.thermals || []),
      ...((l.signs || []).filter((s) => s.cell).map((s) => s.cell)),
      ...(l.sign && l.sign.cell ? [l.sign.cell] : [])];
    return cells.every((c) => !blocked.has(c.join(',')) &&
      c[0] >= 0 && c[1] >= 0 && c[0] < l.w && c[1] < l.h);
  }));
  check('signs do not unseal systems',
    SYSTEMS.thermals.sealed && SYSTEMS.wind.sealed && SYSTEMS.lure.sealed);
  // thermal cell is traversable and grants nothing yet: falcon
  // beside a thermal stoops onto it, exactly one turn spent
  const lv = LEVELS[3];
  const beside = { ...newFlight(lv), falcon: [3, 3] }; // thermal at (4,3)
  const r = applyMove(lv, beside, 'east');
  check('thermal sign inert: one turn, hare answers once',
    r.ok && r.state.turns === 1 && r.state.falcon.join() === '4,3' &&
    r.events.filter((e) => e.type === 'hare').length === 1);
}

// denials are named and free
{
  const level = LEVELS[0];
  const state = newFlight(level);
  // falcon at (2,1); gorse at (1,2) is diagonal — step west then south into it
  let r = applyMove(level, state, 'west');
  check('legal stoop spends a turn', r.ok && r.state.turns === 1);
  const before = r.state;
  r = applyMove(level, before, 'south'); // (1,2) is gorse
  check('gorse denial named', !r.ok && /Gorse/.test(r.reason), r.reason);
  check('gorse denial free', r.state.turns === before.turns &&
    r.state.hare.join() === before.hare.join());
  const edge = { ...newFlight(level), falcon: [0, 0] };
  r = applyMove(level, edge, 'west');
  check('edge denial named', !r.ok && /moor ends/.test(r.reason), r.reason);
  const nearBurrow = { ...newFlight(level), falcon: [7, 4] };
  r = applyMove(level, nearBurrow, 'south'); // burrow (7,5)
  check('burrow denial named', !r.ok && /burrow mouth/.test(r.reason), r.reason);
  r = applyMove(level, state, 'wait');
  check('hover spends a turn, hare answers', r.ok && r.state.turns === 1 &&
    r.events.some((e) => e.type === 'hare'));
}

// hare behaviour: bolts home when far, freezes/shies when pressed
{
  const level = LEVELS[0];
  const dist = burrowDistances(level);
  const far = hareAnswer(level, [2, 1], [0, 6], dist);
  check('hare bolts toward burrow when falcon far', far.kind === 'bolt', far.kind);
  const pressed = hareAnswer(level, [2, 5], [2, 6], dist);
  check('hare freezes or shies when falcon adjacent',
    pressed.kind === 'freeze' || pressed.kind === 'shy', pressed.kind);
  const dash = hareAnswer(level, [0, 0], [7, 6], dist);
  check('hare dashes home when beside burrow', dash.kind === 'home', dash.kind);
}

// escape and spent endings
{
  const level = LEVELS[0];
  let state = newFlight(level);
  let guard = 0;
  while (state.status === 'flying' && guard++ < 30) {
    state = applyMove(level, state, 'wait').state;
  }
  check('hovering forever lets her escape or spends the budget',
    state.status === 'escaped' || state.status === 'spent', state.status);
}

// ranks
check('rank S at par', rankFor(LEVELS[0], 6) === 'S');
check('rank A at par+2', rankFor(LEVELS[0], 8) === 'A');
check('rank B inside budget', rankFor(LEVELS[0], 10) === 'B');

// sealed helpers behave per binding rules
{
  const fake = { ...LEVELS[0], thermals: [[3, 3]], wind: 'east' };
  check('isThermal finds marked cell', isThermal(fake, 3, 3) && !isThermal(fake, 0, 0));
  check('thermal grants one extra step', thermalExtraStep(fake, [3, 3], false) &&
    !thermalExtraStep(fake, [3, 3], true) && !thermalExtraStep(fake, [0, 0], false));
  check('wind turns every 4th', windTurn(4) && windTurn(8) && !windTurn(0) && !windTurn(5));
  const pushed = windPush(fake, [4, 1]);
  check('wind pushes east into open cell', pushed.pushed && pushed.to.join() === '5,1');
  const blocked = windPush(fake, [0, 2]); // east is gorse (1,2)
  check('wind push blocked by gorse is named by pushed=false',
    !blocked.pushed && blocked.to.join() === '0,2');
  const lured = lureAnswer(LEVELS[0], [2, 1], [0, 6]);
  check('lure draws hare toward falcon',
    Math.abs(lured[0] - 2) + Math.abs(lured[1] - 1) <
    Math.abs(0 - 2) + Math.abs(6 - 1), lured.join());
}

console.log(`\nsmoke: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
