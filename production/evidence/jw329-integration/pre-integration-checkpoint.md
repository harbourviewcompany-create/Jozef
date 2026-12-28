# JW326 current resumable continuation

Production HOLD; no merge, deploy, spend or family-save mutation.

- Parent 02d2cc39e0bf656cff00b65fe77ef4dcfce721cc, main
  61d59c95257b862edd2603578142b05ed9a9bb63, PR synthetic
  58e1eeb7f3b54321f3044c201c68f5313747b22f. All six jobs reconciled
  against actual checkout logs, 4/6 pass. Push browser52118029726:
  186 pass/2 fail/2 skip, WebKit GPU37/53 and Canvas32/71ms.
  PR browser52118035419:187 pass/1 fail/2 skip, GPU38/41 and
  Canvas32/65ms. Four strict/kernel jobs133/133. Both Chromium browser
  frame gates passed. Hosted GPU traces: 62 slow intervals each,
  61 followed renderer<=4ms; attached25–27ms vs detached17ms p95
  in isolated phase probe, full-vs-discard completion6/1 and5/1ms
  (not fragment-only). GPU disjoint timer extension unavailable.
- JW326 spatially bounded opaque experiment: whole-world bound rejected
  because far procedural mountain vertices exceed sentinel safety region.
  Near-terrain-only ordered prefix proven from exact uploaded Float32
  vertex bounds, 180-unit conservative depth/precision ceiling, >=16-bit
  depth. Existing depth attachment, original geometry order, no extra
  geometric passes, stencil, retained framebuffer or vertex bytes.
  Draw near prefix, sky with EQUAL at depth=1, then original far geometry
  and figures. Unsafe bound selects original path. Candidate exact RGBA,
  picks, owned bytes and draw counts on ten scenes per engine (edit, wet,
  reduced, orientation, high figure count, unsafe eye and interruption).
  Also corrected original diagnostic prepass queue to stream when figure
  pool capacity would invalidate queued buffers.
- Paired attached p95 ms (reference→candidate): first Chromium33.4→16.8,
  WPE25→20; reversed Chromium33.3→33.3, WPE63→82; final fixed full CSS
  rect Chromium33.4→50, WPE49→47. Timing is not consistently better.
  Retain production reference default and exact candidate diagnostic.
  No claim of measured memory bandwidth or isolated native GPU cost.
- Active environment improvement: direct Float32 rain projection matches
  staged path over 1152 seed/tick combinations, cuts owned wet rain pool
  4608→2304 bytes without changing scene/picks or resource recovery.
  Added portable synthetic-world /gpu-certification.html, bounded timer
  query sample accounting, attached/detached/idle comparison, export and
  cancel/foreground handling, declared build provenance. Physical iPhone
  and connected profiling Mac unavailable; no native measurements invented.
- Final strict build/unit/kernel137/137. Focused browsers12 pass/2 frame
  failures. Chromium GPU33.39999999999998/50 and Canvas16.7/33.4 pass;
  WPE GPU35/53, Canvas45/66 fail p95. No threshold changes. All earlier
  negative runs retained. Source blobs and evidence in
  production/evidence/jw326/continuity.json.
- Next: reconcile all six successor workflows. Collect actual native
  device and graphics/compositor trace evidence under
  docs/DEVICE_GPU_CERTIFICATION.md. Preserve 33.4/66.7 and all existing
  gates; do not promote experimental compositor on mixed evidence,
  introduce competing architecture or expand release scope. Physical
  iPhone, actual input-to-visible latency, reliable retained heap, family
  save restore and six exact-head success remain blockers.

## Historical JW325 checkpoint (retained)

# JW325 current resumable continuation

Production HOLD. No merge, deploy, spend or family-save mutation.

- Parent d39748c5cc5b7f98bb7a336fce90488ffa3f331d (JW324), main
  61d59c95257b862edd2603578142b05ed9a9bb63. Five/six hosted passed.
  Push browser52114811484 (174 pass/2 skip), WebKit Canvas30/54 and
  GPU30/33ms pass. PR browser52114818574 (172 pass/2 fail/2 skip),
  synthetic checkout 6441849aeae5f4bf3c27970639a4a8ac16d5af4e,
  WebKit Canvas43/77 and GPU43/63ms fail. No threshold changes.
- JW325 implemented dependency-managed GPU background viewport, lighting
  uniform and deterministic weather commands. Camera/terrain changes do
  not rebuild weather; clock and reduced-motion revisions update only
  necessary plans; unchanged graphs skip execution. Wet-world persistent
  rain uses 4608 owned bytes (CPU segment/upload plus GPU vertex pool);
  reduced motion omits strokes; failure releases damaged storage, rejects
  stale picks, retries exact pixels. No authoritative state changes.
- Evaluated near-fog branch, flat vertex daylight, combined fog/day,
  stencil-masked sky, depth-only prepass and redundant color-clear removal.
  All six exact RGBA/picks on sampled scenes in both engines; repeated
  timings disagree or regress in WebKit. Retain original shader and
  opaque composition as default; experimental arms are diagnostic only.
  Stencil requires additional accounting; prepass re-submits geometry.
  Do not mistake gl.finish or attached RAF for isolated GPU/compositor
  duration. No retained framebuffer surface claim.
- Final strict boundary/build/unit/kernel 133/133. Final focused browsers
  6 functional pass/2 unchanged GPU frame failures (Chromium50/66.7,
  WPE118/213ms p95/p99); before steady clean execution skip, no-clear
  paired Chromium66.7→49.9ms but WPE101→129ms; original compositor kept.
  Earlier integrated diagnostic19 pass/1 Canvas gate failure; Canvas
  Chromium16.8/66.6 and WPE114/261ms. All slow samples retained.
- Successor six hosted checks required; independently profile true native
  GPU fragment and compositor workload on physical iPhones, keep both
  strict frame gates, use identical workloads across arms. Do not advance
  dependent release or graphical expansion on variable hosted evidence.
  Native device, real input-to-visible, reliable retained heap,
  historical family-save restore and remaining surfaces remain open.
- Source blob identities and all raw diagnostic/parent/final reports:
  production/evidence/jw325/continuity.json. Automated exact-head checks
  will be triggered by this checkpoint's commit.

## Historical JW324 checkpoint (retained)

# JW324 current resumable continuation

Production HOLD. No merge, deploy, spend or family-save mutation.

- Parent 58ef8720e70686a3f3854f42bf004addeedcce4a (JW323), main
  61d59c95257b862edd2603578142b05ed9a9bb63. Four/six hosted passed;
  both browser jobs169 pass/1 fail/2 skip. Push52113287255 and PR52113295098
  WebKit Canvas33/63 and31/62ms PASS. GPU36/43 and35/49ms FAIL p95.
  PR synthetic checkout825f338dec8ebe066544945e3dad46cc8bacb865.
- JW324: same canonical read-only material, column and top-solid queries;
  immutable sparse chunk handling; near halo reused within admitted scratch,
  constant-stride neighbor reads, far ground staging44,521 bytes released
  and invalidated after reconstruction. Exact prior byte hashes for near/far
  and three translated edited meshes; legacy and edge-column scalar equivalence.
  Paired CPU reconstruction p50 60.04→28.32ms, p95 154.72→58.71ms
  (21 alternating fresh owners per version, exact mesh digests). Earlier
  slower-p95 experiment retained; no claim this alone certifies browser timing.
- Opt-in bounded preceding-callback attribution has no live panel/raw JSON
  churn. It isolates synchronous reconstruction from post-submission stalls
  without claiming unavailable native GPU/compositor measurements.
  WPE GPU trace58 intervals >33.4ms,52 followed renderer <=4ms; idle p95
  18ms, draw p95 74ms, cold622ms interval/318ms renderer. GPU tail remains
  after synchronous work; next priority exact shader/opaque compositing
  candidate with baseline/reference pixel comparison and balanced GPU timing.
- Strict build133/133, local20 browser cases17 pass/3 frame failures, all16
  functional/trace pass. Chromium GPU strict fail33.40000000000009/66.8ms;
  Canvas33.3/66.6 pass; WPE GPU41/52 fail, Canvas100/173 fail.
  All simulation and resource budgets pass. Local software not native device.
- Next: inspect all six successor workflows against exact head, keep 33.4/66.7
  gates and all intervals, no hidden HUD/canvas or quality lowering. Use
  frame-attribution, prior actual frontier-phase and handoff reports to target
  sustained GPU fragment/driver/presentation cost. Keep full independent GPU
  environmental effects, input-to-visible, physical iPhone, reliable retained
  heap and historical family-save restore open. No dependent expansion yet.
- Evidence: production/evidence/jw324/continuity.json, raw local/hosted reports,
  benchmark all samples including negative candidate; source blob identities.

## Historical JW323 checkpoint (retained)

# JW323 current resumable continuation

Production HOLD. No merge, deployment, recurring cost or family-save modification.

- Parent f6c66971032e53b51160afe658518f8577a0538a (JW322), main
  61d59c95257b862edd2603578142b05ed9a9bb63. Four/six hosted passed;
  both browser jobs 167 passed /1 failed /2 skipped. Push browser52111818444
  WebKit GPU28/32ms PASS, Canvas29/72ms FAIL p99. PR browser52111824441
  WebKit GPU35/57ms FAIL p95, Canvas26/60ms PASS. PR synthetic checkout
  a359a04a3fe05188f6e60ef37805acdac1731bc4. No context-loss regression.
- JW323 owns a generation-checked 32KiB CPU/GPU camera ray pool, lazily
  admitted under the existing backing budget. Optional GPU pick allocation
  yields to required geometry and rejects safely on exhaustion; old lenses
  cannot read reused or disposed storage. CPU regional observation skips
  unchanged directory/seed/generator/chunk bounds. Near edit invalidates,
  distant edit preserves raster. Fixes rejected resize retry of same viewport
  and retreat to previously accepted orientation. Independent reference picks
  and cached/fresh pixels retain equivalence. All authoritative contracts intact.
- Final source npm test126/126; pinned local Chromium and WPE 10/10 focused
  functional cases pass, unchanged frame checks1/4 pass. Software workload
  results in evidence/jw323/continuity.json and raw reports; no device claim.
- Next: inspect all six JW323 workflows against final exact head. Correlate
  frame tail outliers with synchronous reconstruction, command submission,
  layout/paint/presentation and browser GPU activity. Parent GPU per-draw
  p95 only2–3ms but initial draw p99 115–125ms; isolated scheduling differs
  from sustained workload. Preserve complete intervals, cold samples, fixed
  gates, graphical equivalence and authoritative sync. Keep rejected
  sky/promotion/suppression routes diagnostic-only; promote no candidate
  without exact pixels and consistent measurements. Full independent GPU
  weather/effects, native iPhone, input-to-visible, 30-minute heap and longer
  endurance remain unverified. No dependent civilization expansion yet.
- Evidence: production/evidence/jw323/continuity.json, raw parent and local
  reports. Source hashes recorded; CI successor results not yet certified.

## Historical JW322 checkpoint (retained)

# JW322 current resumable continuation

Production HOLD. No merge, deployment, spending or real family-save mutation.

- Main 61d59c95257b862edd2603578142b05ed9a9bb63. Exact prior head
  592e60d42cee51bbe54600a1bf31efece710b8f3 completed FOUR of six:
  strict/kernel both events pass; browser push52035345676 and PR52035351149
  fail. PR merge checkout ce0e698964397742d3603603135a582cd3a7bd3e.
  WebKit GPU push30/48ms pass, PR42/54ms fail; Canvas push42/82ms and
  PR40/77ms fail. PR also exposed context-loss event/frame-order race.
- Successor implements independent Canvas vector plans (light, weather,
  character, dynamic prop, interaction), first-person depth-plan composition,
  precomputed dependency graph schedules, bounded weather scratch lease and
  opaque background composition; GPU uniform/frustum and light update reuse.
  Exact retained-pixel and picking comparisons accompany resource exhaustion
  fallback, resize and disposal. GPU sky cache experiment FAILED eligibility:
  slower WPE and one-level pixel differences; deliberately disabled by default.
  Integrated diagnostic confirms presentation pressure, not native compositor
  timing. Full independent GPU weather/effects remain open.
- Corrected loss-event/draw ordering and explicit perspective keyboard focus.
  Preserve canonical world, historical saves, multiplayer and all thresholds.
- Final source: strict build and122/122 unit/kernel pass; local browser
  19 passed/3 failed. Both forced submission-loss/reentry tests pass, including
  keyboard movement after recovery; exact vector/raster/culling/pick tests pass.
  Chromium GPU33.40000000000009/50ms FAIL (strict p95 comparison), Canvas
  33.3/50ms PASS; WPE GPU95/131ms FAIL, Canvas142/175ms FAIL. All four
  simulation p95 gates pass; no input samples in frame-only workload.
  Final raw reports and negative sky eligibility evidence preserved.
- Next: new-head six workflows; inspect both browser artifacts. On performance
  failure isolate opaque first-person composition, visible-canvas pressure and
  browser/backend-specific cost using controlled, pixel-equivalent experiments.
  Never suppress HUD or canvas, reduce quality, omit samples, change threshold,
  or enable a rejected presentation route to report passing CI.
- Raw evidence production/evidence/jw322/continuity.json and neighboring
  reports. Local software gates still failed in intermediate testing. Native
  two-iPhone input, 30-minute heap and thermal/endurance evidence remain open.

## Historical JW321 checkpoint (retained)

# JW321 current resumable continuation

Production HOLD; no merge, deployment, spending or real family-save mutation.

- Main 61d59c95257b862edd2603578142b05ed9a9bb63; exact parent
  3753a6e715ad51c3262cc5dac2ee8d09c6bbb7f0. Parent hosted 5/6. Push browser
  52033815952 passes (WebKit GPU 28/32ms, Canvas29/53ms); PR browser
  52033822541 fails (GPU40/44ms, Canvas41/77ms). PR synthetic merge
  345823e5884e333adcab45c17caead86001dd055. Other four workflows green.
  All original thresholds remain intact. Full raw reports and run/artifact
  identity: production/evidence/jw321/continuity.json and sibling reports.
- JW321 successors: separate logical input viewport from invisible backing
  (reproduced329,160 pixels, now1); deterministic hidden/BFCache disposal
  (reproduced291,600 GPU pixels, now0), generation invalidation, safe
  graphics/context reconstruction and shared/solo input suspension.
  No canonical simulation, command, save-format or multiplayer authority changes.
- Strict build/boundaries and122 kernel tests passed; focused lifecycle15 passed,
  1 WebKit freeze skip; actual renderer handoff diagnostic2 passed. Local WPE is
  now runnable with extracted libwoff, no sudo. Native devices not available.
- Handoff routes have exact RGBA where supported. Local WPE p95 89/81/70ms
  direct/copy/bitmap; extra backing and no qualifying gain; diagnostic only.
  GPU timing queries unavailable in hosted WebKit; distinguish proxy timings
  from native GPU/compositor counters. No physical iPhone certificate.
- Candidate local software frame gates: Chromium GPU83.3/116.6ms FAIL,
  Canvas16.8/33.34ms PASS; WPE GPU54/76ms FAIL, Canvas101/192ms FAIL.
  All simulation gates pass; input samples absent. Raw candidate reports retained.
  No local frame performance certificate or claimed speedup; no budget modified.
- All8 local Chromium/WPE multiplayer cases pass: cross-perspective edits,
  host restart, offline recovery, durable interrupted bursts and lost receipts
  while peer advances authority. No native two-device inference.
- Immediate dependency: wait for all six new-head runs; record exact SHA and
  actual timing from the hosted artifacts. If WebKit remains red, isolate
  integrated gameplay presentation from standalone phase probe, compare
  independently invalidated surface plans and bounded compositor pressure
  without changing quality or gates. Separate dynamic/character/light/weather/
  overlay surfaces remain unfinished. Preserve all older release gates.

## Historical JW310 checkpoint (retained)

# JW310 current resumable production checkpoint

Production HOLD. No merge, production activation, spending or historical-save writes.

## Exact continuation
- Authoritative main: 61d59c95257b862edd2603578142b05ed9a9bb63.
- Prior PR #6 source: b1b7614ea0bb339a663ba6b680825cb062f3554f (five/six CI passes;
  PR WebKit frame p95 39ms/p99 75ms; full report preserved in refs/notes/jw200).
- Integrated graphics source: ccbcd1ddb8ff849ab250d048ec5dc34007d79fb0.
- Integration worktree /workspace/Jozef-jw310, branch engineering/jw310-frontier.
- Assets 6c58a2b, aggregate authority 2f7ca61, benchmark 4b9a15f are retained parents.
- Final documentation/evidence successor needs fresh six-workflow hosted checks.
  Read git notes --ref=jw200 show HEAD for post-commit exact-head results when present.

## Implemented and directly exercised
- Shared RenderingResources hard9,292,800-byte admission across owned Canvas backing,
  foliage, CPU raster/depth arrays, GPU vertex buffers and estimated GPU color/depth
  backing. Transactional replacement, rejection before allocation and terminal release.
  Scope excludes main display canvas, transient JS mesh arrays and unknown driver/heap
  overhead. This is not total-process/GPU memory certification.
- Raw WebGL2 opt-in production view ?frontier=1 projects canonical voxel terrain and
  canonical entities. Terrain edits, inventory, commands, IndexedDB and private shared
  authority remain unchanged. Near exact faces, bounded far apron, original vegetation,
  alpine background meshes, atmospheric shaders and articulated family models integrated.
- First/third-person camera, existing joystick/touch ownership, Classic/Valley fallback,
  same saved world, mine/build picks via shared camera traversal. Lost/recreated GL state
  cleans attributes/programs/buffers; stale picks never publish on failed frames.
- Independent review corrected camera-button focus, hidden allocation retention, stale
  failed-frame lens, preserved perspective, repeated context-loss listener ordering,
  menu backend routing and stale GL attributes after perspective round trips.
- Benchmark-only pinned integrity-checked Babylon8.39 SDK; no SDK in production entry.
  Comparison uses canonical fixture and retains real screenshots/metrics. Raw mesh
  selection is provisional, not a final PBR/shadow/animation architecture verdict.

## Fresh local verification on integrated source
- npm test: exit0, strict TS/boundaries/build and112/112 tests passed.
- Full Chromium before final viewport-admission test addition:68 passed,3 optional
  comparative cases skipped (benchmark was separately exercised3/3 by its owner).
- Final GPU integration cases:5/5 passed, including960x960 perspective round trip,
  keyboard after camera-button focus, durable reload, allocation rejection/retry,
  two context-loss/restore cycles, unchanged frame/simulation budgets and exact
  independently specified spawn-voxel receipt after GPU picking.
- Local pinned WebKit cannot launch: required system libraries absent; sudo unavailable.
  Hosted browser workflow installs its dependencies and enables comparative benchmarks.
- Playwright now uses one worker: same scenes/samples/thresholds, no retries or sample
  omission. This isolates suite contention; root cause of prior WebKit failure is NOT
  established by this runner change. Hosted outcomes remain required.

## Visual evidence and private preview
Actual seed17 gameplay captures at source ccbcd1d: production/evidence/jw310/
390x844.png,844x390.png,1280x800.png and captures.json. Headless Chromium with touch
capability, NOT native iPhone evidence. All three captures had zero page errors.
Private owner-only Cloud preview serves .typed-build at port3000, ?frontier=1.
The preview launcher restarts it on environment wake. It is solo browser-local save
storage; no public multiplayer endpoint or production infrastructure was activated.

Visual verdict: PARTIAL. Original real geometry is playable, but repetitive silhouettes,
coarse voxel ledges, simplified materials/lighting and character occlusion remain below
cinematic quality. No reference attachment was accessible for comparison. No claim of
completed PBR, real shadows, compressed textures, regional LOD/instancing, authored
rivers/waterfalls/caves, wildlife, skeletal animation asset pipeline or premium HUD.
Existing settlement/economy/sport systems remain canonical, not replaced by demos.

## Next executable dependency
Inspect six hosted checks for the final exact head and retained frame/benchmark reports.
Repair reproducible faults without weakening limits. Then improve scene composition,
measured material/shadow/LOD pipeline and versioned canonical geography/water rather
than inventing non-authoritative interactive terrain. Continue independent art work.
Native multi-touch, physical two-iPhone multiplayer,8h/24h wall-clock endurance,
historical family-save provenance and independent disaster recovery remain OPEN.
Hourly automation was reconciled and now observes the integration lease/non-force
remote-head check. Maintain one roadmap; do not create competing rendering authorities.

---
## Retained prior checkpoint (historical, not current certification)

# JW200 resumable engineering checkpoint

Production HOLD. PR #6 remains draft and unmerged. No production data touched.

## Inspected revisions
- Main: 61d59c95257b862edd2603578142b05ed9a9bb63 (merge of PR #5).
- PR #6 source: 07add246b2969da0643d5b4330270441020330bf.
- PR synthetic merge: d5a1550057d3abad50f03942a9980d6f7a347b89.
- Worktree: /workspace/Jozef-jw200, branch engineering/jw200-continuity.
- Working source baseline: above PR source; current branch tip via git rev-parse HEAD.

## Hosted evidence inspected
Push: strict 51973860010, kernel 51973860001, browser 51973860022 success.
PR: strict 51973863055 and kernel 51973863137 success; browser 51973863128
failed. Job 160694662923 log confirms WebKit sustained frame p95 40ms, limit
33.4ms, 146 samples; 125 passed, 2 skipped, 1 failed. PR checkout is synthetic
merge above. Five of six workflows pass; final certification OPEN.
CodeRabbit thread PRRT_kwDOWX6B687ITCgq resolved/outdated; keyboard movement
focus finding preserved by existing correction and browser regression.

## Fresh local evidence
Node baseline npm test: exit 0, boundary/type/build checks and 93/93 tests passed.
Detailed local log: /workspace/scratch/jw200-baseline-tests.log (not portable).
Chromium baseline frame budget case passed. Local WebKit launch blocked by missing
GTK4/Graphene/WOFF2/Harfbuzz-ICU/Hyphen/Manette/GLES libraries; no sudo is
available. This is an environment failure, not a product performance result.
After art ownership changes: npm test exit 0, 97/97 tests passed.
Full Chromium suite on the art slice: 64/64 passed (1.4m).
Final integrated npm test: exit 0, 98/98 passed; focused surface regression green.
Final Chromium cached/fresh pixels/picks/disposal and frame gate: 2/2 passed.
Performance JSON artifact instrumentation validated with a further 1/1 frame case.
Final hosted six-workflow certification pending.

## Architectural state and open work
Canonical kernel, chunk authority, durable journal, private SQLite host, shared
outbox, three perspectives and initial settlement/economy/sport slices already
exist. Rendering dependency graph and surface caches exist; full unified resource
ownership and independent dynamic/light/weather/character/overlay separation remain
incomplete. Art ownership corrective slice removes duplicate sky backing and makes foliage
renderer-owned, disposed and counted; full browser certification pending. Do not duplicate
world authority or add a second roadmap. Preserve current storage/network formats.
Native iPhone, historical family saves, independent restore and wall-clock endurance
remain unverified. Do not start dependent civilization expansion yet.

## Next executable dependency
Reproduce the sustained first-person WebKit frame failure using the pinned browser
suite; inspect per-view draw/raster timings and ownership before selecting a fix.
Keep thresholds/sample inclusion unchanged. Add targeted regressions for confirmed
lifecycle/cache defects, then integrated tests and final exact-head hosted evidence.

## Current corrective slice
- Directly paint sky into the existing cached background surface: removes one
  800*544*4 = 1,740,800-byte backing estimate (excludes platform overhead).
  Vector art now rasterizes at the destination surface scale.
- Renderer owns one lazy 128*168*4 = 86,016-byte foliage canvas; explicit terminal
  disposal and failed reconstruction cleanup. Diagnostics count its bytes against
  the unchanged total owned-resource gate.
- Reproduced RenderingSurface context-acquisition leak: focused test failed with
  45,000 retained canvas pixels versus expected zero. Corrective catch releases
  attempted backing on null/throw and allows retry.
- Four art regressions cover isolation/reuse/disposal, failed context, interrupted
  reconstruction and absence of hidden sky allocations. Browser cached/fresh pixel
  and pick-equivalence regression includes foliage ownership and disposal.
- Formats, simulation, authoritative commands and multiplayer code untouched.

## Local profiling evidence (short synthetic desktop sample)
Pinned Chromium 141, Playwright 1.56.1, viewport 1280x720, canvas 960x540, DPR 1.
176 frame samples: p95 16.8ms, p99 16.8ms; 177 simulation samples: p95 0.1ms;
58 walking draws: p95 2.3ms. Owned backing estimate 4,841,616 bytes (61 samples),
limit unchanged at 9,292,800. Input latency has zero samples: UNVERIFIED.
Cold Classic draw p95 40.9ms (only 3 draws); not a sustained Classic acceptance.
These measurements do not establish an improvement versus baseline, native phone
performance, total GPU/heap, endurance or all-perspective performance.
Browser frame test now retains frame-budget-report.json with environment, viewport,
logical canvas and all aggregate timings in test-results for hosted diagnosis.

## Review disposition
Requirement-based diff review: renderer owns foliage, releases on dispose/context
replacement and failed creation; no hidden sky canvas remains; cache equivalence
and authoritative picking assertions retained; original thresholds and samples
unchanged. No save/network/world-schema edits. Independent external review is still
required for final certification. Next: inspect fresh hosted WebKit report and fix
the measured scheduling/compositing dependency before dependent expansion.
