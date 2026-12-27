# JW336 — Canvas tail latency investigation and bounded integration decision

2026-12-27 UTC. PR6 exact parent 6862ad3dfaf0ed9b0c7b41ef0aee9d52536d55f7;
main 61d59c95257b862edd2603578142b05ed9a9bb63. Isolated transport
parent 7228e1b53d0069fb9e6cd2784073197b4b0037c5 tree
6d9363f7a7b23c979e31d55a01364859d46cbfff. JW335 hosted push strict
52188745646 and kernel 52188745648 passed; browser 52188745641 completed
227 passed, one failed, two skipped. The WebKit live outage/reload failure no
longer reproduced, and the only failure was existing Canvas p99 74ms (p95
30ms; 161 samples); limit unchanged 66.7ms. Browser artifact 18007303984
SHA256 1bd48e42651fa16d9d0b7cc84cd64b9d04e8ea13ef8a3abae2835442d554ff23
verified against downloaded ZIP. Hosted attribution: cold classic interval
137ms (renderer 12ms, 123ms unattributed); cold Canvas-first interval 59ms
(renderer 25ms, 34ms unattributed). The steady GPU path passed. This is
browser evidence, not proof of native compositor or device timing.

Local baseline: reconstructed relevant code was checked against authoritative
Git blob identities. Pinned Playwright 1.56.1 mobile WPE WebKit and Chromium,
one worker; WPE host preflight skipped only because unsupported GTK host
dependencies are absent, actual WebKit executable ran. No gate or sample
changed. Baseline 0/3 acceptance, p95/p99 25/72, 45/102, 22/72ms.
Measurements below retain failures and passing samples, not just best runs.

| Probe | p95/p99 milliseconds | Accepted |
|---|---|---|
| A: minimal startup backing, viewport scenery cull, guarded ray interval | 45/64, 23/62, 24/61 | 2/3 |
| B: A + on-demand bounded column cache, wide cull disabled | 25/76, 43/72, 23/85 | 0/3 |
| C: A + row-invariant setup and raster-only output, wide A/A control | 36/58, 24/90, 49/88 | 0/3 |
| D: A, portrait-only cull, original exact opacity gate + independent same-context pixel probe | 44/77, 32/70, 44/82, 24/56, 65/110 | 1/5 |
| E: D + kernel-proven upward ray termination above bounded region roof | 68/153, 61/111, 44/70, 43/122 | 0/4 |

A/B/C additional wide cross-context 960x240 classic comparison differed
by 3 channel bytes even on C's A/A control with culling disabled on both
sides. This is not accepted as a rendering improvement. The unchanged
original exact pixel tests and D's independent same-context 36 cases
(6 sizes × 2 lighting states × 3 weather/clock/offset states) passed in
Chromium and WebKit, as did scalar RGBA/Float32 depth equivalence and
startup tests (8/8). But performance was not reproducibly within the
unchanged thresholds. B and E preserved exact raster values but were
slower; reject all alternate **active** scenery/ray paths. Historical
patch/probe text and raw timing/pixel/attribution reports are unbuilt.
The image-comparison control was not used to relax the original gate.

Integrate only JW335's verified hosted multiplayer correction and the
minimal initial Canvas backing (HTML 1x1 until authoritative stage
measures the real viewport). The latter removes unnecessary pre-stage
intrinsic backing area, not a claim of native memory or frame-time
certification. Local combined strict/build/kernel 159/159 and startup
2/2 (Chromium/WPE). No changes to render resolution, cadence, thresholds,
sampling, authoritative world, save schema, shader or active raster.
Final Git commit must receive all six new workflows; no selective retries
to hide failures. All source/CI and native gates remain open until proven.

Next: obtain independently attributable cold presentation costs using
startup-to-first-visible and perspective-acknowledgement traces. Explore
a bounded generation-owned worker raster path with cancellation, immutable
world/revision/camera keys, exact picking and atomic frame publication;
measure actual visible latency and transfer costs versus synchronous
reference, and reject if continuity, quality, frame cadence or budgets
regress. Avoid moving samples outside measurement or inflating the sample
window to conceal cold stalls. Native iPhone Safari/real input-visible
latency/30-minute heap/two-device/historical restore still outstanding.
Production HOLD; no main merge, deployment, spending or save changes.
