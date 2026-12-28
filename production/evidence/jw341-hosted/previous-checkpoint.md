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

## JW339 candidate only — exact final JW337 hosted outcome
PR6 92ab6d139b5ff26796058fc39755489cc2efae4e 4/6. Both browser
jobs fail only WebKit GPU frame p95 (push 38, PR 35 against 33.4).
Canvas passes both: 30/59 and 29/49ms. ZIP digests verified.
Independent GPU depth-only proof + draw uniform cache, 163 unit,
six exact paired and two recovery browser tests pass; unchanged
local frame gates remain red. This branch is not an integration
authorization. See production/evidence/jw339-gpu-pressure/decision.md.

## JW341 — independent candidate, not integrated
Actual bounded static depth-query authority reduces indexed submission
28–44% in tested spawn and turned views, 21% in edited landscape.
167/167 units, 2/2 exact/recovery browser tests (69 pixel comparisons
per engine). Both unchanged local WebKit GPU gates pass 27/51,28/34,
but overall matrix 5/8. Hold candidate on its own ref until hosted
exact browser certification. PR6 stays 4/6. Preserve raw results:
production/evidence/jw341-static-occlusion/decision.md.
