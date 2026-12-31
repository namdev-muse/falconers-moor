# The Falconer's Moor

A 2D falconry pursuit puzzle for the browser. A hare is out on the
dawn moor and making for her burrow. Stoop the falcon one cell at
a time — she answers every stoop. Come at her from the burrow
side and corner her against gorse and edge; chase her tail and
you flush her home.

**Play:** https://namdev-muse.github.io/falconers-moor/

![The field journal over the moor](docs/screenshots/menu.png)

## How to play

- **Arrow keys / WASD** stoop the falcon one cell; **click** a
  neighbouring cell to stoop there; **Space** hovers (the hare
  still answers). From flight IX, **L** (or the journal button)
  will swing the lure. **Shift+R** twice flies the flight again,
  **P** pauses, **M** mutes, **Esc** opens the journal.
- After every stoop the hare moves one cell. She heads for her
  burrow, but she **shies and freezes** when the falcon is close —
  stepping next to the falcon frightens her more than the long
  way home. That fear is the tool: approach from the burrow side,
  turn her, and walk her into a corner of gorse and moor-edge.
- Gorse thickets block both birds and hare; the falcon will not
  stoop into gorse, the burrow mouth, or past the moor's edge.
  Every refusal is named and free.
- Catch her inside the flight budget. Rank **S** at par, **A**
  within two stoops of par, **B** inside the budget. Best ranks
  are pressed into the journal.
- Hovering a neighbouring cell lights it — where the falcon *can*
  stoop, never where she *should*. The readout names what the
  hare did and how many bounds she is from home.

## The flights

| Flight | Name | Par | Budget | Lesson |
|--------|------|-----|--------|--------|
| I | First Flight | 6 | 10 | Come from the burrow side |
| II | The Gorse Corner | 7 | 11 | Pin her in the gorse corner |
| III | The Long Moor | 8 | 12 | Head off the straight run home |
| IV | Shimmer over the Heather | 7 | 11 | Turn her back against the west edge |
| V | Wind in the Bracken | 10 | 14 | Meet her from the burrow side |
| VI | The Lure on the Glove | 8 | 12 | Drop south, then walk her back |
| VII | Where the Air Rises | 10 | 14 | Thermals wake: ride the extra step |
| VIII | Gusts over the Bracken | 9 | 13 | The wind wakes: count the east gust |
| IX | Swing the Lure | 11 | 15 | The lure wakes: pull her off home |
| X | Shimmer and Gust | 9 | 13 | Extra step vs the east gust |
| XI | Gust and Glove | 11 | 15 | Lure her, but count the gust |
| XII | The Whole Moor | 12 | 16 | All three systems; west gust |

All twelve flights stand open in the journal. The three depth
systems show as inert signs in flights IV–VI, then wake one at
a time and combine: **thermals** (VII — land on a shimmering
updraft and stoop once more before she answers, no turn spent,
once per turn), the **moor wind** (VIII — every fourth stoop,
after she answers, a gust shoves the falcon one cell downwind;
the journal chip counts it down, a blocked gust is named), and
the **lure** (IX — press **L** to swing the lure, two swings a
flight; she comes to the falcon instead of home, at the cost of
the stoop). No system fires on the catching stoop. Flights
VII–XII were re-searched under the binding rules: every solver
line uses its flight's systems, and ablation proves each one
load-bearing — switch a system off and par worsens by two or
more turns (or the flight is uncatchable inside its budget;
XII's west gust loads as a hazard).

Every flight is solver-certified: an exact Dijkstra over
(falcon, hare, lure swings, thermal pending, gust phase) proves
the par, and bot harnesses prove that
greedy tail-chasing fails every flight, random stooping wins at
most 0.1% over 2000 seeded trials, and hovering forever never
wins.

## Tech

- Vanilla Canvas 2D, no build step, static files on GitHub Pages.
- `physics.js` is a pure deterministic sim (no DOM, no
  randomness): hare behaviour, denials, ranks, the exact solver,
  and the binding thermals/wind/lure rules.
- `game.js` paints the dawn moor — heather and bracken, gorse
  clumps in flower, burrow mound, authored falcon and hare,
  drifting mist, low sun — with a field-journal HUD, wax-seal
  rank stamp and synthesized WebAudio (wing rush, hare thump,
  dawn birdsong). Settings (shake, flashing, volume) persist.
- Desktop-first; portrait stays playable. Deep links for
  playtests: `?level=N` starts flight N, `?unlock=1` is accepted.

## Tests

```sh
npm test              # smoke + bot + tail-check
npm run smoke         # pure-sim rules, solver pars, depth systems
npm run bot           # solver / greedy / random / ablation metrics
npm run tail-check    # shipped files, version strings, identity
npm run render-check  # headless Firefox: menu, play, win, fail,
                      # flights III–XII, motion sequence, portrait and wide screenshots
npm run serve         # local server on port 8998
```

## Version

v0.5.0 — M5: the PEAK presentation pass — painted moor texture
(heather sprigs, bracken fronds, moss, stone) cached per flight,
authored falcon/hare/gorse detail, dawn rays and foreground
bracken, showpiece field-journal menu, label-collision rules so
every readout is owned by the thing it describes. Visual
scorecard 2.6 average, no category below 2. See `docs/DEVLOG.md`.

MIT licensed. Built by Iggy for Nam under the GitHub account
namdev-muse; game #78 in the rolling sprint series.
