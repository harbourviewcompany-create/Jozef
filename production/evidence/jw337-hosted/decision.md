# JW337 hosted verification and integration decision — 2026-12-27 EST

Source exact commit c9a692fde269f363fceb81145b517c7999f0884d
(tree f9b75425249df00a63a966a9180aa0f19deb7af1); fast-forward parent
b8f30c489b1d41904b2a86bacce67d33bb1793db. Main
61d59c95257b862edd2603578142b05ed9a9bb63.

Independent hosted push certification, attempt 1:
- Strict TypeScript 52192856285 success.
- Kernel regression 52192856232 success.
- Browser gameplay 52192856238 / job 161396438161 success.
- Artifact 18009507887, 11,784,612 bytes, ZIP integrity verified and exact SHA256
  c19a313adce95af790b5b9570fc975c6adc0064807b8f87338bd92e0903ffc30.
- Original workflow link: https://github.com/harbourviewcompany-create/Jozef/actions/runs/52192856238

| Browser/backend | intervals | p95 ms | p99 ms | sim p95 ms | peak owned bytes |
|---|---:|---:|---:|---:|---:|
| Chromium GPU |172|16.8|33.3|0.1|5037025|
| Chromium Canvas |178|16.7|16.8|0.1|5312752|
| WebKit GPU |174|26|29|0|4775905|
| WebKit Canvas |164|31|54|0|3279232|

Unchanged limits p95 33.4, p99 66.7, simulation p95 4, owned bytes
9,292,800. All pass. Input-visible latency remains unmeasured by
these stationary gates. Typed worker exact RGBA/depth/coverage five
cases per engine, zero owned bytes/allocations after disposal.
WebKit Canvas walking draw p99 9ms. Preserve all original local
failed runs and findings; hosted pass is not a guarantee of no spikes.

## Independent follow-up investigations (excluded from integrated source)
- Eight paired HUD stacking tests across Chromium and WebKit completed:
  reference A/A exact; transform/opacity hints changed Chromium pixels,
  explicit translateZ changed both engines. WebKit Canvas best p95 37
  remained over gate. Reject all.
- Candidate transferable backing adoption + idempotent accessibility
  writes: 164/164 unit, worker/interruption/publication 6/6, focus suite
  7/10. Local WPE GPU p95/p99 81/198, Canvas 52/74; Chromium GPU 50/83.3,
  Canvas 16.8/50. Rejected for integration, not part of certified source.
- Host CPU steal aggregate at test boundaries: Chromium GPU 18.1%,
  Canvas 7.3%; WPE GPU 24.4%, Canvas 11.3%. Not per-process attribution.
  Paired WebKit blank 17/64 and 17/19; attached paused 19/35 and 20/77;
  live Canvas 72/107 and 55/86. Live steal 27.7% and 12.1%, blank 11.9%
  and 0.5%; indicates scheduling pressure but does not prove sole cause.
- OffscreenCanvas transferable ImageBitmap diagnostic: 6/6 exact
  composition/depth/coverage cases in each engine; WPE attached p95/p99
  110/119 raw vs 42/63 bitmap, Chromium 16.8/33.3 raw vs 33.4/50 bitmap.
  WPE p95 still fails and Chromium worsens. Reject pending stronger
  evidence; no bitmap or HUD changes in this integration.
- Only earlier JW337 code with hosted verification is admitted. The
  integration successor changes production evidence/lease/checkpoint only.
  Exact final head must independently pass all six push/PR workflows.
  Production HOLD, no merge, deployment, native iPhone/heap/restore claims.
