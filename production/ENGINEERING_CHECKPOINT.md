# JW330 — isolated WebKit opaque-overdraw candidate

Production HOLD. No authority to merge to main or deploy. This isolated branch
is not PR6 certification or production. Exact parent PR6
4cf211b2159561de95ac6ab8f061c1650eb17b5a, main
61d59c95257b862edd2603578142b05ed9a9bb63, PR synthetic
df5dd662eaa5b1e38bfc48072682b2552d4b1d37. Prior evidence retained unchanged.

- Both exact-parent browser jobs failed; the four strict/kernel runs passed.
  WebKit GPU p95/p99 push 41/50 ms, PR 43/47 ms; Canvas push 34/76,
  PR 38/84 ms. Limits unchanged at 33.4/66.7 ms. Slow intervals often
  followed renderer submission <=4 ms, not expensive simulation.
- Integrated presentation suppression is diagnostic only: GPU normal/hide-
  canvas p95 38/21 (push), 43/21 (PR); Canvas 36/18, 31/18. HUD hiding
  also helped; layer promotion was mixed. Neither hiding nor resolution
  reduction is a correction. GPU completion and discard are proxies; native
  fragment/compositor timing and iPhone acceptance remain unavailable.
- Canvas: derive a conservative fully opaque suffix from the committed ray
  raster; copy only the necessary background rows and clip scenery. Complete
  omission is allowed only with full coverage, source-over and full opacity;
  no new backing. Classic/Valley use the full existing compositor.
- GPU: reuse indexed range bounds and original draw runs to move only a safe,
  contiguous, triangle-aligned terrain/decor prefix before sky, with depth
  sentinel and reference fallback. No extra framebuffer, triangle submission,
  resolution reduction or shader quality change. Library default remains
  reference. This candidate branch explicitly selects extended-depth-sky for
  actual play so existing full browser budgets assess it; do not promote into
  PR6 without gated evidence. Cache invalidates on geometry replacement/loss.
- Exact pixels/picks/order/resource assertions, interruption, wet/reduced,
  orientation and region edits, ABBA attached GPU diagnostic; raw samples
  retained. Local build/kernel 148/148; local browser binary absent.
- Inspect the three candidate push workflows and both exact pixel suites;
  compare ABBA, integrated acceptance, and profile omission counters. Reject
  any regression or unstable frame gain. Only after positive evidence reconcile
  with current PR6 and obtain all six exact-head results. Do not repeatedly
  rerun to cherry-pick a pass. Record actual limitations and evidence.

Evidence: production/evidence/jw330-overdraw/baseline.json.
Physical iPhones, 30-minute memory, native GPU/fragment profiling and actual
two-iPhone/historical family restore remain open.
