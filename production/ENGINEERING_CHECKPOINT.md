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
