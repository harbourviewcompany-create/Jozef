# JW333 — combined exact rendering/presentation candidate

Production HOLD. Candidate only, not PR6. Source parent JW332
e025d7352b4b14483a3f79f8b6491106c457f944 (strict/kernel/browser push
52159293961/52159294185/52159293950 in flight); JW330 negative result and
JW332 reconstruction/flat-material counterfactual preserved in predecessor
checkpoint/evidence. PR6 exact 4cf211b2159561de95ac6ab8f061c1650eb17b5a.

- JW331 test-only probe 809fc0505c7e6aabfe45265d4a787257cf20e663:
  strict/kernel passed, browser 52157835471 212 passed/2 fail/2 skip
  (existing WebKit GPU 44ms, Canvas 37ms). Independently verified
  artifact 17994549432 SHA256
  12fb0d788063c442f438bf897273dcada64c9de36cf4557d696bab3b706a29c4.
  All root-auto, panel containment and combined probes matched actual
  composited RGBA and DOM touch/layout in both browsers, both backends,
  portrait/landscape and paused menu-visible/unobstructed reference repeat.
- Full visible paired WebKit intervals (48 each): GPU 39/42 -> 37/40 ms
  root-auto p95/p99; Canvas 36/36 -> 35/38. Panel containment was
  worse (GPU 41/42 and Canvas 37/39); combined mixed (GPU 39/48).
  Exact CSS root auto is the sole selected presentation candidate; do not
  force additional promotion layers, hide HUD, or reduce backing/DPR.
  Preserve prior reference explicitly in the integrated diagnostic.
- Added CSS isolation:auto to isolated combined source so unchanged full
  integrated acceptance measures it with the JW332 exact raster and JW330
  extended depth prefix. All other visual CSS unchanged. Local strict/unit
  and syntax checks required before push. Flat-material shader remains
  opt-in independent diagnostic until exact pixels and measured gain.
- Compare JW332 browser evidence first, then JW333 combined. Any remaining
  discrepancy or p95/p99 gate failure is not eligible for PR6. Do not
  discard negative samples, cherry-pick reruns, or weaken thresholds.
  If verified, reconcile the exact current PR6 head and six workflows.
- Native WebKit/iPhone sustained testing, GPU hardware timing, 30-minute
  heap, two-iPhone private multiplayer and historical family restoration
  remain unresolved. No main merge, deploy, recurring spend or waiver.
