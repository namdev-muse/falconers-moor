# Devlog — The Falconer's Moor

## v0.3.0 — M3, the full twelve flights (2026-12-31)

Flights VII–XII complete the journal, sawtooth-paced after
VI's par 8: VII Where the Air Rises (10), VIII Gusts over the
Bracken (8, the rest), IX The Lure Unswung (11), X Shimmer and
Gust (9), XI Gust and Glove (11), XII The Whole Moor (12, the
largest board at 12×9). Each was searched and solver-certified
to the M1 standard: greedy tail-chase fails all six, random
stooping wins at most 0.1% over 2000 seeded trials, solver
catches at par rank S.

The depth systems' signs now combine as they will when unsealed
in M4: thermal alone in VII, wind in VIII, lure in IX, then
thermal+wind in X, wind+lure in XI and all three in XII —
still inert, each labelled where it stands and named in its
journal chip. Baseline visual scorecard logged in the sprint
record; the weak categories (hero scale, world layering,
materials) are queued for the M5 PEAK pass.

## v0.2.0 — M2, six flights and the signs (2026-12-31)

Flights IV–VI join the journal, sawtooth-paced after III's par
8: IV Shimmer over the Heather (par 7, a rest), V Wind in the
Bracken (par 10, the spike), VI The Lure on the Glove (par 8).
Each was searched and solver-certified to the M1 standard:
greedy tail-chase fails all three (escaped / escaped /
escaped), random stooping wins 0.0% / 0.0% / 0.1% over 2000
seeded trials, solver catches at par rank S.

The three depth systems now show their signs, inert and
labelled where they stand: a thermal shimmers over the heather
in IV, the bracken bends east under gust ribbons in V, and the
lure rests on the falconer's glove in VI. The journal chip for
each sign names it and says when it wakes (VII / VIII / IX);
the sim rules do not change until M4 unseals them.

## v0.1.0 — M1, first flight (2026-12-31)

The 2D game of the loop, chained from The Bonsai Master's Bench
finale. One readable verb: **stoop the falcon one cell**. The hare
answers every stoop — she makes for her burrow, but stepping
within a cell of the falcon frightens her more than the long way
home, so she shies and freezes when pressed. Equal speed means a
tail-chase never catches her; the catch is positional. Come from
the burrow side, turn her, corner her against gorse and edge.

- Three solver-certified flights: I First Flight (par 6),
  II The Gorse Corner (par 7), III The Long Moor (par 8),
  budgets par+4. Exact BFS over (falcon, hare), hover included.
- Bot certification (2000 seeded trials): solver wins at par
  rank S on all three; greedy nearest-cell tail-chase fails all
  three (spent / escaped / escaped); random stooping wins
  0.1% / 0.1% / 0.0%; hovering forever never wins.
- Depth systems sealed as "?" chips with pure helpers bound and
  smoke-tested: thermals (VII), moor wind (VIII), the lure (IX).
  Binding rules recorded in the sprint GOAL.md.
- Dawn moor in vanilla Canvas 2D: heather and bracken ground,
  flowering gorse, burrow mound, authored falcon (swept wings,
  barred tail, moustache marks) and hare (black-tipped ears that
  flatten when she freezes), drifting mist, low sun, hill
  silhouettes. Field-journal UI — stitched paper, leather and
  brass, wax-seal rank stamp. WebAudio wing rush, thump, dawn
  birdsong. No neon, no emoji.
