# JW351 — same-revision gravity continuity and bounded HUD investigation

Parent JW350 4b5c6fe8be2c80a6ea829e95cad59cef501194fb (tree
8a3068544e8d8797f0bf4475914c1324584f76c5). PR8 remains at
2677cfd45b309944288691fd67bf2655e90186fb; main
d3d38365752a518a5b42ae613a4d576cac0958c0. Production HOLD.

## JW350 hosted reconciliation (2026-12-28 EST)

Strict 52346700985 and kernel 52346700623 passed; browser 52346700980
failed, 260 passed, 2 failed, 2 skipped. Both new held-durable-admission
tests passed (Chromium 2.0s, mobile WebKit 2.7s). Artifact 18071944437,
downloaded ZIP SHA256 5e6935a3a9789b516502366a319aadb8cfe3e66fb764953c1f743a13c76bb093,
matches GitHub. All 480 trusted movement samples accounted for.

| Engine/backend | Directed p95/p99 ms | First-frame directed | Idle p95/p99 ms |
|---|---:|---:|---:|
| Chromium Canvas | 44.4/57.1 | 120/120 | 16.8/16.8 |
| Chromium GPU | 66.5/69.9 | 98/120 | 16.8/33.4 |
| WebKit Canvas | 84/89 | 120/120 | 33/59 |
| WebKit GPU | **120/145** | 80/120 | **39/45** |

Unchanged limits: 100ms directed p95, 33.4/66.7ms idle frame p95/p99,
4ms simulation p95; WebKit GPU both directed and idle p95 fail. WebKit
GPU paired durable p95 36ms; commit-to-first 50ms; first-to-directed
49ms; commit-to-directed 95ms. Integrated attached normal/promoted /
HUD-hidden / canvas-hidden p95 37/37/27/19ms, detached phase 17ms,
attached 29ms; not native compositor timing or sole-cause proof.
JW349 duplicate run 52346681113 also failed both GPU latency gates
and WebKit idle GPU; 257 passed, 3 failed, 2 skipped. No selective rerun
certification.

## Isolated source correction

Actual Runtime seed17: move uphill from z=0 to z=1, then return.
The durable return is {x:0,y:1,z:0}; autonomous gravity settles the same
revision at {x:0,y:0,z:0} before first draw. A full 3D equality check
discarded the receipt anchor, despite the horizontal target being exact:
the first observed frame was still at {x:0,y:1,z:1}. Separately, a vertical
only update during a horizontal blend restarted its entire interpolation
and heading. Both reproduced with real kernel/Runtime and gait.

Accept a gravity-adjusted anchor only for the exact publication epoch
and revision, identical horizontal target, one downward cell, adjacent
source/target, and an observed later scheduled gravity tick. Consume it
once; start only horizontal interpolation at the durable receipt, and
start vertical interpolation at the first observed canonical Y. A later
vertical-only update redirects Y without restarting X/Z or the heading.
No speculative movement; no persistence, cadence, schema, simulation
or quality change. Reduced motion, clock discontinuity, coalesced
movement and lifecycle invalidation retained. New regressions verify
actual seed17, rejection of invalid revision/tick/direction/distance,
one-time consumption and independent horizontal/vertical endpoints.

Local npm test strict boundaries/type/build and 212/212 passed. The
bounded-HUD promotion arm of JW331 now tests only discrete actual HUD
panels (no full-screen promotion, hide, scale, or opacity changes), with
existing exact composed RGBA/geometry/hit targets and symmetric timing.
The additional pixel payload estimate is not actual compositor memory.
No HUD CSS promoted; existing acceptance unchanged. Diagnostic candidate
requires independent hosted proof. Physical iPhone, native visibility
latency, heap, endurance, two-phone recovery and historical restore
remain open. No integration, merge or preview deployment until all
applicable gates have passed.
