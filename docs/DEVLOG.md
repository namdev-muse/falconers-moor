# Devlog — The Falconer's Moor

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
