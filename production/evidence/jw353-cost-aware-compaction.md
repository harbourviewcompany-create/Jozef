# JW353 — isolated cost-aware static index compaction (2026-12-28 EST)

Production HOLD. PR #8 exact 4378c5ffa5c8686dd8438586e6446fdf4fdf8cf6,
main d3d38365752a518a5b42ae613a4d576cac0958c0, push checkout exact PR head,
PR synthetic checkout 3621dcaa63dab8d3be636fcd3838781e0d34e511 with zero
file differences. Five of six workflows passed; failures solely integrated
WebKit GPU and Canvas frame p95 on PR browser 52399569347. Push browser
52399562993 passed. No thresholds, samples, workflow definitions, saves or
simulation commands changed.

| Artifact | ID | Verified SHA256 |
|---|---:|---|
| Push | 18094777048 | 100262e585aba6849ae012d2a30a7dda895db000764cd337142d8c3ec5a0a2fe |
| PR | 18095365739 | 397f7f2dab875dc462ac3641158f409ca31bb7431c2a321d69ea0f6cf1dddd7a |

| WebKit metric | Push | PR | Gate |
|---|---:|---:|---:|
| GPU interval p95/p99 | 33/36 | 40/48 | 33.4/66.7 ms |
| Canvas interval p95/p99 | 27/51 | 36/65 | 33.4/66.7 ms |
| GPU render callback p95 | 3 | 4 | diagnostic |
| GPU movement p95 | 60 | 78 | 100 ms |
| Canvas movement p95 | 72 | 83 | 100 ms |
| GPU owned peak bytes | 4776472 | 4776472 | 9292800 |
| Canvas owned peak bytes | 3279232 | 3279232 | 9292800 |

All 480 movement submissions in each run first-directed and accounted, no
uncertified movement correction. Both runners report zero steal across the
two relevant gate tests; aggregate CPU PSI some avg10 before/after varies
(GPU 15.94/15.41 push, 16.87/15.16 PR; Canvas 24.76/20.95 push,
25.58/22.58 PR). Independent interval attribution traces show WebKit
GPU p95 callback 2/3 ms, unattributed 32/36 ms (push/PR). This does not
isolate browser presentation, GPU execution or contention. Same geometry
and memory do not establish cause, so do not certify based on this alone.

Candidate: retain exact JW352 conservative ordered query proofs. Once *all*
ranges for each original terrain/decor phase have settled and cannot be
refined further, copy the original index byte spans into an optional
GPU-only compact buffer, preserving order and original vertex/material
storage. One batch admission per frame, only >=3 ranges, <=6 buffers and
192 KiB, with original owner admission and disposal, zero readback.
No additional depth pass, no altered shader/backing resolution and no
inferred omission. Before compaction, reject pre-existing GL error;
optional copy failure falls back to original exact draw stream. Invalidate
at camera/geometry/viewport/phase/context change and before required
allocation pressure; preserve original VAO element binding. Real WebGL
copy compatibility, RGBA and pick equivalence and actual draw reduction
must be demonstrated by hosted paired browser tests. Tradeoff: additional
bounded GPU storage/copy bursts may counteract savings; do not integrate
without evidence.

Scheduling: only skip a simulation-triggered presentation if the selected
immutable borrowed save snapshot equals the successfully submitted snapshot
and dirty, peer interpolation and animation are all false. No ordinary
clock advancement skipped. No sample filter or lowered cadence; rAF
acceptance still runs unmodified. Avoid identical aria attribute writes.
No durability logic changes.

Local strict build/boundary and regression tests run, including byte
oracle, bounded ownership, copy error fallback, settled-generation proofs,
and exact borrowed-snapshot demand. Local browser executable unavailable;
hosted tests must prove actual GPU compatibility, 240 paired RGBA samples,
correct picks, recovery, paired attached intervals and unchanged integrated
frame/movement gates. Target 25 ms p95 is an engineering goal, not gate
relaxation. Repeat hosted verification on the same commit before PR
integration, then six exact-head workflows. Native iPhone, heap,
physical scanout/latency, two-phone endurance and restore remain open.
