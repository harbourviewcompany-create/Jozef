# JW348 — exact durable movement acknowledgement anchored presentation

Independent candidate on JW346 e0256eb9cde233f8065a94d0bef0bb6da56556a5;
not dependent on JW347 GPU cache or JW345 stage clip. Main remains
d3d38365752a518a5b42ae613a4d576cac0958c0; PR8 remains draft/HOLD.

## Mechanism

JW346 unfiltered hosted samples accounted for 480 trusted presses. GPU
p95 input-to-directed-submission was 148.2 ms Chromium / 132 ms mobile
WebKit; durable p95 128.7 / 46 ms. Canvas 56.1 / 86 ms passed that
metric. This is separate from the still failing idle WebKit frame gate.

Code inspection finds a deterministic avoidable presentation delay: gait
starts its 190 ms interpolation at the first draw observing a new committed
position, so that draw submits the previous pose. It cannot register a
changed directed transform before another render. JW348 uses the exact
successful durable publication time, only for an admitted solo 3D move
whose consecutive committed positions match the observed one-step
transition and whose timestamp is between the previous and current samples.
It keeps the original duration, cubic easing, heading, collision and
reduced-motion behavior. No speculative motion, no canonical state changes,
no persistence schema or receipt changes, no quality/cadence/budget changes.

One bounded transient anchor; a newer publication replaces/discards it;
consumed once only by the exact revision and position. Epoch invalidation
on view, resize, context loss, input-mode changes, suspension, reduced-motion
changes and persistence/simulation failure excludes late acknowledgements.
Blocked, gravity-only, coalesced, stale and mismatched transitions retain
original behavior. Shared authority is untouched.

## Evidence and next gate

Six additional deterministic regression tests exercise first committed
frame progression, exact duration, reduced motion, clock discontinuity,
reversal, invalid timestamps, blocked/gravity and coalesced moves, one-use
receipt binding, exact target/revision match, and mode/lifecycle invalidation.
The unchanged JW346 browser gate retains 120 trusted pointer presses per
backend and engine, 100 ms p95 budget, and unfiltered records. This is not
physical scanout evidence. No browser performance improvements assumed.
Retain both idle WebKit p95/p99 gates (33.4/66.7 ms), all other existing
gates, production HOLD, and physical iPhone acceptance. Only integrate
independently certified changes against the exact combined final head.

Local final verification: npm test 201/201 passed; strict TS, boundaries,
build and test discovery (four unchanged latency cases) successful. Hosted
browser outcomes pending.
