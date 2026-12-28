# JW347 — exact adjacent GPU region generation retention, candidate

Base: JW346 e0256eb9cde233f8065a94d0bef0bb6da56556a5, itself one commit
ahead of the draft PR8 exact head 2677cfd45b309944288691fd67bf2655e90186fb.
PR6 merged on main d3d38365752a518a5b42ae613a4d576cac0958c0. Integration
lease expired; no change to the PR8 ref, main, or private deployment.

## Hosted evidence and diagnosis

- JW345 exact b4210c0ea963ee4bf75f4335290de08841eaa29a: strict and kernel
  pass; browser run 52296726003 fails (260 pass / 2 fail / 2 skip).
  Artifact 18051362039, SHA256
  26adc374014296a6551e90967876e4c16ab26a3e11d074ce130fa5c697fc599b,
  downloaded and independently verified. All 32 actual composed pixel
  comparisons eligible/exact. WebKit ABBA p95 reference -> clip: Canvas
  36 -> 35 ms, GPU 42 -> 39 ms (128 intervals/arm). Independent unchanged
  integrated frame p95 GPU 41 ms, Canvas 37 ms (limit 33.4). Reject for
  integration: modest paired improvement does not clear acceptance.
- JW346 browser run 52298583430: 256 pass / 2 fail / 2 skip, both failures
  GPU movement submission. Artifact 18051508141, SHA256
  8cb04f09cfe79cd48fb23722f6dd6fcd68bb4b8d97a99029d9250235cbbe2c8a,
  downloaded and independently verified. All four browser/backend cases
  independently measured 120 trusted presses and 120 matching durable
  admissions/submissions, zero pending, lost, rejected or coalesced.
  Pointer-delivery-to-observed-render-submission p95/p99 ms:
  Chromium Canvas 56.1/62.7, WebKit Canvas 86/102, Chromium GPU
  148.2/181.4, WebKit GPU 132/140. The corresponding GPU durable p95
  was 128.7/46 ms; admission-only p95 was 0.4/1 ms, exposing a substantial
  gap between admission and presentation. This is not scanout timing.
- In both GPU cases, 120 accepted directions caused 121 terrain AND decor
  reconstructions, 1936 individual 16-region mesh rebuilds, zero regional
  hits, 240 static buffer overwrites. Local independent reproduction on
  canonical seed 17: left from (0,0,0) climbs to (0,1,1); right returns to
  (0,0,0) under gravity. Repeated alternating 120 commands reproduce exact
  alternating height keys. The original near mesh SHA256 is identical at
  height 0 and 1 (6445a9637abcea6bc624a940d4b5286475f4c5c2ad96d0bb350839a206ac4d76),
  while merged far/decor SHA256 differs (87c00f3... vs 5555144...).
  Therefore merely ignoring Y or quantizing geometry is not exact.
- JW346 idle WebKit frame p95 happened to pass GPU 24, Canvas 22 ms; this
  does not resolve the reproducible JW345/PR8 idle/compositor failures.
  During 120 GPU presses WebKit frame p95 52 ms, p99 58; the movement
  reconstruction defect is independently actionable.

## Candidate correction and acceptance

Retain one inactive exact adjacent vertical generation (terrain and decor
GPU stores plus camera obstruction bounds) within the existing allocation
authority; reuse only when ordered near/wide dependency tokens and full
world/region key match. No altered Y quantization, mesh, shader, world,
input, cadence, persistence, or render-quality changes. Every switch
invalidates stale query, ray and prefix plans. Invalidate and retire on
edit mismatch, non-adjacent/horizontal miss, viewport change, disposal,
and pressure. On optional second-generation capacity rejection restore
the previous owners and rebuild through the original single-generation
path; unrelated errors remain errors. Mandatory GPU buffers, weather,
sky and pick storage can evict the optional generation.

Local npm test: strict boundaries/type/build and 199/199 tests passed;
four new deterministic proof/capacity/actual elevation tests. Browser
spec syntax and discovery pass (six cases including all four unchanged
120-press tests). Local browser executable remains unavailable. New
hosted comparison checks exact RGBA/picks and two reconstructions across
12 alternating steps against 13 reference reconstructions; edits,
perspective, resize, forced allocation rejection and full disposal.
The original 100 ms input and 33.4/66.7 frame budgets, simulation gate
and 9,292,800 byte limit are unchanged. Do not claim performance
improvement or physical device certification before hosted evidence.
The candidate is isolated; PR8 remains draft/HOLD.

Next: exact hosted proof, 120-move latency comparison and full browser
acceptance. If suitable, independently repeat idle WebKit frame gates
and reconcile with PR8 only after evidence. Native iPhone remains OPEN.
