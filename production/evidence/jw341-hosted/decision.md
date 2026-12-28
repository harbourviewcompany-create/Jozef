# JW341 hosted decision — admit verified source, not release certification

Previous head 92ab6d139b5ff26796058fc39755489cc2efae4e and main
61d59c95257b862edd2603578142b05ed9a9bb63. Previous integration lease
expired at 01:00 UTC; new single owner obtains lease in this atomic
non-force expected-head successor. All executable paths and workflow
configuration must be byte-identical to isolated hosted candidate
fa8f59ba772f63d66e604ed24461e9672d2d58ad (tree
50236e10816c2cdb320a32231f86bb2ead8e7bca).

JW339 exact 987e8202804a1b39c8b3a8634878b44bf92cc354:
strict 52197264153, kernel 52197264104, browser 52197264118 all success.
Browser job 161410538339 checkout exact; 242 pass, 2 skip.
Archive 18011905419 sha256 6ec39a21d2bffb345f95136baea7d3cc2159b5e1a33520cbb97338e6a6a1ed6a.
Actual verified WebKit 25/31 GPU, 22/40 Canvas. Local GPU timing
unstable; earlier local gate copy failure documented in JW339 evidence.
JW339 combined with independently verified static occlusion rather
than admitted alone. Hosted JW338 failed; rejected, not in source tree.

JW341 exact hosted push: strict 52198623489, kernel 52198623496,
browser 52198623494 all success. Browser job 161414971371 checkout
fa8f59ba772f63d66e604ed24461e9672d2d58ad, 244 passed (9.3m), 2 skipped.
Browser archive 18011332890 (downloaded, ZIP validated, sha256
e86c4db21bdb75debdb5d79d88584e93ad23cc3c91b9f9ebf887c1cf0725be48).
Metrics from archive, no excluded samples; frame p95/p99 in ms:

| Browser / mode | p95/p99 | samples | simulation p95 | peak owned B | individual peak ms |
|---|---:|---:|---:|---:|---:|
| Chromium GPU | 16.8/33.3 | 172 | 0.1 | 5037592 | 101 |
| WebKit GPU | 27/32 | 169 | 0 | 4776472 | 125 |
| Chromium Canvas | 16.7/16.8 | 177 | 0.1 | 5312752 | 17 |
| WebKit Canvas | 24/42 | 171 | 0 | 3279232 | 134 |

All measured frame/simulation/resource gates passed. No claim of
zero individual spikes; input-visible samples absent in sustained
fixture. Native iPhone, retained physical heap, physical two-phone
recovery and longer endurance remain open. Query memory estimate
not measured GPU native bytes. Static camera generations only;
continuous movement uses original draw stream.

69 exact compared frames/engine under hosted test. Zero differing bytes,
matching picks, zero leases after dispose. Static indices 58440→41928,
42084→23652, 65370→51546. Supplemental independent local diagnostics
provided as text harnesses and compressed raw reports: 107 exact paired
frames per engine at eight poses and 60 continuous motion frames
per engine, no stale omissions, no pending query, same draw stream,
all resource owners retired. Local timing 5/8 retained in independent
candidate evidence. Hosted results, not local software measurements,
justify integration into the draft PR. All six exact successor workflows
still required. No release authorization or merge/deploy.
