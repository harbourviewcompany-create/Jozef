# JW335 — isolated transport recovery candidate

Production HOLD. Draft PR6 remains on 6862ad3dfaf0ed9b0c7b41ef0aee9d52536d55f7
until the integration owner certifies the candidate and reconciles current main
and PR head. Parent exact CI: 4/6, browser push 52185614750 fails WebKit
host-restart page error; browser PR 52185620507 fails WebKit GPU p95 (41ms)
and Canvas p99 (78ms). Both artifacts downloaded and hashes verified.
All negative results and unchanged thresholds are in
production/evidence/jw335-recovery/decision.md.

Candidate: bounded same-origin event-based transport; durable outbox, security,
authority and persistence unchanged. Actual live outage + quick reload and
transport lifecycle regressions. Strict local 159/159 and 12/12 browser
cooperation/pairing across Chromium and WPE WebKit. Original enhanced outage
also passed three local repeats: intermittency and browser-internal cause
remain open. Local integrated 3/4: WebKit Canvas 25/100ms p95/p99 failed.
No performance certification or native device claim.

Cut-free shader counterfactual rejected: exact Chromium, two one-byte WebKit
differences, WebKit attached p95 unchanged. Kept patch and all raw reports as
unbuilt historical evidence; actual renderer remains parent byte-for-byte.

Next: certify transport candidate hosted workflows, reconcile exact PR head
before any integration; isolate Canvas cold/scenery/compositor interval tail
and GPU fragment/compositor variance with unchanged visual/pacing contract.
Require six passing workflows on final integrated SHA; no selective rerun
to erase failures. Native iPhone/actual input-visible/30-minute heap/two
devices/historical restore remain open. No main merge/deploy/spend.
