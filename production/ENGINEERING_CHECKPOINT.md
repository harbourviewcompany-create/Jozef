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

## JW370 — isolated durability lane, production HOLD
Base main db16d2014a51b8c8c55adedec348e8f2eef9d3df. Separate
engineering/jw370-world-durability branch. Baseline 223/223; route-model
integration and 500k synthetic persisted history regression added.
Review production/JW370_DURABILITY_REGISTER.md. Continue with native Cloudflare
runtime tests, real independent export verification under separate authorization,
then authenticated checkpoint/archive design and scheduled backups. Do not
prune history or overwrite family data. No merge/deployment, no PR9/JW360
changes. Existing unrelated rendering/release gates remain open.
Final local candidate: 227/227 npm test, strict/boundaries/build; static
asset headers staged and syntax verified. Hosted exact-head gates pending.

## JW371 — incremental audit successor
PR12 previous exact head 81fe097, six hosted workflows passed (IDs in register).
Main db16d20 unchanged. Authenticated offline verification cursor and atomic
publication implemented, no live startup shortcut. Native local workerd smoke
blocked by execution sandbox network-interface enumeration; additional hosted
native certification workflow pending. Next verify final exact head and native
workflow; engineer independently retained archive manifest and external trusted
pin before authority acceleration. No merge or deployment.
Final local: 231/231 npm test; clean npm ci; 500k retained history and
1m synthetic semantic checkpoint stress passed. Native resource acceptance
remains open; 6 prior + 2 new hosted workflows must be obtained on successor.

## JW372 — signed archive and independent pin custody
Predecessor 830bc0b native push/PR certification passed; strict/kernel also
passed, browsers pending at inspection. Main db16d20. Implemented signed
content-addressed offline archive, separately retained numbered pin journal,
all-generation audit, new-destination recovery, adversarial SIGKILL tests
and no retained-prefix truncation. Expanded hosted workerd smoke to actual
export/independent signed restoration and restart. Next inspect successor
eight workflows; address defects, engineer automated independent backup and
actual isolated Cloud restoration. Native resource budget and physical
custody remain open; no authority startup shortcut, merge or deployment.
Final local candidate: 236/236, strict build/boundaries, 5 signed archive
regressions and native smoke syntax pass. Exact successor CI pending.

## JW373 / JW374 — acquisition successor
Predecessor 3121143891097b3982f4b01c3436d3c7f384b252 native push+PR passed
130-command signed independent restore and workerd restart. Successor native
smoke tests 1,025 commands and paged bounded acquisition; hosted certification
pending. Added operator-only bounded HTTPS collection and content-addressed
private unsigned spool (no pruning or signing); adversarial tests pass.
Local 240/240, strict build and boundaries pass. Next inspect exact successor
hosted results, characterize native resource scaling, complete independent
backup operations and isolated restoration with authorization. No live access,
paid services, deployment, merge or PR9/JW360/JW361 changes.

## JW374 — pin acknowledgement and peer progression successor
Predecessor fadbecb9: seven of eight hosted checks; native push/PR passed
1025 commands + independent signed restore/restart. PR WebKit cooperation
page-error and GPU preview p95 41ms/40ms failures OPEN. No scope expansion
into renderer or weakened gates. Added offline independent-anchor reconcile,
full historical audit before chain extension, all spool hash verification
before network collection. Route-model 1026 events/dual receipts pass;
successor native workflow tests same. Next exact-head CI, investigate WebKit
transport with device evidence, bounded native resources, owner-authorized
external custody and isolated live recovery. Do not bypass full startup audit
or activate a schedule without operational custody; production HOLD.

Final local successor: 243/243 npm test (17.935s), strict TypeScript,
build/boundaries and operator/native syntax checks passed; 500k retained
SQLite history reopen+sync 2308ms / 156 MiB RSS (not native).

## JW375 — cancellation and host drain successor
Predecessor 3276077 native push/PR: 1026 commands, both actor receipts,
independent signed restore and restart passed; strict/kernel both pass, browser
pending. Reproduced exact prior client stale view during IDB finalize while
suspended, corrected post-finalization readiness/presentation guard, cursor and
SSE ownership, native XHR exceptions. Real host graceful drain fences partial
commands; hard kill/restart remains directly tested. Next inspect both predecessor
and successor browser logs, no threshold reduction; native resource scaling and
owner-authorized external custody/operational backup remain open. No history
rewrite, startup audit bypass, live access, deployment or merge.

Reconciled predecessor browser: PR 52538740215/job 162550689850 passed
270/2 skipped; push 52538724827/job 162550638997 failed only WebKit frontier
preview p95 44ms against 40ms (139 frames), 269 passed/2 skipped. Both browser
runs passed cooperation host restart. Seven of eight predecessor workflows
passed. Earlier intermittent page-error remains tracked; no unrelated renderer
changes or weakened gate. Added real stalled-body HTTP drain-deadline test
(100 Continue confirms admission before shutdown).
Final local successor: 247/247 npm test (18.864s), strict TypeScript/build/
boundaries passed; 500k synthetic retained SQLite reopen+sync 5325ms/159MiB
RSS (local, not native). Stalled admitted HTTP body forced close passed
(2306ms test wall time including process setup). Exact prior client reproduced
stale publication; candidate passed. Browser syntax check passed; hosted
successor CI required. No real family-save access or merge/deploy authorization.

## JW376 — exact-image fast admission candidate
Predecessor 9990c63 native push/PR and strict/kernel pass; browsers still
running at inspection. Offline full signed exact SQLite image audit and opt-in
Node startup proof; changed bytes or missing trust fail closed, no mutable
suffix shortcut. Synthetic 500k 5121ms vs 137ms, repeat 4974/219ms; CLI/host,
corruption/rollback checks pass; Cloud alias compatibility repaired. Full
Cloud runtime scan unchanged. Prior performance artifact confirms 44ms p95
and 59ms p99, CPU simulation 0ms/draw 4ms; no native GPU attribution, no
renderer budget change. Owner deferred family-file and physical device
logistics; continue development, keep acceptance gates OPEN. No merge/deploy.
Final local candidate: 249/249 npm test (19.450s), strict build/boundaries; 500k synthetic full 4889ms vs exact proof 224ms, RSS 159MiB. Actual host CLI test passed. Hosted successor certification remains required.

## JW377 — movement quality candidate
Base 1f0ab4a all eight workflows passed; WebKit preview p95/p99 34/37ms push,
26/31ms PR (verified artifacts). Production frame variance OPEN. Corrected
flat-step velocity and receipt-aligned continuity; stable movement save notices,
no forced layout, avoid redraw of identical borrowed snapshot. 251/251 local
tests and exact-base regression reproduction. Browser successor certification
required; next measure unchanged preview/production gates, investigate remaining
GPU frame variance using actual evidence. No merge/deploy or other-PR changes.

## JW355 — opening chapter journal candidate (2026-12-28 EST)

PR9 remains draft at 45e4a3b37c3d1da69b4b8134ca39e712420663fc. Its push/PR strict and kernel passed; browser 52433450138 and 52433457539 failed. Isolated preflight 846a971024ff8e7b04a124088517a212da54e024 strict/kernel passed, browser 52433961758 266 passed/4 failed/2 skipped; missing beacon milestone feedback reproduced on both browsers. Candidate 410ab2c52d2e2579c08830e51d0098f89cef57bf restores feedback and adds read-only journal, recipe action and durable-world progression tests. Hosted strict/kernel failed TS2493; explicit completion branch correction submitted. Exact successor certification pending. See production/evidence/jw355-chapter-journal.md. Next: strict/kernel/browser passes and artifact review, integrate only verified source; extend interactive inventory and spatial placement visuals. No merge/deploy, production HOLD; physical iPhone and historical recovery open.

## JW355 — quick inventory isolated candidate

Opening chapter journal successor 2cc01f7af6c8d13b8085eb62d95c24634da53068: hosted strict 52443305152 and kernel 52443305176 passed, browser 52443305118 in progress when inventory lane began. PR9 still draft at 45e4a3b37c3d1da69b4b8134ca39e712420663fc. Candidate bddec027039fe2d797ca9d15065030a835cab907 implements direct inventory access, typed terrain equipment, available-material cycle, and depletion feedback. Independent review corrected trigger keyboard focus exclusion and caches slot updates by unchanged stock/tool. Browser journey added for mine/equip/place/deplete/reload plus committed keyboard movement. See production/evidence/jw355-quick-inventory.md. Hosted successor results pending. Next: review predecessor and successor exact browser artifacts, then verified integration; actual spatial construction preview next. No save/protocol/renderer migration, no merge/deploy, production HOLD.

## JW355 — verified opening chapter and quick inventory integration (2026-12-29 EST)

Exact candidate e5aafc93f213b9b0ec6ef184b2310ea7e82f3e40: hosted strict 52444162604, kernel 52444162562 and browser 52444162584 all pass; browser 272 passed, 2 skipped (13.2m). Artifact 18113217670 downloaded and SHA256 verified 30468201cea1c58379c0bbae22c05aad259e4c2b3ed697f85a7b3911ea83526a. Reviewed actual WebKit chapter-journal screenshot; shows all five milestones, personal/shared resources and available tool slots. Idle Canvas Chromium p95/p99 16.700000000000273/16.800000000000182ms (179 samples); mobile WebKit 23/49ms (168), simulation p95 0ms, peak owned 3279232 bytes. Prior journal 2cc01f7af6c8d13b8085eb62d95c24634da53068 browser 52443305118 269/1/2: WebKit p99 84ms exceeded 83.3ms preview threshold; preserve that miss, no budget waiver. Independent placement readiness c5cc96c8f17fae3cd9474ed55419d9204527d7e5 strict 52444294335 and kernel 52444294364 pass; browser 52444294333 266/4/2, all four failures reproduce the beacon-message regression on its older base. Do not promote that branch directly; reconcile against the verified inventory source in isolation and recertify. PR9 expected previous head 45e4a3b37c3d1da69b4b8134ca39e712420663fc, main 1e03e568645c19c90bc4506667a71cf30d043edd. This metadata-only successor changes no source, tests, performance or save contract; six exact-head push/PR checks required. Native device, endurance and historical restore remain open. Draft PR9, no merge or deployment; preserve production HOLD and separate JW360/JW370 scope.

## JW355 — placement review certification and independent finale/outline candidates (2026-12-29 EST)

- Optional placement review exact source d573d3a3cce3f6a3134d51ec177ecbb0ed2593a8: strict 52522903662, kernel 52522903653 and browser 52522903714 passed; 274 browser tests passed, 2 skipped. Browser artifact 18145009229 downloaded, ZIP SHA256 b81aeb9a1775df0a4abf3689217181351b85e7ee127e1ccf6753435771b2a699 verified. Both added review confirm/cancel scenarios passed. Idle Canvas WebKit p95/p99 24/59ms (170 samples), simulation p95 0ms, peak owned 3279232 bytes; Chromium 16.8/16.8ms (178 samples), simulation p95 0.1ms, peak owned 5312752 bytes. Preview budget passed; production p99 50ms target not met. Do not treat idle measurements as native walking certification.
- Chapter finale candidate c349ff2dccf308697c4cb01547a5007c63546e0a (experiment/jw355-chapter-finale): strict 52524861115 and kernel 52524861180 passed; browser 52524861153 in progress. Earlier a0b97bf6adccd6884ca80932ff6338da9a27b3c0 failed TypeScript TS7030, corrected in successor. Canonical West Road chapter completion and stable displayed recipe identity, shared authoritative obstruction checks, actual chapter reload and stale-press regressions. No parallel saved quest state.
- Projected placement outline candidate e245faab98d22d0e7e1085ac20c890aec8cdf5ad (experiment/jw355-placement-outline): strict 52525276610 and kernel 52525276632 passed; browser 52525276671 in progress. Bounded DOM wireframe projected from canonical cell and active perspective, fallback marker when clipped. Not a depth-occluded mesh; visual review across perspectives and real devices still required.
- PR9 remains draft at e3c95d52adf1585ec2100b99fe24be0164e0528b, 5/6 exact-head workflows passed; push browser 52522534297 remains in progress. Main 1e03e568645c19c90bc4506667a71cf30d043edd. Do not move active PR head before certification settles. Reconcile independently certified candidates, smoke test combined gameplay, obtain six final exact-head workflows and review artifacts. Native iPhone, endurance and historical restore remain open; preserve zero recurring cost, historical saves and separate JW360/JW370 scope. No merge/deploy; production HOLD.

## JW355 — verified construction promotion and prior exact-head failure (2026-12-29 EST)

PR9 previous exact head e3c95d52adf1585ec2100b99fe24be0164e0528b finished 5/6: push browser 52522534297 failed (270 passed, 2 failed, 2 skipped); PR browser 52522537257 passed. Failed assertions are mobile WebKit JW310 GPU idle p95 53ms/123 samples and JW150 sustained frame p95 41ms/149 samples, both above the unchanged 40ms preview limit. Production 33.4ms limit also missed. Do not retry-to-green or claim these were fixed by placement UI. Candidate d573d3a3cce3f6a3134d51ec177ecbb0ed2593a8 is a three-commit descendant of prior head and passed all three push workflows (274 browser passed, 2 skipped; evidence above). Its metadata-only successor e8e9c27edc28fac33793c73f41647ec07d73d510 changes only three evidence/register files. Promote verified construction source and evidence by expected-head, non-force fast-forward to this new metadata-only successor; main unchanged 1e03e568645c19c90bc4506667a71cf30d043edd. Six fresh exact-head workflows required; no merge/deploy. Keep chapter finale and projected outline isolated pending browser results. Investigate frame pacing separately with measured evidence; no budget/fidelity change. Production HOLD and historic/native gates remain open.

## JW355 — three certified gameplay lanes reconciled (2026-12-29 EST)

- Finale c349ff2dccf308697c4cb01547a5007c63546e0a: strict 52524861115, kernel 52524861180, browser 52524861153 passed; 274 passed/2 skipped. Downloaded artifact 18147960198, SHA256 6188e8ee5f7477d5b53b6a6de684dc6428b53cff6ed06c41a812280c83d04284 verified. WebKit GPU idle p95/p99 28/34ms (169 samples), Canvas 25/47ms (171). Inspected actual finale screenshot: completion card below fold and sticky Resume obscures progress at bottom. Reconciled candidate moves completion above inventory; hides obsolete crafting panel after first bread; West Road guidance remains visible in its own section. New browser assertions require finale card >=90% in viewport and obsolete card hidden after reload.
- Outline e245faab98d22d0e7e1085ac20c890aec8cdf5ad: strict 52525276610, kernel 52525276632, browser 52525276671 passed; 274 passed/2 skipped. Artifact 18146528686 SHA256 06ca64e5e066ffbfe64f0aefcf6ef120e02ae17e711b6fe641c9460f62b216d7 verified. WebKit GPU 34/39ms (155), Canvas 28/49ms (169). Reviewed Classic placement screenshot showing aligned selected cell and confirmation controls; 3D visual and native device acceptance still open. GPU p95 misses production 33.4ms, preview passes.
- Ingredients c2ccd5a68cc22c5ac91f0069ade9d9e7d486318f: strict 52526622999, kernel 52526623039, browser 52526623084 passed; 274 passed/2 skipped. Artifact 18149050076 SHA256 6a4e2efd60d7757c88d0a9029cc07de9c4311d46b9572306033806596eebbc2f verified. WebKit GPU 34/38ms (157), Canvas 24/46ms (172); production GPU p95 miss preserved. All three sets of measured simulation p95 0ms; GPU peak owned 4823832, Canvas 3279232 bytes. Do not confuse idle measurements with native walking.
- Reconciled against PR9 exact 0ec7d744129535359928fe401d91d0deb061cbb8, main 1e03e568645c19c90bc4506667a71cf30d043edd; deterministic three-way source reconciliation, manual non-overlapping conflict resolution for HTML/CSS/tests, both placement and stale recipe tests retained, ingredient checks retained. Local node --check browser source passed, HTML parser found 53 unique IDs, no duplicates. No local full checkout/build; exact combined hosted workflows required. New independent branch experiment/jw355-complete-chapter-integration. Do not promote until combined workflow evidence and active PR certification settle; no merge/deploy. Native iPhone, endurance, historical recovery remain OPEN. Production HOLD; JW360/JW370 separate.

## JW355 — certified complete-chapter source promotion (2026-12-29 EST)

Combined exact source 3eaebd9645ef9dcd2b0227a933c9e9b7f9a45edb: strict 52529320547, kernel 52529320709 and browser 52529320490 passed; browser 276 passed, 2 skipped (13.3m). Downloaded actual artifact 18147688668, verified ZIP SHA256 1b168f69a212b51bbeaaae1275e9eb989e20e0bd59d92fd57c2855665586af39. Inspected mobile WebKit finale screenshot: top completion card and personal/valley shot counts fully visible; viewport assertion passed. Both optional placement and stale selection regressions passed on Chromium and WebKit. WebKit GPU idle p95/p99 28/32ms (172 samples, simulation p95 0ms, peak owned 4823832); Canvas 25/43ms (168 samples, simulation p95 0ms, peak owned 3279232). Both tiers pass in this candidate; previous failures are not erased. Previous PR exact head 0ec7d744129535359928fe401d91d0deb061cbb8 completed 4/6: push browser 52526176021 273/1/2, GPU WebKit p95 41ms/146 samples, p99 44; PR browser 52526183782 273/1/2, Canvas p95 46ms/120, p99 72. Artifact checksums previously recorded in PR discussion. Both misses exceed preview p95 40ms; no thresholds changed. This successor is metadata-only, source is identical to certified parent. Non-force promotion to PR9 authorized; six fresh exact-head workflows required before protected preview. Main 1e03e568645c19c90bc4506667a71cf30d043edd; no production merge/deployment. Isolated canvas foliage diagnostic candidate 77f3f02a5594ba7c34269340cbf702b6b1326238 is undergoing independent tests; do not promote before certification. Native iPhone walking, endurance, historical save restore remain OPEN. JW360/JW370 separate; production HOLD.

## JW355 current-main reconciliation
Source da2e9c4 + main 0100e3e. Preserve chapter, placement and inventory with
JW377 stable autosave, batch state, receipt-anchored gait. Local 266/266 tests;
climb hint exact-key cache skips clock-only geometry rechecks and invalidates
on peer/terrain/actor changes. Prior WebKit PR run 52532016765: 41ms p95 vs
40ms preview. Successor performance and full browser CI required. Production
HOLD and no merge/deployment.

## JW361 — post-merge physical iPhone gameplay regressions (2026-12-28 EST)

User-reported on protected preview of certified PR8 merge `1e03e568645c19c90bc4506667a71cf30d043edd`: choppy walking, repeated save notice and perceived stalls, inverted look, missing local trees/plants (screenshots show compatibility Canvas first-person and possible terrain-edge artifact). Treat as material preview defects even though prior CI passed. Isolated corrective branch only; PR9 Founding Valley work remains separate.

- Movement/save: source diagnosis confirms per-command durable staging/finalization, duplicate deterministic replay in fresh-path drain, snapshot clone for revision check, and forced HUD layout on every saved notice. Candidate reuses independently replayed immutable fresh-batch proof only after an exact checksummed staged-envelope match; existing pending/recovery path still fully verifies, CAS/rollback/receipts/format unchanged. Removes unnecessary snapshot clone and repeated movement HUD mutation; no disabling autosave, no speculative movement. Actual physical input/visible pacing improvement remains unmeasured.
- Camera: conventional direct swipe default, independent persistent X/Y inversion, gesture cancellation when switching; existing directional tests updated to use physically correct swipe direction without changing expected world movement. Unit test checks all axis combinations/clamp.
- Vegetation: existing detailed WebGL2 renderer contains canonical-grounded tree/grass assets; Canvas fallback has only scenery and entity sprites. Expose detailed mode in settings, persist preference independently, release inactive raster resources and retain compatibility fallback. Native forest screenshots and Canvas vegetation parity remain open; do not claim Canvas foliage restored.
- Existing old 25 ms wording is not a merge requirement or current target; owner prioritizes playable responsive movement and gradual improvement under JW354. Physical evidence overrides perceived readiness; do not change preview thresholds or historical save/security gates.
- Focused local Node type-stripped look/journal tests 3/3 passed, source/browser syntax checked (not full strict TypeScript build). New browser coverage: look axis settings + reload, detailed GPU selection/fallback, stable walking HUD and durable reload, fresh batch vs independently recovered faulted stage. Hosted strict/kernel/browser, independent review, native iPhone walk/video and save-pacing investigation required; no merge/deploy authorization for this new PR. Production HOLD.

## JW361 main reconciliation
Source cd77eabd + main 0100e3e; merged conflicting save notices in favor of
JW377, retained camera/detailed graphics settings and fresh validated journal
reuse. GPU constructor failure now falls back; regression plus durable batch
status waits. 252/252 local tests; Chromium executable missing locally;
successor hosted workflows required, native iPhone OPEN. No deployment.

## JW361 / Founding Valley authorized integration — 2026-12-29

PR9 source 864b06a1109a1abb0bcdf90ce78f0b16cde16b48 passed all eight hosted
workflows (52592407858, 52592407727, 52592407598, 52592407600, 52592414054, 52592413934, 52592414079, 52592413926); 266 local tests and 278 browser passes / 2 skips per event.
Owner-authorized merge 9ef10542b94b537c08decad8328b861646f6e699 is main.
PR10 source 9cd99e8ec47e39634a8a6923592617c790007b62 passed eight workflows
(52592398624, 52592398771, 52592398706, 52592398732, 52592413136, 52592413168, 52592413146, 52592413186); 252 local and 280 browser passes per event.
Combined PR10 candidate reconciles overlay and index conflicts: retains chapter
journal, inventory focus/selection/scroll and placement controls, adds independent
camera settings and detailed graphics preference, and refreshes settings when
opening either menu. Preserves staged-envelope proof and authoritative save
recovery. npm test: strict build/boundaries and 267/267 local tests passed;
new combined journal/inventory/settings browser regression syntax verified.
Successor exact-head hosted browser and native-runtime tests required before
PR10 merge; local browser executable unavailable. Native iPhone movement and
vegetation parity in compatibility view remain unverified. PR13 not included.
Production HOLD; no deployment or recurring cost changes.



## JW371 offline follow-up (PR13)
Source 2816a20 + merged main 0100e3e. Coherent versioned offline shell,
strict same-origin static allowlist, no session/API cache and atomic setup
rotation. 4/4 focused tests pass, including rollback and worker route tests;
browser offline reload test added. Final hosted native/browser verification
required. Offline shared play remains authority-dependent; no deployment.

## JW371 offline navigation successor
Predecessor 1fd7a74 native push/PR 1026 receipts independent restore/restart
pass; strict/kernel both pass. Push browser 52592401376 Chromium offline
pass; WebKit internal error during reload after setOffline; activated SW,
cache, revision 1 and committed save proved by trace. Absolute cache keys
and synthetic cached navigation response preserve URL/body without network
or cache-version mixing. New test stops actual isolated origin, verifies
network unavailable and requires reload and durable continuation on both
engines. 255/255 local tests, focused 4/4, prior generated worker fails new
contract regression. Hosted browser confirmation pending. PR9 and PR10 each
8/8 at 864b06a and 9cd99e8 respectively; unchanged preview gates passed,
production/device gates OPEN. Main post-merge 4/4 pass. No merge/deploy.

## JW371 / JW361 offline integration staging — 2026-12-29

Current main 9ef10542b94b537c08decad8328b861646f6e699; combined PR10
11fca62bd7548b8ba3aaca3c4f45975b42d5e8cf; PR13
fe0fde8bcf38020c774b99c07ecc66d603a3417e; common ancestor
0100e3e77fa7706a731bd965dcdc9cc549ca1f1b. Both source heads are 6/8
hosted green (strict, kernel and Cloudflare local runtime on push/PR),
with browser workflows pending: PR10 52597600930 / 52597610241;
PR13 52596810669 / 52596819864. Staged a three-way integration locally
without changing either candidate head; retained Founding Valley controls,
chapter and inventory UI and PR10 graphics settings, registered the offline
worker, retained PR13 pinned dependency/CI and atomic session rotation.
Added cross-feature offline reload coverage checking chapter/inventory and
persisted camera setting after actual origin shutdown; added adversarial
worker installation/activation regression (failed precache leaves prior
build and unrelated cache intact; cleanup only after activation).
Strict build and boundaries pass, 272/272 local tests (5/5 offline focused),
browser syntax verified. Combined exact-head browser/native certification
still pending; no claim of native iPhone, live historical recovery or offline
shared-world correctness. Do not advance PR13 until PR10 merge and PR13
current browser evidence are available; revalidate remote main/head then
stage successor CI. Production HOLD, no save changes or deployment.


## Founding Valley private preview and offline source certification — 2026-12-29

Main 9ef10542b94b537c08decad8328b861646f6e699 completed all four
post-merge workflows (52597132108 strict, 52597132127 kernel, 52597132153
Cloudflare local runtime, 52597132400 browser: 278 passed, 2 skipped).
Owner requested a playable iPhone test link. Existing Harbourview Hobby
Vercel protected preview project deployed this exact Git source as preview
only (dpl_8CBwQPaVEZuQsG8eHePpvSZYRAhx), READY with target null;
https://jozef-reborn-private-preview-5pozln1w2-harbourview.vercel.app/.
Deployment metadata confirms Git SHA; served index (Founding Valley journal)
and compiled main module HTTP 200. Build diagnostic reports no embedded
commit; provenance from provider metadata, not embedded proof. No physical
browser run on deployment; unique origin may have separate local save.
Previous immutable preview retained; no production promotion.

PR13 fe0fde8bcf38020c774b99c07ecc66d603a3417e passed all eight source-head
workflows. Browser 52596810669 / 52596819864: 274 passed, 2 skipped each;
actual-origin-shutdown offline reload and durable continuation passed in
both Chromium and mobile WebKit (0.76–1.1s). This certifies source only,
not staged combined candidate or native iPhone. PR10 11fca62bd7548b8ba3aaca3c4f45975b42d5e8cf
PR browser 52597610241: 288 passed, 2 skipped, including cross-menu,
movement save notices, journal proof and GPU fallback in both engines.
Synthetic merge 154a59b5add782f793f3cb7e7b0b709f8ba0593c tree
f4f0d3f8305d7865c71838134db59ee4ad9304fd matches PR10 exact head.
Push browser 52597600930 still in progress at this checkpoint.
Await last PR10 check before authorized merge; then submit staged PR13
against actual merged main. Production HOLD.
Serving cross-check: served main.js, chapter-journal.js and style.css are
byte-identical to local compiled certified PR9 assets; served index prefix
is byte-identical to local index, with only Vercel's opt-in feedback script
appended. Project SSO protection remains enabled for all deployments.

## JW361 authorized source merge and JW371 combined successor
PR10 11fca62bd7548b8ba3aaca3c4f45975b42d5e8cf all eight checks passed:
52597600913/52597610259 native runtime, 52597600917/52597610240 kernel,
52597600925/52597610245 strict, 52597600930/52597610241 browser.
Both browser runs 288 passed, 2 skipped; combined chapter/settings and stable
save notices verified in Chromium and mobile WebKit. Owner-authorized merge
4ba94f5a929e4892f17901b9aa78bae3e76c06fa equals exact certified source tree
f4f0d3f8305d7865c71838134db59ee4ad9304fd. Physical device acceptance and
Canvas vegetation parity are still open. PR13 combined successor based on
this exact merged main, source fe0fde8bcf38020c774b99c07ecc66d603a3417e;
272/272 local tests and new adversarial install and cross-feature offline
regressions, successor eight hosted workflows required. No PR13 merge,
production deployment, or new costs authorized.



## JW380 — direct iPhone visual feedback, 2026-12-29

Owner screenshots show empty Canvas first-person foreground, plain isometric
grid, walking save notice and a menu missing PR10's three camera/graphics
controls. Cropped hostname does not identify the deployment. Current protected
PR10 preview dpl_FxPoTaPnpiZ4Vt9ecypca9RhWzuJ (main
4ba94f5a929e4892f17901b9aa78bae3e76c06fa) independently returns HTTP 200
with journal, camera and detailed graphics controls; no claim about owner's
browser cache or precise origin. Native physical movement remains OPEN.
JW380 isolated candidate, separate from PR13 offline certification.

- Source diagnosis: default Canvas renderer had no local foliage; only
  distant scenic artwork and a separate optional GPU forest. Add deterministic
  seeded per-column trees and grasses to Classic and Valley surface rendering,
  plus bounded first-person terrain-depth-tested raster billboards. No
  terrain/collision, save, multiplayer, picking, resource or authority changes.
  These are decorative plants, not yet harvestable; GPU forest parity remains
  separate. Valley tile color now varies by coordinate with subtler grid.
- Background successful saves retain text and menu status for accessibility
  and durable verification but are visually silent immediately; manual/nonmove
  explicit saves and errors remain visible. No autosave or timing weakening.
- Visible menu build identity and declared Vercel/GitHub commit metadata
  distinguish development build from previous preview. No forced refresh or
  deletion of existing browser storage.
- Local strict/boundary/build and 271/271 tests pass; focused new 4/4 tests
  pass. Seed 17 four initial directions 5–11 visible plants, 8,926–19,991
  foreground pixels, 60,000 maximum raster pixel visits, depth-occluded work
  paints zero pixels; original authoritative picks and serialized state equal.
  Inspected generated first-person raster (foreground now populated).
  Local Node CPU microbenchmark 40 warm samples: decorative pass p50 0.78ms,
  p95 2.88ms, maximum 7.14ms; not browser/native frame certification.
  Browser screenshot and HUD regression added; syntax verified, hosted
  certification required. Physical frame pacing and native visual quality
  remain open. No threshold reductions, new costs, merge or deployment.

## JW381 — playable First Light, 2026-12-29

Owner confirmed there are no existing family saves and historical family-save
recovery is not a current gameplay priority; physical two-iPhone certification
also deferred for gameplay development. Existing integrity behavior remains
unchanged. No new infrastructure or recurring expenditures.

Baseline: main 4ba94f5a929e4892f17901b9aa78bae3e76c06fa; stacked on JW380
ae7fc3ce2fc687287901ccb14e2b29381d676c16 (PR14), all eight exact-head hosted
workflows completed successfully: push 52604154042, 52604154067,
52604154077, 52604154062; pull_request 52604192430, 52604192418,
52604192451, 52604192421. Native iPhone frame pacing remains unverified.

Implemented direct first-person center-ray mining and placement, with
material-specific input feedback, current canonical reach/stock/protection
preflight and exact actor/revision/camera/target identity. Disable aimed actions
while the player is interpolating, a picture is invalidated, or solo admission
remains pending. Existing tap interaction and optional placement review retained.
Expose actual chapter milestone count and required resources in the playfield;
camera-relative beacon direction when initial recipe stock is sufficient.
Durable world changes generate actual resource and milestone feedback, rather
than routine save overlays. Explicit saves and errors remain visible; all
commands still use the existing durable journal and authoritative multiplayer
gateway. No change to terrain schema or simulation semantics.

Verification: npm test strict build/boundaries and 274/274 local tests passed.
New tests execute actual mining and replacement, verify material conservation,
reject stale camera/actor/tool/revision and blocked/empty/out-of-reach targets,
and execute kiln and beacon commands with canonical progress. Browser regression
syntax verified; full hosted Chromium/WebKit and screenshot acceptance pending.
No physical device claim; new scope does not complete the entire game. Next:
certify exact head, then integrate and provide the correct private playable
build only on authorization. Production HOLD; no merge or deployment.

## JW382 — visible tools, construction art and bounded movement work, 2026-12-29

Isolated successor to JW381 exact head b8202202ace2e4c00a052db2526eaae101c04adc
(PR15). Six non-browser hosted workflows passed (52634876872, 52634876854,
52634876976, 52634883189, 52634883306, 52634883554); both browser workflows
52634876823 and 52634883305 still running at preparation. Do not change their
head while certification is in progress.

Implemented original low-poly equipped pickaxe, hand and selected building
block in first-person play, centered readiness reticle in both rendering
paths, and short independent tool swing/place animation. Animation only
follows a validated, confirmed terrain command whose exact single-revision
canonical cell and inventory change are proven. Solo derives it from durable
finalization; shared derives it from verified accepted host receipt after
outbox finalization, never a duplicate or speculative movement. Suspend or
retire on menu, loss, rotation, background, or perspective change. Reduced
motion suppresses animation. No new full-world raster, new input overlay,
authoritative state, or expenditure. Original canvas construction site now
has stakes, a gold pennant and foundation; kiln has layered masonry, stone
base and flame driven by canonical beacon stage. GPU building meshes unchanged.

First-person foliage column query work now reuses one bounded 529-entry
integer-region window across fractional steps and camera turns, clears on
terrain identity, seed/generator, region or vertical range change; explicit
disposal. Exact pixel/depth/hit equivalence verified across 16 fractional
positions plus terrain/region/seed/height changes. 64 paired warm Node CPU
samples at 176x300 raster: vegetation-only p50 0.429 -> 0.311 ms,
p95 0.968 -> 0.694 ms, max 2.833 -> 1.049 ms. 27,575 cache hits and
1,955 samples across 80 frames (~93% query reuse); no claim about total
browser frame time or physical iPhone performance. No fidelity reduction.

Verification: strict build/boundaries and 277/277 local tests passed after
final art changes; new regression covers exact confirmed mine/place gesture,
rejected/wrong-actor/trade/invalid/stale commands, deterministic cache
equivalence and disposal. New hosted browser test captures equipped tool and
reticle, confirmed mining and menu retirement; syntax verified, actual
browser and physical-device evidence still pending. Production HOLD; no
merge, deployment, save reset or paid infrastructure. Prioritize visible
gameplay and verified interaction over historical family recovery.

## JW383 — iPhone movement continuity and joystick recovery, 2026-12-29

Owner's iPhone report on the protected JW382 preview: glitchy movement and
apparently broken joystick. Parent PR16 exact d2552dcc1e718412b93855689c2b06a90ccd7da4
had all eight hosted workflows passing (push 52637122617, 52637122622,
52637122558, 52637122638; PR 52637127717, 52637127683, 52637127744,
52637127653). This device report is new evidence despite prior browser passes.

JW383-01 input repeat: deterministic reproduction against parent admitted only
6 of 11 full-pressure steps with alternating 0.7 ms handler-clock skew.
Also reproduced lost immediate reversal after crossing neutral and no movement
on capture refusal. Scheduler and gateway now share one monotonic timestamp;
no extra command burst or changed canonical 190 ms cadence. A neutral reversal
resumes at the next legal deadline; cache control bounds for one gesture.
Pointer capture refusal falls back to window routing for the owning pointer
only; outside release, cancel, blur, capture loss and lifecycle interruptions
retire it. Native touch callout suppressed. Mouse release detection included.
Physical WebKit device acceptance remains OPEN.

JW383-02 first-person motion: renderer previously rejected every vertical or
diagonal visual position, snapping to canonical positions on slopes and turns.
Interpolate only existing committed gait samples within bounded displacement;
test swept eye segment against canonical solid cells with clearance. Obstruction,
reduced motion or invalid candidate retains canonical view; no predicted move,
collision authority, targeting bypass or altered save semantics.

JW383-03 movement frame pacing: existing adaptive 300/250/200/400 raster sizes
retained. After three consecutive >24 ms measured complete explorer rebuilds,
allow existing tier downshift after 200 ms during motion instead of three
seconds, with reset on generation change. No detail increase during motion;
fast stationary presentation can recover detail under existing hysteresis.
Worker compute and main-thread draw both considered. Same DDA, textures,
terrain, vegetation, pick and budget thresholds; dynamic resolution can be
temporarily lower when rendering is costly. Raster-only Node CPU comparison
(60 paired warm samples each, 390x664 viewport): 176x300 p50 13.76/p95 22.04 ms,
147x250 p50 9.51/p95 16.05 ms, 117x200 p50 5.87/p95 10.15 ms. Shared runner
load present; not browser frame time or native device evidence. Rejected ray
cache experiment: no p95 benefit, not included.

Verification: old compiled parent fails clock-skew, neutral reversal and refused
capture regressions; candidate strict TypeScript/build/boundary checks and
285/285 npm tests passed. Added native-browser event-routing regression using
trusted browser mouse pointer with simulated capture refusal, direction change
outside pad and no post-release receipts; syntax verified, hosted browser runs
required. Preserve actual saves, protected preview, existing zero-cost services,
main and unrelated branches. No merge or deployment authorized for this
successor; production HOLD. Next: certify exact successor workflows, then obtain
owner-authorized protected preview and actual iPhone play feedback.

## JW384 — touch-first GPU exploration and continuous pressure cadence, 2026-12-29

Owner feedback on the deployed JW383 build 66168e879b66e2d02066154c600d4699352259ad:
movement still choppy/glitchy on iPhone; target is a fluid original block-world
adventure. JW383 exact-head eight workflows passed (push 52651856779,
52651856722, 52651856705, 52651856731; PR 52651862947, 52651862790,
52651862691, 52651862655). Owner-authorized protected Vercel preview
dpl_C9oAdMrh6tvUbUT3aP58JngXpfBR served exact SHA and game HTML HTTP 200.
Native iPhone acceptance FAILED per owner despite those automated passes.

JW384-01 renderer selection: ordinary touch-first 3D now selects existing
WebGL2 retained terrain geometry, not the CPU per-pixel DDA raster path.
Normal Walk 3D enters first person instead of orbit; explicit frontier=1
diagnostic route retains its previous third-person entry, explicit frontier=0
and persisted preference remain authoritative. Context creation failure
retains existing compatibility fallback. Menu hardware selection is explicit.
Active renderer exposed via data-renderer; visible build label and exact SHA
now stamp the current milestone. First-person GPU uses same proved swept-eye
clearance as the compatibility renderer; instrumentation reports actual
submitted rather than unrestricted requested pose. No new terrain authority,
mesh replacement, lower resolution, or modified release limits.

JW384-02 motion continuity: at partial pressure a 400 ms repeat cadence
previously animated a 190 ms step then remained stationary for 210 ms.
Carry bounded 190–540 ms pressure cadence in transient movement admission
metadata through exact durable receipt; no save or wire format change, no
prediction. Match visual horizontal duration to that cadence, and evaluate
prior flat segments at the confirmed perpendicular step's receipt rather than
the stale displayed sample. Vertical physics and reverse safety retained.
New tests against deployed parent reproduced both old failures; corrected
locally with exact continuous displacement for eight successive 400 ms
segments. Shared stream still has fixed default receipt timing and needs
further investigation; simulation remains grid-authoritative (not full
continuous collision physics).

Verification: npm test strict types/build/boundaries and 289/289 tests PASS.
Original local browser executable unavailable. Existing compatibility-path
browser tests now select frontier=0 explicitly (all assertions/sample counts
and performance gates retained). New default mobile WebKit test selects
ordinary path, asserts WebGL2 first person, actual held pointer alternating
movement, eight committed steps, no drift/errors, records every frame interval
across six seconds and applies the unchanged JW354 preview/production limits.
Browser test syntax passes; exact-head hosted execution REQUIRED. This route
is a materially different rendering strategy, not physical iPhone performance
certification. No merge/deploy without separate authorization. Native device
acceptance remains OPEN/failed; production HOLD, zero-cost and existing saves
preserved. Next investigate sustained GPU regional rebuild timings and native
feedback; longer-term continuous collision/locomotion authority requires
explicit deterministic versioned design before changing world protocol.

JW384 successor: exact prior browser failure and correction recorded in
master register. Await successor exact-head push/PR browser certification;
native iPhone remains unverified. No merge/deploy.

### JW400 isolated reconstruction — JW401 first implementation
Parent: JW384 successor 45f17f7644a34bb741227baa672686f2c2635614.
Permanent contract/roadmap updated. Actual fixed-point kernel, deterministic
runtime commands and replay, protected solo GPU controls and confirmed-pose
presentation implemented. Legacy path remains default until certification;
shared protocol v2 refuses the new locomotion state/command. Local strict
build and 299 tests passed before final review; rerun on exact candidate.
Browser actual-pointer/reload and IndexedDB replay tests added, not certified
locally (browser executable unavailable). Await hosted workflow results.
No changes to infrastructure or deployment, no merge. Do not certify GPU
chunk reconstruction, independent persistence or integrated multiplayer yet.

Final local source review: npm test passed 300/300 (strict build, typed
boundaries and Node regression suite); browser spec syntax passed. The final
11 added JW401 tests include aim/placement invalidation on same-cell fractional
movement. Terrain reach also uses the actual continuous origin. Browser/native
iPhone and shared protocol certification remain open.

JW384/JW402-A renderer successor: 45f17f7644a34bb741227baa672686f2c2635614
had 7/8 workflows passing; PR WebKit sustained p95 42 ms vs 40 ms.
Direct region-row GPU indexing and bounded adaptive mobile backing now
implemented, with independent Node byte equivalence and actual browser
pixel/pick/held-input tests. Preserve thresholds and record all samples.
Native iPhone and exact successor hosted browser certification remain open.
No merge or deployment. Continue JW401 successor integration only after
its in-flight workflows finish, then independent chunk-worker/GPU ownership.

Final local strict build and npm test: 293/293 PASS. Both changed browser specs syntax PASS.

JW401 prior bd1d87df871e6929a74ecdee97f6627633a1c3ed now 8/8 hosted
workflows PASS, including actual joystick/reload/IndexedDB browser tests
(see master register). JW384 predecessor 7/8, then new renderer correction
fb412f4af8ba5d13f80f83e35337c7ad8c5d4743. Integrate corrected prerequisite
on PR17 and select continuous motion by default in ordinary solo mobile
GPU play on this isolated candidate; explicit opt-out and shared v2
unchanged. Run ordinary URL browser certification against new exact head.
JW402-A direct GPU packing and adaptive backing integrated; full worker
chunk generation, independent GPU stores and persistence separation remain
next. No PR merge or deployment.

Final integrated local source: 305/305 tests PASS. Prior JW401 PR browser
checkout 02df8b486ce80457ae3ecfaac883f594395ee49b exactly matches its
source tree; both browser events report 301 passed. New successor must
rerun all gates. Register retains exact prior evidence; no deployment.

### JW402-B isolated worker slice
Base: PR17 16c278327d19836194ad9419afb51c252b67bd8d. Both prerequisite
heads have 6/8 hosted workflows PASS, browser runs in progress. Do not
advance either head while certifying. Module-worker ahead-of-travel
regional voxel extraction implemented and consumed by actual renderer only
on exact immutable halo proof. Bounded memory/in-flight/cache, synchronous
fallback, cancellation, release, no world/protocol/storage changes.
Actual local worker plus adversarial coverage and 12-crossing byte parity
benchmark recorded in master register. Test exact successor in both
browsers and reconcile prerequisite results before integration. No
native-device or whole-frame certification, no merge/deploy.

Final local reviewed source: 311/311 tests PASS, browser spec syntax PASS. Hosted worker GPU verification remains pending.

 
### JW401-STEP isolated hotfix (2026-12-30)
Exact deployed base bd1d87df871e6929a74ecdee97f6627633a1c3ed. Reproduced
Founding Valley spawn lip trapping continuous movement. New explicit v2
step-up intent and collision-safe presentation; v1 journal/replay preserved.
Focused 14/14, full npm test 303/303 PASS; four held-pointer cardinal
browser scenarios added, syntax PASS, hosted browser/native iPhone open.
See master register for measured displacement and boundaries. Isolated
hotfix on deployed base; no edits to certifying branches, no merge/deploy
without owner authorization. Existing GPU/persistence roadmap unchanged.

### JW410 integrated playable preview candidate (2026-12-30)
Main 48f65f58065aecc68e92d9451c9c56ac2423c3c6 (offline) reconciled with
stack #18 e7994b2245003871518d9faf7fcc8663c854058b and step hotfix
#19 0d364a01a37b1e3f890e39a9ec9cf5f6fd5ab140. Preserve offline shell,
service worker, device rotation, build identity, v1 replay and explicit v2 step.
Rolling absolute ground cache and earlier severe-pressure backing adaptation
implemented; no relaxation of preview/production thresholds. Full integrated
suite before last adaptive change: 320/320; final build and targeted 32/32 PASS.
Exact-head hosted workflows and physical-device measurements remain open.
Owner authorizes merge and protected preview deployment only when ready;
production HOLD remains. Do not redundantly merge stale stack branches.
## JW401 — integrated Valley adventure profile, candidate HOLD (2026-12-30)

Base main 48f65f58065aecc68e92d9451c9c56ac2423c3c6 (PR13 merged).
Isolated engineering/jw401-valley-adventure implements owner-approved
Valley interaction reference inside Reborn's authoritative simulation:
responsive radial pad, receipt-aligned analog walk presentation, close and
overlook camera presets, original stylized player mesh, adaptive backing
resolution, explicit adventure launch and menu. Existing default preserved.
Local strict/build/boundaries and 277/277 tests pass; 3/3 focused Chromium
software-rendered phone-size cases pass. WebKit host libraries missing,
native device/multiplayer performance and full hosted checks open.
Actual screenshots reviewed; terrain-step companion occlusion and continuous
canonical locomotion remain work. See production/evidence/jw401-valley-adventure.md.
Next: certify exact hosted head, then native reference comparison; extend
canonical locomotion and environment/interaction gameplay. No merge/deploy
or production activation authorized in this candidate.

## JW402 — canonical subcell locomotion foundation (2026-12-30)

Stacked on PR21 remote 9ebc842691fb95f204c92ceba241de97686d17eb
(tree b3b92549bcf82361faf797757672fad779f65203); main
48f65f58065aecc68e92d9451c9c56ac2423c3c6. PR21 remains unchanged;
six non-browser checks pass, browser checks in progress at observation.
New canonical fixed-point walk command, swept body footprint (corner/wall
and step/vertical clearance), analog pressure/diagonal displacement,
snapshot/journal/replay, occupied-cell protection, receipt-aligned visual
movement, compatibility with centered legacy positions. Solo Adventure
GPU joystick only; shared client unchanged pending version/recovery tests.
Local exact-source strict/build/boundaries, 284/284 tests, four adventure
and four legacy focused Chromium software GPU browser cases; 2000 synthetic
dispatchPrepared calls p95 0.559ms, no native GPU/IDB claim.
See production/evidence/jw402-continuous-locomotion.md. Continuous vertical
physics, terrain/decor grounding, mixed-version shared and owner physical
iPhone comparison remain open. Next certify both lanes and extend environment
and contextual interaction. No merge/deployment or production activation.

## JW420 — unified Adventure integration (2026-12-30)

Isolated integration of PR20 ef0c05b9db1f82203b5438a724442c08494eafd2
and PR22 3f88a7479ef795b910b48eea85218ef219f2597c (includes PR21
9ebc842691fb95f204c92ceba241de97686d17eb); main baseline
48f65f58065aecc68e92d9451c9c56ac2423c3c6. PR20 incorporates PR14–19.
Resolved 15 overlapping files. Adventure uses the canonical physics drive
(1/1024 block) and radial proportional input, not a second gameplay kernel.
Retains 1/256 walk journal replay with exact conversion, rejecting dual pose.
Integrated original character/camera profiles, contextual tools, renderer
pressure tracking, offline/recovery inheritance and quiet settled checkpoints.
Removed synchronous optional cache eviction from ray-pick admission when
memory is exhausted; hosted pressure regression must be re-certified.
Strict TypeScript and 334/334 local tests pass. Hosted Chromium/WebKit and
native iPhone remain separate gates. Previous PR21 WebKit p95 42ms exceeds
40ms preview limit; PR22 mobile recovery emitted a sync access-control error.
Do not declare either resolved without exact-head evidence. Preview p95/p99
40/83.3ms; production 33.4/50ms. Production HOLD; no paid infrastructure.
Focused local Chromium software-GPU Adventure suite: 4/4 passed (27.6s),
including diagonal half-pressure, neutral settle, exact reload, camera and
no-WebGL fallback. All nine PR14–22 heads verified as ancestors of the merge.

## JW421 — control ownership and interruption lifecycle (2026-12-30)

Isolated successor of PR23 a68af477966578c94b465ae66f0a2fe019f2e377
(source tree fe89dad08972e9c2e8dc8de5aacee67444ce84c0). At start both
browser workflows (52812993581 push, 52813024708 PR) were still running;
six other hosted checks passed. Keep that head unchanged for certification.
Adventure held keyboard chords now produce normalized screen-space drive
intent, sharing the pointer's canonical drive gateway. Explicit accessible
directional controls and non-Adventure keyboard compatibility remain.
Blur, mode changes and save failure clear the held owner and prevent
autorepeat resurrection; pending save failure blocks acquisition and renewals.
Neutral lease admission no longer delays a fresh activation where the bounded
active cadence has already elapsed. Explicit locomotion=0 remains respected.
Strict build and 335/335 local tests passed. Native iPhone feel, hosted
browser certification and remaining JW422–425 work open. No production or
budget change.
Focused Chromium software-GPU browser test JW421 passed (5.5s): held
keyboard chord produced drive receipts, blur stopped motion, simulated
autorepeat did not resume movement, saved velocity was neutral. No
whole-cell move receipt. Not a native device certification.

## JW421 certified integration and private preview — 2026-12-30

Owner explicitly authorized PR24 integration with PR23 and protected preview.
PR24 exact source 7621e3b0b5d3cc3c9367bcf5a5cf5b8132603198 passed all
eight workflows: push 52815300012/52815300358/52815300178/52815300167;
PR 52815324993/52815324639/52815324622/52815324745. PR23 had seven of
eight passing (push browser 52812993581 failed); superseded by certified
descendant, not independently merged. Main baseline 48f65f58065aecc68e92d9451c9c56ac2423c3c6
was ancestor of both. Retargeted PR24 to main; synthetic merge
c244817b4b578fa9c95c4974e91b932bdc1a02a9 tree d6d14be69bb6b4745a5abb967e9604763c2e23d4
matches certified source. Authorized expected-head merge a972535d8b9f8d7b094e97ed3e65754b6d83b88c
has same tree and retains PR23/24 ancestry; GitHub marks both merged.
Preview deployment dpl_6kXfKrQba6MQcnn5yLWJFopDo2hZ READY, target null,
existing Hobby project SSO all-deployment protection, exact merge SHA in
provider metadata. URL https://jozef-reborn-private-preview-bljhli0bl-harbourview.vercel.app/?play=valley
Protected fetch returned HTTP 200 for page and compiled main.js. Post-merge
non-browser workflows pass (52845467111/52845467034/52845467053); browser
52845467036 pending at observation. Physical iPhone play not certified,
no production promotion and no recurring paid infrastructure.

## JW422 — independent runtime task scheduling (2026-12-30)

Isolated candidate based on merged JW421 a972535d8b9f8d7b094e97ed3e65754b6d83b88c.
Adventure direct launch (or explicit schedule=independent) uses 25ms
simulation-task cadence with canonical Runtime.advance 50ms fixed steps,
100ms independent checkpoint-poll task with existing settled/600-tick
criteria, and rAF presentation of canonical snapshots. Existing immediate
durable admission and receipt validation unchanged. Reset elapsed clock
on mode changes, hide/show and storage recovery; epoch invalidates stale
timer callbacks. Shared and legacy defaults unchanged. No worker claims:
all tasks are still serialized on main JS thread, and long JS tasks can
delay them. Per-frame tracing excludes out-of-frame simulation from callback
attribution; unchanged full frame gate samples. Strict TypeScript and
337/337 tests passed; six Adventure Chromium software-GPU cases passed
(45.3s), including JW422 with all game rAF callbacks withheld, movement,
settled automatic checkpoint and exact resumed presentation (4.6s).
Native iPhone and exact hosted workflows remain open. No deployment of
JW422, no budget or production-release change.

## JW423 — stable vegetation and bounded streaming slice (2026-12-30)

Separate branch engineering/jw423-regional-vegetation based on PR25
d9a04c4c3ef7ddd8c90cbec40f23b481e5348651. PR25 six non-browser workflows
pass; both browser runs pending, so no merge/deployment at this observation.

GPU decoration now uses 25 absolute 16-block cells, fixed spawn clearing,
stable per-cell random streams and canonical height samples. Geometry changes
deliberately; near terrain byte hash remains exact. Ground columns reuse
immutable unchanged chunks across directory edits incl. diagonal movement,
negative seams, vertical interval exclusion and rollback. Speculative worker
capture is suppressed before allocation when headroom is insufficient.
Existing 9,292,800-byte owned rendering bound and preview 40/83.3ms tiers
unchanged. All 339 local tests pass, strict compilation and boundaries
pass. The existing regional mesh/packed GPU upload remains authoritative
only as a projection; dynamic vegetation persistence and GPU-resident
per-region uploads are not claimed. Hosted/browser and physical device
certification remain outstanding. No production activation.
Focused Chromium software-GPU: 4/4 passed (32.8s), including near/wide
geometry recovery, Valley views, joystick/reload and actual worker GPU
equivalence. Not native iPhone or hosted exact-head certification.

## JW422 certified preview and JW423 exact geometry optimization — 2026-12-30

PR25 d9a04c4c3ef7ddd8c90cbec40f23b481e5348651 completed all eight
push/PR workflows (push 52846204297/52846204283/52846204344/52846204261;
PR 52846229867/52846229912/52846230051/52846230798).
Synthetic merge 39d4619f9b10b29d921e522e1b10ff121c39735c and authorized
main merge 0d95582feb730f6501eea67f39f7effda3bd019b both equal
source tree 59f744620012c4f52ac76d8224a5296424bfe9b8. PR22 source
3f88a747 is already a main ancestor via combined PR24; no duplicate merge.
Protected Hobby preview dpl_Ccg4coGHugEHWTuE5VTka66H78fT READY, target
null, exact merge SHA, all-deployment SSO preserved.
https://jozef-reborn-private-preview-22igsiwzk-harbourview.vercel.app/?play=valley
Protected page and compiled game/main.js HTTP 200; native phone not certified.

PR26 exact 3e616d097cf5fa280aa63ba02a75df90eb3ae7ef had seven of eight
successful hosted workflows. PR browser 52847619564: 324 passed, three
WebKit p95 failures: JW384 46ms, JW400 49ms, JW150 Canvas 41ms (40ms limit).
Push browser 52847615149 passed. Do not infer one causal GPU defect from
a Canvas failure or retry to green. Preserve budgets and samples.
Successor implements exact typed apron emission (no per-quad arrays or
repeated material calculations), and packs apron/vegetation spans directly
into GPU upload without merged SoA and tight vertex copies. Diagnostic
flat-material contiguous path preserved. Strict build and 340/340 kernel
tests, three exact byte/range comparisons incl negative center. Synthetic
60-sample interleaved CPU benchmark median 8.379→2.179ms, p95 19.862→4.628ms
(apron + packing, fixed decor, no browser/GL/IDB). Full hosted checks and
native comparison pending. No gate relaxation, production HOLD.
Focused local Chromium headless software-GPU 3/3 passed (23.5s):
Adventure perspective/world identity, half-pressure drive/settled exact
reload, and exact streamed vs reference GPU pixels/picks after terrain
edits and chunk crossings. Initial system Chromium launch failed because
its binary was removed; official pinned Playwright headless shell used.
Post-merge JW422 strict/kernel/Cloudflare 52851314688/52851314682/
52851314771 passed; browser 52851314714 running at observation.

## JW423 frame pressure correction successor (2026-12-30)

Exact base PR26 5e7e671298d9fad98376d1bee138391fdd6d39b9 had seven of eight
hosted checks, push browser 52851996961/job 163611697450 failures at 43/48/47ms
WebKit p95 in JW310/JW384/JW400. PR Browser passed. Optimize exact procedural
asset emission (direct ordered triangle appends, exact cone and ellipsoid
endpoint reuse) and skip unpublished compact planning and hidden local
figure uploads. Same existing geometry/depth authority and fidelity.
60 alternating paired CPU-only decor comparisons median 5.820→4.707ms,
p95 21.161→13.071ms; 12 warm-ups; five asset hashes equal predecessor.
Strict build, 342/342 tests, five focused Chromium browser tests 5/5 (12s).
Local WebKit libraries missing; do not claim WebKit/native performance.
Continue eight hosted checks on new PR26 head then reconcile PR27 with
certified upstream before advancing JW425. Production HOLD, zero-cost.

## JW424 — original-feature review and grounded family animation (2026-12-30)

Isolated successor of PR26 5e7e671298d9fad98376d1bee138391fdd6d39b9.
Upstream exact-head 7/8, push Browser 52851996961 failed three unchanged
WebKit p95 limits (43/48/47ms), PR Browser passes; leave upstream unchanged,
no merge before its certified correction. Master register now maps original
PR features and expanded world vision to source/test evidence and open gates.

Fix both original characters' stance contacts: a stance shoe touches the
canonical local foot plane, swing shoe lifts and rounded leg follows ankle.
Continuous pose uses confirmed horizontal travel rather than elapsed clock
for stride, neutral swing during vertical/falling motion and consistent
heading after stopping. Independent actor state, reduced-motion and pause
reset. No physics/save/protocol changes. Native/hosted quality remains open.
Final npm test: 343/343 PASS; focused Playwright Chromium Adventure 3/3
PASS (7.8s). Preserve PR26 separate certification. Next gate its measured
browser corrections, then certify this candidate against the updated base.
After JW424, JW425 contextual full Founding Valley loop remains next.

## JW425-A — actionable West Road journal (2026-12-30)

Isolated source slice from certified main 0d95582feb730f6501eea67f39f7effda3bd019b.
Current PR26 0c0d565 and PR27 abcebff each six non-browser passing,
browser push/PR still running. No modification of these exact heads.
Independent UI integration uses already-certified canonical West Road
commands: invite Mira, buy missing stone, build mill, open pitch, shoot.
Material scope/cost, proximity, terrain readiness and cooldown displayed.
Capture explicit actor/action on pointerdown, revalidate current world on
activation. Existing durable admission, save schema and HUD commands unchanged.
Revision-backed achievement feedback, no synthetic rewards.
Strict build and npm test 338/338 PASS; Chromium 2/2 including actual full
Founding Valley from new world, mining, recipes, crops, trading, flour,
all journal actions, football, reload and complete finale (about 60s).
No native iPhone or hosted claim. Wait for PR26/27 certified integration;
reconcile this independent candidate after upstream, then advance remaining
JW425 crafting/construction and environmental interaction. Production HOLD.

## JW426 — combined PR26/27/28 (2026-12-30)
Main 0d95582; exact heads 0c0d565, abcebff, f649f0b reconciled in isolated
integration candidate. Code auto-merged; preserved both append-only record
histories. All three ancestors retained. Full npm test 346/346 pass; combined
Chromium and hosted runs outstanding at this checkpoint. PR27 eight hosted
passes; PR26 and PR28 six each with browser pairs pending. Verify exact final
head and main before merge; no deployment or production activation pending
certification. Next: terrain-authoritative vegetation interaction, expanded
crafting, construction animation, civilization progression.

## JW427-A — rooted vegetation
PR29 exact tree 03d3a179 completed local Chromium 6/6 (full chapter included).
Hosted six non-browser pass; browser pair outstanding at observation.
Dependent isolated slice: immutable canonical root support controls all
vegetation projections, including GPU obstruction geometry. Canonical mine/
build clears/restores root without extra persistence or inventory writes.
npm test 348/348 and focused Chromium 9/9 PASS. Direct tree chopping,
wood/forage inventory, regrowth simulation, broader recipes, construction
presentation and civilization remain outstanding. No merge, no deployment;
certify PR29 then retarget this slice on the integrated base. Production HOLD.

## JW428-A — Adventure resource targeting
Dependent source from exact PR30 08dbc4e; source-level defect confirmed from
owner iPhone screenshot: third-person Mine only cycles tool, no aim action.
Tap selects real rendered reachable terrain; marker plus explicit Mine/Place
material action. Bind visible selection before confirmation and revalidate
revision/origin/view/tool/ray; clear on motion, look and lifecycle. Existing
first-person/Classic paths, canonical admission and save authority preserved.
npm test 349/349; focused Chromium 9/9; extended JW428 mining/reload/placement
stock conservation 1/1. PR26/27 eight hosted pass; PR28–30 still six each,
browser jobs executing. Keep upstream exact heads stable; no merge/deploy
before combined certification. Next resource identities/harvest, expanded
crafting, construction animation and civilization. Production HOLD.

## JW429 — combined recovery candidate (2026-12-30 EST)
Reconciled exact PR31 333206d1d8ace9a10deeafb5ca8f47e84a9107a5 with
main e02b797654d869ca02b7b424f1964bb335bb592d and PR33
6cbbd39cf93728821dbaf7da463450a734e16552; retained all prior ancestry.
Initial npm test had one expected-geometry failure; verified PR33 beard
depth change precisely against predecessor and fixed the single stale hash.
Removed redundant rooted plant generation and confirmed-pose collision
work while keeping existing canonical results. Added scalar-equivalence
regression. Final npm test 350/350, strict boundaries and diff check pass.
Browser binaries unavailable locally. Hosted certification pending; previous
WebKit and Chromium frame misses and WebKit restart pageerror remain open
(JW429 in register). Main auto-deploy workflow requires care: no main push,
deployment, gate waiver or production activation performed. Next: certify
combined source then resume canonical harvesting and crafting.

## JW430-A — natural Valley terrain foundation (2026-12-30 EST)
Base PR34 c490c8850185bb94646076591491fe633fefce69 (6/8 hosted at inspection;
browser pair pending). Owner approved latest Valley HTML concept as direction.
Implemented canonical dual-grid Surface Nets, source-face triangle picking,
bounded regional cache and packed GPU geometry path, preserving current
default voxel renderer and world model. npm test 357/357; seven new tests.
Synthetic construction slower than voxel baseline (see JW430 register).
No native browser certification, renderer activation or deployment. Next B:
matching worker results, active renderer and presented-generation picking,
collision/footing, cutaway and mobile verification; then interactive vegetation,
crafting, construction and civilization. Preserve production HOLD and all gates.

## JW431 — optimized Valley surface extraction and worker (2026-12-30 EST)
Exact base PR35 32cc9354e0e0bdabe2e38b216a9592a49456d423. Added fixed
256-case mesher lookup and direct-stride sampling, predecessor byte oracle,
reproducible benchmarking and matching surface worker protocol/resource
ownership. Three synthetic fixture digests identical, median CPU build time
49–60% lower. npm test 360/360, strict compile and independent actual Node
worker module transfer confirmed. PR34/35 browser certification pending at
observation; preserve their heads. Default Adventure renderer stays voxel
until live surface picking, physics/footing, camera/cutaway and mobile gates
are verified. AGENTS.md now establishes reference-driven source engineering
and evidence cadence. No merge/deploy, production HOLD.

## JW432 — presented Surface Nets selection (2026-12-31 EST)
Exact base PR36 bef534b7e7f35c60750bdd282e6c4f5ec0c63e6d.
PR34 6/8, PR35 and PR36 7/8 hosted; latest browser failures WebKit
p95 42–47 ms vs 40 ms. Implemented generation-checked regional surface
picking and actual opt-in internal WebGL terrain renderer with exact camera
inverse, canonical face validation, failed-consumer/resize/perspective
retirement and matching worker. npm test 362/362; new GPU browser test
syntax passes but execution pending hosted CI. Player-facing mode not
enabled. Next: actual browser evidence, collision/footing and camera parity,
cutaway, gameplay command integration and measured frame pacing; no
production activation or budget change.

## JW433 — conservative surface character footing (2026-12-31 EST)

Predecessor PR #37 head 1f4d3809ef52ab58adae8dbaa0ec049cc89f60c7,
tree c81fb76df53a3839fe8cd0a09b572db6909315f2, main observed at
e02b797654d869ca02b7b424f1964bb335bb592d. PR37 has six successful
checks, two browser failures (not certified): push 52951247003/job
163941174210 WebKit JW384 50 ms and JW400 48 ms p95; PR 52951264794/job
163941232311 JW384 50 ms and JW400 45 ms p95. JW432 actual experimental
surface selection passed both Chromium and WebKit in PR run. PR #38 is a
separate backup/auth/deploy-gate audit candidate (head
68177f5109dbc94073cb1183ca0d4a0e526676d6); do not absorb it here.

JW433 binds grounded drawing to the consumed regional triangle generation.
For a supported player at the canonical foot plane, project no more than
0.5 block vertically onto an upward source face in the same support cell.
Reject absent/replaced support, invalid/out-of-range pose, non-upward face,
airborne/vertically interpolated pose, stale source identity and obstructed
upward correction. No simulation, camera, velocity, resource, replay,
command reach, persistence or default terrain change.

Local full npm test 365/365, strict TypeScript/build/boundaries passed;
new hosted GPU regression syntax checked, execution pending. Native iPhone
not exercised. Bench fixture: flat seed 17, adjacent stone at (1,1,0),
regional radius 24, player foot (0,1,0), 100 warmup + 500 measured samples
per branch, Node system clock. Baseline identity foot Y=1; candidate
Y=1.100000023841858. Candidate regional proof plus probe p50/p95/p99/max
0.02032/0.037735/0.069282/0.195779 ms (baseline
0.000100/0.000161/0.000360/0.015853 ms); cached regions 558808 bytes,
owner 0 bytes after disposal. CPU microbenchmark only; not frame evidence.
Output SHA256 baseline eff61dcb986ffa6ff079710a12297d32dea967de2608bbba99fde01f4056b4c0,
candidate 9989874baf0153f33624ecc1dfd9d881880dc3357d933809e0773c176ad6231f.

Still open: physical collision equivalence at slopes, ledges and overhangs,
cutaway and camera parity, rooted decoration/terrain alignment, real game
command integration, WebKit frame pacing and full hosted/native acceptance.
Do not activate surface mode in the player-facing game. Production HOLD,
zero additional recurring cost, no merge/deployment.

## Certified private preview deployment — 2026-12-31 EST

Owner requested deployment of everything built so far. Latest eligible unified
source is PR30 08dbc4eda99fab0012538c63c420d62563d61f3b, tree
f388ad77855fef483bc46ec38386ec0482d17e76; exact PR26/27/28/29 ancestry
included. PR30 push workflows 52864087254/52864087247/52864087336/52864087315
and PR workflows 52864092757/52864092738/52864092788/52864092742 all passed.
Browser jobs 163652735096 and 163652753825 each reported 327 passed;
PR event checked synthetic merge 686eba8 into PR29. PR30 is an ancestor
of PR39. Current main e02b797654d869ca02b7b424f1964bb335bb592d differs
from PR30's main base 0d95582 only by the auto-Cloudflare deploy workflow;
merging would trigger that workflow and create a distinct source tree.
Deploy directly from certified PR30 without merging or touching main.

Vercel Hobby existing private-preview project prj_BzrDKH29CYug0ASlN8e2roQh2C5N,
deployment dpl_2FQ4AYPcJjZ4ZB1drrKvKsno5vNM READY, target null (preview),
exact source SHA verified in provider metadata, SSO protection all deployments.
URL https://jozef-reborn-private-preview-eikayhktv-harbourview.vercel.app/?play=valley
Authenticated fetch of game page and compiled game/main.js each returned HTTP
200. Native iPhone hands-on gameplay not exercised; no production promotion,
Cloudflare deploy, security configuration change, paid resource or source merge.

PR39 c3fb1b4608340b17f501bc7dea210770c36129ef is 7/8: push browser
52956296221/job 163958014336, 331 passed, 2 failed at WebKit p95 43/42 ms
vs 40 ms; new JW433 GPU footing test passed both Chromium and WebKit.
PR38 independent security audit current head 5f853988f46904eac5833a3c97a5f8ce03ecf636
7/8; push browser 52955834687/job 163956462879 failed 3 assertions, including
p95 48/46 ms. PR37 6/8, PR36 and PR35 7/8, PR34 6/8, PR31 7/8.
Do not treat a passing individual test or one event as full certification.
Keep budgets, production HOLD and latest experimental surface disabled.
Next: resolve measured frame pacing and certify combined exact head before
upgrading this preview; preserve all branches and independent audit.

## JW434 — visible natural terrain Adventure trial (2026-12-31 EST)

Owner iPhone screenshot shows journal "Living Valley · JW384 · 08dbc4ed"
and the original stepped terrain. This confirms the latest certified
Vercel deployment is actually loaded, not a stale cache. Inspected both
game/main.ts GPU construction paths: neither selected the surface option.
The newer geometry was only exercised by an internal renderer browser test.

On evidence successor 2ced6cc4baca2cb5921f2e45b184ed34ae857b37 (PR39
ancestry), expose explicit solo Adventure trial ?play=valley&terrain=surface
via a shared GPU option constructor for initial and resumed/recovered
renderer. Default/compatibility/shared launches retain voxel rendering.
Use conservative reference composition for trial, retain canonical command
mapping, clear presented geometry indicator on invalidation/retirement.
Journal reports the actual successfully presented geometry trial; build
identity is the exact source SHA instead of a misleading fixed JW384 label.

Local npm test 367/367, strict build, boundaries, browser spec syntax and
diff check passed. New tests verify explicit opt-in and exact camera-ray
selection from seed 17 start through consumed regional mesh, canonical mine,
stale-revision rejection, placement, material accounting and resource
disposal. Extended actual Adventure browser test to exercise both geometry
modes with real taps, menu/camera invalidation, mine, save/reload, place,
and capture screenshot. Browser executable unavailable locally; hosted
Chromium/WebKit results pending. This is not full collision/cutaway parity
or a native-device performance certification. Do not activate default or
deploy before certification. Existing live preview stays on PR30.

## JW440 — rolling geography and traversal (2026-12-31 EST)

PR40 exact ecc9e1159518769236e396b13eb2aa6d2fbca3b6, tree
1f2e72ba5708529cd761650bb7aafefdba347c53 passed all eight hosted workflows:
push 52974691055/52974690992/52974690998/52974691003; PR
52974708428/52974708482/52974708431/52974708415. Push browser job
164018931322 and PR job 164018991551 each 335 passed. Both Chromium and
WebKit actual surface Adventure mine/save/reload/place tests passed; PR
synthetic merge 7c95741 into PR39. PR26–37,39 ancestry incorporated in
certified source; PR38 independent head 5f85398 still 7/8 (push browser
52955834687 failed), secret/URL preconditions remain. Main e02b797 ancestor
but auto Cloudflare workflow on main still exists: no source merge here
because it would trigger unreviewed cloud deployment; do not bypass HOLD.

Exact certified PR40 Vercel preview deployment dpl_4WNUny3bFyWNBZCxrdCzoLnXxYBM
READY, target null, existing all-deployment SSO protection and Hobby project.
Provider SHA matches; protected game page and main.js HTTP 200.
https://jozef-reborn-private-preview-n5jncrxm8-harbourview.vercel.app/?play=valley&terrain=surface
This is the faceted renderer, not new geography. Physical iPhone untested.

JW440 generator 2: seeded fixed-point smoothstep basin/rolling relief,
quantize once, preserve exact generator 1 and flat worlds as well as
z=-2..2 authored road to retain every chapter site. Scalar voxel, bounded
columns, highest support, vegetation, region worker and snapshot use the
same canonical generated elevation. Explicit solo surface + geography=rolling
trial opens separate new-world key, rejects wrong saved generator, defaults
and shared world remain unchanged. No water/caves/biomes added in this slice.

Seed 17, [-48,48]^2: changed 7985/9409 columns; old range -2..4, rolling
-5..6, same road. Legacy grid digest
ece2d127e6ab3ae621352c6727b5d2d3630be2675904e469794f654a52875c2e,
rolling digest 3cf9f6d30151b68c03514c317644225955e8cad46d975e973d7bff3e32ccc1df.
Four seeds (17,1,42,-73) sampled: outside transition |z|>31, adjacent height
delta <=1; near old corridor maximum 2 (already possible in v1).
Seed17 actual locomotion traversed >40 blocks each in 4 directions,
225 fixed ticks per direction; clear canonical body at each tick and exact
save/restore. npm test 371/371, strict build and architecture boundaries pass.
500 alternating Node samples per generator, 256 columns each, 200 warmup:
v1 p50/p95/p99/max .011577/.020701/.048802/.163301 ms;
v2 .051135/.082432/.1085/.282748 ms. CPU elevation cost only, not frame
evidence. Rolling game browser test added with screenshot, movement,
settled persistence and legacy save isolation; syntax passes, browsers not
available locally. No rolling candidate deployment until hosted certification.

## JW441-A — persistent tree harvest

Isolated successor of PR41 1adb1e6ff44073ee65df6df16d1e3540d9343c94,
tree 6cbe972f332fca009cd69b37b3bcdd6fe46b3b06. PR41 push/PR strict,
kernel and Cloudflare local pass; browser runs 52979878271 and 52979908014
still pending at last query. No production merge or deployment.

The original GPU forest seed/cell/slot stream now defines canonical tree IDs.
Rolling solo world can chop a nearby rooted tree via the actual HUD button;
authority checks range, original soil/air, exact command ID/revision and
previous harvest. One personal wood is granted and the tree is removed from
GPU, raster and 2D projections, including reload and replay. Read-only
detached woodland identity invalidates decor without invalidating terrain;
shared protocol refuses the new command. Explicit bound: 2048 harvested
trees per rolling world. Legacy worlds retain their exact inventory format.

npm test 374/374; type/layer build passes; three focused woodland tests
cover durable journal/replay, duplicate and conflicting receipts, malformed
IDs, range, rooted soil, shared and legacy isolation, mesh disappearance,
2D projection and invalid snapshot counts. Nine predecessor/new legacy
mesh comparisons across three seeds and three centers are exactly equal;
SHA256 of concatenated output buffers
f969f7e04a860fe73869b50c351ece7546cb83c1828ed826dda94a038bd1f1e4.
Browser integration added for real Chop click, HUD, screenshots and saved
wood after reload; syntax passed, no local browser executables. The fixture
starts near a tree; free exploration-to-chop and physical iPhone unproven.
Regrowth, plants besides trees, direct scene picking, tool swing and wood
consumption are still open; JW441 is not complete. Do not launch the
successor before exact-head browser certification.

## JW441-A certified preview / JW441-B renewable woodland

PR42 exact head 08c9c5c38c4af7064fdb67d92ce301cdc5adadc5,
tree c8e6e7510822832ab4bbb56a1249f0a63026b3d1, base PR41
1adb1e6ff44073ee65df6df16d1e3540d9343c94.
Push strict 52980865157, kernel 52980865259, Cloudflare-local
52980865211, browser 52980865221 all success. PR strict 52980881602,
kernel 52980881657, Cloudflare-local 52980881655, browser 52980881663
all success. PR checkout f3d7c77a5838d0afd7fd0be3cd506a84f4362145
is explicitly a synthetic merge with identical tree and exact parent pair.
Browser push and PR each 339 passed; JW440 rolling movement/reload and
JW441 real Chop/reload both pass in Chromium and mobile WebKit.
PR41 push browser passed; PR browser 52979908014 failed six cases,
including legacy performance p95 60 and 43ms against 40ms. Do not label
PR41 independently certified; its combined descendant PR42 meets the gates.

Owner-authorized protected static preview deployed exact PR42 commit on
existing project, target null, deployment dpl_HaqhsNA3WFQCD2Cedi47ieEddnqM
READY; SHA confirmed by provider. Existing all-deployment SSO enabled,
basic build machine, no additional service or paid infrastructure.
Authenticated launch HTML and game/main.js returned HTTP 200 and contain
the actual harvest control/command. Native iPhone interaction not observed.
https://jozef-reborn-private-preview-eo064uwoo-harbourview.vercel.app/?play=valley&terrain=surface&geography=rolling
No main merge, Cloudflare production or Vercel promotion; HOLD intact.

JW441-B isolated successor: renewable tree harvest with 600 canonical
50ms simulation ticks (30s active play) to regrow. Woodland v2 persists
one deadline per active harvested tree, plus earliest deadline; idle
simulation path O(1), maturity scan bounded by existing 2048 limit;
wood retained and terrain root checks still authoritative. Explicit new
harvest command and renewal action preserve original v1 replay and save
semantics; shared protocol refuses both. Versioned presentation snapshots
detach deadline data and reuse immutable woodland references until change.
No elapsed wall time or offline growth. For pilot balancing, 30 seconds is
an engineering choice, not final design tuning. npm test 377/377; six
focused woodland tests pass (3 new) including exact deadline, duplicate
receipt after regrowth, saved/replayed equivalence, legacy conversion,
staggered deadlines, restored mesh and excavated root refusal. Added real
browser regrowth/save/re-harvest regression seeded 160 ticks before
deadline; hosted CI required. New source not deployed. Other plant types,
direct scene targeting, visible tools, and wood crafting consumption still
open. JW442 remains dependent on completed JW441 gameplay.

### JW442 — owner-accepted controls; first functional tool (2026-12-31 EST)

Owner's real iPhone screenshots show rolling geography, wood inventory and
terrain mining/placement; owner explicitly reports "movement and joystick
feel good". Preserve PR42 accepted movement/joystick as the experiential
baseline; not a full native certification. No input, locomotion, camera or
simulation scheduling source changed for JW442.

Exact predecessor PR43 4f45ac1c5657c19afff8805b94a2d6833e545ce8 (tree
fbaa627853e9317cc3bcf91c4273c830b26bcbf5). Six hosted TypeScript/kernel/
Cloudflare-local checks passed; PR browser 52984737901 failed legacy WebKit
steering p95 43ms and held-pointer p95 41ms (40ms preview gate); new
renewable forest browser test passed. Push browser 52984734411 outstanding
at inspection. No threshold change or claims of a diagnosed cause.

JW442 builds on the canonical regenerative forest: stone hatchet recipe
in journal charges one wood and one stone, equips once per actor, and
gives two wood for subsequent explicit chop commands. Preserves prior
hand-harvest command semantics and actor isolation; canonical receipt,
revision, snapshot validation, replay, and presentation ownership extended.
Shared command admission remains closed. Adventure third-person character
has a hand-attached original mesh, no changes to bare mesh across 74
exact predecessor stride fixtures; equipped mesh 876 triangles (+36).
Recipe and +2 wood feedback integrated with live inventory; real browser
regression exercises recipe, chop, save and reload using canonical fixture.
Local npm test 380/380; hosted browser evidence pending. Cost/yield are
preview balancing choices. First-person held model, action animations,
direct scene targeting, further plant types and recipes remain open.
No merge or deployment until exact-head certification; PR42 protected
preview remains the deployed baseline; no production activation or costs.

### JW442-A — confirmed woodcutting action presentation (2026-12-31 EST)

Owner approved open-world survival-to-civilization direction, using ARK
only as a genre reference. Roadmap and game production contract updated
without discarding earlier civilization, farming, technology, sports,
careers or character goals. Reuse approved movement and terrain; no input
or locomotion source edits. Exact PR44 parent 71d178248ee0aeb67cef012998c9e303bfb02a91
tree a006096aa24469c3e37618034042a17d97d862ae. Six hosted strict/kernel/
Cloudflare-local checks green; browsers 52987685011 and 52987705250
pending as inspected. PR43 both browser workflows failed; prior hosted
preview remains PR42. No merge, deployment, budget waiver or production.

Added canonical transition-derived woodcutting presentation: exactly one
confirmed harvest revision, specific tree, actor, inventory delta and
equipped bonus validated; no animation for rejected, duplicate, other
actor or stale outcomes. Third-person original character right-arm
articulation, eight bounded phases over 440ms, fixed triangle counts,
planted feet and independent gait. First-person tool uses existing
independent hand surface (temporary hatchet/bare hand on chop; returns
to terrain tool), no extra GPU world redraw from that surface. Existing
input-mode/visibility retirement and reduced motion retained. Animation
is presentation only, not persisted or used for resource admission.
Local focused four tests and full npm test 381/381; 96 pose combinations
check arm-only change, topology and bounds. Added hosted real action
browser observation for third-person and first-person; not exercised
locally (browser executables unavailable). Current action trigger remains
nearby-tree button, no direct tree targeting yet. Hotbar, modular building,
survival health/stamina/hunger, wildlife, crops and civilization expansion
remain future dependent work. No new recurring costs.
Exact predecessor build comparison: 148/148 idle/walking mesh pairs (two
characters, with/without hatchet, 37 stride phases) byte-equivalent across
positions, normals and colors; no new triangles in chopping phases.

### JW442-B — direct equipment hotbar and certified preview (2026-12-31 EST)

Remote main e02b797654d869ca02b7b424f1964bb335bb592d still has automatic
Cloudflare production deployment; no main merge under HOLD. PR44 exact
71d178248ee0aeb67cef012998c9e303bfb02a91 (tree a006096aa24469c3e37618034042a17d97d862ae)
8/8 hosted checks: push strict 52987685095, kernel 52987685051,
Cloudflare-local 52987685032, browser 52987685011; PR strict 52987705234,
kernel 52987705251, Cloudflare-local 52987705342, browser 52987705250.
Each browser run 343 passed including actual hatchet craft/chop/reload.
PR synthetic checkout afd667dd74f6a8baf0270a050f1de939c9c80f3a has exact
head/base parents and GitHub compare reports zero file differences vs head.

Owner-authorized protected preview PR44 deployed at exact SHA, target null:
dpl_GXuSWMKbPnW39NLqXrZq8etRss2V READY; existing project SSO all and
basic build machine preserved. Authenticated launch HTML and main.js both
HTTP 200, contain hatchet recipe and canonical chop command respectively.
No production promotion or recurring service added. Native device play
not observed; deployment origin is distinct from preceding preview.
https://jozef-reborn-private-preview-ek4vta8jk-harbourview.vercel.app/?play=valley&terrain=surface&geography=rolling

PR45 parent dd012f57b54eb0f5645bc67c808a724a79cc2103, tree
7b3a60bcbe057e4de17c3b1f3e76b27abf60b912. 7/8 hosted; browser PR
52988682040 all 345 passed. Browser push 52988662136 failed 3 legacy
WebKit performance gates (JW310 fail, JW384 and JW400 p95 51ms vs 40ms);
both real new hatchet animation tests passed in Chromium/WebKit on both
events. No diagnosis of runner variance, no budget change, no deployment
of PR45. PR44 is certified combined descendant of earlier PRs; PR43
individual browser failures remain in history.

JW442-B isolated code: direct compact mine/earth/stone hotbar replaces
cyclic mode button only on explicit solo rolling Valley. Mirrors existing
canonical stock, disabled zero stock, selected state and journal selection;
numeric 1/2/3 shortcuts on game canvas. Quick context wood action shares
the same captured tree identity and runtime command pathway as original
gather control; checks latest nearest tree, gameplay mode, queue/failure
and visibility. No world schema, inventory ownership, save, camera,
locomotion or renderer change. Selection remains local presentation, not
persistent equipment. Original button/legacy modes unchanged. 44px
minimum slots with bounded dock width; portrait/landscape touch sizing
and original-mode isolation browser regressions added, plus actual
mine/select/place/reload and quick hatchet harvest. Local npm test 382/382,
strict build and browser spec syntax pass; local browser unavailable.
Hosted/browser/native layout certification pending. Further direct
resource targeting, wider equipment, modular structures and survival
simulation remain open. Production HOLD unchanged.

JW442-C: owner reported visible boulders noninteractive on native Safari.
Source audit identified decorative-only boulders, now connected to deterministic
canonical rock identities, personal stone inventory, one-time depletion and
journal replay. Uses exact presented triangles and terrain depth; mine mode
required. Bounded to 50 rendered identities and 2048 canonical collected IDs.
Local 385 regression tests passed before final near-clip guard; hosted actual
reticle regression and native verification pending. Shared protocol remains
unchanged and rejects this new command. Existing movement and performance
budgets retained. Production HOLD. Next: certify this successor alongside PR46,
then integrate certified private preview and continue modular shelter.

JW442-C1: received exact PR47 head 5cd420946a548f6a9ef181eeb4a6a1e0d1b88d9b
CI: 6 nonbrowser checks succeeded; both browser runs 341 passed/10 failed.
Stone, hatchet, hotbar and performance tests passed in both Chromium and mobile
WebKit on both events. All failures were JW327 auditing intentionally hidden
legacy hotbar children as zero-size touch targets. Correct semantic hidden
ancestor detection, explicitly verify legacy children hidden and actual mode
audited, preserve all visible assertions. Local final npm test 385/385,
browser syntax passed. No runtime change. Exact successor hosted certification
required before private preview; no merge or production activation. Prior PR46
performance misses remain recorded. Next: confirm all combined exact-head
checks, publish authorized protected private preview, then continue equipment
and shelter dependency. Native phone verification remains outstanding.

JW442-D isolated source successor to PR47 C1 c9f5b7c835ee184661a035d8558b63f1a95d038a
(6 nonbrowser succeeded, browsers 52998952298/52998959754 running at last check).
Direct tree triangle targeting shares existing validated renewable harvest
and equipped hatchet action, with bounded descriptors and lazy exact Float32
mesh reconstruction; occluding terrain/rock and view cut respected. No world
schema changes. Clear stale aim on regrowth map identity even without revision.
Confirmed collected boulder swing now uses existing mine gesture. Local npm
test 389/389; browser syntax and real UI regression prepared. CPU ray-only
benchmark 3600 rays each p95 0.006079ms rock-only vs 0.076586ms combined;
native/frame proof still required. No change to joystick, costs or production
HOLD. Certify PR47 independently, then certify tree successor before preview
integration. Further plant interactions, crafting and JW443 modular construction
remain outstanding.

JW442-E isolated accessibility and stone discovery successor to PR48
49d673e68ee1cd24b600860716c827667821c8e5 (exact tree
5cad58b263662342dfe5b6a7bb922b4954ce605e). PR47 C1 browser push
52998952298: 349 passed, 2 failed (JW384 p95 47ms, JW400 p95 48ms;
both 560px floor, p99 64/66ms respectively; 153/150 raw samples).
The corrected hidden HUD audit passed. PR48 browser push 53000594127
now succeeded; PR browser 53000598762 still running at checkpoint.
All six PR48 nonbrowser checks succeeded. Do not infer a native GPU or
compositor root cause: separate JW324 legacy trace showed recurring 2–4ms
callbacks and 32–40ms unattributed intervals; no budget/tier change.
New source: bounded canonical nearby rock lookup, contextual action only
on Rolling Valley walking 3D with Mine and a reachable available rock.
Capture exact displayed actor/rock on press, revalidate current nearest,
mode, visibility and queue; same durable collect-stone command as scene
aim. No grants, no remote/legacy protocol change, no movement changes.
Rolling world quest instructions now describe earth gathering and grey
boulders, not old stepped terrain and buried stone. npm test 390/390;
browser spec syntax and diff check pass. Added actual nearby click,
inventory, depletion, reload and mode isolation browser regression.
Browser/native proof pending, production HOLD; no deployment this slice.
Next certify PR48 exact combined head, then JW442-E; retain construction
JW443, agriculture and civilization sequence unchanged.

### JW442-F — field crafting and settlement presentation
Parent PR49 a672d10a48266cca13e855842954d44a9a0bbab2. Browser runs
53003577560 and 53003558033 each passed 356/358 including direct and nearby
stone, tree and hatchet interactions. JW384/JW400 mobile WebKit p95 pairs
41/44 and 52/46 ms exceed 40 ms. Preserve 40/83.3 preview gates. Six other
checks passed. No preview promotion or production activation.
Rolling solo field craft reuses the journal hatchet intent and durable command.
GPU cottage assembles across 20 saved ticks with reduced motion bypass.
Canonical barley and pitch IDs formerly fell through to house geometry.
Show five crop stages, full granary maturity, harvest reset and pitch goals.
Local npm test passed 391/391, including geometry and clock regressions.
Browser recipe regression now exercises both entry points. Syntax checked.
Hosted and native checks pending. Stages are presentation only. Independent
structural placement, further equipment, husbandry and progression remain open.
No infrastructure, world schema, joystick or performance budget changes.

### JW442-G — 3D football feedback
PR50 parent 23fc6722829557e6846fcf7cb48cccbfa9101346. Six nonbrowser
checks passed. Browser 53019261931 and 53019266169 in progress at inspection.
The existing pitch previously displayed no keeper or ball in 3D. Derive
keeper position, shot arc and rebound from canonical clock, flight and
shotScores, with actor-specific last kicks. Reuse two rigid meshes under
the existing figure cap. Reduced motion snaps ball to outcome. No changes
to scores, persistence, input, budget or hosting. Local npm test 392/392
including all 100 keeper start ticks and both motion settings. Hosted,
visual and device verification pending. PR49 WebKit misses remain open.
Production HOLD. Modular placement and expanded equipment remain open.

### JW443-A — guided shelter construction
Base PR51 89f9533be1b4e5f6d8e021552f451bd2f67586a6. PR50 and PR51
six nonbrowser checks each passed. Browser runs 53019261931, 53019266169,
53019777613 and 53019781061 still running at inspection.
Rolling solo journal anchors a temporary 3×3 plan at the player. Nine
foundation cells, fourteen wall cells and nine roof cells use ordinary
terrain, inventory and journal commands. Existing solids count. Explicit
south doorway excavation handles seed 17 spawn. Restore keeps blocks,
not the selected plan. Re-plan at centre for repair. No hinged door,
settlement recognition, new save format, production or budget change.
npm test 394/394 passed including mixed materials, partial restore, repair,
walking through the entrance and floor preservation. New browser path
syntax checked, hosted and native checks pending. Production HOLD.

## Rolling Valley trail map — engineering/valley-trail-map
Stacked on PR #52 at 82508c22. Open Menu → Valley map in Rolling solo.
The generated relief shows nearby rooted trees and surface stone. Track
the nearest of either, the beacon or a selected shelter plan in 3D.
Tracking is session-only. No changes to saves, simulation, joystick or budgets.
Local npm test passed 396 tests including depletion, restoration and yaw.
The 390×844 browser scenario is syntax checked only. Hosted checks pending.
Parent browser push 53020267239 failed, PR 53020271205 passed. Production HOLD.

### JW443-B — stone pickup and camp repairs
Stacked on #53 eeffef6a. Rolling solo previously gated both exact rock
hits and nearby collection on Mine. Allow either pickup with a building
material selected. Preserve range, root, depletion and stale input checks.
The shelter centre is a device bookmark. Journal counts and readiness are
recomputed from canonical blocks, including after mining and restoration.
No settlement credit, food, survival effects or shared construction yet.
397 local tests passed. Mobile browser specs syntax checked, hosted and
iPhone evidence pending. No budget or infrastructure change. Production HOLD.

### JW443-C — removable gate and mobile frame pressure
Stacked on PR #54 e1b87dfd. A supported 3×3 shelter can close its lower
south opening using one earth or stone block. Mine opens it and recovers
that material. Occupancy, protection, reach, placement review and persistence
use existing terrain rules. No hinge animation or settlement benefits yet.
PR #53 WebKit runs 53037214307 and 53037217370 exceeded the preview frame
budget. Detect sustained pressure after the first eight samples and four
over-budget frames within 24. Same tiers, cooldown, input and release gates.
398 local tests passed including blocked passage, restore, material return,
occupied doorway and adaptive quality. Browser scenario syntax checked.
Hosted performance, cooperation and device evidence pending. Production HOLD.

### Valley farm and project navigation
Parent #55 263a8311, six checks passed, both browser runs pending at inspection.
#54 e1b87dfd passed eight workflows including 53039204671 and 53039207861.
Rolling solo map follows the active project interaction site. Track existing
village buildings separately. Forecast uses canonical grain, flour, crop
progress and mill capacity. At overlapping market/mill range a funded mill
can now be built using the existing playfield button. No new save state.
399 local tests passed, including farm to pitch progression and overlap.
New mobile browser test syntax checked. Hosted and device evidence pending.
No changes to joystick, budgets or hosting. Production HOLD.

### JW500 · Rolling Valley visual pass — 2026-12-31
Stacked on #56 at 20670fd. Rolling meadow palette, alpine sky, layered conifers, amber and green birches, flowers and compact controls. Movement and world authority unchanged. Local npm test passed 400 tests including tree picking. Seed 17 spawn scenery measured 13,608 triangles against 24,000 budget. Compared matching camera offscreen GLES terrain and scenery renders. Browser and device verification pending, including touch targets, tree selection and frame pacing (preview p95 ≤40 ms, p99 ≤83.3 ms). No release until combined certification. Production HOLD.

JW500-B · #57 e30f5a3 on 20670fd missed WebKit preview p95 at 43 ms in JW400 and JW384 (53047365997 / 53047369506). Both use ordinary voxel entry. Start adaptive mobile voxel rendering at 560 to avoid early resize pressure, retaining staged recovery and unchanged surface resolution, controls and gates. npm test passed 401. Hosted rerun pending. Production HOLD.

### JW510 · Living Wilderness and phone HUD
Base #57 e2bb1655, protected preview dpl_82ce98zpTc8gpRPfGF9AfEEyuinj. Browser 53049868913 passed, 53049875147 passed on retry. #58 6bc98c5c PR browser 53062018554 warned at 45 and 44 ms p95. Adapted phone layout only, retained strict checks and visible utility test actions. Backup and deployment changes remain separate. Added clock-driven grass tips, meadow variation, directional light and bounded approximate tree and player shadows. Joystick input unchanged. Local npm test 403 passed, browser scripts syntax checked. Hosted browser, frame budgets and iPhone visual review pending. Production HOLD.


### JW511 — live gathering routes and compact objective disclosure
Base PR #59 exact head 2d799324956c1505a7af8b1cf65e9908a3569b9e, base tree c6fb523ead6088968efbf56c719b3518724e2d01. Live main at inspection 2deeb796007c145608fec194115615695febb764; integration lease expired. PR #59 pull-request browser workflow 53068807045 failed 4 tests: both engines reported an ambiguous Plant barley button because the objective text exposed role=button in Classic; mobile WebKit JW384/JW400 p95 45/43 ms exceeded the unchanged 40 ms preview gate. Preserve those failures. Source now scopes the objective disclosure to portrait compact Adventure, gives it a stable accessible name and current objective description, and restores ordinary text across perspective and viewport changes. Real browser regression exercises rotation, keyboard activation and Classic entry. Existing farming test remains unchanged.

Rolling Valley map gathering route now advances to the next nearby supported, unharvested node after collection or canonical root excavation/burial; bounded survey on invalidation only, cached root proof by immutable terrain identity. Stops when exhausted, follows current shelter/project target, preserves camera-relative navigation in Canvas compatibility. No new commands, rewards, persistence schema, joystick physics, renderer assets, performance gate or hosting changes. Real browser regression selects an actual boulder route, collects via existing admitted action and verifies the next canonical target ID. Local reconstructed exact text source verified by Git blob hashes before changes; Node 24 stripTypeScriptTypes transform + staged app, node --test tests/*.test.js 406/406 passed, including durable stone receipt/reload, terrain-root edits, route exhaustion and objective DOM-contract fixture. Browser specs syntax checked. Cached route lookup CPU-only 100,000 calls (1,000 batches of 100): per-call p50 .00002043 ms, p95 .00005638 ms, p99 .000197 ms, max .00114553 ms; not full frame or iPhone evidence. Local npm TypeScript compiler and browser executables unavailable, so strict build, package-boundary and real Chromium/WebKit execution require hosted gates. Preserve all 40/83.3 ms preview and 33.4/50 ms production budgets. Draft successor to JW510 without modifying active PRs; no merge/deployment until exact combined certification. Production HOLD, zero cost.

## JW512 — combined strict-gate performance candidate (2026-12-31 EST)
Exact main 2deeb796007c145608fec194115615695febb764, gameplay PR60 1bc048ec18eb0b2c47b20d0ec6cfd1fe78b2832f and phone/main lineage PR58 6bc98c5c26437c732e0c0b95fe7e1b1684b7f592. PR60 tree verified 3773800c0082f4e92d9db3313f1af8d5449a1467. PR60 hosted push passed all four workflows; PR browser 53072399215 failed JW384 at p95 44ms (370 passed, 1 failed, 3 skipped). PR59 verified prior trace p95/p99 45/59 and 43/63 at 560px. Preserve failed runs, all frame samples and strict JW354 limits.
Combined candidate reconciles main backup/restore/setup lockout, strict browser assertions and latest playable stack. Mandatory preview gate regression tests cover GITHUB_ACTIONS=true; manual-only production deployment remains separately gated at production limits. Ordinary adaptive mobile voxel renderer uses the measured fog-day shader and a bounded 480px emergency tier only for sustained >40ms pressure at 560; all natural terrain, control, picking, save and canonical simulation affordances retained. 411/411 local npm test, strict build and boundaries pass; syntax/diff checks pass. Local browser executable unavailable, exact hosted browser certification pending; no native or served-build claim. See JW512 register for detailed artifact and trade-off evidence. Next: complete exact-head hosted push/PR workflows, inspect raw held-movement intervals and exact image/pick tests; resolve any remaining failures before integration or protected preview. Production HOLD.

## JW513 — safe solo import successor (2026-12-31 EST)
Parent PR61 d8c7b1a5e378b73e2672c9b81a99ada011eef322 tree e1d1fa68daa9c39c7e096ebb6e54e294c3337a79. Main 2deeb796007c145608fec194115615695febb764; synthetic merge 1dd0d7bca948c2935d11432ef44ae5ad4ee38c5e same tree. PR61 six non-browser workflows pass, both hosted browser runs still pending; PR62 independent survival candidate similarly six non-browser passes, both browser runs pending. Corrected newly discovered unsafe solo import: geography check, verified journal and pending refusal, atomic compare-and-swap with sequence advancement and checksummed pre-import recovery point that survives normal saving/reload. Paused-menu recovery download retains one prior committed world, does not access family cloud data. Strict npm test 417/417; browser regression scripts syntax-checked and discovered in both engines, execution pending. PR62 source/test patch applies cleanly to PR61; integrate only after individual certification and merge append-only evidence and overlay callback. Keep all active heads and performance limits unchanged. Next: exact hosted WebKit failure evidence or combined certification, then eligible protected private preview only; production HOLD.


## JW512 — Renewable forage, cottage food and barley-fed goat husbandry (2026-12-31 ET)

Base: PR #60 exact head 1bc048ec18eb0b2c47b20d0ec6cfd1fe78b2832f, tree 3773800c0082f4e92d9db3313f1af8d5449a1467. Live main verified 2deeb796007c145608fec194115615695febb764; prior integration lease expired. Owner-directed Rolling Valley survival expansion (JW441/JW444 dependency), isolated successor, no change to Founding Valley chapter or JW360. PR #60 exact-head pull-request browser run 53072399215 now reports 370 passed and one failure: JW384 mobile WebKit p95 44 ms, threshold 40 ms; prior ambiguous farming and JW400 failure did not recur on that run. Strict TypeScript, kernel regression and Cloudflare local runtime certification passed on the parent pull-request event. Preserve remaining performance gate.

Implemented deterministic independent seed slots for berries, roots and wild goats; root support, reach, actor ownership, bounded stock, exact receipts, renewable active-tick growth (400 ticks), cottage trail and milk ration recipes, up to three goats tamed using personal ration after planting barley, shared herd feed using real settlement barley, autonomous milk after 240 ticks and shared milk balance. Snapshot validation derives food balances, herd/deadline integrity and barley consumption from production counters; legacy saves remain byte-stable, shared protocol v2 rejects new commands pending negotiation. Map pins and live routes, contextual proximity actions, survival journal and durable reward messaging; bounded original plant/goat meshes on GPU and depth-aware Canvas compatibility sprites, owned figure buffers reused by species. No new movement, camera, terrain generator or performance thresholds, no production or external services. Wildlife is currently fixed grazing sites and cottage-side herd visuals; roaming behaviors, built pens, other species, health/hunger, breeding and network admission remain future slices. No claim of physical-device testing or served preview.

Verified each edited predecessor blob and all reconstructed game/packages/server/test files against the exact parent Git tree; final 20 modified/additional source and test blobs individually matched local Git SHA. The full local Node test set matches all upstream Node test files. Restored existing pinned TypeScript 5.8.3 and Playwright 1.56.1 dependencies from local cache. npm test passed strict tsc, package boundaries, static/offline staging and 412/412 regression tests including six new tests for forage, receipts, route, support, ownership, recipe/feed accounting, deadlines, journal replay, restore, invalid states and bounded visible assets. Cached projection + field decision CPU microprobe: 100,000 calls (1,000 batches of 100), per-call p50 0.0001551 ms, p95 0.00147284 ms, p99 0.02046078 ms, max 0.06785042 ms; incidental concurrent runner pressure, not full-frame or hardware evidence. Two new real browser cases discovered in both engines (4 instances); local launches failed before test execution because pinned Chromium and WebKit executables are absent. Hosted exact-head verification required. Browser source syntax checked; no claims of pass or preview. Existing full suite and budgets unchanged. Production HOLD, zero recurring spend.

## JW514 — combined strict-gate / survival / recovery candidate (2026-12-31 EST)
Parents PR63 3676f4976639fda97dde256110257a00c0c71047 and PR62 cca025338c6774870628e78e4bd5f88de61e86f3; main 2deeb796007c145608fec194115615695febb764. Exact combined source reconciliation retains PR61 strict gate and controlled adaptive resolution, PR62 survival/food/farming/goats, PR63 transactional import and pre-import export. All PR62 actual source/test blobs match their remote SHA except intentionally reconciled game/main.ts; both historical evidence entries retained. Local strict npm test 423/423, additional combined import/regrowth test passed (7/7 focused). Pre-evidence combined tree 9e80ba5e7773b091b153dc1c02cac15c5760db08. Exact-head browser workflows still pending; do not interpret local tests as WebKit or iPhone certification. Requires final head and synthetic merge tree equivalence, all required gates, owner-authorized protected private preview only. Production HOLD, zero recurring spend.

## JW515 — deploy trigger and WebKit reload errors (2027-01-01)

Base: #64 3432a5991577f5fcb5b43f73e7df2c21d140e656 merged with main 8622cb8.
Restored deploy-on-merge with the preview gate (owner rule); #64 had made the
Cloudflare deploy manual with production limits. Abort shared requests on
beforeunload. Diagnostic WebKit runs of the co-op restart test: 2 failures in 40
before the change (run 53093779303, during reload, /sync and /changes), 80/80
after. Frame limits unchanged and blocking, as in #64. Main 8622cb8 recorded
advisory p95 misses of 42-49ms, so frame-time failures predate #64 and remain
OPEN. Local: 424/424. Physical iPhone tests not performed.

## JW516 — voluntary portable food and nourishment (2027-01-01 EST)
Live main 8d9339c7ea052949c76d92dbf4a0f7d26351b1e0 tree b0cd83177323bea3328136197e8462933370c998 = merged PR64 final head 438af4af549a0b2bfa6bff578d443e545e9ad5e4 exact tree; all eight exact-head workflows passed. Digest-verified WebKit artifact GPU p95/p99 26/32 and 24/27ms; sustained viewport 23/51 and 23/50ms, preview pass; no native device certification. Automated deploy-on-main owner rule restored in JW515; run 53138081372 browser still executing at inspection. Do not infer production certification or served preview from predecessor checks. Lease expired, no active PR at baseline.
New actual game slice: consume personal berries or cooked ration anywhere via Rolling Valley inventory, persistent optional v2 nourishment deadline (15/60s active ticks), exact costs/replay/receipts and no compulsory survival penalty. Previous v1 shape preserved until first meal, no new tick/render loop or shared admission. Strict npm test 428/428 including four added adverse/continuity cases. Pre-evidence tested tree 0c7d40e6797e0db3eb5c79dfe7a3df0754705d22. Browser case listed for both engines but cannot launch pinned local binaries; wait for hosted real gameplay gates. See register for exact run IDs, verified archive and CPU-only comparison. Keep existing owner deployment rule and production/native gates; no merge or deployment in this slice.

## JW517 — independent camp construction correction (2027-01-01 EST)
Live main `8d9339c7ea052949c76d92dbf4a0f7d26351b1e0` tree `b0cd83177323bea3328136197e8462933370c998`; #64 main deployment 53138081372 passed browser, deploy and live address check. #65 exact head `9944521a97a24abb17a37393b51b998b5bc0d46f` six non-browser passes, both browser runs pending at inspection. Keep its head unchanged. Reproduce first-order camp deadlock from grounded south approach and permit reachable same-course canonical construction, stable order, support/roof guard, no skipped courses; explicit course label, total progress in report. Final strict test 426/426; two new kernel/UI-projection regressions, browser regression discovered in both engines, no local browser executables. Pre-evidence source tree `2bc255019c354cb59525738124faf0af74b7665d`. See register for paired CPU microprobe and limitations. Next: certify #65 and JW517 candidate separately; reconcile append-only docs on current main before final exact-head integration. Preserve all release gates and owner-approved preview deploy-on-merge; no production promotion or unverified claims.

## JW518 — combined #65 + #66 candidate (2027-01-01 EST)
Live main `8d9339c7ea052949c76d92dbf4a0f7d26351b1e0`; exact parents #65 `9944521a97a24abb17a37393b51b998b5bc0d46f`, #66 `be2fac162c204db54c6e0674cef1d2301060a6ef`. All 17 modified source/test blobs exactly retained; both appended register/checkpoint sections preserved. Combined pre-evidence tree `45d0add1e1fe5cedfc16816e2b0d3fffe75f7de4`; strict npm test 430/430. #65 failed push Classic WebKit page closure after one durable mined block, PR green; verified trace and requested complete same-head failed-job retry. #66 both browser runs pending at inspection. Certify combined exact head and final synthetic merge checkout; never waive either preview budget, maintain production HOLD. Owner authorizes certified integration and automatic private preview; next separate scope is active barley harvesting and contextual husbandry.

## JW519 — active farming and husbandry (2027-01-01 EST)
Independent dependent candidate on combined #67 exact head `cb3eaba944d71fdc960a5b7d5e499651e850e826` tree `88795d386472e0a4eebc8c2b485675df08144501`; live main still `8d9339c7ea052949c76d92dbf4a0f7d26351b1e0`. #65/#66/#67 unresolved browser runs preserved. Local strict test 433/433; pre-evidence source tree `365c3af852abfb9e4fe2a789d95ed64cc778a48a`. Manual ripe barley (120/160 ticks), single crop identity, existing grain/flour allocation, in-world goat feeding, food balance/committed feedback; real Runtime replay/restore and browser discovery, no actual local browser. See register for exact artifact observations, CPU-only probe and limitations. Next: certify combined #67 against live main, authorized merge and automatic preview gate/deployment, then rebase/retarget this candidate and certify its final exact head. Preserve mandatory preview and production thresholds, production HOLD, no recurring cost or physical device claim.

## JW520 — combined gameplay and WebKit optimization (2027-01-01 EST)
Main `b5a1b3d59248da5a2dfde95e2488bf2faf4d293d` is the verified #65 nourishment merge, identical certified tree; automatic preview run 53145513823 pending browser gate at inspection. #66/#67/#68 each have a genuine mandatory WebKit failure (artifact digests and measurements in register); don't merge them based on the passing events alone. Exact #68 predecessor `c1d34340ae8341ef309b4887f54a8243e840e50d` tree 86e7e0c25e6e841fdcdb24ad49b21b6917a99073 + JW520 optimization and instrumentation; combined pre-evidence tree 40d59235e96fb01eaa4ae5f632a2c193786c559b. Correct wasted immutable-ledger clone, bounded precise nearby lookups, exact tree search, redundant presentation write and fixed voxel shader. Independent strict source test 433/433, CPU-only identical-output paired probe; actual combined exact-head browser evidence still required. Preserve all preview 40/83.3ms and production 33.4/50ms gates, input 100ms, native gate, no recurring cost or production promotion. Next: certify combined successor and live main merge tree, then approved protected preview deploy, then additional animal species/breeding and farm progression as separate dependency slices.
Combined strict test 436/436 pass (Node 24.24.0); all new JW519 and JW520 regressions passed. Source diff reviewed; gate source unchanged. Browser and live-deployment certification remain pending.

## JW521 — Cloudflare Rolling Valley recovery
PR #72 on ace20510. Live root journal b5a1b3d5, legacy camera and controls. Run 53152415327 failed JW384/400 at 46/44 ms, deploy skipped. Preserve mandatory gates. Require hosted staged and live WebKit evidence before announcing the link.


## JW522 — goat nursery and protected Rolling Valley preview (2027-01-01 EST)
Live main `ace20510afd061e8e3090c28ae37c318f3794fdf` tree `d5f3cbad59ddd1379e8a6621c3e40c12fd339fc4` includes #71; prior stacked #68 superseded by that combined gameplay implementation. Separately #72 `fef2471310d4f9c8b0b030adc9f4dae374fd70c3` has eight successful hosted workflows and certified synthetic merge tree equivalence, and was deployed only to the existing protected Vercel Hobby preview (see detailed evidence below). No merge triggering Cloudflare, no production activation. JW522 isolated source tree `4f588bf9ea00ef05496c6456a4ea6b76cf04a427`: two resting goats + two shared barley at cottage, reserved third slot, 400 active ticks birth + 300 growth, persistent offspring identity, smaller GPU/Canvas goat projection, canonical journal, feed/milk cycle and validated version-3 save without changing existing v1/v2 formats. Strict npm test 439/439; new browser case discovered on both engines, local launch unavailable (missing browser executables). Next: exact-head push + PR certification of JW522; reconcile #72 and #70 without overriding owner Vercel-only constraint, recheck live base and tree equivalence, then continue additional plant/species/agriculture. Preview budgets unchanged 40/83.3ms, production 33.4/50ms; production HOLD, no native device claim.


## JW523 — actual Rolling Valley launch regression (2027-01-01 EST)
Owner screenshot of the deployed #72 address shows legacy voxel camera, Founding Valley header, Earth/Stone only and old utility buttons, not Rolling Valley. Reproduced on exact protected live fef24713: root with incidental `utm_source=chatgpt.com` selects legacy, no Wood/hotbar; explicit play/terrain/geography selects Rolling (Wood/hotbar, Canvas fallback in cloud browser with no WebGL). Exact owner query not available; reproduced failure is sufficient and matches screenshot UI. Previous hosted rolling-preview artifact's opening images were entirely black centrally; movement image shows intended natural terrain. Fix route / and /index.html ignoring incidental params, retain explicit engine/world/shared choices, label actual admitted world, strengthen packaged/live browser screenshot proof before input using central scene, canonical saved generator and real joystick. Combine exact #72 and #73 (both eight workflows passed and synthetic merges zero changed files with source); source tree `3e814ebec5ffd4f50e3912425310a5709d35c2b4`, strict 443/443. Existing explicit Vercel route is the interim workaround only, not a new deployment. New combined hosted gates and genuine rendered scene evidence required before authorized protected preview; no Cloudflare automatic deployment, production HOLD or native claim.


## JW524 — mushroom foraging, barley stew and preview release boundary (2027-01-01 EST)
Live main rechecked at ace20510afd061e8e3090c28ae37c318f3794fdf; #74 remains open at 885393b1440486fcbfd02bd9fc54e4e4a6143973 with six exact-head checks successful and two browser runs active when this candidate was prepared. Isolated successor source tree `9bf1e3aaead61c94be21ec2808b25154056573c0` (16 changed source/test/workflow files, all local Git-hash matched remote blobs): sparse deterministic mushrooms, bounded GPU and Canvas presentation, map tracking, actor-owned pantry and renewable collection; cottage stew turns one mushroom and one shared harvested barley into one ordinary usable ration, retaining established nutrition and goat nursery behavior. Legacy survival v1/v2/v3 serialization untouched unless mushroom collection upgrades to v4. Strict build and 446/446 local tests, focused survival 18/18; 14 discovered Chromium/WebKit cases including four new browser cases, not locally executed. Main workflow keeps mandatory browser certification on push, removes automatic Cloudflare deployment; explicit manual legacy recovery opt-in requires separate owner authorization. Current owner scope protected Vercel Hobby preview only. No deployment/merge/production activation here. Next: exact-head browser/TS/kernel/cloud-local gates, visually inspect packaged opening evidence and served build stamp of newest certified candidate, recheck merge tree/leases, continue agriculture and domestication without changing JW360 scope. Preview 40/83.3ms, production 33.4/50ms HOLD; no native device claims.


## JW525 — held-input WebKit opaque-depth recovery (2027-01-01 EST)
Live main ace20510afd061e8e3090c28ae37c318f3794fdf and #75 exact 074cf8162a55bc7cea285e7b3b8c14e66086e6a7 rechecked; #74 exact 885393b1440486fcbfd02bd9fc54e4e4a6143973 is now 7/8, push browser 53190672038 failed JW384 p95 42ms/161 and JW400 45ms/159 (480px); PR browser 53190675338 passed, its verified artifact shows correct settled opening normal/tracked route and locomotion, but not sufficient for deployment. #75 still six hosted successes, two browser runs active at inspection. No leases overlap; #70 independent visual lane and #69 weakened-gate proposal untouched. Isolated successor source tree `4f0aa7dad6d8a557ab00f82b62a82eb8b12a437a`: ordinary voxel GPU optional zero-cut shader removes provably dead fragment discard to permit early depth rejection; exact original cut shader selected for positive camera obstruction cut, program-local uniforms resubmitted across transitions and shared vertex locations verified; bounded second program, original fallback on compiler/link failure. Natural geometry, resolution, camera, joystick, canonical simulation and gates unchanged. Frustum per-plane invariant calculation removes repeated per-range work, exact ordered output. Strict npm test 447/447, focused 5/5; CPU-only 1,080 views and 84,480 ranges identical, median paired batch 1022.334→630.749ms. New dual-engine browser diagnostic discovered, no local compatible executable to execute, no claimed GPU performance or pixel result until hosted. Next: certify current #75 first; if all eight pass and genuine staged opening, authorize protected Vercel-only preview, otherwise newly published JW525 exact-head certification; production HOLD and unchanged budgets. No deployment or merge of failed #74. Preserve active gameplay and JW360 boundaries.


## JW526 — renewable personal root garden (2027-01-01 EST)
Live main ace20510afd061e8e3090c28ae37c318f3794fdf rechecked; #75 exact 074cf8162a55bc7cea285e7b3b8c14e66086e6a7 now 7/8, push browser 53193001741 failed held JW384 p95 41ms (181 samples, p99 65ms, max 78ms), PR browser 53193006410 passed with correct settled tracked/root Rolling Valley visual proof. #76 exact 02ba837b7255e6f54819305312ab85854ed6b5cd, six mandatory workflows green, two browser runs active at inspection. Neither active head modified. Independent gameplay successor source tree `84746f6a9bfccdf0971de909df22e1414341161c`: one personal root garden per actor on original soil beside an established barley field, one foraged root to plant, 400 active ticks to ripe, harvest three into the existing trail-ration ingredients, repeat through exact crop identities, no autonomous inventory duplication. Context action + journal feedback; bounded original GPU/Canvas sprout/mature projection uses existing four-figure cap. Version 5 only on planting; preserved historical v1–4 save shape, mushrooms, nutrition, barley and goats, strict solo preview admission. Strict 450/450 local, focused 21/21, 16 Chromium/WebKit survival cases discovered, not locally executed. CPU comparison same non-garden output digest; small overhead measured, no mobile inference. Next: finish #76 exact-head browser gates, verify candidate tree and actual staged/served Rolling visuals, deploy only certified existing protected Vercel Hobby preview; certify JW526 independently. No automatic Cloudflare publish, no production activation, unchanged gates 40/83.3ms preview and 33.4/50ms production, no spend or native device claim.


## JW527 — chicken domestication and egg-to-ration loop (2027-01-01 EST)
Latest main 26150c323749bf8811f1f88470d84dc2cd7fb1a9, #77 merged certified 9e543872 after eight exact-head successes and zero-file tree comparisons. New protected Vercel Hobby deployment dpl_GVYLXQxyAK7PiwqbiqX3T5wasuBp at https://jozef-reborn-private-preview-ffrr7wst5-harbourview.vercel.app is READY, target null, HTTP200 exact head build stamp and tracked-root marker; cloud browser actual Rolling Valley launch and held keyboard movement observed on Canvas fallback. SSO all enabled, project live false. #77 WebKit sustained p95/p99 22/52 and 28/58ms, production p99 remains HOLD. #70 visual independent, #69 weakened-gate proposal untouched, #68 superseded, no overlapping live integration lease. New source-only tree `270a1aa4b93806f3bb58ee607a860c020d02dca3`: one sparse wild chicken per eligible chunk, one personal tame chicken per actor using one root, feed one real harvested barley at cottage, egg after 200 active ticks, egg + berry makes ration; immutable version 6 ledger retains older saves, pantry, goat, garden and nutrition, four-object GPU/Canvas figure cap, map/context/journal integration, solo scope. Strict local tests 452/452, focused 23/23; 20 discovered browser survival cases (10 per engine). Hosted candidate workflow evidence outstanding; no merge/deploy until exact-head gates/tree proof and private served stamp. No production activation, spend, physical phone claim, gate weakening or JW360 scope crossover. Next: certify JW527 and continue independent gameplay improvements if blocked.


## JW528 — living pasture: farm-to-animal interaction (2027-01-01 EST)
Live main 26150c323749bf8811f1f88470d84dc2cd7fb1a9; #78 exact parent 0ee66a7a65a842fbea999e1d3da3d20de5bc9b06 (tree f989135773c650763da0ab31cfdd078776f1e749) has seven successful exact-head workflows; push browser 53221659841 failed its WebKit invite reconnect (Connecting… instead of linked), while PR browser 53221662344 and new chicken cases passed. #78 left unchanged. Independent cumulative successor on that parent, source tree 9e1b9b9e5c0df792b20218b4a38b8abfffd58d6c, exact five existing modified source/test blobs matched predecessor. Owner direction: deepen living interactions before scale (contract/roadmap amended). Canonical goats and chickens now follow bounded same-height supported pasture routes on the active simulation clock, stop at feed position while milk/egg production proceeds, resume at the same phase on delivery; direct contextual feed beside the animal spends existing harvested barley. Existing cottage admission, food ledgers, ownership, all save versions, shared protocol scope, GPU/Canvas figure limits and control/render authority preserved. Actual mining and modular terrain placement split routes; removing obstacles and restoring soil restores the route. Original-ground connectivity cache keyed by immutable terrain; no extra persistent clock, per-tick world scan or entity authority; wild-node enumeration cached separately from local animal motion, held projection reference during resting ticks. Limited lane motion (not full pathfinding/leg animation); fully obstructed lane has no projected animal, legacy cottage feed remains legal; route can relocate on edits. Strict exact source npm test 455/455 (23.557s test phase), focused survival 26/26; new committed-command replay, terrain obstruction/restoration, movement/food ledger, personal chicken ownership, freeze/resume, projection identity and save equivalence checks. 22 survival browser cases discovered, 11 per engine including new in-pasture feeding/reload; local pinned browsers absent, hosted results pending. Remote-field CPU benchmark five alternating 2,000-selector-pair batches, identical non-domestic digest f7c1ef5a0344f99404e94f1f924c590a349bbf27c20889fc90375d26629291e8; old 136.48/46.97/70.32/40.34/61.08ms vs new 98.14/53.06/53.36/43.52/164.50ms, variable CPU-only, no native-frame inference. Next: exact-head certification and protected Rolling Valley preview only when all eight gates and tree proof pass; deepen animal/vegetation/farm and resident construction/work/food loops rather than scale. Production HOLD, no spend, unchanged preview 40/83.3 and production 33.4/50ms, no physical-device claim or JW360 crossover.


## JW529 — track and feed individual living livestock (2027-01-01 EST)
- JW528/#79 exact head fa2f28a50e12db6d5cf0565b19646ce46bdbc41a: all eight passed (push 53238158141/53238158196/53238158139/53238158136; PR 53238178145/53238178067/53238177998/53238178111). All six nonbrowser checkout logs plus both browser logs confirmed exact head on push and synthetic merge 70ea6fefd1d7fcabc822cc009c74f1a417bba037 on PR, zero files different from certified head. Both browser workflows 403 passed / 3 skipped; new pasture feed/reload passed both Chromium and WebKit. Rolling proof artifacts 18442472017 SHA256 25ac0d34a69f4053307358d23586bac276643afb5dab97b4ede1290022386281 and 18442520642 SHA256 b9d5b42b51fb0e0c44643a3202025f23798254a6f712b1f1ab449d075c4cc13e; downloaded, digests verified, inspected tracked settled and moved screenshots showing approved rolling grassland, trees, rounded characters, joystick, hotbar. Browser evidence archives 18442401364 SHA256 9ef12e11d665555019ef027e6bb238686529de5ecffce488e99730cf561362b7 and 18440609981 SHA256 ec13f1a990e31799d6ca5f50096c5aaf8b839b409d28a9a7576452335e9fa0ac verified. WebKit JW310 frame p95/p99 33/41 push and 26/32 PR; JW150 34/62 push and 25/52 PR; preview gates pass, production remains HOLD. Expected SHA merge into main e2c59a31c512d40239b94010f33f7375fb033976, zero-file compare against certified head/tree f425f823545a62993c9bf7d4d96d2dcf766c685d. Ancestor #78 now merged. Main push strict 53242404550, kernel 53242404551, local workerd 53242404563 passed; browser 53242404584 running; Cloudflare deployment job explicitly gated to separately authorized manual dispatch (no dispatch). #70 visual, #69 gate weakening and #68 historical candidate untouched. Expired integration lease.
- Private preview only: existing harbourview Hobby/team project, dpl_4TjFw7bzPt62WNF53uKZ6QFrKqmu READY target null, https://jozef-reborn-private-preview-lp4iqxxr2-harbourview.vercel.app. Build command JOZEF_ROLLING_ROOT=1 npm run build, static .typed-build, no production setting. Authenticated HTTP200 root rolling-root marker, HTTP200 /gpu-certification-build.json exact fa2f28a50e12db6d5cf0565b19646ce46bdbc41a source vercel-git, HTTP200 content-versioned sw.js valley-c68ea29afb59d477. Project live false, SSO enabled all; unauthenticated cloud browser observed Vercel login, no live visual interaction claimed this run (staged browser visuals certified). No protection changes, spend, production activation or physical device claim.
- New independent source on exact main e2c59a31: source-only tree 105ac18c4d8c2c75840f1de868877f9fdff093fa; five existing modified files matched exact main Git blob hashes; six uploaded local Git blobs matched connector hashes. Adds bounded domestic pasture map pins (up to three herd goats and own chicken), distinct from wild identities; bearing follows same active-clock canonical pose used for rendering and feed admission, not a cached marker. Track selected goat/young goat/chicken individually; field feed chooses explicit targeted animal over the ripe crop or implicit herd priority; if resting or inaccessible does not substitute another animal. Untracked pasture chooses nearest reachable animal by canonical Manhattan distance with stable tie order; historical cottage preference and menu commands unchanged. Blocked route stops tracking rather than substituting wild/other animals; personal chicken access checks; no new save schema, commands, ledger, renderer, terrain, locomotion or map scale. Map numbering is a presentation label only; tracking ID is stable. Target preference is session-local, existing saved animal/feed state durable. Existing figure cap means a selected animal may be outside rendered figure budget; no additional world scan or figure allocation. Existing canonical validation and pressed-ID stale action rejection preserved.
- Strict npm test 456/456 (28.663s test phase); focused survival 27/27; actual Runtime mixed-herd test verifies moving canonical bearing, ownership, selected exact committed grain debit, no wrong goat feed, closest valid fallback, obstruction and durable egg production. Twenty-four survival browser cases discovered (12 per engine), including explicit chicken tracking/feed/reload with goat present; no local pinned browsers; hosted exact-head CI pending. CPU diagnostic 5 alternating 2,000-selector-pair batches: unchanged digest f7c1ef5a0344f99404e94f1f924c590a349bbf27c20889fc90375d26629291e8, raw ms old [117.26,80.14,173.96,99.55,89.82], new [116.32,82.36,140.24,120.35,139.78], median 99.55→120.35 (~0.0104ms per paired query), variable CPU-only not browser/frame evidence. Next: certify JW529, then deepen resident farm work/delivery and animal shelter/vegetation interactions in canonical simulation. Existing 40/83.3ms preview 33.4/50ms production gates, zero recurring cost, production HOLD, JW360 independent.

## JW530 — pasture reserve ground and tracked figure priority (2027-01-02)

- Verified live main e2c59a31c512d40239b94010f33f7375fb033976 (tree f425f823545a62993c9bf7d4d96d2dcf766c685d), current draft #80 exact parent de7b66d7fddf21830f7f366e3255ddd6865cf217 (tree edb6b4516457ae645a1919e1621656abeca80c0c), expired integration lease. #70's shader-only edits not touched, #69 weakened-gate candidate and #68 historical candidate untouched. JW529 push/PR six of eight pass; browser push 53243102725 and PR 53243121296 fail WebKit frame p95 (push JW310 42, JW384 46, JW400 41ms; PR JW384 44, JW400 43ms). New individual chicken tracking/feeding case passed both engines/events on JW529; no performance waiver or causal attribution. Main first post-merge browser run 53242404584 had pitch quest failure; second same-head 53243101402 passed. No production activation.
- Source-only tree 5bd35b47f50f9d0ea3e38a7ad2f50b1817a105ca extends #80; all ten predecessor Git blobs matched local baseline; all ten new uploaded blobs match local hash-object. Baseline reproduction: new mixed-farm saturated projection test on predecessor fails selected-one-slot assertion. Root cause: four local survival figures sorted/truncated independent of map target, GPU may then truncate further. Both GPU and Canvas fallback now receive the session-local destination ID, validate owned/communal domestic identity, prioritize actual canonical figure before existing cap, retain cached wild enumeration on selection-only changes, preserve resting reference identity and untargeted ordering. No extra figure pool capacity, no camera/terrain geometry changes. Occlusion and out-of-range culling remain; no guarantee if zero GPU slots remain.
- Canonical pasture now searches an isolated three-column original-soil reserve (Z6..8) only if all cells of its historical lane are unusable. Reserve has checked support, same-height contiguous route and overhead clearance; no mutable secondary simulation store. Direct field admission and tracking use the same route/clock, conservative reach extended to Z10, unchanged historical cottage admission, no added commands or save schema. A real mine command reopens primary lane and canonical replay restores exact route; fully obstructed primary+reserve prevents physical interaction and leaves ownership/kitchen compatibility. Reserve relocation is an immediate deterministic change of route, NOT continuous navigation or enclosure AI; all-blocked animals still have no drawable pose. New tests validate exact replay with reserve milk production, tracking remains same chicken, saturation priority, forged/other-player chicken selection, stable references and no change to untargeted output. Saturating edits in fixtures are synthetic; actual terrain mine/place and feed commands tested separately.
- Local strict npm test 457/457 (19.232s test phase), 28/28 survival and 5/5 targeted JW528–530, 26 survival browser cases discovered (13 each Chromium/mobile WebKit). New blocked chicken pasture browser scenario exercises map tracking, contextual barley debit, reload and egg deadline; local attempt could not launch pinned WebKit binary, no browser result yet. Hosted exact-head eight-run certification required. Existing non-domestic CPU selector benchmark 5 alternating batches of 2,000 pairs each, matching digest f7c1ef5a0344f99404e94f1f924c590a349bbf27c20889fc90375d26629291e8; raw ms old [54.42,73.67,40.40,39.04,39.51], new [64.65,42.59,73.22,37.50,34.69], medians 40.40→42.59 (+0.0011ms per pair); noisy CPU-only, not frame certification. Strict preview 40/83.3ms, production 33.4/50ms unchanged. Source candidate only, physical two-phone testing deferred, no native device claim.
- Latest protected preview remains last certified JW528 served stamp fa2f28a50e12db6d5cf0565b19646ce46bdbc41a (verified previously); no new Vercel deployment until exact-head gates and tree equivalence. Next dependency: certify combined JW529/530, then resident crop-work/delivery integration and broader terrain-aware animal locomotion; scope JW360 remains independent. Zero recurring cost, production HOLD.

## JW531 — Rowan farm-delivery husbandry assignment (2027-01-02 EST)

- Reconciled exact main e2c59a31 and PR #81 head 5b7899e609433d8724e6fbacf6c72a4b117a6448. All eight required jobs passed: push 53255060638/53255060528/53255060537/53255060527 checked out exact head; PR 53255076744/53255076766/53255076746/53255076747 checked out a37c7aa401e2e69da30f720296264922b9edb292, zero-file comparison to head. Both browser events 407 pass, blocked chicken reserve case passed Chromium/mobile WebKit on both events. Downloaded and verified actual rolling-preview archives 18449391909 and 18448792879 SHA256 6e5cda8f668930836d494ae04ee23940eccc5c8cc4dce44c0fe4936145f8a8c8 and e7ef1686e88586c327b26fd34a46c01967134b1d6343fe4b2e22729fd6c4f903; inspected tracked/moved original Rolling Valley screenshots. Expected-head merge #81 -> main 38e4964204cb09aebbf8cbd34a42d0d19bc6be95, zero-file tree comparison to certified head (tree 27fb6a406194969cc083706802929ce9386ecde4); #80 now included, no competing candidate. #70 shader-only, #69 gate weakening, #68 historical untouched. Expired integration lease. Main strict 53258020920/kernel 53258020877/workerd 53258020947 passed; main deploy-cloudflare 53258020879 browser prerequisite running, actual deploy only on manual dispatch legacy_cloudflare=true; no dispatch.
- Owner-authorized protected Vercel Hobby private preview only: deployment dpl_3rxPJrYy5GDnNumXqfNP4VUWRsHP READY, target null, https://jozef-reborn-private-preview-6pa4fqokz-harbourview.vercel.app. Existing project live false, SSO enabled all, hobby team. Authenticated root HTTP 200 rolling-root marker, /gpu-certification-build.json HTTP 200 exact 5b7899e609433d8724e6fbacf6c72a4b117a6448 source vercel-git, /sw.js HTTP 200 valley-63b077fa82f2ee69. No production activation/protection change/spend or physical device claim. Packaged browser evidence, HTTP served stamp, NOT native or independently interacted with served browser this run.
- New isolated source only tree a3c7e64b8dc5d862156f655eaddcdfe2654e997a on verified merged main. All 14 modified existing local files matched predecessor blob hashes; uploaded 15 actual source/test/benchmark blobs matched local hash-object. Baseline acceptance test failed old source (Invalid command type). Add opt-in builder-only at-cottage assign/pause Rowan herd care with explicit boolean command, durable exact receipt, versioned optional nested settlement herdCare ledger. On natural grain delivery ONLY, canonical active-tick scheduler checks Rowan at cottage, protected home-to-field route, surplus beyond 3 barley bread reserve, adult/resting reachable-pasture goat and milk capacity. One existing harvested barley spent and same canonical milk deadline/ledger as manual feed, no synthetic player command or revision, rotating bounded three-goat priority, no personal poultry spending. No autonomous feed on manual early harvest or when blocked/full/resting; preserves manual food, farm and chapter upgrade, old saves without care unchanged. No whole-world search, no separate clock, no renderer/shader/gait change. Journal action/status and one real feed event toast; narrow feed counter triggers a single ordinary checkpoint per autonomous delivery (coalesces pending feed events), no per-movement autosave change. No shared protocol admission until separately negotiated. This is cottage-based care after returning with grain, NOT continuous NPC navigation toward each animal. Full granary without new delivery waits until another natural crop can be delivered; no arbitrary automatic resource spending.
- Strict npm test 460/460 (18.972s test phase); focused 3/3 new resident tests; survival 31 cases; 28 browser survival cases discovered (14 per engine), includes actual assign, automatic IndexedDB checkpoint, reload and pause; local pinned browser binaries unavailable, hosted CI required. Tests: opt-in/peer rejection, replay under active time away from home, no paused-time progression, exactly 3 barley conserved, automatic and manual ledger interlock, full milk cap, pasture obstruction, corrupted state/chronology rejection, upgrade persistence, idempotent receipt and duplicate rejection. Benchmark tools/benchmark-resident-care.mjs five alternating 5000-tick batches, exact unchanged default digest 58e8c99c539d9ae130dfc80a3ff9720e69675039113b04e5a4e21246c3d5c81f; sustained assigned digest 69b47420ae987ddf9515880bf9c15d71ae0dba964a07b880eee7864a34d37801 (12 real feeds, 19 barley). Raw ms old [16.45,12.56,10.10,3.59,9.64] new off [11.38,5.61,6.12,4.93,11.35] care on [11.65,5.89,7.08,6.19,12.34]; variable CPU-only, no frame claims. Production HOLD; exact-head eight gates, previews 40/83.3ms, production 33.4/50ms unchanged. Next: certify this candidate, then deepen functional animal shelter/navigation and resident crop carrying/work/rest, preserve JW360 boundary.

## JW532 — visible early survival encounters and wildlife presentation (2027-01-02 EST)

- Owner screenshots IMG_8079 / IMG_8078 show Rolling Valley chapter 0/5, no barley/cottage, nearby goat/chicken and only the Chop contextual action. The address is truncated, so exact screenshot build identity cannot be inferred. JW531's certified husbandry is downstream of cottage, planted barley and a tamed goat; the previous HUD emitted no survival action at a locked wild encounter. Owner explicitly reports that the changes aren't apparent. This slice addresses actual opening gameplay, not another backend-only dependency.
- Reconciled live main cc8e5588bb6d49aa25aa1055446087a3e1bf0423 (tree 9b0c47bab591d74258353ff5b08fc2e8648f5e8e), PR #82 merged from 1398b0bb1d9f67886e82355b05f9497103a5c5dd. All eight exact-head workflows succeeded; PR synthetic cfb7b96082aaee5480197b76c0ab882f8c181c44 tree equivalent. Push 53258770071/53258770046/53258770088/53258770085; PR 53258773170/53258773089/53258773084/53258773072. Both browser runs 409 passed, including real Rowan assignment and durability; rolling artifact archives 18449738683/18451165675 digest verified and inspected. Main push 53303989272/53303989322/53303989336/53303989373 all succeed. Production activation remains HOLD; no manual legacy deployment. Last authorized private Vercel Hobby preview READY dpl_9rSejq6i4G2TwRWLivLceh19BLxw, https://jozef-reborn-private-preview-9zaule0pn-harbourview.vercel.app, null target, project live false, SSO all, HTTP 200 exact 1398b0bb1d9f67886e82355b05f9497103a5c5dd build stamp; actual shipped survival HUD and kernel JS verified, SW valley-5b172400f24a0602. Release evidence PR #82 comment 8307955131. Old PRs #68 historical, #69 weakened gate and #70 shader-only remain untouched. Expired integration lease.
- Isolated JW532 exact base and source-only tree f6bdbf43123de3cd085e142060ee7ee2e60843b9. New visible thumb dock discovery from first spawn, using on-demand bounded canonical survey 24 blocks and existing compass. Early reachable goat/chicken shows precise settlement/bait requirement; direct track/stop does not mutate world or fake taming. Existing canonical ready action remains exact and now uses the same thumb dock; real forage/tame/feed/crop actions still go through durable receipt admission. Personal acquired food counts appear in gameplay inventory, cached by survival identity/actor. Visible eight-character build ID derives from same verified packaged stamp as journal; no guess from truncated address. Compact landscape Rolling Adventure utilities remain in the existing menu; joystick/camera/terrain untouched. Original bounded faceted goat (including kid) and chicken meshes gained tapered body, face, eyes and goat beard; Canvas fallback also updated. Goat/kid 192 and chicken 148 triangles, same 200 cap and species buffer count. No new animal movement, save schema, resource grant, collision authority, gameplay gate or protocol changes.
- Baseline test reproduces missing wildlife/discovery projection (TypeError wildlifeEncounter is not a function). Final strict npm test 462/462 (18.567s test phase), new focused wildlife guidance and mesh grounding tests passed. Added three real browser gameplay cases per engine: fresh food route/build stamp, early wild goat encounter/track/no state mutation and 320px/landscape bounds, actual thumb-dock forage/inventory/reload. 34 survival browser cases enumerated. Local WebKit launch unavailable (pinned executable missing), not a gameplay result; hosted exact-head browser certification and screenshots required. No physical device claim. CPU benchmark on 5 alternating 5,000 moving fixtures preserves exact old action digest c8b245f8df01839dd3f0041e0b060dbd9353ddb51afb1449898c6d0e94815122 and emits 1651 encounter hints; old [45.42,36.81,38.09,46.51,43.63] ms, new [56.14,44.69,67.11,43.44,43.04] ms, median 43.63→44.69 (+0.00021ms per selection approx); variable CPU-only, not frame evidence. Browser budgets unchanged preview 40/83.3ms and production 33.4/50ms. Exact hosted push/PR gates and tree equivalence before certified protected deployment. Next: inspect attached early-game screenshots including actual assets and certify; then deepen resident work/navigation and physical animal care, not more hidden feature count. JW360 independent, zero recurring spend.
