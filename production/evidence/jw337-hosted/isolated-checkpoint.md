# JW337 isolated worker raster candidate — DO NOT integrate prematurely

PR6 exact b8f30c489b1d41904b2a86bacce67d33bb1793db, main
61d59c95257b862edd2603578142b05ed9a9bb63. Final JW336 5/6: push
browser 52190950752 failed WebKit GPU 41/54 and Canvas 34/83ms;
PR 52190952358 passed GPU 32/35 and Canvas 28/61ms; synthetic merge
e20b179f307d9157f71feaf3fa9938c2c4bfa3fe same tree. Both artifacts
hash verified. No main merge, production HOLD.

This isolated branch implements bounded terrain-only snapshot, real
generation-owned module worker, resource admission/retirement, exact
RGBA/depth/coverage, cancellation and synchronous compatibility fallback.
Integrated prototype waits for coherent publication and preserves old
frame/picking authority. Local 163/163; typed worker and interrupted
perspective/suspension tests 4/4; focused 15/16. WebKit CPU walking draw
p99 11–15ms, but only 1/3 first integrated frame budgets passed, and
another focused WebKit run failed. No claim of eliminating compositor
spikes. Preserve entire JW336 + JW337 evidence; see
production/evidence/jw337-worker/decision.md. Do not advance PR6 from
this branch until independently re-certified and full six exact-head
workflows pass. Native device, input latency, heap, restore and two-phone
gates open.
