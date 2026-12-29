# JW340 — input evidence and WebKit performance HOLD

Base main d3d38365752a518a5b42ae613a4d576cac0958c0 (PR6).
PR8 branch fix/jw340-camera-relative-joystick, predecessor
03db3907beb7442427c37586fada25431d6e1636. User joystick issue #7.

- Exact candidate 03db3907beb7442427c37586fada25431d6e1636: push
  strict 52288493796 and kernel 52288493820, PR strict 52288500659
  and kernel 52288500613 pass. Push browser 52288493793: 253 pass,
  1 fail, 2 skipped; PR browser 52288500684: 252 pass, 2 fail, 2 skipped.
  Both WebKit idle GPU frame p95 fail (40 and 38ms vs 33.4ms); the PR
  also fails a nominal-axis test. Both browser gates remain mandatory.
- Artifact 18047657176 SHA256
  06a1ca3f1c07e33be1c60d18cfe9fd26c419969177444610b3f27b00e2fb811a.
  The failing trace displayed a deflection (-23.9354,-1.7591), not
  nominal pure left. Its five receipt steps were (0,1),(-1,0),(0,1),
  (0,1),(-1,0). Reprojecting the observed deflection independently gives
  axis share 0.310636 and a worst prefix error 0.446819 cells (limit
  0.500001); the original nominal-axis expectation gave 0.662927.
  Regression now observes trusted pointerdown coordinates and checks
  both axes and every revision-ordered prefix, actual position, receipt
  count and release; no relaxation of spatial or performance limits.
- Sixteen deterministic DOM/timer lifecycle tests now run in npm test,
  including 2000 interruption stress gestures, pressure/cadence, camera
  change during hold, pointer ownership, neutral and background/modal
  cancellation, no capture/timeouts leaks or late catch-up bursts.
  npm test 190/190 passes; browser test syntax passes. These models do
  not certify native touch or Safari. No production runtime change in
  this evidence-only successor; exact-head hosted rerun required.
- PR performance report: 141 intervals, p95/p99 38/48ms; simulation
  p95 1ms and peak owned 4,776,472 bytes below 9,292,800. Revision 0,
  zero input samples. Independent renderer phases show attached p95
  24ms vs detached/idle 17ms, while timer queries are unavailable;
  integrated GPU normal 28ms vs HUD-hidden 21ms, canvas-hidden 17ms.
  This identifies presentation pressure; it is not native compositor
  time or proof of a sole cause. Preserve renderer recovery/error
  checks, full visibility and every unchanged budget. Independently
  investigate renderer candidates before any integration. Production
  HOLD; neither merge nor deploy until applicable gates are verified.

Next: obtain six exact-head results, independent idle-GPU presentation
investigation, native physical iPhone joystick re-test and outstanding
release gates. Retain prior checkpoint in production register.

## JW349 — combined candidate, production HOLD (2026-12-28 EST)

PR8 is unchanged at 2677cfd45b309944288691fd67bf2655e90186fb (4/6); main
is d3d38365752a518a5b42ae613a4d576cac0958c0. JW347 exact parent
22f4d5e31800b06cc1f5c64deb9eea53ee0077e9: hosted strict and kernel pass;
browser 52302318006 has 259 passes, one WebKit GPU directed-latency failure
117ms against 100ms. 44/44 exact paired pixel/pick comparisons, 119 cache
hits, GPU terrain/decor rebuilds 121→2, idle WebKit GPU 25/28 and Canvas
23/44ms. JW348 8d31514d4ce690501ab1c49fa50611b9a4e6c0b5: strict/kernel pass,
browser 52303762407 256 passes, two GPU latency failures (103.9/117ms).
Both artifact ZIP digests verified. Combined isolated source preserves both
corrections, uses exact synchronous command origin after intervening gravity
and before dispatch, consumes only after matching durable receipt, extends
bounded paired timing attribution without weakening acceptance thresholds.
Final local strict build, boundaries and 208/208 tests pass, six affected
browser cases discovered. Evidence: production/evidence/jw349-combined-latency.md.
Next: certify combined exact hosted push; if and only if fully green, review
and integrate source against current PR8, obtain six final exact-head workflows.
Native iPhone, physical visible-latency, heap, endurance, two-phone recovery
and historical restore are not certified. No merge or deployment.

## JW351 — isolated gravity continuity, JW350 certification HOLD (2026-12-28 EST)

JW350 exact 4b5c6fe8be2c80a6ea829e95cad59cef501194fb passed hosted strict
52346700985 and kernel 52346700623; browser 52346700980: 260 pass, 2 fail,
2 skipped. New interrupted-admission browser regressions pass both engines.
Verified artifact 18071944437 SHA256
5e6935a3a9789b516502366a319aadb8cfe3e66fb764953c1f743a13c76bb093.
WebKit GPU 120/145ms directed p95/p99 (100ms p95 gate) and 39/45ms idle
frame p95/p99 (33.4/66.7ms); 480 accepted/submitted, zero pending.
Prior exact JW349 duplicate run 52346681113 also failed three performance
gates. No performance waiver. Actual seed17 post-receipt gravity reproduction
shows a valid horizontal anchor discarded on same-revision Y change; isolated
JW351 permits only proof-bounded downward change, separates independent Y
interpolation, and adds bounded HUD promotion diagnostics (not default CSS).
Local strict/boundaries/build 212/212 pass. Full hosted run required.
Evidence production/evidence/jw351-gravity-continuity.md. PR8 unchanged
2677cfd45b309944288691fd67bf2655e90186fb; main unchanged d3d38365752a518a5b42ae613a4d576cac0958c0.
User conditionally authorizes merge and existing protected private preview
only after verified candidate integration and six passing final exact-head
workflows. Keep production HOLD and physical device/recovery gates open.

## JW352 — adaptive static-depth query refinement (2026-12-28 EST)

JW351 9bdfd5a679a2e2d8c6a6fddd59b529d4409c21e2: strict/kernel pass; browser 52350368460 261 pass, 1 fail, 2 skipped. Verified artifact 18073273113 digest df84706acb5397fc2604733e06d42fc43920b92bfed378654acfc3205f1e60e4. All 480 movement submissions first-directed; WebKit GPU movement p95 82ms (prior 120), only idle GPU p95 39ms (>33.4ms) fails. Do not promote HUD layer candidate (no gain and Chromium RGBA differences). JW352 refines exact positive ordered 1536-index depth-query ranges to 768-index children only after coarse discovery; unchanged 128 segments/four pending/1024-byte estimate. Local strict/build/kernel 216/216 and 6144 deterministic mixed query frames, browser local executable missing. Exact hosted RGBA/picks, paired timing, independent integrated gates pending. See production/evidence/jw352-adaptive-occlusion.md and PR8 comment 8159457357. Keep verified movement correction, do not integrate unless all candidate workflows pass and actual performance evidence supports source. Obtain six final exact-head push/PR workflows before authorized merge and protected private preview. PR8 unchanged 2677cfd45b309944288691fd67bf2655e90186fb, main d3d38365752a518a5b42ae613a4d576cac0958c0; production HOLD. Physical acceptance and restore remain open.

## JW352 hosted gate passed — integration successor

Exact JW352 84f2fea2ecba783f5605f52e119609140d7902bb 3/3 hosted push workflows passed (strict 52354998841, kernel 52354998783, browser 52354998948: 266/0/2). Artifact 18076586486 verified SHA256 eca837cf28b9792292e9349af498576b4fafffe1b35ffb49888a55e384f3a886. WebKit GPU idle p95/p99 32/36ms, Canvas 27/51ms; all 480 directed movement samples complete (GPU WebKit 66ms p95, Canvas 77ms). 240/240 exact RGBA/pick comparisons, resource and recovery proofs; actual geometry reductions and paired timing retained in production/evidence/jw352-adaptive-occlusion.md. No change to runtime/source, tests or acceptance thresholds in this metadata-only successor. Record six exact-head results and checkout/tree equivalence before merge. User authorizes merge and existing protected private preview only upon six passes, no production activation. Physical device, heap, endurance and family restore remain open.

## JW353 — cost-aware static index compaction, isolated candidate

PR8 `4378c5ffa5c8686dd8438586e6446fdf4fdf8cf6` 5/6;
push browser 52399562993 passes, PR browser 52399569347 fails two
WebKit frame p95 gates (GPU 40ms, Canvas 36ms vs 33.4). Push 33/27ms.
Both artifact SHA256 verified; 480/480 first-directed movement submissions
on each. Candidate compacts only fully settled exact ordered depth-proved
index streams, one optional copy batch/frame, <=192 KiB/6 owned entries,
original geometry and viewport unchanged, and skips only redundant
identical frozen presentation requests. Production HOLD. See
production/evidence/jw353-cost-aware-compaction.md. New hosted exact
browser certification, repeated measured performance, independent
review and final six workflows required before merge/private preview.
Native physical acceptance and restore remain open.

## JW354 — owner-authorized gameplay-first contract and JW353 reconciliation

Exact JW353 candidate 0ead47319520f3a04de2ace0723040d91ba45a5c:
first browser 52406134492 success, repeat 52406269467 failure solely
WebKit idle p95 GPU 39ms, Canvas 38ms (old 33.4ms). Artifact hashes
verified, both runs preserve 480/480 first-directed movement samples,
240/240 compact pixel/pick comparisons plus 240/240 JW352 comparisons,
bounded resources and recovery. Draw calls 1097->671 with identical indices,
paired WebKit p95 2ms higher, p99 lower. See JW353 evidence; do not claim
the original repeat was green or 25ms goal achieved. Owner explicitly
authorizes preview limits 40/83.3ms; production 33.4/50ms (stricter p99).
JW354-v1 captures both from same unrounded samples, production misses remain
visible; no change to gameplay correctness, simulation or movement latency
gates, memory, persistence, synchronization or sample admission.
Local strict/build/kernel 223/223. Six new push/PR workflows must pass the
explicit preview policy on one final exact head, then verify actual artifacts,
merge under existing authorization and deploy protected private preview only.
Production HOLD; physical iPhone, physical visible latency, native heap,
long endurance, two-device recovery, historical restore open. Next after
private preview: enjoyable controls/camera/mining/building on iPhone,
Founding Valley progression, progressive performance improvement.
See production/evidence/jw354-gameplay-first-contract.md.

## JW361 — post-merge physical iPhone gameplay regressions (2026-12-28 EST)

User-reported on protected preview of certified PR8 merge `1e03e568645c19c90bc4506667a71cf30d043edd`: choppy walking, repeated save notice and perceived stalls, inverted look, missing local trees/plants (screenshots show compatibility Canvas first-person and possible terrain-edge artifact). Treat as material preview defects even though prior CI passed. Isolated corrective branch only; PR9 Founding Valley work remains separate.

- Movement/save: source diagnosis confirms per-command durable staging/finalization, duplicate deterministic replay in fresh-path drain, snapshot clone for revision check, and forced HUD layout on every saved notice. Candidate reuses independently replayed immutable fresh-batch proof only after an exact checksummed staged-envelope match; existing pending/recovery path still fully verifies, CAS/rollback/receipts/format unchanged. Removes unnecessary snapshot clone and repeated movement HUD mutation; no disabling autosave, no speculative movement. Actual physical input/visible pacing improvement remains unmeasured.
- Camera: conventional direct swipe default, independent persistent X/Y inversion, gesture cancellation when switching; existing directional tests updated to use physically correct swipe direction without changing expected world movement. Unit test checks all axis combinations/clamp.
- Vegetation: existing detailed WebGL2 renderer contains canonical-grounded tree/grass assets; Canvas fallback has only scenery and entity sprites. Expose detailed mode in settings, persist preference independently, release inactive raster resources and retain compatibility fallback. Native forest screenshots and Canvas vegetation parity remain open; do not claim Canvas foliage restored.
- Existing old 25 ms wording is not a merge requirement or current target; owner prioritizes playable responsive movement and gradual improvement under JW354. Physical evidence overrides perceived readiness; do not change preview thresholds or historical save/security gates.
- Focused local Node type-stripped look/journal tests 3/3 passed, source/browser syntax checked (not full strict TypeScript build). New browser coverage: look axis settings + reload, detailed GPU selection/fallback, stable walking HUD and durable reload, fresh batch vs independently recovered faulted stage. Hosted strict/kernel/browser, independent review, native iPhone walk/video and save-pacing investigation required; no merge/deploy authorization for this new PR. Production HOLD.

## JW362 — steady local detailed-view locomotion, isolated candidate

Exact PR10 parent `cd77eabd47ed28fad65501de666fff585949eb33`, branch
`fix/jw361-native-gameplay-feedback`, remains untouched while its browser
workflows run. Push strict/kernel 52423119621/52423119630 and PR strict/kernel
52423123548/52423123518 passed; browser 52423119617/52423123719 pending at
inspection. User requests higher quality after testing the existing detailed
view. Production HOLD; PR9 is independent.

- JW362-01: deterministic model reproduces missed full-pressure repeats under
  variable sub-millisecond scheduler-to-gate clock-read overhead. Share the
  attempt instant with admission; no catch-up, cadence or command change.
- JW362-02: solo detailed 3D exact level receipt interpolation at steady
  per-cell speed; reconstruct prior admitted path at the next receipt to
  prevent cumulative displayed-frame lag. Never speculate; preserve reduced
  motion, canonical collision/command authority, shared and Canvas behavior
  and existing assets. Does not remove stalls caused by delayed receipts or
  renderer submission; native physical smoothness is not measured.
- Focused Node 24 type-stripped input/motion model: 26/26 pass; includes
  equal frame increments, 100 consecutive receipts, reduced motion, climbing,
  lifecycle, pressure, no catch-up, and 2,000 interrupted gestures. This is
  not strict TypeScript compilation, browser or native-device certification.
- Next: exact candidate push strict/kernel/browser; inspect held-input and
  directed latency results against unchanged JW354 limits; independent
  review before reconciling current PR10 and all six final workflows.
  No merge, deployment or production activation; native iPhone, Canvas
  vegetation parity and other historical open gates remain unresolved.
