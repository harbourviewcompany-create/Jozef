# JW327 presentation evidence reconciliation (2026-12-27)

Exact HUD predecessor c4a4a054a2e7f275942faa24dd8a144c4e75ea2f:
strict 52149584359, kernel 52149584356 and Browser 52149584362 completed
success. Browser job 161257125589 reported 204 pass / 2 skip. Downloaded
artifact 17991897596 (browser-evidence), SHA-256
afc113a0851f32f885da5a569d4f476889170bbccb386e6682dfcbab1bae6390.
The existing GPU frame artifact reported Chromium p95/p99 16.7/33.2 ms
(171 samples), WebKit 31/41 ms (169 samples); WebKit simulation p95 1 ms,
tracked peak 4,771,393 bytes against 9,292,800. Input samples zero in
this frame-only scenario, so it does not certify latency; one successful
run does not demonstrate consistently passing frame timing.

Independent visual review: Valley captures show readable, separated controls
in all eight portrait/landscape engine-size combinations. The WebKit
Frontier portrait HUD capture (1170x1923 physical screenshot) is entirely
black in the central 40% x 50% region; Chromium equivalent is nonblack.
The WebKit landscape capture shows horizontally stretched third-person
figures while the requested camera is first-person. Existing test only
waited for revision (unchanged during camera/viewport switch) and DOM layout
bounds; it took the rotated screenshot without waiting for a new projection.
Other WebKit Frontier gameplay artifacts show a nonblack scene; a single
black screenshot does not establish a sustained real-device renderer outage.
The evidence is insufficient for HUD visual acceptance.

Correction: main publishes a submitted-projection diagnostic only after a
successful GPU submission (first/third and actual backing dimensions), clearing
it on existing presentation invalidation/loss, without retaining another
framebuffer, changing gameplay or claiming compositor acknowledgement.
HUD test independently computes the required rounded backing size from the
actual stage, waits for matching camera and dimensions, waits two animation
frames, then captures actual browser-composited pixels and asserts central
scene visibility and color diversity. It will fail on a black capture rather
than certifying DOM layout alone. No arbitrary repeated screenshot sampling
or screenshot masking. One capture per scene; archive pixel metrics.
Local strict boundary/build and 139/139 kernel/unit passed. Browser spec syntax
checked; local browser executable absent. Hosted regression outstanding.
If it still reproduces black with a correct submission marker, isolate browser
frame handoff and actual compositor presentation before making renderer
changes. Do not switch preserveDrawingBuffer or add a redundant backing merely
to obtain a screenshot. Physical iPhone visual, performance and recovery
acceptance remain open.

No PR6 modification, merge, deployment, new recurring cost, threshold change
or family-save mutation. Keep the prior exact-head evidence and production HOLD.
