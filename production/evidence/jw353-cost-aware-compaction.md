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

## Repeated source evidence and JW354 owner-authorized preview disposition

Exact isolated candidate 0ead47319520f3a04de2ace0723040d91ba45a5c.
Run 52406134492 passed (strict 52406134452, kernel 52406134455);
run 52406269467 failed ONLY the two old idle WebKit p95 checks
(strict 52406269474, kernel 52406269350 passed; 268 browser passes,
2 failures, 2 skipped). Artifact digest verified independently:
18097566594 b61f8625982aab58d674c71d5c8d0d09b618448a5015bab594af01b81fb275b2;
18097766080 d031451b9de5e996418a68a2c4419113efa073f1ed0f24ac9df57fd020cf667e.

| Metric | First run | Repeat run |
|---|---:|---:|
| WebKit GPU frame p95/p99 | 29/37 | 39/42 |
| WebKit Canvas frame p95/p99 | 27/49 | 38/62 |
| WebKit GPU movement p95 | 65 | 76 |
| WebKit Canvas movement p95 | 65 | 85 |
| WebKit paired baseline/compact p95 | 22/24 | 27/29 |
| WebKit paired baseline/compact p99 | 76/58 | 115/87 |

Both runs: 480/480 first-directed movement observations, 240/240 exact
compaction RGBA/pick samples (plus 240/240 JW352), bounded owned peak
4,823,832 bytes GPU WebKit / 3,279,232 Canvas; zero stale recovery output.
Both engines both runs submitted exactly 3,781,632 paired indices, draw
calls 1,097 -> 671 (38.8% fewer). Compaction exact geometry and recovery
verified; p99 in WebKit paired experiment improved, p95 worsened 2ms in
both; integrated p95 target 25ms NOT met; no claim of uniform latency gain.
All prior numerical evidence preserved. Under explicit owner JW354
authorization, old repeat failure remains historical failure, but raw
frame metrics meet preview 40/83.3ms, not production 33.4/50ms.
Integrate verified correctness/source benefit for preview certification only.
