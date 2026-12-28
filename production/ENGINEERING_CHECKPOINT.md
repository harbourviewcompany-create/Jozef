# JW337 verified-source integration checkpoint — production HOLD

Previous PR6 b8f30c489b1d41904b2a86bacce67d33bb1793db; base main
61d59c95257b862edd2603578142b05ed9a9bb63. Isolated source commit
c9a692fde269f363fceb81145b517c7999f0884d (tree
f9b75425249df00a63a966a9180aa0f19deb7af1) independently passed all
three hosted push workflows: strict 52192856285, kernel 52192856232,
browser 52192856238 (artifact 18009507887 SHA256 verified). WebKit
GPU 26/29 and Canvas 31/54 p95/p99 versus unchanged 33.4/66.7ms.
Both Chromium budgets passed; worker pixel/depth/coverage and
retirement verified. Original independent local failures retained.

Integrate only the verified source, with this evidence-only successor;
no additional candidate renderer, scheduling, CSS or bitmap changes.
The successor must obtain six exact-head hosted workflow results
(push and PR; record synthetic checkout/tree equivalence). Do not
merge or deploy; local WPE scheduling tails, physical iPhone,
input-visible latency, native heap, two-phone recovery and historical
restore remain open until separately proven.

Evidence, runner-pressure limitations and rejected variants:
production/evidence/jw337-hosted/decision.md. Prior checkpoint
retained alongside evidence. Next: reconcile final exact-head
workflows and then native-device acceptance; do not weaken gates.

## Independent JW338 follow-up branch only
The candidate source and pressure reporter are NOT integrated into PR6.
Local unit 164/164; focused browser 7/10 with three original frame-gate
failures. Preserve full evidence; no claim of certification.
See production/evidence/jw338-pressure/decision.md.
