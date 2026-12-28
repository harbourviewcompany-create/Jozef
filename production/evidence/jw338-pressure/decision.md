# JW338 independent publication / scheduling investigation
This branch is an **uncertified follow-up**, not an authorization to alter or merge PR6.
Parent is final JW337 integration head 92ab6d139b5ff26796058fc39755489cc2efae4e;
the source under test is JW337 c9a692fde269f363fceb81145b517c7999f0884d
plus exclusively the candidate changes listed below.

- Adopt validated, uniquely owned exact-length transferred pixel and depth
  arrays into the renderer's existing admitted allocation, retaining both
  generations through publication. Preserve RGB under transparent samples.
- Avoid repeated identical aria-label/aria-busy writes on steady-state
  publication; retain actual readiness transitions.
- Added invalid aliased/shared/oversized buffer tests; browser test proves
  exact bytes, actual buffer adoption, preserved original bytes and no
  redundant ready-state mutations. 164/164 unit, 6/6 focused worker
  and interruption/publication tests across engines.
- Added runner-boundary evidence reporter and alternating blank/paused/live
  scheduler control. No performance threshold, metric, sampling or workload
  changes to existing acceptance gates. Browser acceptance local 7/10;
  3 failures (Chromium GPU p95/p99 50/83.3, WebKit GPU 81/198,
  WebKit Canvas 52/74). Chromium Canvas 16.8/50 passed. Host steal
  aggregate respectively 18.1%, 24.4%, 11.3%, 7.3%. Correlation is not
  isolated compositor duration or proof of sole cause.
- HUD promotion A/B: reference-repeat exact, promoted arms altered pixels
  in Chromium, explicit transform altered WebKit too. No eligible universal
  improvement (best WebKit Canvas p95 37). Not activated.
- Worker OffscreenCanvas transferred bitmap: exact six cases per engine;
  WebKit attached isolated intervals raw 110/119 vs bitmap 42/63 p95/p99;
  Chromium raw 16.8/33.3 vs bitmap 33.4/50. No universal gate compliance;
  not activated.
- Blank/paused/live control: WebKit blank 17/64 and 17/19, static
  19/35 and 20/77, live 72/107 and 55/86. Browser scheduling and repeated
  composition contribute, not solely scalar terrain execution.
- Raw JSON reports and repeatable diagnostic sources retained here.
  Compressed reports are lossless gzip; manifest hashes file bytes.
  The HUD/bitmap probes are deliberately inactive source copies, not
  replacements for the unchanged browser acceptance suite. Scheduler control
  is diagnostic, not proof of certification.
- PR6 remains independent; do not integrate until candidate passes
  unchanged local/hosted gates and independent review. No merge/deployment,
  spending or native iPhone certification claims.
