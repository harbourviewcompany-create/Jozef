# JW334 — reconciled JW333 development integration

Production HOLD. PR6 draft only. Owner authorized verified JW333 integration
and six exact-head workflows, not a main merge, deployment or spending.

- JW333 candidate `227e923177dd7dbd6d4d17dc62c4faccdffc4e7e` is independently
  certified: strict 52159586025, kernel 52159586052, browser 52159586050
  (224 passed/2 skipped). Verified browser artifact 17996731157 SHA256
  79911c817724c41edf9c2488ebb2f8b999105b91e0a797c078bada1354e1bc99.
  WebKit GPU 30/37ms p95/p99 (164 samples), Canvas 26/62ms (169);
  simulation p95 1ms for both; owned peaks 4,775,905/2,824,064B.
  Both exact ordered GPU variants pass all ten cases in both engines.
  Selected Canvas background clipping, raster batch and root-auto exact;
  do not promote nonexact scenery-clipping or flat-material probes.
- JW332 had one failed and one successful hosted browser result at the
  same SHA, both retained. Neither alone establishes consistent timing.
- PR6 advanced meanwhile from common ancestor 4cf211b to
  784aefc82a14bea2e380626fa42659664addcc0a (12 additional commits).
  Main remains 61d59c95257b862edd2603578142b05ed9a9bb63.
  Current parent is 4/6: WebKit GPU 34/37ms push, 37/47ms PR; both fail
  p95 <=33.4ms. Canvas 29/63 and 29/60 pass. Do not erase negative runs.
- Reconstructed and independently verified all 357 parent file blob hashes.
  Three-way source reconciliation preserves current self-hide/decor-cut
  camera correction and shared connection scheduling with JW333; split
  draw applies the same cut uniform; self/hide diagnostics retained.
  Added deterministic obstructed camera anchor and recovery render/pick
  equality cases to both opaque comparisons. No save/network/server
  changes relative to current parent; all thresholds/workflows unchanged.
  Local npm test passes 156/156; browser syntax checked. The new combined
  head requires fresh hosted browser certification; local engines unavailable.
- Evidence: production/evidence/jw334-reconciliation/continuity.json.
  Prior checkpoint preserved alongside it. Verify actual checkout SHAs,
  all six workflows and final artifacts in PR-linked evidence, without
  changing a certified head solely to record the result. Retain native
  iPhone, actual input-to-visible (zero samples in stationary reports),
  30-minute heap, historical family restore and two-iPhone gates OPEN.
