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
  still answers). **Shift+R** twice flies the flight again,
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
| VII | Where the Air Rises | 10 | 14 | Turn her against the top edge |
| VIII | Gusts over the Bracken | 8 | 12 | Press the north-east corner, let her shy south |
| IX | The Lure Unswung | 11 | 15 | Feint north, drop south, walk her west |
| X | Shimmer and Gust | 9 | 13 | Dive south, cut her off at the edge |
| XI | Gust and Glove | 11 | 15 | Cross the moor, then sweep south |
| XII | The Whole Moor | 12 | 16 | Meet her in the east; never let her past |

All twelve flights stand open in the journal. From flight IV
you can see the three systems' signs on the moor — a thermal
shimmering over the heather, bracken bent east by the moor
wind, the lure resting on the glove — first one at a time
(IV–IX), then combined (X–XII), each labelled inert where it
stands. Three systems wake as the journal deepens —
**thermals** (VII, an updraft grants an extra step), the
**moor wind** (VIII, every fourth stoop the wind pushes the
falcon) and the **lure** (IX, swing it and the hare comes to
the falcon instead of home). Their rules are sealed in the sim
and smoke-tested now; they bind from M4.

Every flight is solver-certified: an exact BFS over
(falcon, hare) proves the par, and bot harnesses prove that
greedy tail-chasing fails every flight, random stooping wins at
most 0.1% over 2000 seeded trials, and hovering forever never
wins.

## Tech

- Vanilla Canvas 2D, no build step, static files on GitHub Pages.
- `physics.js` is a pure deterministic sim (no DOM, no
  randomness): hare behaviour, denials, ranks, the exact solver,
  and the sealed depth-system helpers.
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
npm run smoke         # pure-sim rules, solver pars, sealed helpers
npm run bot           # solver / greedy / random / no-input metrics
npm run tail-check    # shipped files, version strings, identity
npm run render-check  # headless Firefox: menu, play, win, fail,
                      # flights III–XII, motion sequence, portrait and wide screenshots
npm run serve         # local server on port 8998
```

## Version

v0.3.0 — M3: the full twelve solver-certified flights
(sawtooth pars 6/7/8/7/10/8/10/8/11/9/11/12), depth-system
signs combined on flights X–XII, baseline visual scorecard
logged. See `docs/DEVLOG.md`.

MIT licensed. Built by Iggy for Nam under the GitHub account
namdev-muse; game #78 in the rolling sprint series.
