# Devlog — The Falconer's Moor

## v1.0.0 — release (2026-12-31)

The sprint closes at the PEAK gate. Release-only bump from the
playtested v0.5.0 build — no gameplay, feel or UI code changes.
Twelve flights (pars 6/7/8/7/10/8/10/9/11/9/11/12, budgets
par+4), each solver-certified at par rank S; greedy tail-chase
fails every flight, random stooping wins at most 0.1% over 2000
seeded trials, hovering forever never wins. Thermals, moor wind
and the lure wake in VII/VIII/IX and combine through XII, each
ablation-proven load-bearing. Visual scorecard 2.6 average, no
category below 2. Known cosmetic notes carried honestly: a
thermal floater can briefly stack over its label, the lure icon
can sit partly behind gorse, floaters fade fast, and the
south-heading falcon reads briefly moth-like — none blocks play.

## v0.5.0 — M5, the PEAK pass (2026-12-31)

Presentation max-out, no rule changes. The board is now a
painted texture rendered once per flight — heather sprigs with
flower bells, bracken fronds with leaflets leaning with the
wind, moss cushions, scattered stone, vegetation drifts
crossing cell seams, a dawn light pool from the east — inside
a leather frame with brass studs, instead of flat checker
fills. The falcon gained covert feather rows, barred breast
chevrons, moustache marks and a smooth banking heading; the
hare fur strokes, whiskers and a pill state tag that gorse can
never swallow; gorse spines, dawn rim light and centred
flowers. Dawn rays, distant birds, heather-speckled hills and
foreground bracken silhouettes layer the scene; legal stoop
cells pulse with direction chevrons.

Every M4 playtest defect cleared: the wind board pill is gone
(ribbons own direction, the chip owns the countdown), floaters
stack on pill backings instead of overlapping labels, the lure
chip and button now say a swing costs the stoop, the glove
sign shrank and muted so the hare wins the eye, thermal/lure
labels step aside when an actor stands under them, and chips
for systems absent on a flight past their wake say "none on
this flight" instead of "wakes in VII". The journal menu is a
showpiece: paper grain, larger small-caps title with brass
rule, wax-seal best-rank stamps on flight entries.

Visual scorecard (active play, flight XII + menu): art
direction 3, pieces 2, obstacles 2, interactables 3, world 3,
materials 2 (was 1 at baseline), lighting 3, VFX/motion 2,
UI/HUD 3, performance 3 — average 2.6, none below 2.

## v0.4.0 — M4, the systems wake (2026-12-31)

The three depth systems now bind, exactly as sealed at M1:
thermals from VII (land on an updraft, stoop once more before
she answers, no turn spent, never chaining), the moor wind
from VIII (every fourth stoop, after her answer, a gust shoves
the falcon downwind — countdown chip, blocked gust named, and
yes, a gust can catch a frozen hare), and the lure from IX
(**L** to swing, two a flight; she comes to the falcon instead
of home at the cost of the stoop — swing her through the burrow
mouth and she still escapes). No system fires on the catching
stoop. The IV–VI signs stay inert teaching signs.

Under the live rules the old VII–XII maps collapsed (pars
9/5/4/5/7/7 — the lure is strong), so those flights were
re-searched and re-certified: pars 10/9/11/9/11/12 keep the
sawtooth, greedy tail-chase and random stooping still fail
every flight, and ablation proves each system load-bearing on
every flight that carries it — off, and par worsens by 2+
turns or the flight is uncatchable inside its budget (XII's
west gust is the exception that proves the rule: it loads as a
hazard, par 10 with it off). The solver is now Dijkstra over
(falcon, hare, swings, thermal pending, gust phase), tie-broken
toward lines that show the systems working.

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
