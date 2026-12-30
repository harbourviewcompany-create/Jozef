# JW402 — canonical subcell locomotion (2026-12-30)

Owner's approved Valley reference is the gameplay standard. Dependent successor
to PR21 JW401 at remote 9ebc842691fb95f204c92ceba241de97686d17eb,
tree b3b92549bcf82361faf797757672fad779f65203; main remains
48f65f58065aecc68e92d9451c9c56ac2423c3c6. Isolated stacked branch;
do not mutate or merge PR21 while its browser checks run. As observed, both
push/PR strict, kernel and Cloudflare workflows passed; browser runs
52800330452 and 52800365114 were still running.

## Implemented

- Optional signed 1/256-block horizontal offsets on canonical player cells;
  no floating voxel keys. A bounded new walk command validates the vector,
  sweeps the actual footprint in at most 16 substeps per straight candidate,
  blocks corner tunneling, allows deterministic straight-axis wall sliding
  and at most one grounded step-up. Up to three candidates. Existing integer
  terrain addressing, command IDs, receipts, progress, and transaction flow.
- Snapshots reject malformed/out-of-world offsets. Legacy centered saves and
  command fingerprints remain readable. Fractional offsets survive journal
  replay, gravity, cell crossing, and reload. Legacy cardinal movement retains
  a fractional offset when switching views; climb and beacon return center
  deliberately. Placement rejects blocks overlapping fractional occupancy.
- Solo GPU Adventure 3D joystick uses fixed 190ms admission cadence with
  proportional displacement and direct diagonal vectors rather than cardinal
  alternation; existing pointer ownership/lifecycle gates and receipt-only
  pose/camera interpolation remain. Diagnostic measures from the exact
  admission origin including partial movement. No additional renderer or
  save loop.
- Shared client keeps legacy movement. New command goes through existing
  server decoder; stale fractional actions and legacy actions by a fractional
  actor cannot use previous peer-rebase logic. A new walk is a conservative
  history barrier. Full mixed-version/shared walk certification remains open.

## Verification

- Final npm test: strict boundaries, build, 284/284 tests including seven
  new tests: negative crossing and legacy transition; pressure; swept walls,
  slides/corners; step/ceiling/gravity; occupied footprint/placement; journal
  byte equivalence and malformed/boundary offsets; receipt interpolation and
  actual directed progress. No lowered tests or budget changes.
- Local 390x844 Chromium headless software GPU: four focused Adventure 3D
  browser cases, including low-pressure fractional displacement, release and
  exact reload; four existing controls cases pass on the initial candidate
  (Canvas and GPU quarter-turn, orbit, Classic/Valley). Browser evidence is
  not native iPhone hardware/frame-pacing certification.
- Flat synthetic Node benchmark (2,000 alternating diagonal dispatchPrepared
  calls, actual decoder/reducer/receipt compaction/serialization, no IndexedDB or
  rendering): p95 0.559ms, p99 1.358ms, max 5.754ms, exact final starting
  position. This is a local CPU diagnostic, not the frame/visible-latency gate.
- Shared deployment and iPhone/WebKit certification not performed. Existing
  old readers cannot replay new walk receipts: do not downgrade or introduce
  mixed-version shared use without explicit compatible release/migration plan.
  New offset footprint collision does not make decorative trees physical,
  smooth the terrain surface or convert vertical gravity to continuous time.
  Low pressure now commits more frequent smaller walks (maximum cadence
  unchanged); native IndexedDB/frame impact must be measured. Production HOLD.

Next: verify hosted exact-head workflows, investigate terrain grounding and
native-gameplay comparison, then contextual gathering/construction in the
existing world. No merge or deployment authorized.
