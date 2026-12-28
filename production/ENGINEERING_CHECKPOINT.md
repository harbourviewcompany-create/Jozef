# JW341 verified-source integration checkpoint — production HOLD

Previous PR6: 92ab6d139b5ff26796058fc39755489cc2efae4e; base main
61d59c95257b862edd2603578142b05ed9a9bb63. Previous head 4/6 green,
Canvas both pass, WebKit GPU p95 push/PR 38/35 ms vs 33.4 ms.

Isolated JW339 987e8202804a1b39c8b3a8634878b44bf92cc354 passed
strict 52197264153, kernel 52197264104, browser 52197264118 (242 passed,
2 skipped); archive 18011905419 verified SHA256. WebKit GPU 25/31,
Canvas 22/40 ms p95/p99; local repeats were not consistently green.

Combined JW341 exact fa8f59ba772f63d66e604ed24461e9672d2d58ad, tree
50236e10816c2cdb320a32231f86bb2ead8e7bca, independently passed
strict 52198623489, kernel 52198623496, browser 52198623494
(244 passed, 2 skipped). Browser archive 18011332890 verified
SHA256 e86c4db21bdb75debdb5d79d88584e93ad23cc3c91b9f9ebf887c1cf0725be48.
WebKit GPU 27/32 and Canvas 24/42, Chromium GPU 16.8/33.3 and
Canvas 16.7/16.8 ms. All four frame/simulation/owned-resource budgets
pass unchanged. Hosted 69 exact paired frames per browser; submitted
58,440→41,928, 42,084→23,652 and 65,370→51,546 at tested views.
Supplemental local 107 paired frames and 60 continuously changing
camera frames per browser: zero differing bytes or stale occlusion,
matching picks and resource retirement. Local 5/8 timing outcomes
retained; both local WebKit GPU gates passed. Rare individual frame
peaks 125/134 ms in hosted WebKit remain; not universal spike elimination.

Only verified candidate source admitted; this successor differs
solely in production documentation/evidence. Lease protects exact head
until final six workflows; separately record PR synthetic checkout SHA
and tree. Native iPhone/Safari, input visible latency, retained native heap,
two-phone recovery, historical restore and longer endurance remain open.
No merge or deployment. More evidence: production/evidence/jw341-hosted/decision.md.
